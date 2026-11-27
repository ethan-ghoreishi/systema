import type { Page } from '@playwright/test';
import { test, expect, seedWalkthrough } from './fixtures';
import { FakeNas, device, sync } from './nas-fake';

// Off-plan moments, library imports in capture order, and journal photos by
// reference. Synthetic images only (a JPEG header carrying an EXIF time).

function jpegTakenAt(date: string): Buffer {
  const str = (s: string) => [...s].map((c) => c.charCodeAt(0)).concat(0);
  const u16 = (n: number) => [n & 0xff, n >> 8];
  const u32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24];
  const d = str(date);
  const exifIfd = 8 + 2 + 12 + 4;
  const dataAt = exifIfd + 2 + 12 + 4;
  const tiff = [
    0x49,
    0x49,
    ...u16(42),
    ...u32(8),
    ...u16(1),
    ...u16(0x8769),
    ...u16(4),
    ...u32(1),
    ...u32(exifIfd),
    ...u32(0),
    ...u16(1),
    ...u16(0x9003),
    ...u16(2),
    ...u32(d.length),
    ...u32(dataAt),
    ...u32(0),
    ...d,
  ];
  const app1 = [...str('Exif'), 0, ...tiff];
  return Buffer.from([
    0xff,
    0xd8,
    0xff,
    0xe1,
    (app1.length + 2) >> 8,
    (app1.length + 2) & 0xff,
    ...app1,
    0xff,
    0xda,
    0,
    2,
  ]);
}

test('a moment off the plan, with library photos in the order they were taken', async ({
  makeContext,
}) => {
  const context = await makeContext({ timezoneId: 'Europe/London' });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.clock.setFixedTime(new Date('2026-10-16T11:00:00Z')); // 13:00 in Bologna
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const trips = '/src/lib/trips.ts';
    const stopsPath = '/src/lib/stops.ts';
    const { createTrip, addCity } = await import(/* @vite-ignore */ trips);
    const { addStop, toggleVisited } = await import(/* @vite-ignore */ stopsPath);
    const id = await createTrip('custom');
    const blq = await addCity(id, 'Bologna', 'EUR', {
      arrival: '2026-10-16T09:00',
      departure: '2026-10-16T19:00',
      tz: 'Europe/Rome',
    });
    await addCity(id, 'Barcelona', 'EUR', {
      arrival: '2026-10-16T21:00',
      departure: '2026-10-17T21:00',
      tz: 'Europe/Madrid',
      sleep: 'hotel',
    });
    const s = await addStop(id, 'Archiginnasio', blq);
    const db = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await toggleVisited(await db.db.stops.get(s));
    return id;
  });

  await page.goto(`/#/trip/${id}/stops`);
  await page.getByRole('button', { name: 'What happened?' }).click();
  const sheet = page.locator('dialog.modal[open]');
  await expect(sheet.getByRole('button', { name: 'Bologna' })).toHaveClass(/chip--on/);
  await expect(sheet.getByText('Now · 13:00')).toBeVisible();
  await sheet.getByLabel('Place or event').fill('Portico concert');
  await sheet.getByLabel('Why it mattered').fill('Strangers singing under the arcades');
  // Picked out of order; stored in the order they were taken.
  await sheet.locator('input[type="file"]:not([capture])').setInputFiles([
    { name: 'IMG_2.jpg', mimeType: 'image/jpeg', buffer: jpegTakenAt('2026:10:16 13:20:00') },
    { name: 'IMG_1.jpg', mimeType: 'image/jpeg', buffer: jpegTakenAt('2026:10:16 13:05:00') },
  ]);
  await expect(sheet.getByText('2 photos to add.')).toBeVisible();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  const row = page.locator('.moment-row');
  await expect(row).toContainText('Portico concert');
  await expect(row).toContainText('off-plan · 13:00 · 2 photos');

  const photos = await page.evaluate(async () => {
    const db = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const ps = await db.db.photos.toArray();
    return ps
      .sort((a: any, b: any) => a.createdAt - b.createdAt)
      .map((p: any) => ({ id: p.id, takenAt: p.takenAt, moment: !!p.momentId }));
  });
  expect(photos.map((p) => new Date(p.takenAt).toISOString())).toEqual([
    '2026-10-16T11:05:00.000Z',
    '2026-10-16T11:20:00.000Z',
  ]);
  expect(photos.every((p) => p.moment)).toBe(true);
  const ref = (id: string) => `P-${id.replace(/-/g, '').slice(0, 6)}`;

  await page.getByRole('link', { name: 'Export' }).click();
  await page.getByText('Preview trip pack').click();
  const pack = page.locator('.pack-preview');
  await expect(pack).toContainText('## Moments (recorded time order)');
  await expect(pack).toContainText('Fri 16 Oct, 13:00, Bologna: **Portico concert**');
  await expect(pack).toContainText(
    `1. [photo: ${ref(photos[0].id)}] Bologna, Portico concert, Fri 16 Oct, 13:05`,
  );
  await expect(pack).toContainText(
    `2. [photo: ${ref(photos[1].id)}] Bologna, Portico concert, Fri 16 Oct, 13:20`,
  );

  // The journal comes back with a reference; the right photo lands there.
  await page
    .getByPlaceholder('Paste the finished journal here…')
    .fill(
      `# Bologna\n\nThe concert under the arcades.\n\n[photo: ${ref(photos[1].id)}]\n\nThen Barcelona.`,
    );
  await page.getByRole('button', { name: 'Save journal' }).click();
  await page.getByRole('link', { name: 'Plan' }).click();
  await page.getByRole('tab', { name: 'Journal' }).click();
  await expect(page.locator('.journal-photo figcaption').first()).toHaveText('Portico concert');

  await expect(page.locator('.journal-gallery .journal-photo')).toHaveCount(1); // the other one
});

