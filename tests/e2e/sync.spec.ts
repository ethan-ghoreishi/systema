import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { FakeNas, device, sync } from './nas-fake';

// Two "devices" (separate browser contexts, separate IndexedDB) syncing
// through one fake NAS. Synthetic data only.

/** Evaluate against the app modules exposed by `device()` as window.m. */
function app<T, A = undefined>(page: Page, fn: (m: any, arg: A) => Promise<T> | T, arg?: A) {
  return page.evaluate(
    ([src, a]) => new Function('m', 'a', `return (${src})(m, a)`)((window as any).m, a),
    [fn.toString(), arg] as const,
  ) as Promise<T>;
}

async function seedTrip(page: Page): Promise<{ trip: string; stop: string }> {
  return app(page, async (m) => {
    const trip = await m.createTrip('custom');
    await m.updateTrip(trip, { planText: 'Original plan' });
    const stop = await m.addStop(trip, 'Belvedere');
    return { trip, stop };
  });
}

const state = (page: Page) =>
  app(page, async (m) => ({
    trips: await m.db.trips.toArray(),
    stops: await m.db.stops.toArray(),
    photos: (await m.db.photos.toArray()).map((p: any) => p.id).sort(),
    conflicts: (await m.db.kv.where('key').startsWith('conflict:').toArray()).map(
      (r: any) => r.value,
    ),
  }));

test('a fresh install restores everything, photos included', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip, stop } = await seedTrip(phone);
  await app(phone, (m, a: any) => m.addPhoto(new Blob(['pic'], { type: 'image/png' }), a), {
    tripId: trip,
    stopId: stop,
    kind: 'stop',
  });
  const first = await sync(phone);
  expect(first.message).toMatch(/^Synced/);

  const fresh = await device(makeContext, nas);
  const outcome = await sync(fresh);
  expect(outcome.message).toContain('photo downloaded');
  const s = await state(fresh);
  expect(s.trips.map((t: any) => t.planText)).toEqual(['Original plan']);
  expect(s.stops.map((x: any) => x.name)).toEqual(['Belvedere']);
  expect(s.photos).toHaveLength(1);
  expect(s.conflicts).toEqual([]);
  // The fresh device had nothing new: it must not push a snapshot of its own.
  expect(nas.dataPosts).toBe(1);
});

test('an empty device never replaces a good NAS copy', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await seedTrip(phone);
  await sync(phone);
  const empty = await device(makeContext, nas);
  await sync(empty);
  await sync(empty);
  expect(nas.latest().trips).toHaveLength(1);
});

test('edits to different fields on two devices combine without conflict', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { stop } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);

  await app(phone, (m, id) => m.updateStop(id, { visited: true }), stop);
  await app(mac, (m, id) => m.updateStop(id, { notes: 'Notes written on the Mac' }), stop);
  await sync(mac);
  await sync(phone);
  await sync(mac);

  for (const page of [phone, mac]) {
    const s = await state(page);
    expect(s.stops[0]).toMatchObject({ visited: true, notes: 'Notes written on the Mac' });
    expect(s.conflicts).toEqual([]);
  }
});

test('the same field edited on two devices keeps the newer and records the other', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);

  await app(mac, (m, id) => m.updateTrip(id, { planText: 'Mac plan' }), trip);
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Phone plan' }), trip); // newer
  await sync(mac);
  expect((await sync(phone)).message).toContain('1 edit made on two devices');
  await sync(mac);

  for (const page of [phone, mac]) {
    const s = await state(page);
    expect(s.trips[0].planText).toBe('Phone plan');
    expect(s.conflicts).toHaveLength(1);
    expect(s.conflicts[0].fields.planText).toEqual({ kept: 'Phone plan', other: 'Mac plan' });
  }
});

test('a record deleted on one device but edited on the other comes back', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { stop } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);

  await app(mac, (m, id) => m.deleteStop(id), stop);
  await app(phone, (m, id) => m.updateStop(id, { notes: 'Kept by the edit' }), stop);
  await sync(mac);
  await sync(phone);
  await sync(mac);
  for (const page of [phone, mac])
    expect((await state(page)).stops.map((s: any) => s.notes)).toEqual(['Kept by the edit']);
});

test('a deletion reaches the other device when it made no edit there', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { stop } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);
  await app(mac, (m, id) => m.deleteStop(id), stop);
  await sync(mac);
  await sync(phone);
  expect((await state(phone)).stops).toEqual([]);
});

test('two devices pushing in the same second lose nothing', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  await seedTrip(phone);
  await sync(phone);
  await sync(mac);

  const tripId = (await state(phone)).trips[0].id;
  await app(phone, (m, id) => m.addStop(id, 'Added on phone'), tripId);
  await app(mac, (m, id) => m.addStop(id, 'Added on Mac'), tripId);
  nas.advance = false; // both snapshots land in the same second: the second overwrites
  await Promise.all([sync(phone), sync(mac)]);
  nas.advance = true;
  for (let i = 0; i < 2; i += 1) {
    await sync(phone);
    await sync(mac);
  }
  for (const page of [phone, mac]) {
    const names = (await state(page)).stops.map((s: any) => s.name);
    expect(names).toEqual(expect.arrayContaining(['Belvedere', 'Added on phone', 'Added on Mac']));
  }
});

test('idle syncs write nothing and push nothing', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  await seedTrip(phone);
  await sync(phone);
  await sync(mac);
  await sync(phone);
  const posts = nas.dataPosts + nas.photoPosts;
  const writes = await app(phone, (m) => {
    (window as any).writes = 0;
    for (const t of [m.db.trips, m.db.cities, m.db.stops, m.db.expenses, m.db.photos])
      for (const e of ['creating', 'updating', 'deleting'])
        t.hook(e, () => {
          (window as any).writes += 1;
        });
    return 0;
  });
  for (let i = 0; i < 10; i += 1) {
    expect((await sync(phone)).message).toBe('Up to date.');
    expect((await sync(mac)).message).toBe('Up to date.');
  }
  expect(nas.dataPosts + nas.photoPosts).toBe(posts);
  expect(writes + (await phone.evaluate(() => (window as any).writes))).toBe(0);
});

test('a malformed or unreadable NAS copy changes and pushes nothing', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  await seedTrip(phone);
  for (const bad of [
    { status: 200, body: '{"app":"systema","version":1,"trips":"oops"}' },
    { status: 200, body: '{"truncated": ' },
    { status: 500, body: '{}' },
  ]) {
    nas.latestOverride = bad;
    const outcome = await sync(phone);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toContain('Nothing on the NAS was replaced');
  }
  expect(nas.dataPosts).toBe(0);
  expect((await state(phone)).trips).toHaveLength(1);
});

test('a photo upload failing midway still backs up the data, reports it, then resumes', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await app(
    phone,
    async (m, id) => {
      for (let i = 0; i < 5; i += 1)
        await m.addPhoto(new Blob([`pic ${i}`], { type: 'image/png' }), {
          tripId: id,
          kind: 'cover',
        });
    },
    trip,
  );
  nas.failPhotoPostsAfter = 2;
  const partial = await sync(phone);
  // The data doesn't wait on the photos: the snapshot goes, the gap is named.
  expect(partial).toMatchObject({ ok: true, partial: true });
  expect(partial.message).toContain('3 photos from this device not on the NAS yet');
  expect(nas.dataPosts).toBe(1);
  const failures = await app(phone, (m) => m.nasBackup.failures);
  expect(Object.keys(failures)).toHaveLength(3);
  expect(Object.values(failures)[0]).toMatchObject({ kind: 'server', attempts: 1 });

  // They wait out their backoff on ordinary syncs…
  nas.failPhotoPostsAfter = Infinity;
  await sync(phone);
  expect(nas.photos.size).toBe(2);
  // …and "Retry failed only" sends them now.
  const retry = await app(phone, (m) => m.nasBackup.retryFailed());
  expect(retry.message).toBe('3 photos uploaded. Every photo on this device is on the NAS.');
  expect(nas.photos.size).toBe(5);
  expect((await sync(phone)).partial).toBeUndefined();
  expect(nas.latest().photosMeta).toHaveLength(5);
});

test('150 photos sync to a second device', async ({ makeContext }) => {
  test.setTimeout(120_000);
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await app(
    phone,
    async (m, id) => {
      for (let i = 0; i < 150; i += 1)
        await m.addPhoto(new Blob([`photo ${i}`], { type: 'image/png' }), {
          tripId: id,
          kind: 'cover',
        });
    },
    trip,
  );
  const sent = await sync(phone);
  expect(sent.ok, sent.message).toBe(true);
  const mac = await device(makeContext, nas);
  expect((await sync(mac)).message).toContain('150 photos downloaded');
  expect((await state(mac)).photos).toHaveLength(150);
  const bytes = await app(mac, async (m) =>
    (await Promise.all((await m.db.photos.toArray()).map((p: any) => p.blob.text()))).sort(),
  );
  expect(bytes).toEqual(Array.from({ length: 150 }, (_, i) => `photo ${i}`).sort());
});

