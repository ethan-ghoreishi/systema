import type { BrowserContext, Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { test, expect } from './fixtures';
import { validateBackup } from '../../src/lib/backup-validation';
import { validateBackup as oldValidate } from '../unit/fixtures/old-backup-validation';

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
  const preview = await freshDevice(makeContext);
  await chooseBackup(preview, zip);
  await expect(preview.getByRole('status')).toContainText(
    '3 photo file(s) could not be verified against a digest',
  );
  await expect(preview.getByRole('status')).not.toContainText('Backup checked: intact');
  expect((await counts(preview)).photos).toBe(0);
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

// ---- What a copy lists, what it holds, and whose it is ----

test('a copy listing an original it cannot supply is version 2, which the previous reader refuses', async ({
  page,
}) => {
  await load(page);
  const r = await page.evaluate(async () => {
    const m = (window as any).m;
    const trip = await m.createTrip('custom');
    const fileOf = async () =>
      (await m.readBackupFile(new Blob([await (await m.buildZipBackup()).arrayBuffer()]))).backup;
    const before = [(await m.buildDataBackup()).version, (await fileOf()).version];
    // An unassigned PDF this device was told of and never got: linked to nothing yet.
    const away = {
      id: 'away-pdf-0001',
      tripId: trip,
      stopId: null,
      expenseId: null,
      kind: 'receipt',
      name: 'ticket.pdf',
      mime: 'application/pdf',
      bytes: 4,
      sha256: 'ab'.repeat(32),
      createdAt: 5,
    };
    await m.db.kv.put({ key: 'local:outstandingPhotos', value: { [away.id]: away } });
    return { before, data: await m.buildDataBackup(), file: await fileOf() };
  });
  expect(r.before).toEqual([1, 1]);
  for (const copy of [r.data, r.file]) {
    expect(copy.version).toBe(2);
    expect(copy.photosMeta.map((p: { id: string }) => p.id)).toEqual(['away-pdf-0001']);
    // The previous release refuses it before writing; this one reads it.
    expect(() => oldValidate(copy)).toThrow('not a version 1 systema backup');
    expect(() => validateBackup(copy)).not.toThrow();
  }
});

test('only an original’s own proven bytes undo its deletion; another file leaves it deleted', async ({
  page,
}) => {
  await load(page);
  const t = await page.evaluate(async () => {
    const m = (window as any).m;
    const trip = await m.createTrip('custom');
    const id = await m.addPhoto(new Blob(['GOOD'], { type: 'image/jpeg' }), {
      tripId: trip,
      kind: 'receipt',
    });
    const link = { docId: id, tripId: trip, kind: 'need', ref: 'flight:outbound', at: 1 };
    await m.db.kv.put({ key: `doc-link:${id}:need:flight:outbound`, value: link });
    const zip = Array.from(new Uint8Array(await (await m.buildZipBackup()).arrayBuffer()));
    const data = await m.buildDataBackup();
    await m.deletePhoto(id);
    return { id, zip, data };
  });
  const bad = await repack(page, Buffer.from(t.zip), { [t.id]: [...Buffer.from('BAD!')] });
  const state = () =>
    page.evaluate(async (id) => {
      const { db } = (window as any).m;
      return {
        held: !!(await db.photos.get(id)),
        deleted: !!(await db.kv.get(`deleted-photo:${id}`)),
        waiting: Object.keys((await db.kv.get('local:outstandingPhotos'))?.value ?? {}),
        links: (await db.kv.where('key').startsWith('doc-link:').toArray()).length,
      };
    }, t.id);
  const restoreZip = (bytes: Buffer) =>
    page.evaluate(async (bytes) => {
      const m = (window as any).m;
      const read = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
      const r = await m.importBackup(read.backup, read.files);
      return { photos: r.photos, damaged: r.damagedPhotos, links: r.links };
    }, Array.from(bytes));
  const gone = { held: false, deleted: true, waiting: [], links: 0 };
  expect(await state()).toEqual(gone);
  // A ZIP holding other bytes under its name, with a container checksum that
  // passes: nothing stored, still deleted, not looked for, no link back.
  expect(await restoreZip(bad)).toEqual({ photos: 0, damaged: 1, links: 0 });
  expect(await state()).toEqual(gone);
  // An older JSON backup embedding damaged bytes: the same.
  const legacy = await page.evaluate(
    async ([data, id]) => {
      const m = (window as any).m;
      const meta = data.photosMeta.find((p: any) => p.id === id);
      const backup = {
        ...data,
        photosMeta: undefined,
        photos: [{ meta, dataUrl: `data:image/jpeg;base64,${btoa('BAD!')}` }],
      };
      const r = await m.importBackup(backup);
      return { photos: r.photos, damaged: r.damagedPhotos };
    },
    [t.data, t.id] as const,
  );
  expect(legacy).toEqual({ photos: 0, damaged: 1 });
  expect(await state()).toEqual(gone);
  // Its own file brings it back, with what it was for.
  expect(await restoreZip(Buffer.from(t.zip))).toEqual({ photos: 1, damaged: 0, links: 1 });
  expect(await state()).toEqual({ held: true, deleted: false, waiting: [], links: 1 });
});

test('a restore naming a document another trip holds here is refused before anything is written', async ({
  page,
}) => {
  await load(page);
  const r = await page.evaluate(async () => {
    const m = (window as any).m;
    const b = await m.createTrip('custom');
    const p = await m.addPhoto(new Blob(['PDF!'], { type: 'image/jpeg' }), {
      tripId: b,
      kind: 'receipt',
    });
    const meta = { ...(await m.db.photos.get(p)), blob: undefined };
    delete meta.blob;
    // A metadata-only backup for another trip, A, saying p is A's and linked there.
    const a = { ...(await m.db.trips.get(b)), id: 'trip-a-0001', planText: 'A' };
    const link = { docId: p, tripId: a.id, kind: 'need', ref: 'flight:outbound', at: 1 };
    const backup = {
      app: 'systema',
      version: 1,
      exportedAt: new Date().toISOString(),
      trips: [a],
      cities: [],
      stops: [],
      expenses: [],
      fxRates: [],
      settings: [{ key: `doc-link:${p}:need:flight:outbound`, value: link }],
      photos: [],
      photosMeta: [{ ...meta, tripId: a.id }],
    };
    m.validateBackup?.(backup);
    const attempt = async () => {
      try {
        await m.importBackup(backup);
        return 'imported';
      } catch (err) {
        return (err as Error).message;
      }
    };
    const held = await attempt();
    // The same when p is not held here but still to come for trip B.
    await m.db.photos.delete(p);
    await m.db.kv.put({ key: 'local:outstandingPhotos', value: { [p]: meta } });
    const waiting = await attempt();
    const snapshot = await m.buildDataBackup();
    return {
      held,
      waiting,
      trips: await m.db.trips.count(),
      links: await m.db.kv.where('key').startsWith('doc-link:').count(),
      snapshot,
    };
  });
  expect(r.held).toContain('Backup IDs belong to different trips on this device');
  expect(r.waiting).toContain('Backup IDs belong to different trips on this device');
  expect([r.trips, r.links]).toEqual([1, 0]);
  // This device's own next copy is still one every device accepts.
  expect(() => validateBackup(r.snapshot)).not.toThrow();
});

test('a full backup holds the bytes its own record describes, even if the row changes while it is written', async ({
  page,
  makeContext,
}) => {
  await load(page);
  const r = await page.evaluate(async () => {
    const m = (window as any).m;
    const trip = await m.createTrip('custom');
    const id = await m.addPhoto(new Blob(['GOOD'], { type: 'image/jpeg' }), {
      tripId: trip,
      kind: 'cover',
    });
    const good = await m.db.photos.get(id);
    const bad = new Blob(['BAD!'], { type: 'image/jpeg' });
    const digest = await crypto.subtle.digest('SHA-256', await bad.arrayBuffer());
    const sha256 = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const damaged: string[] = [];
    let swapped = false;
    // Once the snapshot is taken and before this photo's turn, a row with the
    // same id and other bytes (and a digest of its own) takes its place.
    const blob = await m.buildZipBackup(
      () => {
        if (swapped) return;
        swapped = true;
        void m.db.photos.put({ ...good, blob: bad, sha256 });
      },
      (x: any) => damaged.push(x.id),
    );
    return {
      id,
      damaged,
      goodSha: good.sha256,
      bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
    };
  });
  const file = Buffer.from(r.bytes);
  expect(r.damaged).toEqual([r.id]);
  expect(file.includes('BAD!')).toBe(false);
  expect(file.includes(`photos/${r.id}`)).toBe(false);
  // The record stays, as the snapshot had it, in a file the previous reader refuses.
  const fresh = await freshDevice(makeContext);
  const read = await fresh.evaluate(async (bytes) => {
    const m = (window as any).m;
    const { backup } = await m.readBackupFile(new Blob([new Uint8Array(bytes)]));
    const res = await m.importBackup(backup, new Map());
    return { version: backup.version, metas: backup.photosMeta, photos: res.photos };
  }, r.bytes);
  expect(read.version).toBe(2);
  expect(read.metas.map((p: any) => [p.id, p.sha256])).toEqual([[r.id, r.goodSha]]);
  expect(read.photos).toBe(0);
});

test('weaker manifests cannot replace a known digest or undo deletion with size alone', async ({
  page,
}) => {
  await load(page);
  const proof = createHash('sha256').update('GOOD').digest('hex');
  const result = await page.evaluate(async () => {
    const m = (window as any).m;
    const tripId = await m.createTrip('custom');
    const id = await m.addPhoto(new Blob(['GOOD']), { tripId, kind: 'receipt' });
    const data = await m.buildDataBackup();
    const strong = data.photosMeta[0];
    const weak = { ...strong, sha256: undefined };
    const older = { ...data, photosMeta: [weak] };
    const restore = (text: string, format: string, dryRun = false) =>
      format === 'zip'
        ? m.importBackup(older, new Map([[id, new Blob([text])]]), { dryRun })
        : m.importBackup(
            { ...older, photos: [{ meta: weak, dataUrl: 'data:image/jpeg;base64,' + btoa(text) }] },
            new Map(),
            { dryRun },
          );
    await m.deletePhoto(id);
    const deleted = [];
    for (const format of ['zip', 'json'])
      for (const dryRun of [true, false]) {
        const r = await restore('BAD!', format, dryRun);
        deleted.push([
          r.photos,
          !!(await m.db.kv.get('deleted-photo:' + id)),
          await m.db.photos.count(),
        ]);
      }
    // A fresh, missing original has an independent source for its identity.
    await m.db.kv.delete('deleted-photo:' + id);
    await m.importBackup(data);
    await m.importBackup(older);
    const rejected = [];
    for (const format of ['zip', 'json']) {
      const r = await restore('BAD!', format);
      rejected.push([r.photos, r.damagedPhotos, (await m.outstandingPhotos())[id].sha256]);
    }
    const stored = (await restore('GOOD', 'zip')).photos;
    const again = (await restore('GOOD', 'json')).photos;
    // A previously size-only held row also learns the stronger identity.
    await m.db.photos.update(id, { sha256: undefined });
    await m.importBackup(data);
    const held = await m.db.photos.get(id);
    return {
      deleted,
      rejected,
      stored,
      again,
      bytes: await held.blob.text(),
      hash: held.sha256,
      waiting: await m.outstandingPhotos(),
    };
  });
  expect(result.deleted).toEqual(Array(4).fill([0, true, 0]));
  expect(result.rejected).toEqual(Array(2).fill([0, 1, proof]));
  expect(result).toMatchObject({ stored: 1, again: 0, bytes: 'GOOD', hash: proof, waiting: {} });
});

test('a large restore previews and retains only the missing original identities', async ({
  page,
}) => {
  await load(page);
  const fixture = await page.evaluate(async () => {
    const m = (window as any).m;
    const tripId = await m.createTrip('custom');
    const [original] = await m.preparePhotos([new Blob(['GOOD'])], { tripId, kind: 'cover' });
    const { id, sha256 } = original;
    await m.db.photos.add({ ...original, sha256: undefined });
    for (let i = 1; i < 150; i++)
      await m.addPhoto(new Blob([`photo ${i}`]), { tripId, kind: 'cover' });
    const data = await m.buildDataBackup();
    data.photosMeta.find((p: any) => p.id === id).sha256 = sha256;
    return { id, data };
  });
  await load(page);
  const result = await page.evaluate(async ({ id, data }) => {
    const m = (window as any).m;
    const preview = await m.importBackup(data, new Map(), { dryRun: true });
    const afterPreview = await m.db.photos.get(id);
    const restored = await m.importBackup(data);
    const again = await m.importBackup(data);
    return {
      counts: [preview.strongerIdentities, restored.strongerIdentities, again.strongerIdentities],
      photos: await m.db.photos.count(),
      previewHash: afterPreview.sha256,
    };
  }, fixture);
  expect(result.counts).toEqual([1, 1, 0]);
  expect(result.photos).toBe(150);
  expect(result.previewHash).toBeUndefined();
  await load(page);
  const held = await page.evaluate(async (id) => {
    const photo = await (window as any).m.db.photos.get(id);
    return { hash: photo.sha256, bytes: await photo.blob.text() };
  }, fixture.id);
  expect(held).toEqual({ hash: createHash('sha256').update('GOOD').digest('hex'), bytes: 'GOOD' });
});

test('a stronger manifest keeps suspect bytes pending until a verified ZIP or embedded original arrives', async ({
  page,
}) => {
  await load(page);
  const result = await page.evaluate(async () => {
    const m = (window as any).m;
    const tripId = await m.createTrip('custom');
    const bad = new Blob(['BAD!']);
    const good = new Blob(['GOOD']);
    const proof = await m.sha256Hex(await good.arrayBuffer());
    const photos = await m.preparePhotos([bad, bad, bad, bad], { tripId, kind: 'cover' });
    await m.db.photos.bulkAdd(
      photos.map((photo: { id: string }, i: number) => ({
        ...photo,
        sha256: i < 2 ? undefined : proof,
      })),
    );
    const manifest = await m.buildDataBackup();
    for (const photo of manifest.photosMeta) photo.sha256 = proof;
    const preview = await m.importBackup(manifest, new Map(), { dryRun: true });
    const pending = await m.importBackup(manifest);
    const snapshot = await m.readBackupFile(await m.buildZipBackup());
    const actual = {
      preview: preview.recoveryNeeded,
      pending: pending.outstanding.length,
      omitted: snapshot.files.size,
      before: await (await m.db.photos.get(photos[0].id)).blob.text(),
    };
    const embedded = [photos[1], photos[3]].map((p) => ({
      meta: manifest.photosMeta.find((meta: { id: string }) => meta.id === p.id),
      dataUrl: 'data:image/png;base64,' + btoa('GOOD'),
    }));
    const recovered = await m.importBackup(
      { ...manifest, photos: embedded },
      new Map([
        [photos[0].id, good],
        [photos[2].id, good],
      ]),
    );
    const full = await m.readBackupFile(await m.buildZipBackup());
    return {
      ...actual,
      recovered: recovered.photos,
      waiting: Object.keys(await m.outstandingPhotos()),
      countInNextZIP: full.files.size,
      ids: photos.map((p: { id: string }) => p.id),
    };
  });
  expect(result).toMatchObject({
    preview: 4,
    pending: 4,
    omitted: 0,
    before: 'BAD!',
    recovered: 4,
    countInNextZIP: 4,
    waiting: [],
  });
  await load(page);
  const copies = await page.evaluate(async (ids) => {
    const { db } = (window as any).m;
    return Promise.all(
      ids.map(async (id) => [
        await (await db.photos.get(id)).blob.text(),
        await (await db.kv.get('local:previous-original:' + id)).value.text(),
      ]),
    );
  }, result.ids);
  expect(copies).toEqual([
    ['GOOD', 'BAD!'],
    ['GOOD', 'BAD!'],
    ['GOOD', 'BAD!'],
    ['GOOD', 'BAD!'],
  ]);
});

test('an off-only backup can be confirmed and an older restore cannot undo decisions', async ({
  page,
  makeContext,
}) => {
  await load(page);
  const fixture = await page.evaluate(async () => {
    const m = (window as any).m;
    const tripId = await m.createTrip('custom');
    const id = await m.addPhoto(new Blob(['original']), { tripId, kind: 'receipt' });
    const old = await m.buildDataBackup();
    const off = {
      key: 'doc-link:' + id + ':expense:old',
      value: { docId: id, tripId, kind: 'expense', ref: 'old', off: true, at: 10 },
    };
    const conflict = {
      key: 'conflict:example',
      value: {
        table: 'trips',
        recordId: tripId,
        tripId,
        label: 'Plan',
        fields: { planText: { kept: '', other: 'Other plan' } },
        at: 11,
        keptDevice: 'Here',
        otherDevice: 'There',
      },
    };
    const tomb = { key: 'deleted-photo:' + id, value: 12 };
    return { old, off, conflict, tomb };
  });
  const receiver = await freshDevice(makeContext);
  await receiver.evaluate(async (old) => (window as any).m.importBackup(old), {
    ...fixture.old,
    photosMeta: [],
  });
  const json = (settings: unknown[]) =>
    Buffer.from(JSON.stringify({ ...fixture.old, photosMeta: [], settings }));
  await chooseBackup(receiver, json([fixture.off]), 'systema-data.json');
  await receiver.getByRole('button', { name: 'Restore these records' }).click();
  await expect(receiver.locator('#backup').getByRole('status')).toContainText('1 document link(s)');
  const result = await receiver.evaluate(async ({ old, conflict, tomb, off }) => {
    const m = (window as any).m;
    await m.importBackup({ ...old, photosMeta: [], settings: [conflict, tomb] });
    const { keepCurrent } = await import(/* @vite-ignore */ '/src/lib/conflicts.ts' as string);
    await keepCurrent({ ...conflict.value, key: conflict.key } as any);
    await m.importBackup({
      ...old,
      settings: [conflict, { ...off, value: { ...off.value, off: undefined, at: 1 } }],
    });
    return {
      waiting: Object.keys(await m.outstandingPhotos()),
      tomb: await m.db.kv.get(tomb.key),
      link: await m.db.kv.get(off.key),
      conflict: await m.db.kv.get(conflict.key),
    };
  }, fixture);
  expect(result).toMatchObject({ waiting: [], tomb: fixture.tomb, link: fixture.off });
  expect(result.conflict).toBeUndefined();
});

test('recovering deleted bytes from an older file leaves a newer unlink in place', async ({
  page,
}) => {
  await load(page);
  const result = await page.evaluate(async () => {
    const m = (window as any).m;
    const { linkDocument, unlinkDocument, tripDocLinks } = await import('/src/lib/attachments.ts');
    const tripId = await m.createTrip('custom');
    const id = await m.addPhoto(new Blob(['original']), { tripId, kind: 'receipt' });
    const booking = { kind: 'need', ref: 'flight:outbound' } as const;
    await linkDocument(id, booking);
    const old = await m.readBackupFile(await m.buildZipBackup());
    await unlinkDocument(id, booking);
    const [off] = await tripDocLinks(tripId);
    await m.deletePhoto(id);
    const result = await m.importBackup(old.backup, old.files);
    return {
      restored: result.photos,
      linked: result.links,
      bytes: await (await m.db.photos.get(id)).blob.text(),
      offKept: JSON.stringify(await tripDocLinks(tripId)) === JSON.stringify([off]),
    };
  });
  expect(result).toEqual({ restored: 1, linked: 0, bytes: 'original', offKept: true });
});