test('a moment whose photo could not be stored is not duplicated when saved again', async ({
  page,
}) => {
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const id = await createTrip('custom');
    await addCity(id, 'Bologna', 'EUR');
    const fail = () => {
      throw new Error('Storage full');
    };
    (window as any).failPhotos = fail;
    db.photos.hook('creating', fail);
    return id;
  });
  await page.goto(`/#/trip/${id}/stops`);
  await page.getByRole('button', { name: 'What happened?' }).click();
  const sheet = page.locator('dialog.modal[open]');
  await sheet.getByLabel('Place or event').fill('Courtyard choir');
  await sheet.locator('input[type="file"]:not([capture])').setInputFiles({
    name: 'IMG.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('synthetic'),
  });
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet.getByRole('alert')).toContainText('Not saved');
  await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    db.photos.hook('creating').unsubscribe((window as any).failPhotos);
  });
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  const counts = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    return { moments: await db.moments.count(), photos: await db.photos.count() };
  });
  expect(counts).toEqual({ moments: 1, photos: 1 });
});

/**
 * The whole of the iPhone report, on one two-city trip: what a moment's link
 * to a stop means, where it sits in the list, what time it shows while being
 * read and while being edited, where it goes on the map — and that none of it
 * changes when the leg it happened in is deleted.
 *
 * The device is in London; Rome is an hour ahead and Dubai four. The date is
 * after the UK's October change, so no clock moves during the test.
 */
async function romeAndDubai(page: Page): Promise<{ trip: string; rome: string }> {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.goto('/');
  return page.evaluate(async () => {
    const [{ createTrip, addCity }, { addStop }] = await Promise.all(
      ['/src/lib/trips.ts', '/src/lib/stops.ts'].map((p) => import(/* @vite-ignore */ p)),
    );
    const trip = await createTrip('custom');
    const rome = await addCity(trip, 'Rome', 'EUR', {
      arrival: '2026-10-29T09:00',
      departure: '2026-10-29T19:00',
      tz: 'Europe/Rome',
    });
    const dubai = await addCity(trip, 'Dubai', 'AED', {
      arrival: '2026-10-30T05:00',
      departure: '2026-10-31T05:00',
      tz: 'Asia/Dubai',
      sleep: 'hotel',
    });
    await addStop(trip, 'Rome Stop', rome);
    await addStop(trip, 'Dubai Stop', dubai);
    return { trip, rome };
  });
}

