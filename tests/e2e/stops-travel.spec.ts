import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { FakeNas, device, sync } from './nas-fake';

async function seed(page: Page) {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  if (!page.url().startsWith('http')) await page.goto('/');
  return page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const { importStopsFromPlan } = await import('/src/lib/stops.ts');
    const id = await createTrip('custom');
    const cityId = await addCity(id, 'Bologna', 'EUR', { tz: 'Europe/Rome' });
    const plan =
      '# Bologna\n## Route\n### Piazza Maggiore\nLocation: 44.4938, 11.3426\nThe square.\n### Archiginnasio\nLocation: 44.4935, 11.3431\nThe courtyard.\n### Due Torri\nKeep for another visit.';
    await updateTrip(id, { planText: plan });
    await importStopsFromPlan(id, plan, [], await db.cities.where('tripId').equals(id).toArray());
    return { id, cityId, stops: await db.stops.where('tripId').equals(id).sortBy('order') };
  });
}

test('a stop launches Google Maps from list, detail and map without marking a visit', async ({
  page,
  context,
}) => {
  const { id, stops } = await seed(page);
  await page.goto(`/#/trip/${id}/stops`);
  const go = page.getByRole('link', { name: 'Go to Piazza Maggiore in Google Maps' });
  await expect(go).toHaveAttribute(
    'href',
    'https://www.google.com/maps/dir/?api=1&destination=44.4938%2C11.3426',
  );
  // Exercise the handoff without contacting Google or exposing any real trip.
  await context.route('https://www.google.com/maps/**', (r) =>
    r.fulfill({ body: 'Synthetic Google Maps handoff' }),
  );
  const opened = context.waitForEvent('page');
  await go.click();
  const maps = await opened;
  await maps.waitForLoadState();
  expect(maps.url()).toBe('https://www.google.com/maps/dir/?api=1&destination=44.4938%2C11.3426');
  await maps.close();
  await page.getByRole('button', { name: 'Piazza Maggiore notes' }).click();
  await expect(
    page.getByRole('link', { name: 'Directions in Google Maps', exact: true }),
  ).toHaveAttribute('href', /destination=44.4938%2C11.3426/);
  await page.getByRole('button', { name: 'Back to Stops' }).click();
  await page.getByRole('tab', { name: 'Map', exact: true }).click();
  await page.locator('.leaflet-marker-icon[title="Piazza Maggiore"]').click();
  await expect(
    page.getByRole('link', { name: 'Directions in Google Maps', exact: true }),
  ).toHaveAttribute('href', /destination=44.4938%2C11.3426/);
  expect(
    await page.evaluate(async (stopId) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.stops.get(stopId))!.visited;
    }, stops[0].id),
  ).toBe(false);
});

