import type { BrowserContext, Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { test, expect } from './fixtures';

// Backup files: build on one device, check and restore on another, through
// the Settings UI. Synthetic data only.

async function load(page: Page) {
  await page.goto('/');
  await page.evaluate(async () => {
    const paths = [
      '/src/lib/db.ts',
      '/src/lib/trips.ts',
      '/src/lib/photos.ts',
      '/src/lib/export.ts',
    ];
    const mods = await Promise.all(paths.map((p) => import(/* @vite-ignore */ p)));
    (window as any).m = Object.assign({}, ...mods);
  });
}

/** A device with one trip and `photos` photos; returns its ZIP backup bytes. */
async function deviceWithBackup(page: Page, photos: number): Promise<Buffer> {
  await load(page);
  const bytes = await page.evaluate(async (n) => {
    const m = (window as any).m;
    const trip = await m.createTrip('custom');
    await m.updateTrip(trip, { planText: 'Plan to keep' });
    for (let i = 0; i < n; i += 1)
      await m.addPhoto(new Blob([`photo ${i}`], { type: 'image/jpeg' }), {
        tripId: trip,
        kind: 'cover',
      });
    const zip: Blob = await m.buildZipBackup();
    return Array.from(new Uint8Array(await zip.arrayBuffer()));
  }, photos);
  return Buffer.from(bytes);
}

async function chooseBackup(page: Page, buffer: Buffer, name = 'systema-backup.zip') {
  await page.evaluate(() => (location.hash = '/settings'));
  await page
    .locator('input[type="file"][accept*=".zip"]')
    .setInputFiles({ name, mimeType: 'application/zip', buffer });
}

async function freshDevice(makeContext: () => Promise<BrowserContext>): Promise<Page> {
  const context = await makeContext();
  const page = context.pages()[0] ?? (await context.newPage());
  await load(page);
  return page;
}

const outstanding = (page: Page) =>
  page.evaluate(async () =>
    Object.keys((await (window as any).m.db.kv.get('local:outstandingPhotos'))?.value ?? {}).sort(),
  );

const counts = (page: Page) =>
  page.evaluate(async () => {
    const { db } = (window as any).m;
    return {
      trips: await db.trips.count(),
      photos: await db.photos.count(),
      plan: (await db.trips.toCollection().first())?.planText,
    };
  });

test('a ZIP backup restores on a fresh device, checked first and written only on confirm', async ({
  page,
  makeContext,
}) => {
  const zip = await deviceWithBackup(page, 3);
  const fresh = await freshDevice(makeContext);
  await chooseBackup(fresh, zip);
  await expect(fresh.getByRole('status')).toContainText(
    'Backup checked: intact. This backup would add 1 trip(s), 0 stop(s), 0 expense(s), 3 photo(s).',
  );
  expect(await counts(fresh)).toEqual({ trips: 0, photos: 0, plan: undefined }); // dry run
  await fresh.getByRole('button', { name: 'Restore these records' }).click();
  await expect(fresh.getByRole('status')).toContainText('Added 1 trip(s)');
  expect(await counts(fresh)).toEqual({ trips: 1, photos: 3, plan: 'Plan to keep' });
  const texts = await fresh.evaluate(async () =>
    (
      await Promise.all(
        (await (window as any).m.db.photos.toArray()).map((p: any) => p.blob.text()),
      )
    ).sort(),
  );
  expect(texts).toEqual(['photo 0', 'photo 1', 'photo 2']);
});

test('a damaged or truncated backup is refused and nothing is written', async ({
  page,
  makeContext,
}) => {
  const zip = await deviceWithBackup(page, 2);
  const fresh = await freshDevice(makeContext);

  const damaged = Buffer.from(zip);
  damaged[zip.indexOf('photo 1')] ^= 0xff;
  await chooseBackup(fresh, damaged);
  await expect(fresh.getByRole('status')).toContainText('failed its checksum');
  await expect(fresh.getByRole('button', { name: 'Restore these records' })).toBeHidden();

  await chooseBackup(fresh, zip.subarray(0, zip.length - 40));
  await expect(fresh.getByRole('status')).toContainText('damaged or incomplete');
  expect(await counts(fresh)).toEqual({ trips: 0, photos: 0, plan: undefined });
});

test('a legacy JSON backup with embedded photos still restores', async ({ page }) => {
  await load(page);
  const legacy = {
    app: 'systema',
    version: 1,
    exportedAt: '2026-07-01T10:00:00.000Z',
    trips: [
      {
        id: 'legacy-trip',
        name: 'Vienna (Oct 2024)',
        type: 'custom',
        startDate: '2024-10-03',
        endDate: '2024-10-06',
        partySize: 2,
        returnFlightAt: '',
        accommodation: true,
        status: 'done',
        planText: 'Legacy plan',
        order: 0,
        createdAt: 1,
        updatedAt: 1,
      },
    ],
    cities: [],
    stops: [],
    expenses: [],
    fxRates: [],
    settings: [],
    photos: [
      {
        meta: {
          id: 'legacy-photo',
          tripId: 'legacy-trip',
          stopId: null,
          expenseId: null,
          kind: 'cover',
          createdAt: 1,
        },
        dataUrl: `data:image/jpeg;base64,${Buffer.from('legacy image').toString('base64')}`,
      },
    ],
  };
  await chooseBackup(page, Buffer.from(JSON.stringify(legacy)), 'old-backup.json');
  await page.getByRole('button', { name: 'Restore these records' }).click();
  await expect(page.getByRole('status')).toContainText('Added 1 trip(s)');
  expect(await counts(page)).toEqual({ trips: 1, photos: 1, plan: 'Legacy plan' });
});

test('restoring a deleted photo from a backup un-deletes it', async ({ page }) => {
  await deviceWithBackup(page, 1);
  const result = await page.evaluate(async () => {
    const m = (window as any).m;
    // As a saved file would be: bytes, not a Blob still backed by the database.
    const file = new Blob([await (await m.buildZipBackup()).arrayBuffer()]);
    const read = await m.readBackupFile(file);
    const id = (await m.db.photos.toCollection().first()).id;
    await m.deletePhoto(id);
    const tombstoned = !!(await m.db.kv.get(`deleted-photo:${id}`));
    await m.importBackup(read.backup, read.files);
    return {
      tombstoned,
      back: !!(await m.db.photos.get(id)),
      tombstone: !!(await m.db.kv.get(`deleted-photo:${id}`)),
    };
  });
  expect(result).toEqual({ tombstoned: true, back: true, tombstone: false });
});

test('200 photos back up and restore intact', async ({ page, makeContext }) => {
  test.setTimeout(120_000);
  const zip = await deviceWithBackup(page, 200);
  const fresh = await freshDevice(makeContext);
  await chooseBackup(fresh, zip);
  await fresh.getByRole('button', { name: 'Restore these records' }).click();
  await expect(fresh.getByRole('status')).toContainText('200 photo(s)', { timeout: 60_000 });
  const texts: string[] = await fresh.evaluate(async () =>
    Promise.all((await (window as any).m.db.photos.toArray()).map((p: any) => p.blob.text())),
  );
  expect(new Set(texts).size).toBe(200);
  expect(texts).toContain('photo 199');
});

// ---- The bytes are the originals, not just an intact container ----

/** Rebuild a backup ZIP with some photo files swapped, under the real CRCs of the new bytes. */
async function repack(page: Page, zip: Buffer, swap: Record<string, number[] | null>) {
  const bytes = await page.evaluate(
    async ([bytes, swap]) => {
      const { unzip, zip } = await import(/* @vite-ignore */ '/src/lib/zip.ts' as string);
      const entries = await unzip(new Blob([new Uint8Array(bytes)]));
      const out = [];
      for (const e of entries) {
        const id = e.name.match(/^photos\/(.+)\.[^.]+$/)?.[1];
        const to = id ? swap[id] : undefined;
        if (to === null) continue;
        out.push({ name: e.name, data: to ? new Blob([new Uint8Array(to)]) : e.data });
      }
      return Array.from(new Uint8Array(await (await zip(out)).arrayBuffer()));
    },
    [Array.from(zip), swap] as const,
  );
  return Buffer.from(bytes);
}

const photoIds = (page: Page) =>
  page.evaluate(async () =>
    (await (window as any).m.db.photos.orderBy('id').toArray()).map((p: any) => p.id),
  ) as Promise<string[]>;

test('a restore stores only originals: wrong, empty, cut short and missing files are named, not kept', async ({
  page,
  makeContext,
}) => {
  const zip = await deviceWithBackup(page, 6);
  const ids = await photoIds(page);
  const size = Buffer.from('photo 0').length;
  const swapped = await repack(page, zip, {
    [ids[0]]: Array(size).fill(65), // right size, wrong bytes, and a correct checksum
    [ids[1]]: [1, 2, 3], // shorter
    [ids[2]]: [], // empty
    [ids[3]]: null, // not there at all
  });
  const fresh = await freshDevice(makeContext);
  await chooseBackup(fresh, swapped);
  const status = fresh.locator('#backup').getByRole('status');
  await expect(status).toContainText('the records are intact, some photo files are not');
  await expect(status).toContainText('3 photo file(s) in the backup are not the original');
  await expect(status).toContainText('1 photo file(s) were missing from the backup');
  expect(await counts(fresh)).toEqual({ trips: 0, photos: 0, plan: undefined });
  await fresh.getByRole('button', { name: 'Restore these records' }).click();
  await expect(status).toContainText('Added 1 trip(s)');
  await expect(status).toContainText('3 photo file(s)');
  expect(await photoIds(fresh)).toEqual(ids.slice(4).sort());
  // All four are remembered — damaged or absent, the NAS or another file may
  // hold them — and listed in what this device backs up next.
  expect(await outstanding(fresh)).toEqual(ids.slice(0, 4).sort());
  const relisted = await fresh.evaluate(async () =>
    ((await (window as any).m.buildDataBackup()).photosMeta as { id: string }[])
      .map((p) => p.id)
      .sort(),
  );
  expect(relisted).toEqual([...ids].sort());
  await fresh.evaluate(() => (location.hash = '/'));
  await fresh.evaluate(() => (location.hash = '/settings'));
  await fresh.locator('summary', { hasText: '4 photos listed but not here yet' }).click();
  await expect(fresh.getByRole('button', { name: /Stop looking for/ })).toHaveCount(4);
  // The good file finishes the job, and nothing is left waiting.
  await chooseBackup(fresh, zip);
  await fresh.getByRole('button', { name: 'Restore these records' }).click();
  await expect(status).toContainText('4 photo(s)');
  expect(await photoIds(fresh)).toEqual([...ids].sort());
  expect(await outstanding(fresh)).toEqual([]);
});

test('old records without a digest restore by what they do record, and no digest support is not a failure', async ({
  page,
  makeContext,
}) => {
  await load(page);
  // Sizes only, then nothing at all — as photos from earlier versions are.
  const zip = Buffer.from(
    await page.evaluate(async () => {
      const m = (window as any).m;
      const trip = await m.createTrip('custom');
      for (const [i, text] of ['sized one', 'sized two', 'bare one'].entries()) {
        const id = await m.addPhoto(new Blob([text], { type: 'image/jpeg' }), {
          tripId: trip,
          kind: 'cover',
        });
        const p = await m.db.photos.get(id);
        delete p.sha256;
        if (i === 2) delete p.bytes;
        await m.db.photos.put({ ...p, createdAt: i });
      }
      return Array.from(new Uint8Array(await (await m.buildZipBackup()).arrayBuffer()));
    }),
  );
  const [one, two, bare] = await page.evaluate(async () =>
    (await (window as any).m.db.photos.toArray())
      .sort((a: any, b: any) => a.createdAt - b.createdAt)
      .map((p: any) => p.id),
  );
  const changed = await repack(page, zip, {
    [one]: Array.from(Buffer.from('SIZED ONE')), // same size: nothing recorded can tell
    [two]: Array.from(Buffer.from('longer than it was')),
    [bare]: Array.from(Buffer.from('anything')),
  });
  const restored = async (file: Buffer, noDigest: boolean) => {
    const fresh = await freshDevice(makeContext);
    if (noDigest)
      await fresh.evaluate(() =>
        Object.defineProperty(crypto, 'subtle', { value: undefined, configurable: true }),
      );
    return fresh.evaluate(async (bytes) => {
      const m = (window as any).m;
      const read = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
      const r = await m.importBackup(read.backup, read.files);
      return [r.photos, r.damagedPhotos];
    }, Array.from(file));
  };
  expect(await restored(changed, false)).toEqual([2, 1]);
  expect(await restored(zip, false)).toEqual([3, 0]);
  // No WebCrypto: sizes still count, and a digest that can't be checked is not
  // claimed to have been.
  const hashed = await deviceWithBackup(await freshDevice(makeContext), 2);
  expect(await restored(hashed, true)).toEqual([2, 0]);
});

test('a legacy JSON photo that is not the one recorded is left out, the rest restored', async ({
  page,
}) => {
  await load(page);
  const sha = (text: string) => createHash('sha256').update(text).digest('hex');
  const photo = (id: string, text: string, meta: object) => ({
    meta: {
      id,
      tripId: 'legacy-trip',
      stopId: null,
      expenseId: null,
      kind: 'cover',
      createdAt: 1,
      ...meta,
    },
    dataUrl: `data:image/jpeg;base64,${Buffer.from(text).toString('base64')}`,
  });
  const legacy = {
    app: 'systema',
    version: 1,
    exportedAt: '2026-07-01T10:00:00.000Z',
    trips: [
      {
        id: 'legacy-trip',
        name: 'Vienna',
        type: 'custom',
        startDate: '',
        endDate: '',
        partySize: 2,
        returnFlightAt: '',
        accommodation: true,
        status: 'done',
        planText: 'Legacy plan',
        order: 0,
        createdAt: 1,
        updatedAt: 1,
      },
    ],
    cities: [],
    stops: [],
    expenses: [],
    fxRates: [],
    settings: [],
    photos: [
      photo('good-0001', 'good', { bytes: 4, sha256: sha('good') }),
      photo('wrong-001', 'baad', { bytes: 4, sha256: sha('good') }),
      photo('short-001', 'go', { bytes: 4 }),
      photo('empty-001', '', {}),
      photo('plain-001', 'nothing recorded', {}),
    ],
  };
  await chooseBackup(page, Buffer.from(JSON.stringify(legacy)), 'old-backup.json');
  const status = page.locator('#backup').getByRole('status');
  await expect(status).toContainText('3 photo file(s) in the backup are not the original');
  await page.getByRole('button', { name: 'Restore these records' }).click();
  await expect(status).toContainText('Added 1 trip(s)');
  expect(await photoIds(page)).toEqual(['good-0001', 'plain-001']);
  // Not stored, not forgotten: the three it could not keep are still listed.
  expect(await outstanding(page)).toEqual(['empty-001', 'short-001', 'wrong-001']);
});

test('a backup leaves out a copy damaged on this device, and says which', async ({
  page,
  makeContext,
}) => {
  await deviceWithBackup(page, 3);
  const ids = await photoIds(page);
  const r = await page.evaluate(async (id) => {
    const m = (window as any).m;
    const p = await m.db.photos.get(id);
    await m.db.photos.put({ ...p, blob: new Blob(['PHOTO !'], { type: 'image/jpeg' }) });
    const damaged: string[] = [];
    const blob = await m.buildZipBackup(undefined, (x: any) => damaged.push(x.id));
    return { damaged, bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) };
  }, ids[1]);
  expect(r.damaged).toEqual([ids[1]]);
  const file = Buffer.from(r.bytes);
  expect(file.includes(`photos/${ids[0]}`)).toBe(true);
  expect(file.includes(`photos/${ids[1]}`)).toBe(false);
  // Its record is in there, so a restore knows something is missing.
  const fresh = await freshDevice(makeContext);
  await chooseBackup(fresh, file);
  await expect(fresh.locator('#backup').getByRole('status')).toContainText(
    '1 photo file(s) were missing from the backup',
  );
  // On screen too, by name — with an original this device was told of and
  // never got: listed in the file, never presented as in it.
  await page.evaluate(async () => {
    const { db } = (window as any).m;
    const tripId = (await db.trips.toCollection().first()).id;
    const away = { id: 'away-0001', tripId, stopId: null, expenseId: null, kind: 'cover' };
    await db.kv.put({
      key: 'local:outstandingPhotos',
      value: { 'away-0001': { ...away, createdAt: 5 } },
    });
  });
  await page.evaluate(() => (location.hash = '/settings'));
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download full backup (.zip)' }).click(),
  ]);
  expect(download.suggestedFilename()).toContain('systema-backup-');
  const status = page.locator('#backup').getByRole('status');
  await expect(status).toContainText('Backup ready, without every original');
  await expect(status).toContainText('1 photo(s) on this device no longer match what was saved');
  await expect(status).toContainText('1 original(s) it lists are not on this device');
  await expect(page.locator('.status-row', { hasText: 'Last backup file' })).toContainText(
    '2 originals not in it',
  );
  await page.evaluate(() => (location.hash = '/'));
  await expect(page.locator('.home-notice')).toContainText('1 original not on this device');
});