const rowText = (page: Page) =>
  page
    .locator('.stop-city-head, .stop-row')
    .evaluateAll((els) =>
      els.map((el) =>
        el.classList.contains('stop-city-head')
          ? `# ${el.textContent?.trim()}`
          : `${el.querySelector('.stop-name')?.textContent?.trim()} [${el
              .querySelector('.stop-meta')
              ?.textContent?.trim()}]`,
      ),
    );

test('a moment keeps its stop, its place and its own time when the leg goes', async ({
  makeContext,
}) => {
  const context = await makeContext({ timezoneId: 'Europe/London' });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.clock.setFixedTime(new Date('2026-10-29T12:00:00Z'));
  const { trip, rome } = await romeAndDubai(page);
  await page.goto(`/#/trip/${trip}/stops`);

  // 1. A moment that is part of a planned stop, at 15:30 Rome time.
  await page.getByRole('button', { name: 'What happened?' }).click();
  const sheet = page.locator('dialog.modal[open]');
  await sheet.getByRole('button', { name: 'Rome' }).click();
  await sheet.getByLabel('Place or event').fill('The guide stopped mid-sentence');
  await sheet.getByRole('button', { name: 'change' }).click();
  await sheet.getByLabel('When', { exact: true }).fill('2026-10-29T15:30');
  await sheet.getByLabel('Part of a planned stop?').selectOption({ label: 'Rome Stop' });
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  // It reads as part of that stop, and sits with it — not after Dubai's stops.
  expect(await rowText(page)).toEqual([
    '# Rome',
    'Rome Stop []',
    'The guide stopped mid-sentence [at Rome Stop · 15:30]',
    '# Dubai',
    'Dubai Stop []',
  ]);

  // 2. Opening it shows the same time the list does, and editing keeps it.
  await page.getByText('The guide stopped mid-sentence').click();
  await expect(sheet.getByText(/, 15:30$/)).toBeVisible();
  await sheet.getByRole('button', { name: 'change' }).click();
  await expect(sheet.getByLabel('When', { exact: true })).toHaveValue('2026-10-29T15:30');
  await sheet.getByLabel('When', { exact: true }).fill('2026-10-29T15:45');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.moment-row .stop-meta')).toContainText('15:45');
  await page.getByText('The guide stopped mid-sentence').click();
  await expect(sheet.getByText(/, 15:45$/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // 3. A moment of its own goes on the map; one at a stop shows at its pin.
  await page.getByRole('button', { name: 'What happened?' }).click();
  await sheet.getByRole('button', { name: 'Rome' }).click();
  await sheet.getByLabel('Place or event').fill('Rain, and a doorway');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  await page.getByRole('tab', { name: 'Map' }).click();
  const unplaced = page.locator('.map-unplaced-row');
  await expect(unplaced).toHaveCount(2); // Rome Stop and the loose moment
  await expect(unplaced).toContainText(['Rome Stop', 'Rain, and a doorway']);
  await unplaced
    .filter({ hasText: 'Rain, and a doorway' })
    .getByRole('button', { name: 'Place on map' })
    .click();
  await page.locator('.map-canvas').click({ position: { x: 120, y: 120 } });
  await expect(page.locator('.map-pin--moment')).toHaveCount(1);
  await expect(unplaced).toHaveCount(1);

  // 4. A pin can be taken off the map again.
  await page.locator('.map-pin--moment').click();
  await page.getByRole('button', { name: 'Remove from map' }).click();
  await expect(page.locator('.map-pin--moment')).toHaveCount(0);
  await expect(unplaced).toHaveCount(2);
  const stored = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const m = (await db.moments.toArray()).find((r: { title: string }) =>
      r.title.startsWith('Rain'),
    );
    return { hasLat: 'lat' in m, lat: m.lat };
  });
  expect(stored).toEqual({ hasLat: false, lat: undefined });

  // 5. The leg goes. Its records stay, and stop being shown as Dubai's.
  await page.evaluate(async (id) => {
    const { deleteCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    await deleteCity(id);
  }, rome);
  await page.getByRole('tab', { name: 'List' }).click();
  // Rome's records keep their place under a header that still names Rome —
  // never read as Dubai's, and never silently merged into its list.
  expect(await rowText(page)).toEqual([
    '# Rome · leg deleted',
    'Rome Stop []',
    'The guide stopped mid-sentence [at Rome Stop · 15:45]',
    'Rain, and a doorway [off-plan · 13:00]',
    '# Dubai',
    'Dubai Stop []',
  ]);

  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const s = (await db.stops.toArray()).find((r: { name: string }) => r.name === 'Rome Stop');
      return { cityId: s.cityId, legName: s.legName };
    }),
  ).toEqual({ cityId: null, legName: 'Rome' });

  // 6. And the time it is read and edited in is still Rome's.
  await page.getByText('The guide stopped mid-sentence').click();
  await expect(sheet.getByText(/, 15:45$/)).toBeVisible();
  await sheet.getByRole('button', { name: 'change' }).click();
  await sheet.getByLabel('When', { exact: true }).fill('2026-10-29T16:05');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.moment-row').first().locator('.stop-meta')).toContainText('16:05');
  await page.getByText('The guide stopped mid-sentence').click();
  await expect(sheet.getByText(/, 16:05$/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // 7. A detached record can be put back on a leg.
  await page.getByRole('button', { name: 'Rome Stop', exact: true }).click();
  await page.getByLabel('Leg').selectOption({ label: 'Dubai' });
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.stop-city-head')).toHaveCount(2);
});