test('actual visit order, late correction and export remain separate from the plan, offline', async ({
  page,
  context,
}) => {
  const { id, stops } = await seed(page);
  await page.goto(`/#/trip/${id}/stops`);
  const rows = page.locator('.stop-list > .stop-row');
  await rows
    .filter({ hasText: 'Archiginnasio' })
    .getByRole('button', { name: 'Mark visited' })
    .click();
  await rows
    .filter({ hasText: 'Piazza Maggiore' })
    .getByRole('button', { name: 'Mark visited' })
    .click();
  await page.getByRole('tab', { name: 'Visited', exact: true }).click();
  await expect(page.locator('.visit-history .stop-name')).toHaveText([
    '1. Archiginnasio',
    '2. Piazza Maggiore',
  ]);
  await page.evaluate(async (id) => {
    const { updateTrip } = await import('/src/lib/trips.ts');
    await updateTrip(id, { status: 'done' });
  }, id);
  await context.setOffline(true);
  // A post-trip correction uses the city's clock, including on a phone in another zone.
  await page.locator('.visit-history button', { hasText: 'Piazza Maggiore' }).click();
  await page.getByRole('button', { name: 'Change visit time' }).click();
  await page.getByLabel('Actual visit time').fill('2026-10-16T10:00');
  await page.getByRole('button', { name: 'Save visit time' }).click();
  await expect(page.getByText('Fri 16 Oct, 10:00', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to Stops' }).click();
  await expect(page.locator('.visit-history .stop-name')).toHaveText([
    '1. Piazza Maggiore',
    '2. Archiginnasio',
  ]);
  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await expect(rows.locator('.stop-name')).toHaveText([
    'Piazza Maggiore',
    'Archiginnasio',
    'Due Torri',
  ]);
  await expect(
    rows.filter({ hasText: 'Due Torri' }).getByRole('button', { name: 'Mark visited' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Export', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download trip pack (.md)' }).click();
  const file = await download;
  const pack = readFileSync((await file.path())!, 'utf8');
  const history = pack.split('## Places visited')[1];
  expect(history.indexOf('Piazza Maggiore')).toBeLessThan(history.indexOf('Archiginnasio'));
  expect(history).not.toContain('Due Torri');
  expect(pack).toContain('### Due Torri');
  await context.setOffline(false);
  const data = await page.evaluate(
    async ({ id, stopId }) => {
      const { db } = await import('/src/lib/db.ts');
      const { buildDataBackup } = await import('/src/lib/export.ts');
      return { stop: await db.stops.get(stopId), backup: await buildDataBackup(), id };
    },
    { id, stopId: stops[0].id },
  );
  expect(data.stop!.visitedAt).toBe(Date.parse('2026-10-16T08:00:00Z'));
  expect(data.backup.stops.find((s) => s.id === stops[0].id)).toMatchObject({
    visited: true,
    visitedAt: data.stop!.visitedAt,
    order: 0,
  });
});

test('missing pins use a city-qualified search and can be corrected without a mouse', async ({
  page,
}) => {
  const { id } = await seed(page);
  await page.goto(`/#/trip/${id}/stops`);
  await expect(page.getByRole('link', { name: 'Find Due Torri in Google Maps' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps/search/?api=1&query=Due+Torri%2C+Bologna',
  );
  await page.getByRole('button', { name: 'Due Torri notes' }).click();
  await page.getByText('Map location', { exact: true }).click();
  await page.getByLabel('Latitude', { exact: true }).fill('91');
  await page.getByLabel('Longitude', { exact: true }).fill('11.3467');
  await page.getByRole('button', { name: 'Save map location' }).click();
  await expect(page.getByRole('alert')).toContainText('latitude');
  await page.getByLabel('Latitude', { exact: true }).fill('44.4943');
  await page.getByRole('button', { name: 'Save map location' }).click();
  await expect(
    page.getByRole('link', { name: 'Directions in Google Maps', exact: true }),
  ).toHaveAttribute('href', /destination=44.4943%2C11.3467/);
  await page.getByRole('button', { name: 'Remove map location' }).click();
  await expect(page.getByRole('link', { name: 'Find in Google Maps', exact: true })).toBeVisible();
});

test('Stops views support arrow keys, labelled panels and restored focus', async ({ page }) => {
  const { id } = await seed(page);
  await page.goto(`/#/trip/${id}/stops`);
  const list = page.getByRole('tab', { name: 'List', exact: true });
  await list.focus();
  await list.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Map', exact: true })).toBeFocused();
  await page.getByRole('tab', { name: 'Map', exact: true }).press('End');
  await expect(page.getByRole('tab', { name: 'Visited', exact: true })).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Visited', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Visited', exact: true }).press('Home');
  await expect(list).toBeFocused();
  await page.getByRole('button', { name: 'Piazza Maggiore notes' }).click();
  await page.getByRole('button', { name: 'Back to Stops' }).click();
  await expect(page.getByRole('button', { name: 'Piazza Maggiore notes' })).toBeFocused();
});

test('historical places stay separate from Moments and linked memories remain accessible', async ({
  page,
}) => {
  const { id, cityId, stops } = await seed(page);
  await page.evaluate(
    async ({ id, cityId, stops }) => {
      const { db } = await import('/src/lib/db.ts');
      const { addMoment } = await import('/src/lib/moments.ts');
      await db.stops.update(stops[0].id, { visited: true });
      await db.stops.update(stops[1].id, {
        visited: true,
        visitedAt: Date.parse('2026-10-16T12:00Z'),
      });
      await addMoment({
        tripId: id,
        cityId,
        title: 'A courtyard concert',
        at: Date.parse('2026-10-16T09:00Z'),
        stopId: stops[1].id,
      });
      await addMoment({
        tripId: id,
        cityId,
        title: 'An unexpected market',
        at: Date.parse('2026-10-16T10:00Z'),
      });
    },
    { id, cityId, stops },
  );
  await page.evaluate(async (id) => {
    const { updateTrip } = await import('/src/lib/trips.ts');
    await updateTrip(id, {
      nameManual: 'London → Barcelona → Bologna → London: a historical trip',
    });
  }, id);
  await page.goto(`/#/trip/${id}/stops`);
  await page.getByRole('tab', { name: 'Visited', exact: true }).click();
  await expect(page.locator('.visit-history .stop-name')).toHaveText([
    '1. Archiginnasio',
    'Piazza Maggiore',
  ]);
  expect(
    await page.evaluate(() => {
      const shell = document.querySelector('.app-shell')!.getBoundingClientRect();
      return [
        ...document.querySelectorAll(
          '.screen-body, .visit-history .stop-row, .moment-history .stop-row',
        ),
      ].every((e) => e.getBoundingClientRect().right <= shell.right + 1);
    }),
  ).toBe(true);
  await expect(page.locator('.moment-history .stop-name')).toHaveText([
    'A courtyard concert',
    'An unexpected market',
  ]);
  await page.locator('.visit-history button', { hasText: 'Archiginnasio' }).click();
  await page
    .getByRole('region', { name: 'Moments at this place' })
    .getByRole('button', { name: 'A courtyard concert' })
    .click();
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: 'Moment', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Back to Stops' }).click();
  await expect(page.locator('.visit-history button', { hasText: 'Piazza Maggiore' })).toContainText(
    'Visit time unknown',
  );
  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: 'Reorder plan' }).click();
  await page
    .locator('.stop-row', { hasText: 'Piazza Maggiore' })
    .getByRole('button', { name: 'Move down' })
    .click();
  await page.getByRole('tab', { name: 'Visited', exact: true }).click();
  await expect(page.locator('.visit-history .stop-name')).toHaveText([
    '1. Archiginnasio',
    'Piazza Maggiore',
  ]);
});

test('a corrected visit syncs with an independent note edit and survives ZIP restore on a fresh device', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { id, stops } = await seed(phone);
  const stopId = stops[0].id;
  await phone.evaluate(async (stopId) => {
    const { db } = await import('/src/lib/db.ts');
    await db.stops.update(stopId, { visited: true, visitedAt: Date.parse('2026-10-16T12:00Z') });
  }, stopId);
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  await mac.evaluate(async (stopId) => {
    const { updateStop } = await import('/src/lib/stops.ts');
    await updateStop(stopId, { notes: 'Keep the courtyard entrance for next time.' });
  }, stopId);
  await phone.evaluate(async (stopId) => {
    const { setVisitTime } = await import('/src/lib/stops.ts');
    await setVisitTime(stopId, Date.parse('2026-10-16T08:00Z'));
  }, stopId);
  expect((await sync(mac)).ok).toBe(true);
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  const zipBytes = await phone.evaluate(async () => {
    const { buildZipBackup } = await import('/src/lib/export.ts');
    return Array.from(new Uint8Array(await (await buildZipBackup()).arrayBuffer()));
  });
  const fresh = await (await makeContext()).newPage();
  await fresh.goto('/');
  await fresh.evaluate(async (bytes) => {
    const { readBackupFile, importBackup } = await import('/src/lib/export.ts');
    const { backup, files } = await readBackupFile(new Blob([new Uint8Array(bytes)]));
    await importBackup(backup, files);
  }, zipBytes);
  for (const page of [phone, mac, fresh]) {
    const row = await page.evaluate(async (stopId) => {
      const { db } = await import('/src/lib/db.ts');
      return db.stops.get(stopId);
    }, stopId);
    expect(row).toMatchObject({
      visited: true,
      visitedAt: Date.parse('2026-10-16T08:00Z'),
      notes: 'Keep the courtyard entrance for next time.',
      lat: 44.4938,
      lng: 11.3426,
      order: 0,
    });
    await page.goto(`/#/trip/${id}/stops`);
    await page.getByRole('tab', { name: 'Visited', exact: true }).click();
    await expect(page.locator('.visit-history .stop-name')).toHaveText(['1. Piazza Maggiore']);
  }
});