test('a deleted photo stays deleted on the other device', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const photo = await app(
    phone,
    (m, id) => m.addPhoto(new Blob(['pic'], { type: 'image/png' }), { tripId: id, kind: 'cover' }),
    trip,
  );
  await sync(phone);
  await sync(mac);
  expect((await state(mac)).photos).toEqual([photo]);
  await app(mac, (m, id) => m.deletePhoto(id), photo);
  await sync(mac);
  await sync(phone);
  await sync(mac);
  for (const page of [phone, mac]) expect((await state(page)).photos).toEqual([]);
});

test('a failure while applying a merge leaves the device and the NAS untouched', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await app(phone, (m, id) => m.addStop(id, 'Second stop'), trip);
  await sync(phone);
  const posts = nas.dataPosts;
  await app(mac, (m) => {
    m.db.stops.hook('creating', (_k: unknown, obj: any) => {
      if (obj.name === 'Second stop') throw new Error('Synthetic storage failure');
    });
  });
  expect((await sync(mac)).ok).toBe(false);
  const s = await state(mac);
  expect(s.trips).toEqual([]); // all or nothing
  expect(s.stops).toEqual([]);
  expect(nas.dataPosts).toBe(posts);
});

test('first sync after updating adopts its own last push as the base (no false conflicts)', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  // Simulate the old add-only version: a lineage-less snapshot it pushed itself.
  const legacy = await app(phone, async (m) => {
    const snap = await m.buildDataBackup();
    await m.db.kv.put({ key: 'nasLastDataAt', value: Date.parse(snap.exportedAt) + 2000 });
    return snap;
  });
  nas.files.set('systema-data-20261001-080000.json', JSON.stringify(legacy));
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Edited after the old push' }), trip);
  expect((await sync(phone)).message).not.toContain('two devices');
  expect(nas.latest().trips[0].planText).toBe('Edited after the old push');
  expect((await state(phone)).conflicts).toEqual([]);
});

test('first sync against an unrelated old snapshot unions and records real differences', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const legacy = await app(phone, (m) => m.buildDataBackup());
  legacy.trips[0].planText = 'Older plan from another device';
  legacy.trips[0].updatedAt = 1;
  nas.files.set('systema-data-20261001-080000.json', JSON.stringify(legacy));
  await app(phone, (m, id) => m.addStop(id, 'Only on this device'), trip);
  await sync(phone);
  const s = await state(phone);
  expect(s.trips[0].planText).toBe('Original plan'); // newer kept
  expect(s.conflicts[0].fields.planText.other).toBe('Older plan from another device');
  expect(s.stops).toHaveLength(2);
});

test('a conflict is reviewed in Settings and the chosen version syncs back', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);
  await app(mac, (m, id) => m.updateTrip(id, { planText: 'Mac plan' }), trip);
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Phone plan' }), trip);
  await sync(mac);
  await sync(phone);
  await sync(mac);

  await expect(mac.getByText('1 edit made on two devices — review')).toBeVisible();
  await mac.getByText('1 edit made on two devices — review').click();
  await mac
    .getByText(/version$/, { exact: false })
    .first()
    .click(); // expand the other version
  await expect(mac.getByText('Mac plan', { exact: true })).toBeVisible();
  await mac.getByRole('button', { name: /^Use .* version$/ }).click();
  await expect(mac.getByText('Edits made on two devices')).toBeHidden();

  await sync(mac);
  await sync(phone);
  for (const page of [phone, mac]) {
    const s = await state(page);
    expect(s.trips[0].planText).toBe('Mac plan');
    expect(s.conflicts).toEqual([]);
  }
});

test('checking the NAS copy reports accurately and changes nothing', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await app(
    phone,
    (m, id) => m.addPhoto(new Blob(['pic'], { type: 'image/png' }), { tripId: id, kind: 'cover' }),
    trip,
  );
  await sync(phone);
  const check = () => phone.evaluate(() => (window as any).m.nasBackup.check());
  expect((await check()).message).toContain(
    '1 trip, 0 expenses, 1 photo. Every photo it lists is on the NAS. The data snapshots match.',
  );

  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Not synced yet' }), trip);
  nas.photos.clear(); // the NAS lost its photo file
  const before = { posts: nas.dataPosts, files: nas.files.size };
  const r = await check();
  expect(r.ok).toBe(false);
  expect(r.message).toContain('1 photo listed but not on the NAS yet');
  expect(r.message).toContain('1 photo of those is on this device and will upload again');
  expect(r.message).toContain('A sync would bring 0 changes here and send 1 change.');
  expect({ posts: nas.dataPosts, files: nas.files.size }).toEqual(before);
  expect((await state(phone)).trips[0].planText).toBe('Not synced yet');
});

test('held verification and recovery agree even when the recorded hashes already match', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const id = await app(
    phone,
    (m, tripId) =>
      m.addPhoto(new Blob(['GOOD']), {
        tripId,
        kind: 'cover',
      }),
    trip,
  );
  nas.failPhotos.set(id, 413);
  expect((await sync(phone)).message).toContain('1 photo from this device not on the NAS yet');
  nas.failPhotos.clear();
  nas.photos.set(id, Buffer.from('GOOD'));

  const damage = (bytes: string) =>
    app(
      phone,
      async (m, { id, bytes }) => {
        const p = await m.db.photos.get(id);
        await m.db.photos.put({ ...p, blob: new Blob([bytes]) });
      },
      { id, bytes },
    );
  await damage('BAD!');
  const check = await app(phone, (m) => m.nasBackup.check());
  expect(check.ok).toBe(false);
  expect(check.message).toContain('1 held original could not be verified');
  const retry = await app(phone, (m) => m.nasBackup.retryFailed());
  expect(retry.message).toBe('No failed photos to retry.');
  await phone.evaluate(() => (location.hash = '/settings'));
  await expect(phone.getByText('1 held original awaiting recovery', { exact: true })).toBeVisible();
  expect((await sync(phone)).message).toContain('1 photo downloaded');

  // An automatic idle sync leaves the library alone. Explicit sync verifies again.
  await damage('NOPE');
  expect((await app(phone, (m) => m.nasBackup.sync(false))).message).toBe('Data up to date.');
  expect((await sync(phone)).message).toContain('1 photo downloaded');
  const saved = await app(
    phone,
    async (m, id) => {
      const copies = await m.db.kv
        .where('key')
        .startsWith('local:previous-original:' + id)
        .toArray();
      return {
        original: await (await m.db.photos.get(id)).blob.text(),
        previous: await Promise.all(copies.map((copy: { value: Blob }) => copy.value.text())),
        failures: await m.db.kv.get('local:nasFailures'),
      };
    },
    id,
  );
  expect(saved.original).toBe('GOOD');
  expect(saved.previous).toEqual(['BAD!', 'NOPE']);
  expect(saved.failures?.value).toEqual({});

  nas.metaDown = true;
  const remoteOnly = await app(phone, (m) => m.nasBackup.check());
  expect(remoteOnly.ok).toBe(false);
  expect(remoteOnly.message).toContain('1 photo could not be checked');
  expect(remoteOnly.message).not.toContain('held original');
  await expect(phone.getByText('1 NAS file to check', { exact: true })).toBeVisible();
  await expect(phone.getByText('1 held original awaiting recovery', { exact: true })).toHaveCount(
    0,
  );
});

test('a deleted trip comes back, photos included, from an older NAS snapshot file', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await app(
    phone,
    (m, id) => m.addPhoto(new Blob(['pic'], { type: 'image/png' }), { tripId: id, kind: 'cover' }),
    trip,
  );
  await sync(phone);
  const older = nas.files.get([...nas.files.keys()].sort().at(-1)!)!; // as picked from the share
  await app(phone, (m, id) => m.deleteTrip(id), trip);
  await sync(phone);
  expect(nas.latest().trips).toEqual([]);

  await phone.evaluate(() => (location.hash = '/settings'));
  await phone.locator('input[type="file"][accept*=".zip"]').setInputFiles({
    name: 'systema-data-older.json',
    mimeType: 'application/json',
    buffer: Buffer.from(older),
  });
  await phone.getByRole('button', { name: 'Restore these records' }).click();
  await expect(phone.getByRole('status')).toContainText('1 photo(s) fetched from the NAS');
  await sync(phone);
  const s = await state(phone);
  expect(s.trips.map((t: any) => t.id)).toEqual([trip]);
  expect(s.photos).toHaveLength(1); // the tombstone was cleared, so sync kept it
  expect(nas.latest().photosMeta).toHaveLength(1);
});