test('a moment on the map survives a backup round trip', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const [{ db }, { createTrip, addCity }, { addMoment, placeMoment }, exp] = await Promise.all(
      ['/src/lib/db.ts', '/src/lib/trips.ts', '/src/lib/moments.ts', '/src/lib/export.ts'].map(
        (p) => import(/* @vite-ignore */ p),
      ),
    );
    const trip = await createTrip('custom');
    const city = await addCity(trip, 'Rome', 'EUR', { tz: 'Europe/Rome' });
    const id = await addMoment({ tripId: trip, cityId: city, title: 'Rain, and a doorway' });
    await placeMoment(id, { lat: 41.9009, lng: 12.4833 });
    const saved = new Blob([await (await exp.buildZipBackup()).arrayBuffer()]);
    const { backup, files } = await exp.readBackupFile(saved);
    await placeMoment(id, null);
    await db.moments.delete(id);
    await exp.importBackup(backup, files);
    const back = await db.moments.get(id);
    return { lat: back.lat, lng: back.lng, title: back.title };
  });
  expect(result).toEqual({ lat: 41.9009, lng: 12.4833, title: 'Rain, and a doorway' });
});

// A moment that is part of a planned stop is shown at that stop, in that
// stop's leg — so the leg it says it belongs to has to be the stop's, however
// either side is edited. Otherwise the same afternoon reads an hour out, and
// the group it is listed under is not the one it claims.
test('a stop moved to another leg takes the moments that are part of it', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const [{ db }, trips, { addStop, updateStop, deleteStop }, moments, { instantToWall }] =
      await Promise.all(
        [
          '/src/lib/db.ts',
          '/src/lib/trips.ts',
          '/src/lib/stops.ts',
          '/src/lib/moments.ts',
          '/src/lib/tz.ts',
        ].map((p) => import(/* @vite-ignore */ p)),
      );
    const trip = await trips.createTrip('custom');
    const rome = await trips.addCity(trip, 'Rome', 'EUR', { tz: 'Europe/Rome' });
    const london = await trips.addCity(trip, 'London', 'GBP', { tz: 'Europe/London' });
    const stop = await addStop(trip, 'Pantheon', rome);
    const at = Date.parse('2026-06-15T12:30:00Z'); // 14:30 in Rome, 13:30 in London
    const id = await moments.addMoment({
      tripId: trip,
      cityId: rome,
      title: 'A busker',
      at,
      stopId: stop,
    });

    const shown = async () => {
      const cities = await db.cities.toArray();
      const m = await db.moments.get(id);
      const s = await db.stops.get(m.stopId ?? stop);
      return {
        sameLeg: m.cityId === s.cityId,
        leg: cities.find((c) => c.id === m.cityId)?.name ?? null,
        time: instantToWall(m.at, moments.zoneOf(m, cities)).slice(11, 16),
      };
    };
    const inRome = await shown();
    await updateStop(stop, { cityId: london });
    const inLondon = await shown();
    // A stop taken off the legs knows less than the moment does: the moment
    // keeps the leg it happened in rather than being emptied with it.
    await updateStop(stop, { cityId: null });
    const unassigned = await shown();
    // The stop's own deletion only lets go of the link; the leg stays put.
    await deleteStop(stop);
    const m = await db.moments.get(id);
    return { inRome, inLondon, unassigned, after: { stopId: m.stopId, cityId: m.cityId } };
  });
  expect(result.inRome).toEqual({ sameLeg: true, leg: 'Rome', time: '14:30' });
  expect(result.inLondon).toEqual({ sameLeg: true, leg: 'London', time: '13:30' });
  expect(result.unassigned.leg).toBe('London');
  expect(result.after.stopId).toBeNull();
});