test('reopening a stop shows the pin and note as they are now, not as they were', async ({
  page,
}) => {
  const { id, stops } = await seed(page);
  const stopId = stops[0].id;
  await page.goto(`/#/trip/${id}/stops`);
  await page.getByRole('button', { name: 'Piazza Maggiore notes' }).click();
  await page.getByText('Map location', { exact: true }).click();
  await expect(page.getByLabel('Latitude', { exact: true })).toHaveValue('44.4938');
  await page.getByRole('button', { name: 'Back to Stops' }).click();
  // The pin moves and the note changes while the detail is closed: a drag on
  // the map, another device's sync, a restored backup.
  await page.evaluate(async (stopId) => {
    const { placeStop, updateStop } = await import('/src/lib/stops.ts');
    await placeStop(stopId, { lat: 44.5, lng: 11.35 });
    await updateStop(stopId, { notes: 'Enter from the north arcade.' });
  }, stopId);
  await page.getByRole('button', { name: 'Piazza Maggiore notes' }).click();
  await expect(page.getByLabel('Notes', { exact: true })).toHaveValue(
    'Enter from the north arcade.',
  );
  await page.getByText('Map location', { exact: true }).click();
  await expect(page.getByLabel('Latitude', { exact: true })).toHaveValue('44.5');
  await expect(page.getByLabel('Longitude', { exact: true })).toHaveValue('11.35');
  // Saving what is on screen must keep the moved pin, not put the old one back.
  await page.getByRole('button', { name: 'Save map location' }).click();
  await expect(
    page.getByRole('link', { name: 'Directions in Google Maps', exact: true }),
  ).toHaveAttribute('href', /destination=44.5%2C11.35/);
  await page.getByRole('button', { name: 'Back to Stops' }).click();
  await expect(
    page.getByRole('link', { name: 'Go to Piazza Maggiore in Google Maps' }),
  ).toHaveAttribute('href', 'https://www.google.com/maps/dir/?api=1&destination=44.5%2C11.35');
  expect(
    await page.evaluate(async (stopId) => {
      const { db } = await import('/src/lib/db.ts');
      return db.stops.get(stopId);
    }, stopId),
  ).toMatchObject({ lat: 44.5, lng: 11.35, notes: 'Enter from the north arcade.' });
});