test('a photo file lost from the NAS causes no push ping-pong between devices', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await app(
    phone,
    (m, id) => m.addPhoto(new Blob(['pic'], { type: 'image/png' }), { tripId: id, kind: 'cover' }),
    trip,
  );
  await sync(phone);
  nas.photos.clear(); // e.g. removed by hand on the NAS
  await sync(mac);
  await sync(phone);
  const posts = nas.dataPosts;
  for (let i = 0; i < 5; i += 1) {
    await sync(mac);
    await sync(phone);
  }
  expect(nas.dataPosts).toBe(posts);
  expect((await state(phone)).photos).toHaveLength(1); // still on the device that took it
});

// The number Settings shows next to "Changes not on the NAS yet". It was both
// wrong (it counted NAS photos this device can't hold) and stale (it was only
// recomputed by a sync started from this page, never by an automatic one).
test('Settings shows nothing left to send after a sync it did not start', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const mac = await device(makeContext, nas);
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(mac);
  await app(
    mac,
    (m, id) => m.addPhoto(new Blob(['pic'], { type: 'image/png' }), { tripId: id, kind: 'cover' }),
    trip,
  );
  await sync(mac);
  nas.photos.clear(); // the photo file is gone, so the phone can never hold it

  await phone.evaluate(() => (location.hash = '/settings'));
  const unsynced = phone
    .locator('.status-row', { has: phone.getByText('Changes not on the NAS yet') })
    .locator('.status-val');
  await sync(phone); // as the automatic sync does: nothing on the page started it
  await expect(unsynced).toHaveText('0');
});

// Two devices that push from the same snapshot make siblings: neither push
// descends from the other. A device's own newest base then holds its own
// edits, and reading "unchanged here since my base" as "the other device
// changed it" silently reverted the edit it had just pushed.
test('an edit pushed by one device survives a sibling push by the other', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  // An un-updated receiver can't refuse the second push, so the two snapshots
  // really do fork and the merge has to reconcile them from a shared base.
  nas.version = 2;
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip, stop } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);
  const shared = JSON.stringify(nas.latest());

  // The phone edits an existing record and pushes.
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Phone plan' }), trip);
  await sync(phone);

  // The Mac never sees that push: it edits the same records from the snapshot
  // both devices agreed on, and pushes a sibling.
  nas.latestOverride = { status: 200, body: shared };
  await app(
    mac,
    async (m, ids) => {
      await m.updateTrip(ids.trip, { nameManual: 'Mac name' });
      await m.updateStop(ids.stop, { notes: 'Mac notes' });
    },
    { trip, stop },
  );
  await sync(mac);
  nas.latestOverride = null;

  for (let i = 0; i < 2; i += 1) {
    await sync(phone);
    await sync(mac);
  }
  for (const page of [phone, mac]) {
    const s = await state(page);
    expect(s.trips[0].planText).toBe('Phone plan'); // not reverted
    expect(s.trips[0].nameManual).toBe('Mac name');
    expect(s.stops[0].notes).toBe('Mac notes');
    expect(s.conflicts).toEqual([]); // the shared ancestor merges both cleanly
  }
  expect(nas.latest().trips[0]).toMatchObject({
    planText: 'Phone plan',
    nameManual: 'Mac name',
  });
});

test('a fork too deep to reconcile is reported, never applied silently', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  nas.version = 2; // the version 3 receiver refuses the push that forks
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);
  const shared = JSON.stringify(nas.latest());

  // Enough pushes that the snapshot both devices agreed on is no longer among
  // the bases the phone keeps.
  for (let i = 0; i < 5; i += 1) {
    await app(phone, (m, a) => m.updateTrip(a.trip, { planText: `Phone plan ${a.i}` }), {
      trip,
      i,
    });
    await sync(phone);
  }

  nas.latestOverride = { status: 200, body: shared };
  await app(mac, (m, id) => m.updateTrip(id, { planText: 'Mac plan' }), trip);
  await sync(mac);
  nas.latestOverride = null;

  await sync(phone);
  const s = await state(phone);
  // Whichever value is in place, the other is on the review list.
  expect(s.conflicts).toHaveLength(1);
  expect(Object.keys(s.conflicts[0].fields)).toEqual(['planText']);
  expect(
    [s.conflicts[0].fields.planText.kept, s.conflicts[0].fields.planText.other].sort(),
  ).toEqual(['Mac plan', 'Phone plan 4']);
});

test('the token travels in a header, and falls back for an older receiver', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const urls: string[] = [];
  phone.on('request', (r) => urls.push(r.url()));
  await seedTrip(phone);
  expect(await sync(phone)).toMatchObject({ ok: true });
  expect(urls.some((u) => u.includes('systema-backup.php'))).toBe(true);
  expect(urls.filter((u) => u.includes('token='))).toEqual([]);
  expect(nas.tokenInUrl).toBe(0);
  expect(nas.dataPosts).toBe(1);

  // A NAS still running the previous receiver only reads ?token=: the app
  // notices once and keeps syncing.
  const old = new FakeNas();
  old.version = 2;
  const mac = await device(makeContext, old);
  await seedTrip(mac);
  expect(await sync(mac)).toMatchObject({ ok: true });
  expect(old.dataPosts).toBe(1);
  expect(old.tokenInUrl).toBeGreaterThan(0);
  // Remembered, so later syncs don't try the header again.
  const before = old.tokenInUrl;
  await app(mac, (m) => m.db.trips.toCollection().modify({ planText: 'Later' }));
  expect(await sync(mac)).toMatchObject({ ok: true });
  expect(old.dataPosts).toBe(2);
  expect(old.tokenInUrl).toBeGreaterThan(before);
});

// The receiver keeps the newest snapshot from ever being one that is missing
// another device's work: a push whose parent has been superseded is refused,
// and the device merges what landed and pushes that instead.
test('the receiver refuses a push that would hide another device’s', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);
  const shared = JSON.stringify(nas.latest());

  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Phone plan' }), trip);
  await sync(phone);

  // The Mac is still looking at the snapshot both agreed on.
  nas.latestOverride = { status: 200, body: shared };
  await app(mac, (m, id) => m.updateTrip(id, { nameManual: 'Mac name' }), trip);
  const before = await app(mac, async (m) => [
    (await m.db.kv.get('local:lastSyncAt'))?.value,
    (await m.db.kv.get('nasLastDataAt'))?.value,
  ]);
  // Refused twice running is not a sync: nothing says it was, and nothing the
  // device knows about when it last synced moves.
  const refused = await sync(mac);
  expect(refused.ok).toBe(false);
  expect(refused.message).toContain('Not finished. Another device saved to the NAS');
  expect(nas.staleRefusals).toBe(2);
  expect(
    await app(mac, async (m) => [
      (await m.db.kv.get('local:lastSyncAt'))?.value,
      (await m.db.kv.get('nasLastDataAt'))?.value,
    ]),
  ).toEqual(before);
  await mac.evaluate(() => (location.hash = '/settings'));
  await expect(mac.locator('.backup-state')).toContainText('Not finished');
  await expect(mac.locator('.backup-state')).toHaveClass(/backup-state--warn/);
  await expect(
    mac.locator('.status-row', { hasText: 'Changes not on the NAS yet' }).locator('.status-val'),
  ).toHaveText('1');
  // Nothing was written, so the newest snapshot still has the phone's edit.
  expect(nas.latest().trips[0].planText).toBe('Phone plan');

  nas.latestOverride = null;
  await sync(mac);
  await sync(phone);
  expect(nas.latest().trips[0]).toMatchObject({
    planText: 'Phone plan',
    nameManual: 'Mac name',
  });
  for (const page of [phone, mac]) {
    const s = await state(page);
    expect(s.trips[0]).toMatchObject({ planText: 'Phone plan', nameManual: 'Mac name' });
    expect(s.conflicts).toEqual([]);
  }
});

// A device away for longer than the snapshot history can remember must not
// bring back what was deleted while it was away.
test('a device back after a long absence does not resurrect deleted records', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip, stop } = await seedTrip(phone);
  await sync(phone);
  await sync(mac);

  // The phone goes away. The Mac deletes the stop and keeps working, long
  // enough that the phone's last snapshot is no longer in any history list.
  await app(mac, (m, id) => m.deleteStop(id), stop);
  for (let i = 0; i < 6; i += 1) {
    await app(mac, (m, a) => m.updateTrip(a.trip, { planText: `Mac plan ${a.i}` }), { trip, i });
    await sync(mac);
  }
  await app(mac, async (m) => {
    // Nothing in the newest snapshot's history names what the phone last saw.
    const base = (await m.db.kv.get('local:syncBase')).value;
    base.sync.history = [];
    await m.db.kv.put({ key: 'local:syncBase', value: base });
  });
  const latest = nas.latest();
  latest.sync.history = [];
  nas.files.set([...nas.files.keys()].sort().at(-1)!, JSON.stringify(latest));

  await sync(phone);
  expect((await state(phone)).stops).toEqual([]);
  await sync(mac);
  expect((await state(mac)).stops).toEqual([]);
  expect(nas.latest().stops).toEqual([]);
});