// A moment that is part of a stop is shown at that stop's pin, so it keeps no
// place of its own — and a place it had before it was part of one never comes
// back on its own, days later, when the link or the stop goes.
test('a mapped moment linked to a stop keeps no place of its own', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const [{ db }, trips, { addStop, deleteStop }, { addMoment, updateMoment, placeMoment }] =
      await Promise.all(
        ['/src/lib/db.ts', '/src/lib/trips.ts', '/src/lib/stops.ts', '/src/lib/moments.ts'].map(
          (p) => import(/* @vite-ignore */ p),
        ),
      );
    const trip = await trips.createTrip('custom');
    const city = await trips.addCity(trip, 'Rome', 'EUR', { tz: 'Europe/Rome' });
    const stop = await addStop(trip, 'Pantheon', city);
    const id = await addMoment({ tripId: trip, cityId: city, title: 'Rain, and a doorway' });
    await placeMoment(id, { lat: 41.9009, lng: 12.4833 });
    const place = async () => {
      const m = await db.moments.get(id);
      return { stopId: m.stopId, lat: m.lat ?? null, lng: m.lng ?? null };
    };
    const own = await place();
    await updateMoment(id, { stopId: stop });
    const linked = await place();
    await updateMoment(id, { stopId: null });
    const unlinked = await place();
    // Linked again, then the stop itself goes.
    await updateMoment(id, { stopId: stop });
    await placeMoment(id, { lat: 41.9, lng: 12.48 });
    await deleteStop(stop);
    const gone = await place();
    return { own, linked, unlinked, gone };
  });
  expect(result.own).toEqual({ stopId: null, lat: 41.9009, lng: 12.4833 });
  expect(result.linked.lat).toBeNull();
  expect(result.linked.lng).toBeNull();
  expect(result.unlinked).toEqual({ stopId: null, lat: null, lng: null });
  expect(result.gone).toEqual({ stopId: null, lat: null, lng: null });
});

