import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { FakeNas, device, sync } from './nas-fake';

// Backup integrity against a fake receiver that misbehaves on purpose.
// Synthetic data only.

function app<T, A = undefined>(page: Page, fn: (m: any, arg: A) => Promise<T> | T, arg?: A) {
  return page.evaluate(
    ([src, a]) => new Function('m', 'a', `return (${src})(m, a)`)((window as any).m, a),
    [fn.toString(), arg] as const,
  ) as Promise<T>;
}

async function tripWithPhotos(
  page: Page,
  sizes: number[],
): Promise<{ trip: string; ids: string[] }> {
  return app(
    page,
    async (m, sizes: number[]) => {
      const trip = await m.createTrip('custom');
      await m.updateTrip(trip, { planText: 'Plan to keep' });
      const ids: string[] = [];
      for (const [i, n] of sizes.entries())
        ids.push(
          await m.addPhoto(new Blob([new Uint8Array(n).fill(i + 1)], { type: 'image/png' }), {
            tripId: trip,
            kind: 'cover',
          }),
        );
      return { trip, ids };
    },
    sizes,
  );
}

test('one photo too large for the receiver: the rest and the data still back up', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  nas.version = 1; // the original receiver: PHP drops the body, it says "empty body"
  nas.maxBody = 50_000;
  const phone = await device(makeContext, nas);
  const { ids } = await tripWithPhotos(phone, [1_000, 80_000, 2_000]);
  const outcome = await sync(phone);
  expect(outcome).toMatchObject({ ok: true, partial: true });
  expect(nas.photos.size).toBe(2);
  expect(nas.dataPosts).toBe(1);
  expect(nas.latest().trips[0].planText).toBe('Plan to keep');
  const failures = await app(phone, (m) => m.nasBackup.failures);
  expect(Object.keys(failures)).toEqual([ids[1]]);
  expect(failures[ids[1]].kind).toBe('too-large');
  expect(failures[ids[1]].error).toMatch(/post_max_size/);

  await phone.evaluate(() => (location.hash = '/settings'));
  const card = phone.locator('#backup');
  await expect(card).toContainText('Partly backed up');
  await expect(card).toContainText('1 photo from this device not uploaded');
  await expect(card).toContainText('post_max_size');
  await expect(card.getByRole('button', { name: 'Retry failed only' })).toBeVisible();
  await expect(card).not.toContainText('synthetic'); // the token never shows
  await expect(card).not.toContainText('Normal away from the NAS');
});

test('an unreachable NAS fails honestly, then a reconnect uploads everything', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await tripWithPhotos(phone, [10, 20, 30]);
  nas.unreachable = true;
  const down = await sync(phone);
  expect(down.ok).toBe(false);
  expect(down.message).toContain('Nothing on the NAS was replaced');
  expect(await app(phone, (m) => m.nasBackup.lastAttempt.kind)).toBe('unreachable');
  // No photo is blamed: the network was down, not the photos.
  expect(await app(phone, (m) => m.nasBackup.failures)).toEqual({});

  nas.unreachable = false;
  await app(phone, (m) => m.nasBackup.retryFailed());
  const up = await sync(phone);
  expect(up.ok).toBe(true);
  expect(nas.photos.size).toBe(3);
  expect(await app(phone, (m) => m.nasBackup.failures)).toEqual({});
});

test('an upload cut off mid-way resumes from the photo that failed', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { ids } = await tripWithPhotos(phone, [10, 20, 30, 40]);
  nas.failPhotos.set(ids[2], 502); // the connection drops on this one
  const first = await sync(phone);
  expect(first.partial).toBe(true);
  expect(nas.photos.size).toBe(3);
  const before = nas.photoPosts;
  nas.failPhotos.clear();
  await app(phone, (m) => m.nasBackup.retryFailed());
  expect(nas.photoPosts - before).toBe(1); // only the one that failed is sent again
  expect(nas.photos.size).toBe(4);
});

test('a damaged copy already on the NAS is replaced and verified', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { ids } = await tripWithPhotos(phone, [500]);
  nas.photos.set(ids[0], Buffer.from('truncated')); // e.g. an earlier half-written file
  expect((await sync(phone)).ok).toBe(true);
  expect(nas.photos.get(ids[0])!.length).toBe(500);
  await app(phone, (m) => m.nasBackup.refreshCounts());
  expect(await app(phone, (m) => [m.nasBackup.photosBacked, m.nasBackup.photosTotal])).toEqual([
    1, 1,
  ]);
});