test('deleting the last place from Visited leaves Stops usable, not stuck on an empty view', async ({
  page,
}) => {
  const { id, stops } = await seed(page);
  await page.evaluate(
    async (ids) => {
      const { deleteStop } = await import('/src/lib/stops.ts');
      for (const stopId of ids) await deleteStop(stopId);
    },
    [stops[1].id, stops[2].id],
  );
  await page.goto(`/#/trip/${id}/stops`);
  await page.getByRole('button', { name: 'Mark visited' }).click();
  await page.getByRole('tab', { name: 'Visited', exact: true }).click();
  await page.locator('.visit-history button', { hasText: 'Piazza Maggiore' }).click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Delete stop' }).click();
  // Nothing left to show, so Stops must offer the way back in — the remembered
  // view cannot be a dead end, on this visit or after a reload.
  for (const reloaded of [false, true]) {
    if (reloaded) await page.reload();
    await expect(page.getByPlaceholder('Add a stop')).toBeVisible();
    await expect(page.getByRole('button', { name: /Extract 3 stops from the plan/ })).toBeVisible();
  }
  await page.getByRole('button', { name: /Extract 3 stops from the plan/ }).click();
  // With places again, the remembered view and its selector come back.
  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await expect(page.locator('.stop-list > .stop-row')).toHaveCount(3);
});

test('an old trip records a visit without inventing today, and a mistaken time can be cleared', async ({
  page,
}) => {
  const { id, cityId, stops } = await seed(page);
  // A legs-based trip: the dates live on the leg, not in the trip's fallback.
  await page.evaluate(async (cityId) => {
    const { updateCity } = await import('/src/lib/trips.ts');
    await updateCity(cityId, { arrival: '2020-01-01T10:00', departure: '2020-01-02T18:00' });
  }, cityId);
  await page.goto(`/#/trip/${id}/stops`);
  await page
    .locator('.stop-row', { hasText: 'Piazza Maggiore' })
    .getByRole('button', { name: 'Mark visited', exact: true })
    .click();
  await page.getByRole('tab', { name: 'Visited', exact: true }).click();
  await expect(page.locator('.visit-history .stop-name')).toHaveText(['Piazza Maggiore']);
  await page.locator('.visit-history button', { hasText: 'Piazza Maggiore' }).click();
  await page.getByRole('button', { name: 'Change visit time' }).click();
  await page.getByLabel('Actual visit time').fill('2020-01-02T10:00');
  await page.getByRole('button', { name: 'Save visit time' }).click();
  await page.getByRole('button', { name: 'Change visit time' }).click();
  await page.getByRole('button', { name: 'Clear visit time', exact: true }).click();
  const saved = await page.evaluate(async (stopId) => {
    const { buildDataBackup } = await import('/src/lib/export.ts');
    return (await buildDataBackup()).stops.find((s) => s.id === stopId);
  }, stops[0].id);
  expect(saved).toMatchObject({ visited: true, order: 0 });
  expect(saved).not.toHaveProperty('visitedAt');
});

test('sync while a stop is open cannot overwrite newer notes or pins, and autosave resumes after review', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { id, stops } = await seed(phone);
  const stopId = stops[0].id;
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  await phone.goto(`/#/trip/${id}/stops/${stopId}`);
  await expect(phone.getByLabel('Notes', { exact: true })).toHaveValue('The square.');
  await mac.evaluate(async (stopId) => {
    const { updateStop, placeStop } = await import('/src/lib/stops.ts');
    await updateStop(stopId, { notes: 'Synced entrance instructions.' });
    await placeStop(stopId, { lat: 44.5, lng: 11.35 });
  }, stopId);
  expect((await sync(mac)).ok).toBe(true);
  expect((await sync(phone)).ok).toBe(true);
  // The rendered draft is stale. The write itself must compare with storage,
  // rather than depending on the live query having refreshed in time.
  await phone.getByLabel('Notes', { exact: true }).fill('The square. My stale addition.');
  await expect(phone.getByRole('alert')).toContainText('changed elsewhere');
  await expect(phone.getByLabel('Notes', { exact: true })).toHaveValue(
    'The square. My stale addition.',
  );
  const read = () =>
    phone.evaluate(async (stopId) => {
      const { db } = await import('/src/lib/db.ts');
      return db.stops.get(stopId);
    }, stopId);
  expect(await read()).toMatchObject({
    notes: 'Synced entrance instructions.',
    lat: 44.5,
    lng: 11.35,
  });
  await phone.getByRole('button', { name: 'Reload saved details (discards draft)' }).click();
  await expect(phone.getByLabel('Notes', { exact: true })).toHaveValue(
    'Synced entrance instructions.',
  );
  await phone.getByLabel('Notes', { exact: true }).fill('');
  await phone
    .getByLabel('Notes', { exact: true })
    .pressSequentially('Synced entrance instructions. Keep the archway.');
  await expect
    .poll(async () => (await read())?.notes)
    .toBe('Synced entrance instructions. Keep the archway.');
  await phone.getByText('Map location', { exact: true }).click();
  await phone.getByLabel('Latitude', { exact: true }).fill('44.6');
  // A remote removal is an edit too. Saving must not resurrect the old pin.
  await mac.evaluate(async (stopId) => {
    const { placeStop } = await import('/src/lib/stops.ts');
    await placeStop(stopId, null);
  }, stopId);
  expect((await sync(mac)).ok).toBe(true);
  expect((await sync(phone)).ok).toBe(true);
  await phone.getByRole('button', { name: 'Save map location' }).click();
  await expect(phone.getByRole('alert')).toContainText('changed elsewhere');
  await expect(phone.getByLabel('Latitude', { exact: true })).toHaveValue('44.6');
  expect(await read()).not.toHaveProperty('lat');
  await phone.getByRole('button', { name: 'Reload saved details (discards draft)' }).click();
  await expect(phone.getByLabel('Latitude', { exact: true })).toHaveValue('');
  await phone.getByLabel('Latitude', { exact: true }).fill('44.7');
  await phone.getByLabel('Longitude', { exact: true }).fill('11.7');
  await phone.getByRole('button', { name: 'Save map location' }).click();
  await expect.poll(async () => (await read())?.lat).toBe(44.7);
  // Unrelated fields do not cause false conflicts in a notes-only autosave.
  await phone.getByLabel('Notes', { exact: true }).fill('Reviewed note.');
  await expect.poll(async () => (await read())?.notes).toBe('Reviewed note.');
});