// The leg chips and the stop picker are two halves of one answer. Changing
// one used to leave the other reading something it would not save: the stop
// stayed picked behind a blank select, and the moment saved into a leg its
// stop was not on.
test('the leg and the stop it is part of are never left disagreeing', async ({ page }) => {
  const { trip, rome } = await romeAndDubai(page);
  // A stop on no leg at all belongs wherever the moment does; and a moment
  // captured with no leg of its own, to pick a leg's stop from.
  await page.evaluate(async (t) => {
    const [{ addStop }, { addMoment }] = await Promise.all(
      ['/src/lib/stops.ts', '/src/lib/moments.ts'].map((p) => import(/* @vite-ignore */ p)),
    );
    await addStop(t, 'Nowhere In Particular');
    await addMoment({ tripId: t, cityId: null, title: 'A door left open' });
  }, trip);
  await page.goto(`/#/trip/${trip}/stops`);

  // 1. Moving to another leg lets go of a stop that is not on it, in plain
  //    sight — the select reads what it would save.
  await page.getByRole('button', { name: 'What happened?' }).click();
  const sheet = page.locator('dialog.modal[open]');
  const picker = sheet.getByLabel('Part of a planned stop?');
  await sheet.getByRole('button', { name: 'Rome', exact: true }).click();
  await sheet.getByLabel('Place or event').fill('A courtyard concert');
  await picker.selectOption({ label: 'Rome Stop' });
  await sheet.getByRole('button', { name: 'Dubai', exact: true }).click();
  await expect(picker).toHaveValue('');

  // 2. A stop on no leg is offered whatever the chip says, and leaves it be.
  await picker.selectOption({ label: 'Nowhere In Particular' });
  await expect(sheet.getByRole('button', { name: 'Dubai', exact: true })).toHaveClass(/chip--on/);
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  // 3. A moment on no leg takes the leg of the stop it is made part of.
  await page.getByText('A door left open').click();
  await picker.selectOption({ label: 'Rome Stop' });
  await expect(sheet.getByRole('button', { name: 'Rome', exact: true })).toHaveClass(/chip--on/);
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  const saved = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const rows = await db.moments.toArray();
    const out = [];
    for (const m of rows.sort((a, b) => a.title.localeCompare(b.title))) {
      const s = m.stopId ? await db.stops.get(m.stopId) : null;
      out.push({
        title: m.title,
        stop: s?.name ?? null,
        stopLeg: s?.cityId ?? null,
        leg: m.cityId,
      });
    }
    return out;
  });
  expect(saved).toEqual([
    {
      title: 'A courtyard concert',
      stop: 'Nowhere In Particular',
      stopLeg: null,
      leg: saved[0].leg,
    },
    { title: 'A door left open', stop: 'Rome Stop', stopLeg: rome, leg: rome },
  ]);
  // The first kept the leg its chip showed, which its legless stop never took.
  expect(saved[0].leg).not.toBe(rome);
  expect(saved[0].leg).not.toBeNull();
});

// Two legs deleted, two zones kept: the moment's and the stop's. Making the
// moment part of that stop hands the stop's zone to the saved record, so the
// sheet has to read the time in that zone the moment it is picked — or the
// time you see while typing is not the time that gets listed.
test('a detached stop hands the sheet its zone, not just the saved record', async ({
  makeContext,
}) => {
  const context = await makeContext({ timezoneId: 'Europe/London' });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto('/');
  const trip = await page.evaluate(async () => {
    const [trips, { addStop, toggleVisited }, { addMoment }, { db }] = await Promise.all(
      ['/src/lib/trips.ts', '/src/lib/stops.ts', '/src/lib/moments.ts', '/src/lib/db.ts'].map(
        (p) => import(/* @vite-ignore */ p),
      ),
    );
    const trip = await trips.createTrip('custom');
    const rome = await trips.addCity(trip, 'Rome', 'EUR', { tz: 'Europe/Rome' });
    const dubai = await trips.addCity(trip, 'Dubai', 'AED', { tz: 'Asia/Dubai' });
    const stop = await addStop(trip, 'Dubai Stop', dubai);
    await toggleVisited(await db.stops.get(stop)); // only a visited stop keeps its zone
    // 12:30 UTC = 14:30 in Rome, 16:30 in Dubai.
    await addMoment({
      tripId: trip,
      cityId: rome,
      title: 'A door left open',
      at: Date.parse('2026-06-15T12:30:00Z'),
    });
    await trips.deleteCity(rome);
    await trips.deleteCity(dubai);
    return trip;
  });
  await page.goto(`/#/trip/${trip}/stops`);

  await page.getByText('A door left open').click();
  const sheet = page.locator('dialog.modal[open]');
  await expect(sheet.getByText(/, 14:30$/)).toBeVisible(); // Rome, its own kept zone
  await sheet.getByLabel('Part of a planned stop?').selectOption({ label: 'Dubai Stop' });
  await expect(sheet.getByText(/, 16:30$/)).toBeVisible(); // now read in the stop's
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  // What the list shows is what the sheet showed when it was saved.
  await expect(page.locator('.moment-row .stop-meta')).toContainText('16:30');
});