// ---- Honest outcomes ----

test('research on its own is enough for a first sync, and an idle one sends nothing', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  expect(await sync(phone)).toEqual({ ok: true, message: 'Up to date.' });
  expect(nas.dataPosts).toBe(0); // nothing at all to send
  await app(phone, (m) =>
    m.db.opportunities.put({
      id: 'idea-00001',
      city: 'Faro',
      research: 'Bus 16 into town',
      options: [],
      createdAt: 1,
    }),
  );
  expect((await sync(phone)).message).toContain('your changes sent');
  expect(nas.latest().opportunities[0].research).toBe('Bus 16 into town');
  await sync(phone);
  expect(nas.dataPosts).toBe(1);
  const mac = await device(makeContext, nas);
  await sync(mac);
  expect(await app(mac, async (m) => (await m.db.opportunities.toArray()).length)).toBe(1);
});

test('a lost reply is neither success nor failure, and the next sync settles it', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await sync(phone);
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Sent, unanswered' }), trip);
  nas.loseDataReply = true;
  const outcome = await sync(phone);
  expect(outcome.ok).toBe(false);
  expect(outcome.message).toContain('Not confirmed');
  expect(outcome.message).toContain('may or may not have stored');
  expect(outcome.message).not.toContain('Nothing on the NAS was replaced');
  await phone.evaluate(() => (location.hash = '/settings'));
  await expect(phone.locator('.backup-state')).toContainText('Not confirmed');
  // It had landed: the next sync finds it and sends nothing a second time.
  nas.unreachable = false;
  const posts = nas.dataPosts;
  expect((await sync(phone)).message).toBe('Up to date.');
  expect(nas.dataPosts).toBe(posts);
  await expect(phone.locator('.backup-state')).toContainText('Backed up');
  // A refusal before anything was sent still says nothing was replaced.
  nas.latestOverride = { status: 500, body: '{}' };
  expect((await sync(phone)).message).toContain('Nothing on the NAS was replaced');
});

// ---- Originals the NAS lists and this device hasn't got ----

const addJpeg = (page: Page, trip: string, seed: number) =>
  app(
    page,
    (m, a) =>
      m.addPhoto(new Blob([new Uint8Array([0xff, 0xd8, 0xff, ...Array(60).fill(a.seed)])]), {
        tripId: a.trip,
        kind: 'cover',
      }),
    { trip, seed },
  );
const outstanding = (page: Page) =>
  app(page, async (m) =>
    Object.keys((await m.db.kv.get('local:outstandingPhotos'))?.value ?? {}).sort(),
  );
const listed = (nas: FakeNas) =>
  nas
    .latest()
    .photosMeta.map((p: any) => p.id)
    .sort();

test('a missing original stays listed through an unrelated push and a restart, then arrives once', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const lost = await addJpeg(phone, trip, 1);
  const kept = await addJpeg(phone, trip, 2);
  await sync(phone);
  const bytes = nas.photos.get(lost)!;
  nas.photos.delete(lost);

  expect((await sync(mac)).message).toContain('1 photo not on the NAS yet');
  expect(await outstanding(mac)).toEqual([lost]);
  // The Mac pushes something else entirely: the list it sends is still whole.
  await app(mac, (m, id) => m.updateTrip(id, { planText: 'Mac edit' }), trip);
  await sync(mac);
  expect(listed(nas)).toEqual([lost, kept].sort());
  expect(await app(mac, async (m) => (await m.buildDataBackup()).photosMeta.length)).toBe(2);

  // A device that rebuilds the list only from what it holds drops it — as
  // every older version does. The Mac puts it back.
  const dropped = nas.latest();
  dropped.photosMeta = dropped.photosMeta.filter((p: any) => p.id !== lost);
  dropped.sync = {
    ...dropped.sync,
    id: 'older-writer',
    history: [...dropped.sync.history, dropped.sync.id],
    clock: { ...dropped.sync.clock, older: 1 },
  };
  nas.second += 1;
  nas.files.set('systema-data-99991231-000000.json', JSON.stringify(dropped));
  await mac.reload();
  const again = await device(makeContext, nas); // a fresh page for the module handles
  await again.close();
  await mac.evaluate(async () => {
    const paths = [
      '/src/lib/db.ts',
      '/src/lib/nas.svelte.ts',
      '/src/lib/settings.svelte.ts',
      '/src/lib/trips.ts',
      '/src/lib/export.ts',
    ];
    const mods = await Promise.all(paths.map((p) => import(/* @vite-ignore */ p)));
    const m = Object.assign({}, ...mods);
    m.settingsStore.current = {
      nasUrl: 'https://nas.test/systema-backup.php',
      nasToken: 'synthetic',
    };
    m.nasBackup.schedule = () => {};
    (window as any).m = m;
  });
  expect(await outstanding(mac)).toEqual([lost]);
  nas.files.set('systema-data-99991231-000000.json', JSON.stringify(dropped));
  await sync(mac);
  // The fake names snapshots by its own clock: read what was actually pushed.
  const pushed = JSON.parse(
    [...nas.files]
      .filter(([n]) => !n.includes('9999'))
      .sort()
      .at(-1)![1],
  );
  expect(pushed.photosMeta.map((p: any) => p.id).sort()).toEqual([lost, kept].sort());
  nas.files.delete('systema-data-99991231-000000.json');

  // It turns up: downloaded once, and an edit made meanwhile is left alone.
  nas.photos.set(lost, bytes);
  await app(mac, (m, id) => m.updateTrip(id, { planText: 'Newer Mac edit' }), trip);
  expect((await sync(mac)).message).toContain('1 photo downloaded');
  expect(await outstanding(mac)).toEqual([]);
  expect((await state(mac)).photos).toEqual([lost, kept].sort());
  expect((await state(mac)).trips[0].planText).toBe('Newer Mac edit');
  const posts = nas.dataPosts;
  expect((await sync(mac)).message).toBe('Up to date.');
  expect(nas.dataPosts).toBe(posts);
});

test('an original is given up only on purpose, and a deleted trip never comes back for one', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const gone = await addJpeg(phone, trip, 1);
  const second = await addJpeg(phone, trip, 2);
  await sync(phone);
  nas.photos.delete(gone);
  nas.photos.delete(second);
  await sync(mac);
  expect(await outstanding(mac)).toEqual([gone, second].sort());

  await mac.evaluate(() => (location.hash = '/settings'));
  await mac.locator('summary', { hasText: 'listed but not here yet' }).click();
  mac.on('dialog', (d) => d.accept());
  const ref = `P-${gone.replace(/-/g, '').slice(0, 6)}`;
  await mac.getByRole('button', { name: `Stop looking for ${ref}` }).click();
  await expect(mac.getByRole('status')).toContainText('no longer looked for');
  expect(await outstanding(mac)).toEqual([second]);
  await sync(mac);
  expect(listed(nas)).toEqual([second]);
  await sync(phone);
  expect((await state(phone)).photos).toEqual([second]);

  // The trip goes while one of its originals is still outstanding here.
  await app(mac, (m, id) => m.deleteTrip(id), trip);
  expect(await outstanding(mac)).toEqual([]);
  await sync(mac);
  await sync(phone);
  await sync(mac);
  for (const p of [phone, mac]) {
    const s = await state(p);
    expect([s.trips, s.photos]).toEqual([[], []]);
  }
  expect([nas.latest().trips, nas.latest().photosMeta]).toEqual([[], []]);
});

test('a metadata-only restore to a trip already here is remembered offline and finished later', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const a = await addJpeg(phone, trip, 1);
  const b = await addJpeg(phone, trip, 2);
  const c = await addJpeg(phone, trip, 3);
  await sync(phone);
  const snapshot = Buffer.from(JSON.stringify(nas.latest()));
  // Two originals are lost from this device (not deleted: nothing says so),
  // and one is deleted on purpose.
  await app(phone, async (m, ids) => m.db.photos.bulkDelete(ids), [a, b]);
  await app(phone, (m, id) => m.deletePhoto(id), c);
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Edited since' }), trip);

  const choose = async () => {
    await phone.evaluate(() => (location.hash = '/settings'));
    await phone
      .locator('input[type="file"][accept*=".zip"]')
      .setInputFiles({ name: 'snapshot.json', mimeType: 'application/json', buffer: snapshot });
  };
  await choose();
  await expect(phone.locator('#backup').getByRole('status')).toContainText(
    '2 photo(s) it lists are not on this device',
  );
  await phone.context().setOffline(true);
  await phone.getByRole('button', { name: 'Restore these records' }).click();
  await expect(phone.locator('#backup').getByRole('status')).toContainText(
    '2 photo(s) it lists are not on this device: they are remembered',
  );
  await phone.context().setOffline(false);
  expect(await outstanding(phone)).toEqual([a, b].sort());

  // Back in reach, but the second file fails: what arrived is kept, the rest waits.
  nas.serve.set(b, Buffer.alloc(0));
  expect((await sync(phone)).ok).toBe(true);
  expect((await state(phone)).photos).toEqual([a]);
  expect(await outstanding(phone)).toEqual([b]);
  nas.serve.delete(b);
  expect((await sync(phone)).message).toContain('1 photo downloaded');
  expect((await state(phone)).photos).toEqual([a, b].sort());
  // Nothing it did touched the newer edit, or the deletion.
  expect((await state(phone)).trips[0].planText).toBe('Edited since');
  expect(await outstanding(phone)).toEqual([]);

  // The same file again has nothing left to do.
  await choose();
  await expect(phone.locator('#backup').getByRole('status')).toContainText('No new records to add');
  await expect(phone.getByRole('button', { name: 'Restore these records' })).toBeHidden();
  expect((await state(phone)).photos).toEqual([a, b].sort());
});