test('removing a pin from an open editor cannot erase a pin moved elsewhere', async ({ page }) => {
  const { id, stops } = await seed(page);
  await page.goto(`/#/trip/${id}/stops/${stops[0].id}`);
  await page.getByText('Map location', { exact: true }).click();
  await expect(page.getByLabel('Latitude', { exact: true })).toHaveValue('44.4938');
  await page.evaluate(async (stopId) => {
    const { placeStop } = await import('/src/lib/stops.ts');
    await placeStop(stopId, { lat: 44.8, lng: 11.8 });
  }, stops[0].id);
  await page.getByRole('button', { name: 'Remove map location' }).click();
  await expect(page.getByRole('alert')).toContainText('changed elsewhere');
  expect(
    await page.evaluate(async (stopId) => {
      const { db } = await import('/src/lib/db.ts');
      return db.stops.get(stopId);
    }, stops[0].id),
  ).toMatchObject({ lat: 44.8, lng: 11.8 });
});

test('deleted stop writes fail and NAS deletion keeps the open drafts recoverable', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const { id, stops } = await seed(phone);
  const stopId = stops[0].id;
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  await phone.goto(`/#/trip/${id}/stops/${stopId}`);
  await expect(phone.getByLabel('Notes', { exact: true })).toHaveValue('The square.');
  await phone.getByText('Map location', { exact: true }).click();
  await phone.getByLabel('Latitude', { exact: true }).fill('44.6789');
  await mac.evaluate(async (stopId) => {
    const { deleteStop } = await import('/src/lib/stops.ts');
    await deleteStop(stopId);
  }, stopId);
  expect((await sync(mac)).ok).toBe(true);
  expect((await sync(phone)).ok).toBe(true);
  await expect(phone.getByRole('alert')).toContainText('deleted elsewhere');
  await expect(phone.getByLabel('Notes draft', { exact: true })).toHaveValue('The square.');
  await expect(phone.getByLabel('Latitude draft', { exact: true })).toHaveValue('44.6789');
  await expect(phone.getByText('Saved ✓', { exact: true })).toHaveCount(0);
  const results = await phone.evaluate(async (stopId) => {
    const { updateStop, placeStop, setVisitTime } = await import('/src/lib/stops.ts');
    const { db } = await import('/src/lib/db.ts');
    const writes = [
      () => updateStop(stopId, { notes: 'Never recreate this stop' }),
      () => updateStop(stopId, { cityId: null }),
      () => placeStop(stopId, { lat: 44, lng: 11 }),
      () => placeStop(stopId, null),
      () => setVisitTime(stopId, Date.now()),
    ];
    const errors = [];
    for (const write of writes) {
      try {
        await write();
        errors.push('false success');
      } catch (err) {
        errors.push((err as Error).message);
      }
    }
    return { errors, exists: !!(await db.stops.get(stopId)) };
  }, stopId);
  expect(results.exists).toBe(false);
  expect(results.errors).toHaveLength(5);
  for (const error of results.errors) expect(error).toContain('deleted elsewhere');
  await phone
    .locator('.stop-detail')
    .getByRole('button', { name: 'Back to Stops', exact: true })
    .click();
  await expect(phone.getByRole('button', { name: /Archiginnasio/ }).first()).toBeVisible();
});