test('a check names photos missing from the NAS, and queues the ones this device has', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { ids } = await tripWithPhotos(phone, [10, 20]);
  await sync(phone);
  const mac = await device(makeContext, nas);
  await sync(mac);
  nas.photos.delete(ids[1]);

  const onMac = await app(mac, (m) => m.nasBackup.check());
  expect(onMac.ok).toBe(false);
  expect(onMac.message).toContain('1 photo listed but not on the NAS yet');
  // The Mac downloaded it before it vanished, so the Mac re-uploads it.
  expect(onMac.message).toContain('will upload again on the next sync');
  await sync(mac);

  expect(nas.photos.has(ids[1])).toBe(true);

  // A third device that never had it: reported by id, never skipped silently.
  nas.photos.delete(ids[1]);
  await app(phone, (m, id) => m.db.photos.delete(id), ids[1]); // gone locally too
  const fresh = await device(makeContext, nas);
  const restored = await sync(fresh);
  expect(restored.message).toContain('1 photo not on the NAS yet');
  const missing = await app(fresh, (m) => m.nasBackup.missing.items.map((x: any) => x.id));
  expect(missing).toEqual([ids[1]]);
});

test('Test connection tells a wrong token, a size limit, CORS and no connection apart', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await tripWithPhotos(phone, [200_000]);
  const test = () => app(phone, (m) => m.nasBackup.testConnection());

  expect((await test()).ok).toBe(true);

  const wrongToken = await app(
    phone,
    (m) => (m.settingsStore.current.nasToken = crypto.randomUUID()),
  );
  const bad = await test();
  expect(bad.checks.find((c: any) => c.label === 'Token')).toMatchObject({ ok: false });
  expect(JSON.stringify(bad)).not.toContain(wrongToken);
  await app(phone, (m) => (m.settingsStore.current.nasToken = 'synthetic'));

  nas.version = 1;
  nas.maxBody = 100_000;
  const size = (await test()).checks.find((c: any) => c.label.startsWith('An upload'));
  expect(size.ok).toBe(false);
  expect(size.detail).toMatch(/post_max_size/);

  nas.unreachable = true;
  const off = (await test()).checks.find((c: any) => c.label === 'Receiver');
  expect(off.ok).toBe(false);
  expect(off.detail).toMatch(/No connection|blocked the reply/);
});

test('an upload cut off mid-way while smaller ones get through is named as a size limit', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  nas.cutOffAbove = 50_000;
  const phone = await device(makeContext, nas);
  const { ids } = await tripWithPhotos(phone, [80_000, 1_000, 2_000]);
  const outcome = await sync(phone);
  expect(outcome).toMatchObject({ ok: true, partial: true });
  expect(nas.photos.size).toBe(2);
  const failures = await app(phone, (m) => m.nasBackup.failures);
  expect(Object.keys(failures)).toEqual([ids[0]]);
  expect(failures[ids[0]].kind).toBe('too-large');
  expect(failures[ids[0]].error).toContain('cut off while sending it');

  // Test connection's real-size probe shows the same limit.
  const probe = (await app(phone, (m) => m.nasBackup.testConnection())).checks.at(-1);
  expect(probe.ok).toBe(false);
  expect(probe.detail).toMatch(/size limit/);
});

test('a damaged copy on this device never overwrites a good copy on the NAS', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { ids } = await tripWithPhotos(phone, [500, 600, 700]);
  // The third original predates recorded sizes and digests on both devices.
  await app(
    phone,
    (m, id) => m.db.photos.update(id, { sha256: undefined, bytes: undefined }),
    ids[2],
  );
  expect(await sync(phone)).toMatchObject({ ok: true });
  const good = [Buffer.alloc(500, 1), Buffer.alloc(600, 2), Buffer.alloc(700, 3)];
  expect(ids.map((id) => nas.photos.get(id))).toEqual(good);
  const posts = nas.photoPosts;

  // The second loses its local identity, but the NAS still knows its digest.
  await app(
    phone,
    async (m, ids: string[]) => {
      await m.db.photos.update(ids[0], { blob: new Blob(['damaged'], { type: 'image/png' }) });
      await m.db.photos.update(ids[1], {
        blob: new Blob([new Uint8Array(600)]),
        sha256: undefined,
        bytes: undefined,
      });
      await m.db.photos.update(ids[2], { blob: new Blob(['damaged too']) });
      await m.db.kv.put({
        key: 'local:nasPhotoState',
        value: Object.fromEntries(ids.map((id) => [id, 'redo'])),
      });
    },
    ids,
  );
  nas.serve.set(ids[1], Buffer.alloc(600, 9));
  const first = await sync(phone);
  expect(first.message).toContain('not the original saved');
  expect(first.message).toContain('1 photo downloaded'); // matching metadata, damaged held file
  const checked = await app(phone, (m) => m.nasBackup.check());
  expect(checked.message).toContain('not the original that was saved');
  expect(checked.message).not.toContain('will upload again');
  nas.serve.clear();
  const outcome = await sync(phone);
  expect(outcome.partial).toBe(true);
  expect(ids.map((id) => nas.photos.get(id))).toEqual(good);
  expect(nas.photoPosts - posts).toBe(1); // only the original without a recorded identity was sent
  const failures = await app(phone, (m) => m.nasBackup.failures);
  expect(failures[ids[0]]).toBeUndefined(); // recovered instead of being sent
  expect(failures[ids[1]]).toBeUndefined();
  expect(outcome.message).toContain('1 photo downloaded');
  expect(
    await app(
      phone,
      async (m, id) => [...new Uint8Array(await (await m.db.photos.get(id)).blob.arrayBuffer())],
      ids[0],
    ),
  ).toEqual([...good[0]]);
  const recovered = await app(
    phone,
    async (m, id) => ({
      active: [...new Uint8Array(await (await m.db.photos.get(id)).blob.arrayBuffer())],
      previous: [
        ...new Uint8Array(
          await (await m.db.kv.get('local:previous-original:' + id)).value.arrayBuffer(),
        ),
      ],
    }),
    ids[1],
  );
  expect(Buffer.from(recovered.active)).toEqual(good[1]);
  expect(Buffer.from(recovered.previous)).toEqual(Buffer.alloc(600));
  expect(failures[ids[2]]).toMatchObject({ kind: 'verify' });
  expect(failures[ids[2]].error).toContain('the NAS copy is left as it is');
});