test('what the NAS sends is stored only if it is the original that was saved', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const ids: string[] = [];
  for (const seed of [1, 2, 3, 4, 5]) ids.push(await addJpeg(phone, trip, seed));
  // The last two are from before digests (and before sizes) were recorded.
  await app(
    phone,
    async (m, ids) => {
      for (const [i, id] of ids.entries()) {
        const p = await m.db.photos.get(id);
        delete p.sha256;
        if (i) delete p.bytes;
        await m.db.photos.put(p);
      }
    },
    ids.slice(3),
  );
  await sync(phone);
  const good = (id: string) => nas.photos.get(id)!;
  nas.serve.set(ids[0], Buffer.alloc(good(ids[0]).length, 9)); // same size, other bytes
  nas.serve.set(ids[1], good(ids[1]).subarray(0, 20)); // cut short
  nas.serve.set(ids[2], Buffer.alloc(0)); // empty
  nas.serve.set(ids[3], Buffer.alloc(good(ids[3]).length + 1, 9)); // only its size can say
  nas.serve.set(ids[4], Buffer.from('nothing recorded to compare with'));
  const mac = await device(makeContext, nas);
  const first = await sync(mac);
  expect(first.message).toContain('4 photos on the NAS not the original saved');
  // Unverifiable, so kept — and said to be, never counted as proven.
  expect(first.message).toContain('1 photo downloaded (1 could not be verified against a digest)');
  expect((await state(mac)).photos).toEqual([ids[4]]);
  expect(await outstanding(mac)).toEqual(ids.slice(0, 4).sort());
  await mac.evaluate(() => (location.hash = '/settings'));
  await mac.locator('summary', { hasText: '4 photos listed but not here yet' }).click();
  await expect(mac.getByText("not the original's bytes")).toHaveCount(4);

  // The device that has the originals notices on a check, and puts them right.
  nas.serve.clear();
  nas.photos.set(ids[0], Buffer.alloc(good(ids[0]).length, 9));
  const check = await app(phone, (m) => m.nasBackup.check());
  expect(check.message).toContain('1 photo on the NAS not the original that was saved');
  expect(check.message).toContain(
    '2 photos without a recorded digest. The NAS files could not be verified against the originals.',
  );
  await sync(phone);
  expect((await sync(mac)).message).toContain('4 photos downloaded');
  expect((await state(mac)).photos).toEqual([...ids].sort());
});

test('a different NAS copy is replaced only by bytes a recorded digest proves original', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const proven = await addJpeg(phone, trip, 1);
  // From before digests: its size was recorded, and the bytes held here are not the photo.
  const legacy = 'legacy-0000-0000-0000-000000000001';
  await app(
    phone,
    (m, a) =>
      m.db.photos.add({
        id: a.legacy,
        tripId: a.trip,
        stopId: null,
        expenseId: null,
        kind: 'cover',
        blob: new Blob([new TextEncoder().encode('BAD!')]),
        bytes: 4,
        createdAt: 1,
      }),
    { legacy, trip },
  );
  const mine = await app(
    phone,
    async (m, id) => {
      const p = await m.db.photos.get(id);
      return [...new Uint8Array(await p.blob.arrayBuffer())];
    },
    proven,
  );
  nas.photos.set(legacy, Buffer.from('GOOD'));
  nas.photos.set(proven, Buffer.alloc(mine.length, 9)); // same size, other bytes

  const first = await sync(phone);
  expect(first.message).toContain('1 photo from this device not on the NAS yet');
  expect(nas.photos.get(legacy)!.toString()).toBe('GOOD');
  expect([...nas.photos.get(proven)!]).toEqual(mine); // proven, so put right
  // Asking again, after its wait or at once, changes nothing on the NAS.
  expect((await app(phone, (m) => m.nasBackup.retryFailed())).ok).toBe(false);
  await sync(phone);
  expect(nas.photos.get(legacy)!.toString()).toBe('GOOD');
});

test('giving up an original follows the latest state: a check’s find, bytes that arrived, a late restore', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const lost = await addJpeg(phone, trip, 1);
  const back = await addJpeg(phone, trip, 2);
  await sync(phone);
  const lostBytes = nas.photos.get(lost)!;
  const backBytes = nas.photos.get(back)!;
  // Gone from the NAS, and from this device without anyone deleting it.
  nas.photos.delete(lost);
  await app(phone, (m, id) => m.db.photos.delete(id), lost);
  expect((await app(phone, (m) => m.nasBackup.check())).message).toContain(
    '1 photo listed but not on the NAS yet',
  );
  // Never outstanding here, only found by the check: stopping still records it.
  expect(await outstanding(phone)).toEqual([]);
  expect(await app(phone, (m, id) => m.nasBackup.giveUpPhoto(id), lost)).toBe('given-up');
  expect(
    await app(phone, async (m, id) => !!(await m.db.kv.get(`deleted-photo:${id}`)), lost),
  ).toBe(true);
  await sync(phone);
  expect(listed(nas)).toEqual([back]);

  // A list shown before the bytes arrived: they are kept.
  const mac = await device(makeContext, nas);
  nas.photos.delete(back);
  await sync(mac);
  expect(await outstanding(mac)).toEqual([back]);
  nas.photos.set(back, backBytes);
  await sync(mac);
  expect(await app(mac, (m, id) => m.nasBackup.giveUpPhoto(id), back)).toBe('held');
  expect((await state(mac)).photos).toEqual([back]);
  await sync(mac);
  expect(listed(nas)).toEqual([back]);

  // A restore chosen before the deletion arrives after it: the deletion stands.
  nas.photos.set(lost, lostBytes);
  const meta = {
    id: lost,
    tripId: trip,
    stopId: null,
    expenseId: null,
    kind: 'cover',
    createdAt: 1,
  };
  await app(
    mac,
    (m, meta) => m.db.kv.put({ key: 'local:outstandingPhotos', value: { [meta.id]: meta } }),
    meta,
  );
  expect((await app(mac, (m, meta) => m.nasBackup.restorePhotos([meta]), meta)).fetched).toBe(0);
  await sync(mac);
  expect((await state(mac)).photos).toEqual([back]);
  expect(listed(nas)).toEqual([back]);
});

test('sync status says what reached the NAS, and never “Backed up” with an original missing', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const lost = await addJpeg(phone, trip, 1);
  await sync(phone);
  // The NAS takes the push; recording that here fails.
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Sent and taken' }), trip);
  await app(phone, (m) => {
    const put = m.db.kv.put.bind(m.db.kv);
    m.db.kv.put = (row: any, ...rest: any[]) => {
      if (row?.key === 'local:syncClock') throw new Error('Synthetic storage failure');
      return put(row, ...rest);
    };
    (window as any).heal = () => (m.db.kv.put = put);
  });
  const posts = nas.dataPosts;
  const failed = await sync(phone);
  expect(nas.dataPosts).toBe(posts + 1);
  expect(nas.latest().trips[0].planText).toBe('Sent and taken');
  expect(failed.ok).toBe(false);
  expect(failed.message).toContain('The NAS took your changes');
  expect(failed.message).not.toContain('Nothing on the NAS was replaced');
  await phone.evaluate(() => (location.hash = '/settings'));
  await expect(phone.locator('.backup-state')).toContainText('The NAS took your changes');
  await phone.evaluate(() => (window as any).heal());

  // A device that cannot get an original the NAS lists is partly backed up, wherever it looks.
  nas.photos.delete(lost);
  const mac = await device(makeContext, nas);
  const partly = await sync(mac);
  expect(partly).toMatchObject({ ok: true, partial: true });
  await mac.evaluate(() => (location.hash = '/settings'));
  await expect(mac.locator('.backup-state')).toContainText('Partly backed up');
  await expect(mac.locator('.backup-state')).toContainText(
    '1 original listed but not on this device',
  );
  await mac.evaluate(() => (location.hash = '/'));
  await expect(mac.locator('.home-notice')).toContainText('1 original not on this device');
});