// Folding follows the trip, not a setting: a city you have left folds, the one
// you are in stays open, and a fold of your own outlasts opening a stop.
test('while travelling, finished cities and documents start folded and a choice survives opening a stop', async ({
  makeContext,
}) => {
  const context = await makeContext({ timezoneId: 'UTC' });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.clock.setFixedTime(new Date('2027-03-10T12:00:00Z'));
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.goto('/');
  const ids = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const { addStop, toggleVisited } = await import('/src/lib/stops.ts');
    const make = async (veronaLeaves?: string) => {
      const id = await createTrip('custom');
      await updateTrip(id, {
        outbound: { at: '2027-03-12T06:00', tz: 'Europe/London', hub: 'STN' },
      });
      const verona = await addCity(id, 'Verona', 'EUR', {
        tz: 'Europe/Rome',
        arrival: '2027-03-12T09:35',
        ...(veronaLeaves ? { departure: veronaLeaves } : {}),
      });
      const tirana = await addCity(id, 'Tirana', 'ALL', {
        tz: 'Europe/Tirane',
        arrival: '2027-03-14T11:30',
        departure: '2027-03-16T18:00',
      });
      const durres = await addCity(id, 'Durrës', 'ALL', { tz: 'Europe/Tirane' });
      for (const [name, leg] of [
        ['Arena', verona],
        ['Castelvecchio', verona],
        ['Pyramid', tirana],
        ["Bunk'Art", tirana],
        ['Amphitheatre', durres],
      ] as const)
        await addStop(id, name, leg);
      const arena = (await db.stops.where('tripId').equals(id).toArray()).find(
        (s) => s.name === 'Arena',
      )!;
      await toggleVisited(arena, Date.parse('2027-03-12T15:00:00Z'));
      return id;
    };
    const dateOnly = await createTrip('custom');
    await updateTrip(dateOnly, { outbound: { day: '2027-03-12', tz: 'Europe/London' } });
    const tight = await make('2027-03-12T10:00');
    const departure = {
      at: '2027-03-12T10:00',
      tz: 'Europe/London',
      hub: 'STN',
      mode: 'flight' as const,
      transferAt: '09:00',
      transferArr: '09:50',
      transferRef: 'COACH',
      bufferMin: 60,
    };
    await updateTrip(tight, { outbound: departure });
    const first = (await db.cities.where('tripId').equals(tight).sortBy('order'))[0];
    await db.cities.update(first.id, { tz: 'Europe/London', exit: departure });
    const planned = await make('2027-03-12T10:00');
    const ride = {
      ...departure,
      transferAt: '08:00',
      transferArr: '08:30',
      transferRef: undefined,
    };
    await updateTrip(planned, { outbound: ride });
    const leg = (await db.cities.where('tripId').equals(planned).sortBy('order'))[0];
    await db.cities.update(leg.id, { tz: 'Europe/London', exit: ride });
    return {
      trip: await make('2027-03-14T10:00'),
      untimed: await make(),
      dateOnly,
      tight,
      planned,
    };
  });
  const group = (city: string) => page.locator('details.stop-group', { hasText: city });
  const docs = page
    .getByRole('region', { name: 'Tickets and documents' })
    .locator('details.docs-fold');

  // Before the trip: every city open, and the documents open.
  await page.goto(`/#/trip/${ids.trip}/stops`);
  for (const city of ['Verona', 'Tirana', 'Durrës'])
    await expect(group(city)).toHaveJSProperty('open', true);
  await page.goto(`/#/trip/${ids.trip}/plan`);
  await expect(docs).toHaveJSProperty('open', true);

  const ready = page.locator('details', {
    has: page.locator('summary', { hasText: 'Getting ready' }),
  });
  await page.goto(`/#/trip/${ids.dateOnly}/plan`);
  await expect(ready).toHaveJSProperty('open', true);
  await page.clock.setFixedTime(new Date('2027-03-12T09:20:00Z'));
  await page.goto(`/#/trip/${ids.planned}/plan`);
  await expect(docs).toHaveJSProperty('open', true);
  await expect(ready).toHaveJSProperty('open', true);
  await page.goto(`/#/trip/${ids.planned}/stops`);
  await expect(group('Verona')).toHaveJSProperty('open', true);
  // The same timed rides now have a held return ticket for the other direction.
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const trip = (await db.trips.get(id))!;
    await db.trips.update(id, {
      outbound: { ...trip.outbound, coveredBy: 'transfer-uk:back' },
      homeward: { ...trip.homeward, transferRef: 'RETURN' },
    });
    const leg = (await db.cities.where('tripId').equals(id).sortBy('order'))[0];
    await db.cities.update(leg.id, {
      exit: { ...leg.exit, coveredBy: `transfer-in:${leg.id}` },
      entry: { ...leg.entry, transferRef: 'RETURN' },
    });
  }, ids.planned);
  await expect(group('Verona')).toHaveJSProperty('open', false);
  await page.goto(`/#/trip/${ids.planned}/plan`);
  await expect(docs).toHaveJSProperty('open', false);
  await expect(ready).toHaveJSProperty('open', false);
  await page.goto(`/#/trip/${ids.tight}/plan`);
  await expect(docs).toHaveJSProperty('open', true);
  await expect(ready).toHaveJSProperty('open', true);
  await page.goto(`/#/trip/${ids.tight}/stops`);
  await expect(group('Verona')).toHaveJSProperty('open', true);
  await page.goto(`/#/trip/${ids.trip}/plan`);

  // During the second leg.
  await page.clock.setFixedTime(new Date('2027-03-15T12:00:00Z'));
  await page.reload();
  await expect(docs).toHaveJSProperty('open', false);
  await expect(page.getByRole('region', { name: 'Before you go' })).toBeVisible();
  await page.goto(`/#/trip/${ids.trip}/stops`);
  await expect(group('Verona')).toHaveJSProperty('open', false);
  await expect(group('Verona').locator('summary')).toHaveText(/Verona\s*2 stops · 1 visited/);
  await expect(page.getByRole('button', { name: 'Castelvecchio' })).toBeHidden();
  await expect(group('Tirana')).toHaveJSProperty('open', true);
  await expect(group('Durrës')).toHaveJSProperty('open', true);
  // A city with no departure time is never taken to be over.
  await page.goto(`/#/trip/${ids.untimed}/stops`);
  await expect(group('Verona')).toHaveJSProperty('open', true);
  await page.goto(`/#/trip/${ids.trip}/stops`);

  // Your own choice wins, across opening a stop and coming back.
  await group('Verona').locator('summary').click();
  await group('Tirana').locator('summary').click();
  await expect(group('Verona')).toHaveJSProperty('open', true);
  await expect(group('Tirana')).toHaveJSProperty('open', false);
  await page.getByRole('button', { name: 'Castelvecchio' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'Amphitheatre' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(group('Verona')).toHaveJSProperty('open', true);
  await expect(group('Tirana')).toHaveJSProperty('open', false);
  await page.goto(`/#/trip/${ids.trip}/plan`);
  await docs.locator('summary').click();
  await expect(docs).toHaveJSProperty('open', true);
  await page.goto(`/#/trip/${ids.trip}/stops`);
  await expect(group('Tirana')).toHaveJSProperty('open', false);
  await page.goto(`/#/trip/${ids.trip}/plan`);
  await expect(docs).toHaveJSProperty('open', true);

  // Reordering shows every group; done, the folds are as they were.
  await page.goto(`/#/trip/${ids.trip}/stops`);
  await page.getByRole('button', { name: 'Reorder plan' }).click();
  for (const city of ['Verona', 'Tirana', 'Durrës'])
    await expect(group(city)).toHaveJSProperty('open', true);
  await expect(page.getByRole('button', { name: 'Move up' })).toHaveCount(5);
  await group('Verona').locator('summary').click();
  await expect(group('Verona')).toHaveJSProperty('open', true);
  await page.getByRole('button', { name: 'Done reordering' }).click();
  await expect(group('Tirana')).toHaveJSProperty('open', false);
  await expect(group('Verona')).toHaveJSProperty('open', true);
  await context.close();
});