test('retrospective Moments keep unknown, approximate and date-only times through sync, prompts and ZIP restore', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  await phone.clock.setFixedTime(new Date('2026-11-05T12:00Z'));
  const id = await phone.evaluate(async () => {
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const id = await createTrip('custom');
    await addCity(id, 'Bologna', 'EUR', {
      tz: 'Europe/Rome',
      arrival: '2020-01-01T09:00',
      departure: '2020-01-02T18:00',
    });
    return id;
  });
  await phone.goto(`/#/trip/${id}/stops`);
  const sheet = phone.getByRole('dialog');
  await phone.getByRole('button', { name: 'What happened?' }).click();
  await expect(sheet.getByText('Event time unknown', { exact: true })).toBeVisible();
  await sheet.getByLabel('Place or event').fill('An undated courtyard concert');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await phone.getByRole('tab', { name: 'Visited', exact: true }).click();
  await expect(phone.locator('.moment-history')).toContainText('Event time unknown');
  await phone.getByRole('button', { name: /An undated courtyard concert/ }).click();
  await sheet.getByLabel('Why it mattered').fill('I remember the music, not the date.');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  for (const precision of ['date', 'approximate']) {
    await phone.getByRole('button', { name: 'What happened?' }).click();
    await sheet.getByLabel('Place or event').fill(`${precision} memory`);
    await sheet.getByRole('button', { name: 'change', exact: true }).click();
    await sheet.getByLabel('When did it happen?', { exact: true }).selectOption(precision);
    await expect(sheet.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    await expect(sheet.getByLabel('When', { exact: true })).toHaveValue('');
    await sheet.getByLabel('When', { exact: true }).fill('2020-01-01');
    expect(
      (await sheet.getByLabel('Why it mattered').boundingBox())!.height,
    ).toBeGreaterThanOrEqual(70);
    await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  }
  await expect(phone.locator('.moment-history .stop-meta')).toHaveCount(3);
  const labels = await phone.locator('.moment-history .stop-meta').allTextContents();
  expect(labels).toEqual(
    expect.arrayContaining([
      expect.stringContaining('time unknown'),
      expect.stringContaining('Around Wed 1 Jan'),
    ]),
  );
  await expect(phone.locator('.moment-history .stop-meta').last()).toContainText(
    'Event time unknown',
  );
  await phone.getByRole('button', { name: /date memory/ }).click();
  await expect(sheet.getByText('Wed 1 Jan · time unknown', { exact: true })).toBeVisible();
  await sheet.getByRole('button', { name: 'change', exact: true }).click();
  await expect(sheet.getByLabel('When did it happen?', { exact: true })).toHaveValue('date');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  const result = await mac.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const exp = await import('/src/lib/export.ts');
    const trip = (await db.trips.get(id))!;
    const cities = await db.cities.where('tripId').equals(id).toArray();
    const moments = await db.moments.where('tripId').equals(id).toArray();
    const pack = exp.buildTripPack({ trip, cities, stops: [], expenses: [], photos: [], moments });
    const prompt = exp.buildMemoryPrompt(trip, cities, [], [], moments);
    const zip = new Blob([await (await exp.buildZipBackup()).arrayBuffer()]);
    const { backup, files } = await exp.readBackupFile(zip);
    await db.moments.clear();
    await exp.importBackup(backup, files);
    const restored = await db.moments.toArray();
    return {
      pack,
      prompt,
      restored: restored.map((m) => ({ title: m.title, precision: m.timePrecision })),
    };
  }, id);
  expect(result.pack).toContain('Event time unknown, Bologna: **An undated courtyard concert**');
  expect(result.pack).toContain('Around Wed 1 Jan, Bologna: **approximate memory**');
  expect(result.pack).not.toContain('5 Nov');
  expect(result.prompt).toContain('Event time unknown');
  expect(result.prompt).toContain('Approximate dates are estimates');
  expect(result.restored).toEqual(
    expect.arrayContaining([
      { title: 'An undated courtyard concert', precision: 'unknown' },
      { title: 'date memory', precision: 'date' },
      { title: 'approximate memory', precision: 'approximate' },
    ]),
  );
});