test('a restore that stops part-way says what it kept, and finishes when repeated', async ({
  page,
}) => {
  // More than one 16 MB batch, so there is a part-way to stop at. Built, cleared
  // and picked in the page: the file is too big to pass through the test.
  await load(page);
  await page.evaluate(async () => {
    const m = (window as any).m;
    const trip = await m.createTrip('custom');
    for (let i = 0; i < 3; i += 1)
      await m.addPhoto(new Blob([new Uint8Array(9e6).fill(i + 1)], { type: 'image/jpeg' }), {
        tripId: trip,
        kind: 'cover',
      });
    const file = new File([await (await m.buildZipBackup()).arrayBuffer()], 'big.zip');
    await m.db.photos.clear();
    await m.db.trips.clear();
    (window as any).pick = () => {
      const input = document.querySelector<HTMLInputElement>('input[type="file"][accept*=".zip"]')!;
      const data = new DataTransfer();
      data.items.add(file);
      input.files = data.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    // The second batch fails to write, as a full disk would make it.
    let writes = 0;
    const original = m.db.photos.bulkAdd.bind(m.db.photos);
    m.db.photos.bulkAdd = (...a: any[]) => {
      writes += 1;
      if (writes === 2) throw new Error('Synthetic quota exceeded');
      return original(...a);
    };
    (window as any).heal = () => (m.db.photos.bulkAdd = original);
    location.hash = '/settings';
  });
  const pick = async () => {
    await page.locator('input[type="file"][accept*=".zip"]').waitFor({ state: 'attached' });
    await page.evaluate(() => (window as any).pick());
    await page.getByRole('button', { name: 'Restore these records' }).click();
  };
  const status = page.locator('#backup').getByRole('status');
  await pick();
  await expect(status).toContainText('Failed: Synthetic quota exceeded.');
  await expect(status).toContainText('It stopped part-way: Added 1 trip(s)');
  await expect(status).toContainText('2 photo(s)');
  await expect(status).not.toContainText('Nothing was changed');
  expect((await counts(page)).photos).toBe(2);
  // The one it did not reach is remembered (stored, so a closed app keeps it).
  expect(await outstanding(page)).toHaveLength(1);
  await page.evaluate(async () => {
    (window as any).heal();
    const { db } = (window as any).m;
    const t = await db.trips.toCollection().first();
    await db.trips.update(t.id, { planText: 'Edited before finishing' });
  });
  await pick();
  await expect(status).toContainText('1 photo(s)');
  expect(await counts(page)).toMatchObject({ photos: 3, plan: 'Edited before finishing' });
  expect(await outstanding(page)).toEqual([]);
});