test('a push the receiver refuses in its own words is a refusal, not a "may or may not"', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await sync(phone);
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Refused, still here' }), trip);
  for (const refusal of [
    { status: 200, error: 'nothing was stored: this push leaves out 1 original(s) the NAS lists' },
    { status: 500, error: 'write failed' },
  ]) {
    nas.refuseData = refusal;
    const out = await sync(phone);
    expect(out.ok).toBe(false);
    expect(out.message).not.toContain('may or may not');
    expect(out.message).toContain('Nothing on the NAS was replaced');
    await phone.evaluate(() => (location.hash = '/settings'));
    await expect(phone.locator('.backup-state')).not.toContainText('Not confirmed');
  }
  nas.refuseData = null;
  expect((await sync(phone)).message).toContain('your changes sent');
  expect(nas.latest().trips[0].planText).toBe('Refused, still here');
});

// ---- Choosing between two versions, late or twice ----

test('choosing the other version of a pin checks the whole pin, even on an older record', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { stop } = await seedTrip(phone);
  await app(phone, (m, id) => m.updateStop(id, { lat: 50, lng: 0 }), stop);
  await sync(phone);
  await sync(mac);
  await app(phone, (m, id) => m.updateStop(id, { lat: 51, lng: 1 }), stop);
  await app(mac, (m, id) => m.updateStop(id, { lat: 52, lng: 1 }), stop);
  await sync(phone);
  await sync(mac);
  const recorded = await app(mac, async (m) => {
    const rows = await m.db.kv.where('key').startsWith('conflict:').toArray();
    return rows.map((r: any) => ({ key: r.key, ...r.value }));
  });
  expect(recorded).toHaveLength(1);
  expect(recorded[0]).toMatchObject({
    whole: true,
    fields: { lat: { kept: 52, other: 51 }, lng: { kept: 1, other: 1 } },
  });
  // A newer longitude since: the other version's latitude would make a pin nobody set.
  await app(mac, (m, id) => m.updateStop(id, { lng: 3 }), stop);
  const tryOther = (c: object) =>
    app(
      mac,
      async (_m, c) => {
        const { useOtherVersion } = await import(
          /* @vite-ignore */ '/src/lib/conflicts.ts' as string
        );
        return useOtherVersion(c).then(
          () => 'used',
          (e: Error) => e.constructor.name,
        );
      },
      c,
    );
  expect(await tryOther(recorded[0])).toBe('StaleConflictError');
  // Recorded before groups were kept whole, naming only the latitude: refused just the same.
  const older = {
    ...recorded[0],
    key: 'conflict:older',
    whole: undefined,
    fields: { lat: recorded[0].fields.lat },
  };
  await app(mac, (m, c) => m.db.kv.put({ key: c.key, value: { ...c, key: undefined } }), older);
  expect(await tryOther(older)).toBe('StaleConflictError');
  const now = await app(mac, (m, id) => m.db.stops.get(id), stop);
  expect([now.lat, now.lng]).toEqual([52, 3]);
  expect(
    await app(
      mac,
      async (m) => (await m.db.kv.where('key').startsWith('conflict:').count()) as number,
    ),
  ).toBe(2);
});

test('a conflict is never resolved over something newer, or twice', async ({ makeContext }) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip, stop } = await seedTrip(phone);
  await app(
    phone,
    async (m, a) => {
      const conflict = (key: string, table: string, recordId: string, fields: object) => ({
        key: `conflict:${key}`,
        value: {
          table,
          recordId,
          tripId: a.trip,
          label: `Test ${key}`,
          fields,
          keptDevice: 'iPhone',
          otherDevice: 'Mac',
          at: Date.now(),
        },
      });
      await m.updateTrip(a.trip, { planText: 'Kept plan', nameManual: 'Kept name' });
      await m.updateStop(a.stop, { notes: 'Kept note' });
      await m.db.kv.bulkPut([
        conflict('plan', 'trips', a.trip, {
          planText: { kept: 'Kept plan', other: 'Other plan' },
          nameManual: { kept: 'Kept name', other: 'Other name' },
        }),
        conflict('stop', 'stops', a.stop, { notes: { kept: 'Kept note', other: 'Other note' } }),
      ]);
    },
    { trip, stop },
  );
  await phone.evaluate(() => (location.hash = '/settings'));
  const card = (label: string) => phone.locator('.conflict', { hasText: label });
  const useOther = (label: string) =>
    card(label).getByRole('button', { name: 'Use Mac’s version' }).click();

  // Edited since, in one of the two fields: refused, nothing half applied.
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Newer plan' }), trip);
  await useOther('Test plan');
  await expect(card('Test plan').getByRole('alert')).toContainText('Plan changed again');
  expect((await state(phone)).trips[0]).toMatchObject({
    planText: 'Newer plan',
    nameManual: 'Kept name',
  });
  await expect(card('Test plan')).toBeVisible();
  // Put back as it was, it can be used — and only once.
  await app(phone, (m, id) => m.updateTrip(id, { planText: 'Kept plan' }), trip);
  await app(phone, async (m) => {
    const { useOtherVersion } = await import(/* @vite-ignore */ '/src/lib/conflicts.ts' as string);
    const row = await m.db.kv.get('conflict:plan');
    const c = { ...row.value, key: row.key };
    await Promise.all([useOtherVersion(c), useOtherVersion(c)]);
    await m.updateTrip(c.recordId, { planText: 'After resolving' });
    await useOtherVersion(c); // a tap that arrives late
  });
  expect((await state(phone)).trips[0]).toMatchObject({
    planText: 'After resolving',
    nameManual: 'Other name',
  });

  // Deleted since: there is nothing to put the other version into.
  await app(phone, (m, id) => m.deleteStop(id), stop);
  await useOther('Test stop');
  await expect(card('Test stop').getByRole('alert')).toContainText('deleted after');
  expect((await state(phone)).stops).toEqual([]);
  await card('Test stop').getByRole('button', { name: 'Keep the one in place' }).click();
  await expect(card('Test stop')).toHaveCount(0);
});

test('a leg edited on two devices, and either version chosen later, always arrives before it leaves', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const leg = await app(
    phone,
    async (m, trip) => {
      const id = await m.addCity(trip, 'Verona', 'EUR');
      await m.updateCity(id, {
        tz: 'Europe/Rome',
        arrival: '2027-03-12T08:00',
        departure: '2027-03-12T20:00',
      });
      return id;
    },
    trip,
  );
  await sync(phone);
  await sync(mac);
  // One device moves the arrival to 17:00, the other the departure to 10:00.
  await app(phone, (m, id) => m.updateCity(id, { arrival: '2027-03-12T17:00' }), leg);
  await app(mac, (m, id) => m.updateCity(id, { departure: '2027-03-12T10:00' }), leg);
  await sync(phone);
  await sync(mac);
  await sync(phone);
  const times = (p: Page) =>
    app(
      p,
      async (m, id) => {
        const c = await m.db.cities.get(id);
        return [c.arrival, c.departure];
      },
      leg,
    );
  for (const p of [phone, mac]) {
    const [arr, dep] = await times(p);
    expect(arr < dep).toBe(true);
  }
  expect(await times(mac)).toEqual(await times(phone));
  const recorded = await app(mac, async (m) =>
    (await m.db.kv.where('key').startsWith('conflict:').toArray()).map((r: any) => ({
      key: r.key,
      ...r.value,
    })),
  );
  expect(recorded).toHaveLength(1);
  expect(Object.keys(recorded[0].fields).sort()).toEqual(['arrival', 'departure', 'tz']);
  // A record naming the arrival alone — as an older version kept one — would
  // put 17:00 beside the 10:00 in place: refused, the leg as it is.
  const before = await times(mac);
  const older = {
    ...recorded[0],
    key: 'conflict:older',
    whole: undefined,
    at: Date.now() + 3_600_000,
    fields: { arrival: { kept: before[0], other: '2027-03-12T17:00' } },
  };
  await app(mac, (m, c) => m.db.kv.put({ key: c.key, value: { ...c, key: undefined } }), older);
  const outcome = await app(
    mac,
    async (_m, c) => {
      const { useOtherVersion } = await import(
        /* @vite-ignore */ '/src/lib/conflicts.ts' as string
      );
      return useOtherVersion(c).then(
        () => 'used',
        (e: Error) => e.message,
      );
    },
    older,
  );
  expect(outcome).toContain('would leave this leg before it arrives');
  expect(await times(mac)).toEqual(before);
});