test('both journal photographs open enlarged, the right one each time, and close to the same place', async ({
  page,
}) => {
  await page.goto('/');
  const t = await seedWalkthrough(page);
  await page.goto(`/#/trip/${t.trip}/plan`);
  await page.getByRole('tab', { name: 'Journal' }).click();
  const viewer = page.getByRole('dialog', { name: 'Photograph' });
  const pane = page.locator('.screen-body');
  const scroll = () => pane.evaluate((e) => e.scrollTop);
  const hashOf = (id: string) =>
    page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const { sha256Hex } = await import(/* @vite-ignore */ '/src/lib/photos.ts');
      return sha256Hex(await (await db.photos.get(id))!.blob.arrayBuffer());
    }, id);
  const shown = () =>
    viewer.locator('img').evaluate(async (img: HTMLImageElement) => {
      const { sha256Hex } = await import(/* @vite-ignore */ '/src/lib/photos.ts' as string);
      return sha256Hex(await (await fetch(img.src)).arrayBuffer());
    });

  for (const [label, caption, id, how] of [
    ['Enlarge photo of Courtyard music', 'Courtyard music', t.inline, 'button'],
    ['Enlarge photo of Market hall', 'Market hall', t.leftover, 'escape'],
  ] as const) {
    const open = page.getByRole('button', { name: label });
    await open.scrollIntoViewIfNeeded();
    await expect(open.locator('img')).toBeVisible();
    // A lazy thumbnail can change the button's height before the tap.
    await open.locator('img').evaluate((img: HTMLImageElement) => img.decode());
    await open.scrollIntoViewIfNeeded();
    const at = await scroll();
    expect(at).toBeGreaterThan(0);
    // With the keyboard as well as a tap.
    if (how === 'escape') {
      await open.focus();
      await page.keyboard.press('Enter');
    } else await open.click();
    await expect(viewer.getByRole('heading', { name: caption })).toBeVisible();
    await expect(viewer.locator('img')).toBeVisible();
    expect(await shown()).toBe(await hashOf(id));
    // Enlarged: as wide as the sheet, and wider when zoomed.
    const width = () => viewer.locator('img').evaluate((i) => i.getBoundingClientRect().width);
    const fit = await width();
    expect(fit).toBeGreaterThan(250);
    await viewer.getByRole('button', { name: 'Zoom in' }).click();
    expect(await width()).toBeGreaterThan(fit * 2);
    await viewer.getByRole('button', { name: 'Fit to screen' }).click();
    if (how === 'escape') await page.keyboard.press('Escape');
    else await viewer.getByRole('button', { name: 'Close photo' }).click();
    await expect(viewer).toHaveCount(0);
    expect(Math.abs((await scroll()) - at)).toBeLessThanOrEqual(1);
    await expect(open).toBeFocused();
  }
  // The text, its placeholder and the captions are as they were.
  await expect(page.locator('.journal-photo figcaption')).toHaveText([
    'Courtyard music',
    'Market hall',
  ]);
  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.trips.get(id))!.journalText!.match(/\[photo: P-[0-9a-f]{6}\]/g)?.length;
    }, t.trip),
  ).toBe(1);
});