// Family: what folds by itself folds from the trip's own start — leaving home
// where its time is known (for a booked ride to the airport, setting off for
// that ride), else the first day — and from the time now, on every screen that
// folds (documents, a city's Stops, Getting ready), also after the phone has
// slept with the page open and as the clock ticks over with it open. Only your
// own choice overrides that: a line just added is shown, until you come back
// to the app or the trip starts.
test('a fold follows the trip start and the time now, and only your choice overrides it', async ({
  makeContext,
}) => {
  const context = await makeContext({ timezoneId: 'UTC' });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.clock.setFixedTime(new Date('2027-03-11T12:00:00Z'));
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
  await page.goto('/');
  const trip = await page.evaluate(async () => {
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const { addStop } = await import('/src/lib/stops.ts');
    const id = await createTrip('custom');
    // Leaving home has no time; the first timed departure is days in.
    await updateTrip(id, { outbound: { hub: 'STN', tz: 'Europe/London' } });
    const verona = await addCity(id, 'Verona', 'EUR', {
      tz: 'Europe/Rome',
      arrival: '2027-03-12T09:35',
      departure: '2027-03-15T10:00',
    });
    const tirana = await addCity(id, 'Tirana', 'ALL', {
      tz: 'Europe/Tirane',
      arrival: '2027-03-15T11:30',
      departure: '2027-03-16T18:00',
    });
    await addStop(id, 'Arena', verona);
    await addStop(id, 'Pyramid', tirana);
    return id;
  });
  const docs = page
    .getByRole('region', { name: 'Tickets and documents' })
    .locator('details.docs-fold');
  const ready = page.getByRole('region', { name: 'Before you go' }).locator('.prep > details');
  // Back to the app after the phone slept with the page open.
  const wake = async (at: string) => {
    await page.clock.setFixedTime(new Date(at));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  };

  // The day before: documents open. The first day comes while the page is
  // open: the trip is under way, though nothing timed has left yet.
  await page.goto(`/#/trip/${trip}/plan`);
  await expect(docs).toHaveJSProperty('open', true);
  await wake('2027-03-13T12:00:00Z');
  await expect(docs).toHaveJSProperty('open', false);

  // Verona is left while the Stops tab is open: it folds then.
  await page.goto(`/#/trip/${trip}/stops`);
  const verona = page.locator('details.stop-group', { hasText: 'Verona' });
  await expect(verona).toHaveJSProperty('open', true);
  await wake('2027-03-15T12:00:00Z');
  await expect(verona).toHaveJSProperty('open', false);
  await expect(page.locator('details.stop-group', { hasText: 'Tirana' })).toHaveJSProperty(
    'open',
    true,
  );

  // Getting ready, folded while travelling: a line added shows, and is not a
  // choice to keep it open.
  await page.goto(`/#/trip/${trip}/plan`);
  const before = page.getByRole('region', { name: 'Before you go' });
  await expect(ready).toHaveJSProperty('open', false);
  const add = async (line: string) => {
    await before.getByRole('button', { name: 'Add your own' }).click();
    await before.getByLabel('Something else to do').fill(line);
    await before.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(before.locator('.prep').getByText(line)).toBeAttached();
  };
  await add('Buy a SIM');
  await expect(ready).toHaveJSProperty('open', true);
  // Back to the app with the page still open: it folds as it would have.
  await wake('2027-03-15T12:05:00Z');
  await expect(ready).toHaveJSProperty('open', false);
  await page.reload();
  await expect(ready).toHaveJSProperty('open', false);
  // A reword half typed is kept across leaving the tab, and shown on return;
  // done with it, the list folds again.
  await add('Top up the travel card');
  await before.getByRole('button', { name: 'Reword Top up the travel card' }).click();
  await before.getByLabel('Reword this line').fill('Top up the Oyster card');
  await page.goto(`/#/trip/${trip}/stops`);
  await page.goto(`/#/trip/${trip}/plan`);
  await expect(ready).toHaveJSProperty('open', true);
  await expect(before.getByLabel('Reword this line')).toHaveValue('Top up the Oyster card');
  await before.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(ready).toHaveJSProperty('open', false);
  // Folded by your own hand, it stays folded through an Add and a reload.
  await ready.locator('summary').click();
  await ready.locator('summary').click();
  await expect(ready).toHaveJSProperty('open', false);
  await add('Print the bus times');
  await expect(ready).toHaveJSProperty('open', false);
  await page.reload();
  await expect(ready).toHaveJSProperty('open', false);

  // A coach to the airport at 06:00 for a 10:00 flight. The evening before,
  // everything is open and a line is added. At 06:30, with the page open all
  // night and only the minute tick to go by, the trip is under way: documents
  // and Getting ready fold. A city with its own 06:00 ride out is left then.
  await page.clock.setFixedTime(new Date('2027-03-19T20:00:00Z'));
  const coach = await page.evaluate(async () => {
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const { addStop } = await import('/src/lib/stops.ts');
    const id = await createTrip('custom');
    await updateTrip(id, {
      outbound: {
        at: '2027-03-20T10:00',
        tz: 'Europe/London',
        hub: 'STN',
        transferAt: '06:00',
        transferRef: 'COACH',
      },
    });
    const porto = await addCity(id, 'Porto', 'EUR', {
      tz: 'Europe/Lisbon',
      arrival: '2027-03-20T12:30',
      departure: '2027-03-22T10:00',
      exit: { mode: 'flight', transferAt: '06:00', transferRef: 'COACH' },
    });
    const lisbon = await addCity(id, 'Lisbon', 'EUR', {
      tz: 'Europe/Lisbon',
      arrival: '2027-03-22T11:00',
    });
    await addStop(id, 'Lello', porto);
    await addStop(id, 'Belém', lisbon);
    return id;
  });
  await page.goto(`/#/trip/${coach}/plan`);
  await expect(docs).toHaveJSProperty('open', true);
  await expect(ready).toHaveJSProperty('open', true);
  await add('Charge the power bank');
  await expect(ready).toHaveJSProperty('open', true);
  await page.clock.setFixedTime(new Date('2027-03-20T06:30:00Z'));
  await page.clock.runFor(61_000);
  await expect(docs).toHaveJSProperty('open', false);
  await expect(ready).toHaveJSProperty('open', false);
  await page.clock.setFixedTime(new Date('2027-03-22T06:30:00Z'));
  await page.goto(`/#/trip/${coach}/stops`);
  await expect(page.locator('details.stop-group', { hasText: 'Porto' })).toHaveJSProperty(
    'open',
    false,
  );
  await expect(page.locator('details.stop-group', { hasText: 'Lisbon' })).toHaveJSProperty(
    'open',
    true,
  );
  // The date belongs to New York. The 07:00 ride against a 06:30
  // departure looks like yesterday in the readiness calculation, but cannot
  // close any disclosure early.
  const zoneTrip = await page.evaluate(async () => {
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const { addStop } = await import('/src/lib/stops.ts');
    const id = await createTrip('custom');
    const ny = await addCity(id, 'New York', 'USD', {
      tz: 'America/New_York',
      arrival: '2027-03-12',
      departure: '2027-03-12T06:30',
      exit: { mode: 'flight', transferAt: '07:00' },
    });
    const boston = await addCity(id, 'Boston', 'USD', { tz: 'America/New_York' });
    await addStop(id, 'Park', ny);
    await addStop(id, 'Market', boston);
    return id;
  });
  await wake('2027-03-12T04:59:00Z');
  await page.goto(`/#/trip/${zoneTrip}/plan`);
  await expect(docs).toHaveJSProperty('open', true);
  await expect(ready).toHaveJSProperty('open', true);
  await wake('2027-03-12T05:00:00Z');
  await expect(docs).toHaveJSProperty('open', false);
  await expect(ready).toHaveJSProperty('open', false);
  await page.goto(`/#/trip/${zoneTrip}/stops`);
  const ny = page.locator('details.stop-group', { hasText: 'New York' });
  await expect(ny).toHaveJSProperty('open', true);
  await wake('2027-03-12T11:30:00Z');
  await expect(ny).toHaveJSProperty('open', false);
  await context.close();
});