test('sync and backup status keep what is unproven, untried or already taken in view', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  const add = (body: string) =>
    app(phone, (m, a: any) => m.addPhoto(new Blob([a.body], { type: 'image/png' }), a.target), {
      body,
      target: { tripId: trip, kind: 'cover' },
    });
  const first = await add('first');
  expect((await sync(phone)).ok).toBe(true);

  // A digest recorded, and the NAS unable to give its own just now: not a pass.
  nas.metaDown = true;
  const check = await app(phone, (m) => m.nasBackup.check());
  expect(check.ok).toBe(false);
  expect(check.message).toContain('1 photo could not be checked');
  nas.metaDown = false;
  expect((await app(phone, (m) => m.nasBackup.check())).ok).toBe(true);

  // An upload that lands, then a refusal of the receiver as a whole: what it
  // took is still said.
  const second = await add('second');
  const third = await add('third');
  nas.failPhotos.set(third, 403);
  const stopped = await sync(phone);
  expect(stopped.ok).toBe(false);
  expect(stopped.message).toContain('The NAS took 1 photo');
  expect(nas.photos.has(second)).toBe(true);

  // Retrying the failed ones only never claims the rest are up.
  nas.failPhotos.set(third, 500);
  await sync(phone);
  nas.failPhotos.delete(third);
  const fourth = await add('fourth');
  const retried = await app(phone, (m) => m.nasBackup.retryFailed());
  expect(retried.message).toContain('1 photo uploaded.');
  expect(retried.message).toContain('1 other photo not on the NAS yet go up on the next sync');
  expect(retried.message).not.toContain('Every photo on this device is on the NAS');
  expect([retried.ok, retried.partial]).toEqual([false, true]);
  expect(nas.photos.has(fourth)).toBe(false);

  // A restore's originals: one proven, one from before digests (the right
  // size, not provable), and then the NAS gone part-way. Each said apart.
  const mac = await device(makeContext, nas);
  const old = 'nodigest-0001';
  nas.photos.set(old, Buffer.from('legacy'));
  const metas = await app(
    phone,
    async (m, ids: string[]) => {
      const rows = await m.db.photos.bulkGet(ids);
      return rows.map(({ blob: _b, ...meta }: any) => meta);
    },
    [first, second],
  );
  const legacy = { ...metas[0], id: old, bytes: 6, sha256: undefined };
  const got = await app(
    mac,
    async (m, all: any[]) => {
      const waiting = Object.fromEntries(all.map((x) => [x.id, x]));
      await m.db.kv.put({ key: 'local:outstandingPhotos', value: waiting });
      const r = await m.nasBackup.restorePhotos(all.slice(0, 2));
      return { fetched: r.fetched, unproven: r.unproven, stopped: r.stopped };
    },
    [metas[0], legacy, metas[1]],
  );
  expect(got).toEqual({ fetched: 1, unproven: 1, stopped: undefined });
  nas.unreachable = true;
  const cut = await app(mac, async (m, meta: any) => m.nasBackup.restorePhotos([meta]), metas[1]);
  expect(cut.stopped).toBeTruthy();
  expect([cut.fetched, cut.unproven]).toEqual([0, 0]);
  expect(
    await app(mac, async (m) =>
      Object.keys((await m.db.kv.get('local:outstandingPhotos'))?.value ?? {}),
    ),
  ).toEqual([metas[1].id]);
});

test('an interrupted download keeps its owner and retry list and two stale refusals retain accepted uploads', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip } = await seedTrip(phone);
  await app(
    phone,
    async (m, trip) => {
      for (const body of ['one', 'two', 'three'])
        await m.addPhoto(new Blob([body]), { tripId: trip, kind: 'cover' });
    },
    trip,
  );
  expect((await sync(phone)).ok).toBe(true);
  const ids = nas.latest().photosMeta.map((p: { id: string }) => p.id);
  const fresh = await device(makeContext, nas);
  const pattern = '**/*id=' + ids[1];
  await fresh.route(pattern, (route) =>
    route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: 'busy' }),
  );
  const stopped = await sync(fresh);
  expect(stopped.ok).toBe(false);
  expect(stopped.message).toContain('1 photo downloaded');
  expect((await state(fresh)).trips.map((t: any) => t.id)).toEqual([trip]);
  expect((await state(fresh)).photos).toEqual([ids[0]]);
  expect(await app(fresh, async (m) => Object.keys(await m.outstandingPhotos()).sort())).toEqual(
    ids.slice(1).sort(),
  );
  expect(await app(fresh, (m) => m.nasBackup.lastAttempt.accepted)).toBeUndefined();
  await fresh.unroute(pattern);
  expect((await sync(fresh)).message).toContain('2 photos downloaded');
  expect((await state(fresh)).photos).toEqual([...ids].sort());
  expect(await app(fresh, (m) => m.outstandingPhotos())).toEqual({});
  nas.alwaysStale = true;
  await app(
    fresh,
    (m, trip) => m.addPhoto(new Blob(['four']), { tripId: trip, kind: 'cover' }),
    trip,
  );
  const refused = await sync(fresh);
  expect(refused.ok).toBe(false);
  expect(nas.staleRefusals).toBe(2);
  expect(nas.photos.size).toBe(4);
  expect(refused.message).toContain('1 photo uploaded');
  expect(await app(fresh, (m) => m.nasBackup.lastAttempt.accepted)).toBe(true);
});

test('preview, restore and sync refuse a newly resolved cross-trip expense in both directions', async ({
  makeContext,
}) => {
  for (const linkFirst of [true, false]) {
    const nas = new FakeNas();
    const writer = await device(makeContext, nas);
    const other = await device(makeContext, nas);
    const linkDevice = linkFirst ? writer : other;
    const payDevice = linkFirst ? other : writer;
    const { trip: b } = await seedTrip(linkDevice);
    const { trip: a } = await seedTrip(payDevice);
    const id = await app(
      payDevice,
      (m, trip) =>
        m.addExpense(trip, {
          date: '2027-03-12',
          destination: 'Verona',
          category: 'Food',
          subcategory: 'Lunch',
          description: 'Lunch',
          cityId: null,
          amountGBP: 10,
          amountLocal: 10,
          currency: 'GBP',
          paymentMethod: 'Card',
          notes: '',
          fxRate: null,
        }),
      a,
    );
    await app(
      linkDevice,
      async (m, { b, id }) => {
        const doc = await m.addPhoto(new Blob(['receipt']), { tripId: b, kind: 'receipt' });
        // A historical unresolved link can survive locally. It may not resolve
        // to a different trip when a later copy happens to supply its target.
        await m.db.kv.put({
          key: `doc-link:${doc}:expense:${id}`,
          value: { docId: doc, tripId: b, kind: 'expense', ref: id, at: 1 },
        });
      },
      { b, id },
    );
    expect((await sync(writer)).ok).toBe(true);
    const backup = nas.latest();
    const before = await state(other);
    const uploads = nas.photoPosts;
    for (const dryRun of [true, false])
      await expect(
        app(other, (m, { backup, dryRun }) => m.importBackup(backup, new Map(), { dryRun }), {
          backup,
          dryRun,
        }),
      ).rejects.toThrow('another trip');
    expect((await app(other, (m) => m.nasBackup.check())).message).toContain('another trip');
    expect((await sync(other)).message).toContain('another trip');
    expect(await state(other)).toEqual(before);
    expect(nas.photoPosts).toBe(uploads);
    expect(nas.dataPosts).toBe(1);
    expect(nas.latest()).toEqual(backup);
  }
});