test('oversized photos at the front of the queue never hold back the data', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  nas.cutOffAbove = 50_000;
  const phone = await device(makeContext, nas);
  const { ids } = await tripWithPhotos(phone, [80_000, 90_000, 1_000]);
  const outcome = await sync(phone);
  expect(outcome).toMatchObject({ ok: true, partial: true });
  expect(nas.dataPosts).toBe(1);
  expect(nas.latest().trips[0].planText).toBe('Plan to keep');
  expect([...nas.photos.keys()]).toEqual([ids[2]]);
  const failures = await app(phone, (m) => m.nasBackup.failures);
  expect(Object.keys(failures).sort()).toEqual([ids[0], ids[1]].sort());
  expect(failures[ids[0]].kind).toBe('too-large');
});

test('a saved address that is not the receiver is found and corrected by Test connection', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await tripWithPhotos(phone, [10]);
  // The receiver copy in a private folder, typed as the address.
  await app(phone, (m) => {
    m.settingsStore.current.nasUrl = 'https://nas.test/systema-backups/receiver/systema-backup.php';
  });
  const before = await sync(phone);
  expect(before.ok).toBe(false);
  expect(nas.dataPosts).toBe(0);

  const t = await app(phone, (m) => m.nasBackup.testConnection());
  expect(t.ok).toBe(true);
  expect(t.checks[0].detail).toBe('nas.test/systema-backup.php');
  expect(t.checks[1].detail).toContain(
    "The saved address (nas.test/systema-backups/receiver/systema-backup.php) isn't the receiver; switched to this one.",
  );
  expect(await app(phone, (m) => m.settingsStore.current.nasUrl)).toBe(
    'https://nas.test/systema-backup.php',
  );
  expect(await sync(phone)).toMatchObject({ ok: true });
  expect(nas.dataPosts).toBe(1);
  expect((await app(phone, (m) => m.nasBackup.check())).ok).toBe(true);
});

test('a bare host works as the receiver address; a wrong token is never switched to', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await tripWithPhotos(phone, [10]);
  await app(phone, (m) => {
    m.settingsStore.current.nasUrl = 'https://nas.test/';
  });
  expect(await sync(phone)).toMatchObject({ ok: true });

  await app(phone, (m) => {
    m.settingsStore.current = { nasUrl: 'https://nas.test/elsewhere.php', nasToken: 'not-it' };
  });
  const t = await app(phone, (m) => m.nasBackup.testConnection());
  expect(t.ok).toBe(false);
  expect(t.checks[1]).toMatchObject({ label: 'Receiver', ok: false });
  expect(t.checks[1].detail).toContain('systema-backup.php');
  expect(await app(phone, (m) => m.settingsStore.current.nasUrl)).toBe(
    'https://nas.test/elsewhere.php',
  );
});

test('an unanswered photo check and an empty NAS file have distinct recovery states', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const {
    ids: [id],
  } = await tripWithPhotos(phone, [20]);
  await app(phone, (m, id) => m.db.photos.update(id, { sha256: undefined, bytes: undefined }), id);
  expect((await sync(phone)).ok).toBe(true);
  const fresh = await device(makeContext, nas);
  nas.version = 1;
  const pattern = '**/*id=' + id + '*';
  await fresh.route(pattern, (route) =>
    route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: 'Later' }),
  );
  const checked = await app(fresh, (m) => m.nasBackup.check());
  expect(checked.ok).toBe(false);
  expect(checked.message).toContain('could not be checked');
  expect(checked.message).not.toContain('not on the NAS');
  await fresh.evaluate(() => (location.hash = '/settings'));
  await fresh.getByText('1 photo listed but not here yet').click();
  await expect(fresh.getByText('The NAS could not confirm this file')).toBeVisible();
  await expect(fresh.getByRole('button', { name: /Stop looking/ })).toHaveCount(0);
  await fresh.unroute(pattern);
  nas.version = 4;
  nas.photos.set(id, Buffer.alloc(0));
  const empty = await app(fresh, (m) => m.nasBackup.check());
  expect(empty.ok).toBe(false);
  expect(empty.message).toContain('not the original that was saved');
  await expect(fresh.getByText("not the original's bytes")).toBeVisible();
});