test('a NAS recovery follows the current Moment before and during the download', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const { trip, stop: a } = await seedTrip(phone);
  const ids = await app(
    phone,
    async (m, { trip, a }) => {
      const b = await m.addStop(trip, 'Stop B');
      const moment = await m.addMoment({
        tripId: trip,
        cityId: null,
        stopId: a,
        title: 'Walk',
        at: 42,
      });
      const id = await m.addPhoto(new Blob(['original']), {
        tripId: trip,
        stopId: a,
        momentId: moment,
        kind: 'stop',
      });
      return { b, moment, id };
    },
    { trip, a },
  );
  await sync(phone);
  const snapshot = nas.latest();
  const other = await device(makeContext, nas);
  const queued = await app(
    other,
    async (m, { snapshot, ids }) => {
      await m.importBackup({ ...snapshot, photosMeta: [] });
      await m.updateMoment(ids.moment, { stopId: ids.b });
      await m.importBackup({ ...snapshot, moments: undefined });
      return (await m.outstandingPhotos())[ids.id].stopId;
    },
    { snapshot, ids },
  );
  expect(queued).toBe(ids.b);

  const requested = Promise.withResolvers<void>();
  const resume = Promise.withResolvers<void>();
  const download = '**/*kind=photo&id=' + ids.id;
  await other.route(download, async (route) => {
    requested.resolve();
    await resume.promise;
    await route.fallback();
  });
  const restoring = app(other, async (m) =>
    m.nasBackup.restorePhotos(Object.values(await m.outstandingPhotos())),
  );
  try {
    await Promise.race([
      requested.promise,
      restoring.then(() => {
        throw new Error('No photo download was requested');
      }),
    ]);
    await app(other, (m, { moment, stopId }) => m.updateMoment(moment, { stopId }), {
      moment: ids.moment,
      stopId: a,
    });
  } finally {
    resume.resolve();
  }
  expect((await restoring).fetched).toBe(1);
  expect(
    await app(
      other,
      async (m, id) => {
        const p = await m.db.photos.get(id);
        return [p.stopId, await p.blob.text(), Object.keys(await m.outstandingPhotos())];
      },
      ids.id,
    ),
  ).toEqual([a, 'original', []]);

  // A held file that cannot be read must not block moving the Moment or lose
  // the original's identity. This also exercises the local placement writer.
  const awaiting = await app(
    other,
    async (m, { b, moment, id }) => {
      const read = Blob.prototype.arrayBuffer;
      Blob.prototype.arrayBuffer = async () => {
        throw new Error('Synthetic read failure');
      };
      try {
        await m.updateMoment(moment, { stopId: b });
        const waiting = (await m.outstandingPhotos())[id];
        const held = await m.db.photos.get(id);
        return [waiting.stopId, waiting.sha256 === held.sha256];
      } finally {
        Blob.prototype.arrayBuffer = read;
      }
    },
    ids,
  );
  expect(awaiting).toEqual([ids.b, true]);
});

test('conflict choices clear only derived dates and preserve historical endpoints', async ({
  makeContext,
}) => {
  const page = await device(makeContext, new FakeNas());
  const { trip } = await seedTrip(page);
  const dates = await app(
    page,
    async (m, id) => {
      const { useOtherVersion } = await import(
        /* @vite-ignore */ '/src/lib/conflicts.ts' as string
      );
      await m.updateTrip(id, { endDate: '2027-03-17', returnFlightAt: '2027-03-17T19:30' });
      const outbound = { day: '2027-03-12' };
      await m.updateTrip(id, { outbound });
      const get = async () => {
        const { startDate, endDate, returnFlightAt } = await m.db.trips.get(id);
        return [startDate, endDate, returnFlightAt];
      };
      const afterAdd = await get();
      const conflict = {
        key: 'conflict:out',
        label: 'Leaving home',
        keptDevice: 'Here',
        otherDevice: 'There',
        table: 'trips',
        recordId: id,
        tripId: id,
        fields: { outbound: { kept: outbound } },
        at: 1,
        whole: true,
      };
      await m.db.kv.put({ key: conflict.key, value: conflict });
      await useOtherVersion(conflict as any);
      return [afterAdd, await get()];
    },
    trip,
  );
  expect(dates).toEqual([
    ['2027-03-12', '2027-03-17', '2027-03-17T19:30'],
    ['', '2027-03-17', '2027-03-17T19:30'],
  ]);
});

test('stale captures and resolved cross-trip references cannot commit', async ({ makeContext }) => {
  const page = await device(makeContext, new FakeNas());
  const result = await app(page, async (m) => {
    const a = await m.createTrip('custom');
    const b = await m.createTrip('custom');
    const ownLeg = await m.addCity(a, 'Verona', 'EUR');
    const leg = await m.addCity(b, 'Oslo', 'NOK');
    const cover = await m.addPhoto(new Blob(['image']), { kind: 'cover', tripId: b });
    const doc = await m.addPhoto(new Blob(['ticket']), { kind: 'receipt', tripId: a });
    const snapshot = await m.buildDataBackup();
    const edited = structuredClone(snapshot);
    edited.trips = [{ ...edited.trips.find((t: any) => t.id === a), coverPhotoId: cover }];
    edited.cities = [];
    edited.photosMeta = [];
    const refusal = async (op: Promise<unknown>) =>
      op.then(
        () => '',
        (err: Error) => err.message,
      );
    const references = [
      await refusal(m.updateTrip(a, { coverPhotoId: cover })),
      await refusal(m.updateTrip(a, { outbound: { ticketBy: 'flight:' + leg } })),
      await refusal(m.updateCity(ownLeg, { entry: { coveredBy: 'transfer-out:' + leg } })),
      await refusal(m.linkDocument(doc, { kind: 'need', ref: 'hotel:' + leg })),
      await refusal(m.importBackup(edited, new Map(), { dryRun: true, fillEmpty: true })),
      await refusal(m.importBackup(edited, new Map(), { fillEmpty: true })),
    ];
    const stop = await m.addStop(a, 'Old stop', ownLeg);
    await m.deleteStop(stop);
    const staleAttachment = await refusal(
      m.addPhoto(new Blob(['image']), { kind: 'stop', tripId: a, stopId: stop }),
    );
    const staleLink = await refusal(m.linkDocument(doc, { kind: 'need', ref: 'book:' + stop }));
    await m.deleteTrip(a);
    const stale = await Promise.all(
      [
        m.addCity(a, 'Faro', 'EUR'),
        m.addStop(a, 'Harbour'),
        m.addMoment({ tripId: a, cityId: null, title: 'An old draft' }),
        m.addPhoto(new Blob(['image']), { kind: 'cover', tripId: a }),
        m.addExpense(a, {}),
      ].map(refusal),
    );
    const count = await Promise.all(
      [m.db.cities, m.db.stops, m.db.moments, m.db.photos, m.db.expenses].map((table) =>
        table.where('tripId').equals(a).count(),
      ),
    );
    return { references, stale, staleAttachment, staleLink, count };
  });
  expect(result.references).toEqual(Array(6).fill(expect.stringContaining('another trip')));
  expect(result.stale).toEqual(Array(5).fill(expect.stringContaining('trip no longer exists')));
  expect(result.staleAttachment).toContain('no longer exists');
  expect(result.staleLink).toContain('no longer exists');
  expect(result.count).toEqual([0, 0, 0, 0, 0]);
});

// Coming back to the app fetches what another device changed meanwhile, at
// most about once a minute; the open prompt follows the stored trip.
test('returning to the app pulls another device leg change into an open prompt', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const mac = await device(makeContext, nas);
  const trip = await mac.evaluate(async () => {
    const { createTrip, addCity } = (window as any).m;
    const id = await createTrip('custom');
    await addCity(id, 'Verona', 'EUR', {
      tz: 'Europe/Rome',
      arrival: '2027-03-12T09:35',
      departure: '2027-03-14T10:00',
    });
    await addCity(id, 'Tirana', 'ALL', { tz: 'Europe/Tirane', arrival: '2027-03-14T11:30' });
    return id;
  });
  expect((await sync(mac)).ok).toBe(true);
  const phone = await device(makeContext, nas);
  expect((await sync(phone)).ok).toBe(true);
  await phone.goto(`/#/trip/${trip}/prompt`);
  const prompt = phone.locator('.pack-preview');
  await expect(prompt).toContainText('Verona** · arrive Friday 12 March 2027, 9:35am');

  await mac.evaluate(async (trip) => {
    const { db } = (window as any).m;
    const verona = (await db.cities.where('tripId').equals(trip).toArray()).find(
      (c: any) => c.name === 'Verona',
    );
    await db.cities.update(verona.id, { arrival: '2027-03-12T11:05' });
  }, trip);
  expect((await sync(mac)).ok).toBe(true);
  await expect(prompt).toContainText('9:35am');

  // device() stubs schedule; put the real one back, counting each call, and
  // make the phone's last attempt older than the minimum gap.
  const visible = (state: 'visible' | 'hidden') =>
    phone.evaluate((state) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
      document.dispatchEvent(new Event('visibilitychange'));
      return (window as any).scheduled.length as number;
    }, state);
  await phone.evaluate(() => {
    const nb = (window as any).m.nasBackup;
    const real = Object.getPrototypeOf(nb).schedule;
    (window as any).scheduled = [];
    nb.schedule = (delay?: number) => {
      (window as any).scheduled.push(delay);
      real.call(nb, 0);
    };
    nb.lastAttempt = { ...nb.lastAttempt, at: Date.now() - 2 * 60_000 };
  });
  expect(await visible('hidden')).toBe(0);
  await expect(prompt).toContainText('9:35am');
  expect(await visible('visible')).toBe(1);
  await expect(prompt).toContainText('Verona** · arrive Friday 12 March 2027, 11:05am');
  await expect(prompt).not.toContainText('9:35am');

  // Back again within the minute: nothing is scheduled.
  await expect
    .poll(() => phone.evaluate(() => (window as any).m.nasBackup.lastAttempt?.at ?? 0))
    .toBeGreaterThan(Date.now() - 30_000);
  const before = await phone.evaluate(() => (window as any).scheduled.length as number);
  expect(await visible('hidden')).toBe(before);
  expect(await visible('visible')).toBe(before);
});
