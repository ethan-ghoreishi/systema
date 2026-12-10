import { test, expect } from './fixtures';
import { device, FakeNas, sync } from './nas-fake';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQAAAABJRU5ErkJggg==',
  'base64',
);

test('review a reordered, renamed, reduced route without losing personal records, then sync and restore', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const page = await device(makeContext, nas);
  const ids = await page.evaluate(async () => {
    const {
      db,
      createTrip,
      addCity,
      addStop,
      importStopsFromPlan,
      updateStop,
      addMoment,
      addPhoto,
    } = (window as any).m;
    const trip = await createTrip('custom');
    const rome = await addCity(trip, 'Rome', 'EUR', { tz: 'Europe/Rome' });
    const london = await addCity(trip, 'London', 'GBP', { tz: 'Europe/London' });
    const planText =
      '# Rome\n## Route\n### Museum\nOld research\nAnchor: Old entrance\n- [ ] Look up\n### Square\nOld square\n### Removed\nKeep my visit\n# London\n## Route\n### Museum\nLondon museum';
    await db.trips.update(trip, { planText });
    await importStopsFromPlan(
      trip,
      planText,
      [],
      await db.cities.where('tripId').equals(trip).sortBy('order'),
    );
    const rows = await db.stops.where('tripId').equals(trip).sortBy('order');
    const museum = rows[0],
      square = rows[1],
      removed = rows[2];
    await updateStop(museum.id, {
      notes: 'My entrance notes',
      lat: 41.9,
      lng: 12.4,
      bookingRef: 'KEEP',
      booked: true,
      checklist: [{ id: 'tick', text: 'Look up', done: true }],
    });
    await updateStop(removed.id, { visited: true, visitedAt: 123 });
    const moment = await addMoment({
      tripId: trip,
      cityId: rome,
      stopId: removed.id,
      title: 'My memory',
      at: 123,
    });
    await addPhoto(new Blob(['kept bytes'], { type: 'image/png' }), {
      tripId: trip,
      kind: 'stop',
      stopId: removed.id,
      momentId: moment,
    });
    // Added by hand, never part of the plan: a revised route has no say over it.
    const mine = await addStop(trip, 'Dinner with Ana', rome);
    return {
      mine,
      trip,
      rome,
      london,
      museum: museum.id,
      square: square.id,
      removed: removed.id,
      moment,
      londonMuseum: rows[3].id,
    };
  });
  expect((await sync(page)).ok).toBe(true);
  await page.goto(`/#/trip/${ids.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  const sheet = page.locator('dialog[open]');
  await sheet
    .getByLabel('Plan text', { exact: true })
    .fill(
      '# Rome\n## Route\n### New square name\nUpdated square\n### Museum\nRevised research\nAnchor: New entrance\nLocation: 42, 13\n- [ ] Look down\n### Added place\nLocation: 41.8, 12.3\n# London\n## Route\n### Museum\nRevised London museum',
    );
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  // An unchanged place states what will happen to it and needs no interaction.
  await expect(sheet.getByText('Keeps your record · Rome', { exact: true }).first()).toBeVisible();
  await sheet
    .getByRole('button', { name: 'Match an existing place for 1. New square name' })
    .click();
  await sheet.getByLabel('1. New square name · Rome').selectOption(ids.square);
  // Matching across legs is allowed, but never silently moves the record.
  await sheet.getByRole('button', { name: 'Match an existing place for 3. Added place' }).click();
  await sheet.getByLabel('3. Added place · Rome').selectOption(ids.londonMuseum);
  await expect(sheet.getByText('This record belongs to London and stays there')).toBeVisible();
  await sheet.getByLabel('3. Added place · Rome').selectOption('');
  await expect(sheet.getByRole('region', { name: 'Kept off the route' })).toContainText(
    'Removed · visited',
  );
  await expect(sheet.getByRole('region', { name: 'Kept on the route' })).toContainText(
    'Dinner with Ana',
  );
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const check = async () =>
    page.evaluate(async (ids) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return {
        rows: await db.stops.where('tripId').equals(ids.trip).sortBy('order'),
        moment: await db.moments.get(ids.moment),
        photos: await db.photos.count(),
      };
    }, ids);
  const result = await check();
  const pack = await page.evaluate(async () => {
    const m = (window as any).m;
    return m.buildTripPack({
      trip: (await m.db.trips.toArray())[0],
      cities: await m.db.cities.toArray(),
      stops: await m.db.stops.toArray(),
      expenses: [],
      photos: [],
    });
  });
  expect(pack.split('## Stops (planned order)')[1].split('## Retained places')[0]).not.toContain(
    'Removed',
  );
  expect(pack).toContain('## Retained places (off the current route)');
  expect(result.rows.map((s: any) => [s.name, !!s.offPlan])).toEqual([
    ['New square name', false],
    ['Museum', false],
    ['Added place', false],
    ['Dinner with Ana', false],
    ['Museum', false],
    ['Removed', true],
  ]);
  expect(result.rows[3].id).toBe(ids.mine);
  expect(result.rows[0].id).toBe(ids.square);
  expect(result.rows[1]).toMatchObject({
    id: ids.museum,
    notes: 'My entrance notes',
    lat: 41.9,
    lng: 12.4,
    bookingRef: 'KEEP',
    guide: { anchor: 'New entrance' },
    checklist: [
      { id: 'tick', text: 'Look up', done: true },
      { text: 'Look down', done: false },
    ],
  });
  expect(result.rows[4]).toMatchObject({ id: ids.londonMuseum, notes: 'Revised London museum' });
  expect(result.rows[5]).toMatchObject({ id: ids.removed, visitedAt: 123 });
  expect(result.moment?.stopId).toBe(ids.removed);
  expect(result.photos).toBe(1);
  await page.goto(`/#/trip/${ids.trip}/stops`);
  await page.getByText('Kept off the route (1)', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Removed · visited', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Visited', exact: true }).click();
  await expect(page.locator('.visit-history')).toContainText('Removed');
  expect((await sync(page)).ok).toBe(true);
  const other = await device(makeContext, nas);
  expect((await sync(other)).ok).toBe(true);
  expect(
    await other.evaluate(async (id) => {
      const { db, buildZipBackup, readBackupFile, importBackup } = (window as any).m;
      const saved = await buildZipBackup();
      const { backup, files } = await readBackupFile(saved);
      await importBackup(backup, files);
      return {
        rows: await db.stops.where('tripId').equals(id).sortBy('order'),
        photos: await db.photos.count(),
      };
    }, ids.trip),
  ).toMatchObject({
    rows: result.rows.map((s: any) => ({
      id: s.id,
      ...(s.offPlan === undefined ? {} : { offPlan: s.offPlan }),
      notes: s.notes,
    })),
    photos: 1,
  });
});

test('a stale plan review refuses concurrent edits and an unstructured paste keeps the route', async ({
  page,
}) => {
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { addStop } = await import(/* @vite-ignore */ '/src/lib/stops.ts');
    const id = await createTrip('custom');
    await addStop(id, 'Keep me');
    return id;
  });
  await page.goto(`/#/trip/${id}/plan`);
  await page.getByRole('button', { name: 'Paste plan', exact: true }).click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByLabel('Plan text', { exact: true }).fill('No machine-readable route here');
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.getByRole('alert')).toContainText('keeps your existing route');
  await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const stop = (await db.stops.toArray())[0];
    await db.stops.update(stop.id, { notes: 'Changed elsewhere' });
  });
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet.getByRole('alert').first()).toContainText('changed elsewhere');
  await sheet.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Paste plan', exact: true }).click();
  await sheet.getByLabel('Plan text', { exact: true }).fill('No machine-readable route here');
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.stops.toArray()).map((s: any) => ({
        name: s.name,
        notes: s.notes,
        offPlan: !!s.offPlan,
      }));
    }),
  ).toEqual([{ name: 'Keep me', notes: 'Changed elsewhere', offPlan: false }]);
});

test('real Moment photos open from List and Visited, survive NAS and ZIP, and delete through sync', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const page = await device(makeContext, nas);
  const id = await page.evaluate(async () => {
    const { createTrip } = (window as any).m;
    return createTrip('custom');
  });
  await page.goto(`/#/trip/${id}/stops`);
  await page.getByRole('button', { name: 'What happened?' }).click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByLabel('Place or event').fill('Photographed courtyard');
  await sheet
    .locator('input[type=file][multiple]')
    .setInputFiles({ name: 'courtyard.png', mimeType: 'image/png', buffer: png });
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await page.locator('.moment-row').click();
  const image = sheet.locator('.photo-grid img');
  await expect(image).toHaveCount(1);
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  await sheet.getByRole('button', { name: 'View photo of Photographed courtyard' }).click();
  await expect(page.getByRole('dialog', { name: 'Photograph' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Close photo' }).click();
  await expect(page.getByRole('dialog', { name: 'Photograph' })).toBeHidden();
  await sheet.getByText('Map location (optional)', { exact: true }).click();
  await sheet.getByLabel('Latitude').fill('41.91');
  await sheet.getByLabel('Longitude').fill('12.45');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await page.getByRole('tab', { name: 'Visited', exact: true }).click();
  await page.locator('.moment-row').click();
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  await sheet.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await sync(page)).ok).toBe(true);
  const other = await device(makeContext, nas);
  expect((await sync(other)).ok).toBe(true);
  await other.evaluate(async () => {
    const m = (window as any).m;
    const { backup, files } = await m.readBackupFile(await m.buildZipBackup());
    await m.importBackup(backup, files);
  });
  await other.goto(`/#/trip/${id}/stops`);
  await other.locator('.moment-row').click();
  const otherSheet = other.locator('dialog[open]');
  await expect
    .poll(() =>
      otherSheet.locator('.photo-grid img').evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBe(1);
  other.once('dialog', (d) => d.accept());
  await otherSheet.getByRole('button', { name: 'Delete photo', exact: true }).click();
  await expect(otherSheet.locator('.photo-grid img')).toHaveCount(0);
  await otherSheet.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect((await sync(other)).ok).toBe(true);
  expect((await sync(page)).ok).toBe(true);
  expect(await page.evaluate(() => (window as any).m.db.photos.count())).toBe(0);
});

test('editing similar expenses saves once and preserves payment, FX and booking links', async ({
  page,
}) => {
  await page.route('https://api.frankfurter.dev/**', (r) =>
    r.fulfill({ json: { date: '2026-10-16', rates: { GBP: 0.85 } } }),
  );
  await page.goto('/');
  const ids = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { addExpense } = await import(/* @vite-ignore */ '/src/lib/expenses.ts');
    const trip = await createTrip('custom');
    const city = await addCity(trip, 'Rome', 'EUR');
    const fields = {
      cityId: city,
      destination: 'Rome',
      date: '2026-10-16',
      category: 'Experiences',
      subcategory: 'Museum',
      description: 'Same museum',
      paymentMethod: 'Cash Payment',
      amountLocal: 10,
      amountGBP: 8.5,
      currency: 'EUR',
      fxRate: 0.85,
      notes: 'FX: 1 EUR = £0.85',
    };
    const expense = await addExpense(trip, fields);
    await db.expenses.update(expense, { need: 'stop:test', fxDate: '2026-10-16' });
    await addExpense(trip, fields);
    return { trip, expense };
  });
  await page.goto(`/#/trip/${ids.trip}/expenses`);
  const row = page.locator('.expense-row').first();
  await row.click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByLabel('Notes', { exact: true }).fill('Corrected note · FX: 1 EUR = £0.85');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await row.click();
  await sheet.getByLabel('Amount (GBP) override', { exact: true }).fill('8,75');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return { count: await db.expenses.count(), expense: await db.expenses.get(id) };
    }, ids.expense),
  ).toMatchObject({
    count: 2,
    expense: {
      id: ids.expense,
      need: 'stop:test',
      paymentMethod: 'Cash Payment',
      amountLocal: 10,
      amountGBP: 8.75,
      gbpManual: true,
      fxRate: null,
      notes: 'Corrected note',
    },
  });
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await sheet.getByLabel('Amount (EUR)', { exact: true }).fill('1,234');
  await expect(sheet.getByRole('alert')).toContainText('Enter an amount above zero');
  await expect(sheet.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
});

test('date-only and approximate Moments never acquire a clock time and keep their date when changing city', async ({
  page,
}) => {
  await page.goto('/');
  const ids = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { addMoment } = await import(/* @vite-ignore */ '/src/lib/moments.ts');
    const { wallToInstant } = await import(/* @vite-ignore */ '/src/lib/tz.ts');
    const trip = await createTrip('custom');
    const east = await addCity(trip, 'Kiritimati', 'USD', { tz: 'Pacific/Kiritimati' });
    const west = await addCity(trip, 'Honolulu', 'USD', { tz: 'Pacific/Honolulu' });
    const moment = await addMoment({
      tripId: trip,
      cityId: east,
      title: 'Historical memory',
      at: wallToInstant('2020-05-03T12:00', 'Pacific/Kiritimati'),
      timePrecision: 'date',
    });
    return { trip, moment, west, east, count: await db.moments.count() };
  });
  await page.goto(`/#/trip/${ids.trip}/stops`);
  await page.locator('.moment-row').click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByRole('button', { name: 'Honolulu', exact: true }).click();
  await expect(sheet).toContainText('3 May');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await page.locator('.moment-row').click();
  await sheet.getByRole('button', { name: 'change', exact: true }).click();
  await expect(sheet.getByLabel('When', { exact: true })).toHaveValue('2020-05-03');
  await sheet.getByLabel('When did it happen?').selectOption('exact');
  await expect(sheet.getByLabel('When', { exact: true })).toHaveValue('');
  await expect(sheet.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await sheet.getByLabel('When did it happen?').selectOption('approximate');
  await expect(sheet.getByLabel('When', { exact: true })).toHaveValue('2020-05-03');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await page.locator('.moment-row').click();
  await sheet.getByRole('button', { name: 'change', exact: true }).click();
  await sheet.getByLabel('When did it happen?').selectOption('exact');
  await expect(sheet.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await sheet.getByLabel('When', { exact: true }).fill('2020-05-03T09:15');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const { instantToWall } = await import(/* @vite-ignore */ '/src/lib/tz.ts');
      const m = await db.moments.get(id);
      return { precision: m.timePrecision, wall: instantToWall(m.at, 'Pacific/Honolulu') };
    }, ids.moment),
  ).toEqual({ precision: undefined, wall: '2020-05-03T09:15' });
});

test('editing plan text stages the change until review, and a cancelled review keeps the draft', async ({
  page,
}) => {
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, updateTrip } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { addStop } = await import(/* @vite-ignore */ '/src/lib/stops.ts');
    const id = await createTrip('custom');
    await updateTrip(id, { planText: '## Route\n### Old place\nOriginal' });
    await addStop(id, 'Old place');
    return id;
  });
  await page.goto(`/#/trip/${id}/plan`);
  await page.getByRole('button', { name: 'Edit plan', exact: true }).click();
  await page.getByLabel('Itinerary (Markdown)').fill('## Route\n### New place\nRevised');
  await page.getByRole('button', { name: 'Review Stops', exact: true }).click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByLabel('Itinerary (Markdown)')).toHaveValue(
    '## Route\n### New place\nRevised',
  );
  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.trips.get(id)).planText;
    }, id),
  ).toBe('## Route\n### Old place\nOriginal');
  // The draft also survives leaving the trip and coming back.
  await page.goto(`/#/trip/${id}/stops`);
  await page.goto(`/#/trip/${id}/plan`);
  await page.getByRole('button', { name: 'Edit plan', exact: true }).click();
  await expect(page.getByLabel('Itinerary (Markdown)')).toHaveValue(
    '## Route\n### New place\nRevised',
  );
  await page.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await sheet.getByRole('button', { name: 'Match an existing place for 1. New place' }).click();
  await sheet.getByLabel('1. New place').selectOption({ label: 'Old place · keep this record' });
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  // Unknown personal text on this legacy stop is kept; its untouched imported name can change.
  await expect(page.getByRole('button', { name: 'Edit plan', exact: true })).toBeVisible();
});

test('a concurrent expense correction is not overwritten by an open editor', async ({ page }) => {
  await page.goto('/');
  const ids = await page.evaluate(async () => {
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { addExpense } = await import(/* @vite-ignore */ '/src/lib/expenses.ts');
    const trip = await createTrip('custom');
    const city = await addCity(trip, 'London', 'GBP');
    const expense = await addExpense(trip, {
      cityId: city,
      date: '2020-01-01',
      destination: 'London',
      category: 'Food',
      subcategory: 'Grocery Shopping',
      description: 'Food',
      paymentMethod: 'Cash Payment',
      currency: 'GBP',
      amountGBP: 10,
      amountLocal: 10,
      fxRate: null,
      notes: '',
    });
    return { trip, expense };
  });
  await page.goto(`/#/trip/${ids.trip}/expenses`);
  await page.locator('.expense-row').click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByLabel('Notes', { exact: true }).fill('My unsaved note');
  await page.evaluate(async (id) => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await db.expenses.update(id, { amountGBP: 12, amountLocal: 12 });
  }, ids.expense);
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet.getByRole('alert')).toContainText('changed elsewhere');
  await expect(sheet.getByLabel('Notes', { exact: true })).toHaveValue('My unsaved note');
  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.expenses.get(id)).amountGBP;
    }, ids.expense),
  ).toBe(12);
});

test('re-applying an unchanged plan to a trip that returns to a city changes nothing', async ({
  page,
}) => {
  await page.goto('/');
  const ids = await page.evaluate(async () => {
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { importStopsFromPlan, updateStop, addStop, returnToRoute } = await import(
      /* @vite-ignore */ '/src/lib/stops.ts'
    );
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const trip = await createTrip('custom');
    const v1 = await addCity(trip, 'Vienna', 'EUR');
    const sb = await addCity(trip, 'Salzburg', 'EUR');
    const v2 = await addCity(trip, 'Vienna', 'EUR');
    const planText =
      '# Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket\n# Salzburg\n## Route\n### Fortress\nAbove the river';
    await db.trips.update(trip, { planText });
    await importStopsFromPlan(
      trip,
      planText,
      [],
      await db.cities.where('tripId').equals(trip).sortBy('order'),
    );
    // The traveller puts the Vienna places on the first visit, adds a place of
    // their own on the second, and returns a retained place to the route.
    for (const s of await db.stops.where('tripId').equals(trip).toArray())
      if (s.cityId !== sb) await updateStop(s.id, { cityId: v1 });
    await addStop(trip, 'Café Central', v2);
    const kept = await addStop(trip, 'Mirabell', sb);
    await db.stops.update(kept, { offPlan: true, order: 99 });
    await returnToRoute(kept);
    const rows = await db.stops.where('tripId').equals(trip).sortBy('order');
    return {
      trip,
      v1,
      sb,
      v2,
      stops: rows.map((s) => ({ id: s.id, name: s.name, cityId: s.cityId })),
    };
  });
  // The route being re-applied to, as the traveller left it.
  expect(ids.stops.map((s) => [s.name, s.cityId])).toEqual([
    ['Belvedere', ids.v1],
    ['Naschmarkt', ids.v1],
    ['Fortress', ids.sb],
    ['Mirabell', ids.sb],
    ['Café Central', ids.v2],
  ]);
  await page.goto(`/#/trip/${ids.trip}/stops`);
  await page.getByRole('button', { name: 'Review Stops from plan' }).click();
  const sheet = page.locator('dialog[open]');
  await expect(sheet.getByRole('region', { name: 'Kept off the route' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  expect(
    await page.evaluate(async (trip) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.stops.where('tripId').equals(trip).sortBy('order')).map((s: any) => ({
        id: s.id,
        name: s.name,
        cityId: s.cityId,
        offPlan: !!s.offPlan,
      }));
    }, ids.trip),
  ).toEqual(ids.stops.map((s) => ({ ...s, offPlan: false })));
});

test('a place put back on the route stays there when the plan is applied again', async ({
  page,
}) => {
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { importStopsFromPlan } = await import(/* @vite-ignore */ '/src/lib/stops.ts');
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const trip = await createTrip('custom');
    const rome = await addCity(trip, 'Rome', 'EUR');
    const lisbon = await addCity(trip, 'Lisbon', 'EUR');
    const planText =
      '# Rome\n## Route\n### Museum\nOne\n### Market\nTwo\n# Lisbon\n## Route\n### Castle\nThree';
    await db.trips.update(trip, { planText });
    await importStopsFromPlan(
      trip,
      planText,
      [],
      await db.cities.where('tripId').equals(trip).sortBy('order'),
    );
    await db.trips.update(trip, {
      planText: '# Rome\n## Route\n### Museum\nOne\n# Lisbon\n## Route\n### Castle\nThree',
    });
    const market = (await db.stops.where('tripId').equals(trip).sortBy('order'))[1];
    // Off the route and last of all: putting it back must not leave it there.
    await db.stops.update(market.id, { offPlan: true, order: 9 });
    void rome;
    void lisbon;
    return trip;
  });
  await page.goto(`/#/trip/${id}/stops`);
  await page.getByText('Kept off the route (1)', { exact: true }).click();
  await page.getByRole('button', { name: 'Return to route' }).click();
  // Back on the route, and beside its own leg rather than after the other city.
  await expect(page.getByText('Kept off the route (1)', { exact: true })).toHaveCount(0);
  await expect(page.locator('.stop-name')).toHaveText(['Museum', 'Market', 'Castle']);
  await page.getByRole('button', { name: 'Review Stops from plan' }).click();
  const sheet = page.locator('dialog[open]');
  await expect(sheet.getByRole('region', { name: 'Kept on the route' })).toContainText('Market');
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  expect(
    await page.evaluate(async (trip) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.stops.where('tripId').equals(trip).sortBy('order')).map((s: any) => [
        s.name,
        !!s.offPlan,
      ]);
    }, id),
  ).toEqual([
    ['Museum', false],
    // Back beside the last place on its own leg, never after a later city.
    ['Market', false],
    ['Castle', false],
  ]);
});

// ---- Revision scope (issue #33) ----
// Proof route: ac-1, ac-2 and ac-3 of the "Revise one city safely" change are
// the three tests below, each run in Chromium, mobile Chromium and WebKit by
// the configured `npx playwright test`. They drive savePlanRevision and the
// Plan tab against synthetic trips in fresh contexts; nothing here reaches an
// installed app or a NAS. What they cannot show — the iPhone keyboard and real
// clipboard — stays with the owner's walkthrough (docs/iphone-mac-acceptance.md).

test('a scoped revision changes only the cities it names', async ({ page }) => {
  await page.goto('/');
  const out = await page.evaluate(async () => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const { createTrip, addCity } = await load('/src/lib/trips.ts');
    const st = await load('/src/lib/stops.ts');
    const rev = await load('/src/lib/plan-revision.ts');
    const { replaceCityBlock, cityBlock } = await load('/src/lib/headings.ts');
    const { addMoment } = await load('/src/lib/moments.ts');
    const stopsOf = (trip: string) => db.stops.where('tripId').equals(trip).sortBy('order');
    const legsOf = (trip: string) => db.cities.where('tripId').equals(trip).sortBy('order');
    const key = (s?: string) => (s ?? '').trim().toLowerCase();
    // Review, then Apply, for the cities `scope` names: the candidates are
    // picked here, independently of the code under test.
    async function revise(trip: string, text: string, scope: string[]) {
      const cities = await legsOf(trip);
      const stops = await stopsOf(trip);
      const candidates = st
        .extractStopsFromPlan(
          text,
          cities.map((c: any) => c.name),
        )
        .filter((c: any) => scope.some((n) => key(n) === key(c.city)));
      const matches = rev.reviewMatches(candidates, stops, cities, scope);
      const tripRow = await db.trips.get(trip);
      await rev.savePlanRevision(
        tripRow,
        text,
        candidates,
        matches,
        stops,
        cities,
        undefined,
        scope,
      );
      return { matches, before: stops, after: await stopsOf(trip) };
    }
    async function seed(planText: string, names: string[]) {
      const trip = await createTrip('custom');
      for (const n of names) await addCity(trip, n, 'EUR');
      await db.trips.update(trip, { planText });
      await st.importStopsFromPlan(trip, planText, [], await legsOf(trip));
      return trip;
    }
    const find = async (trip: string, name: string, cityId?: string | null) =>
      (await stopsOf(trip)).find(
        (s: any) => s.name === name && (cityId === undefined || s.cityId === cityId),
      );

    // Three cities. Barcelona and Porto are as the traveller left them.
    const plan3 =
      '# Bologna\n## Route\n### Archiginnasio\nAnatomy theatre\n### Neptune\nFountain\n' +
      '# Barcelona\n## Route\n### Sagrada\nBasilica\n- [ ] Find the side door\n### Park\nGaudí\n### Born\nQuarter\n### Picasso\nMuseum\n### Montjuïc\nHill\n' +
      '# Porto\n## Route\n### Ribeira\nRiver\n### Livraria\nBooks';
    const trip = await seed(plan3, ['Bologna', 'Barcelona', 'Porto']);
    const [, bc, po] = (await legsOf(trip)).map((c: any) => c.id);
    const sagrada = await find(trip, 'Sagrada');
    await st.toggleChecklistItem(sagrada, sagrada.checklist[0].id);
    await st.updateStop(sagrada.id, { notes: 'Side door opens at nine' });
    const park = await find(trip, 'Park');
    await st.updateStop(park.id, { visited: true, visitedAt: 1_000 });
    const moment = await addMoment({
      tripId: trip,
      cityId: bc,
      stopId: park.id,
      title: 'Tiles',
      at: 1_000,
    });
    await db.stops.update((await find(trip, 'Picasso')).id, { offPlan: true, order: 90 });
    const montjuic = (await find(trip, 'Montjuïc')).id;
    await db.stops.update(montjuic, { offPlan: true, order: 91 });
    await st.returnToRoute(montjuic);
    await st.addStop(trip, 'Dinner', bc);
    const route = (await stopsOf(trip)).filter((s: any) => !s.offPlan);
    const at = (name: string) => route.find((s: any) => s.name === name);
    await st.reorderStops(
      [
        'Archiginnasio',
        'Neptune',
        'Born',
        'Dinner',
        'Sagrada',
        'Park',
        'Montjuïc',
        'Livraria',
        'Ribeira',
      ].map(at),
    );
    const names3 = ['Bologna', 'Barcelona', 'Porto'];
    // The prompt screen's city action for Bologna.
    const one = await revise(
      trip,
      replaceCityBlock(
        (await db.trips.get(trip)).planText,
        'Bologna',
        '# Bologna\n## Route\n### Neptune\nFountain, revised\n### Santo Stefano\nSeven churches',
        names3,
      ),
      ['Bologna'],
    );
    // A Plan-tab paste naming two of the three cities.
    const paste =
      'Both revised, as asked.\n# Bologna\n## Route\n### Neptune\nFountain\n### Santo Stefano\nChurches\n' +
      '# Porto\n## Route\n### Ribeira\nRiver\n### Livraria\nBooks\n### Serralves\nGardens';
    const scope2 = rev.pastedScope(paste, await legsOf(trip));
    const two = await revise(
      trip,
      rev.composePlan((await db.trips.get(trip)).planText, paste, scope2, await legsOf(trip)),
      scope2,
    );
    const momentAfter = (await db.moments.get(moment)).stopId;

    // Vienna, Salzburg, Vienna: a block per visit, as the whole-trip prompt's
    // itinerary order writes a city the trip returns to — Vienna's plan is
    // both. Vienna places on both legs, and one with no leg, as a new place on
    // a city the trip returns to starts.
    const vsvPlan =
      '# Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket\n' +
      '# Salzburg\n## Route\n### Fortress\nAbove the river\n' +
      '# Vienna\n## Route\n### Prater\nWheel\n### Hofburg\nPalace';
    const vsv = await seed(vsvPlan, ['Vienna', 'Salzburg', 'Vienna']);
    const [v1, sb, v2] = (await legsOf(vsv)).map((c: any) => c.id);
    for (const name of ['Belvedere', 'Naschmarkt'])
      await st.updateStop((await find(vsv, name)).id, { cityId: v1 });
    await st.updateStop((await find(vsv, 'Prater')).id, { cityId: v2 });
    await st.addStop(vsv, 'Café Central', v2);
    const viennaHofburg = (await find(vsv, 'Hofburg', null)).id;
    const namesVsv = ['Vienna', 'Salzburg'];
    const salzburg = await revise(
      vsv,
      replaceCityBlock(
        (await db.trips.get(vsv)).planText,
        'Salzburg',
        '# Salzburg\n## Route\n### Fortress\nFunicular\n### Hofburg\nNot the Vienna one',
        namesVsv,
      ),
      ['Salzburg'],
    );
    const vienna = await revise(
      vsv,
      replaceCityBlock(
        (await db.trips.get(vsv)).planText,
        'Vienna',
        '# Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket\n### Prater\nWheel\n### Stephansdom\nCathedral',
        namesVsv,
      ),
      ['Vienna'],
    );

    // Each revised leg goes where that leg belongs in the whole route: Verona,
    // with no places yet, before Tirana's, revised with it, and before the
    // place of nobody's leg that follows Tirana's.
    const vtb = await seed(
      '# Tirana\n## Route\n### Museum\nHistory\n# Bari\n## Route\n### Basilica\nSaint Nicholas',
      ['Verona', 'Tirana', 'Bari'],
    );
    await st.addStop(vtb, 'Own picnic', null);
    const vtbRoute = await stopsOf(vtb);
    await st.reorderStops(
      ['Museum', 'Own picnic', 'Basilica'].map((n) => vtbRoute.find((s: any) => s.name === n)),
    );
    const vtbPaste =
      '# Verona\n## Route\n### Arena\nRoman arena\n# Tirana\n## Route\n### Museum\nHistory';
    const vtbScope = rev.pastedScope(vtbPaste, await legsOf(vtb));
    const legOrder = await revise(
      vtb,
      rev.composePlan((await db.trips.get(vtb)).planText, vtbPaste, vtbScope, await legsOf(vtb)),
      vtbScope,
    );

    // Edit plan taking Verona's whole block out of a plan read city by city:
    // its plan's places leave the route, as with the whole trip; the place
    // added by hand stays, and Tirana is not touched.
    const cut = await seed(
      '# Verona\n## Route\n### Arena\nRoman arena\n### Castelvecchio\nBridge\n# Tirana\n## Route\n### Pyramid\nConcrete',
      ['Verona', 'Tirana'],
    );
    const [cutVerona] = (await legsOf(cut)).map((c: any) => c.id);
    await st.addStop(cut, 'Gelato', cutVerona);
    const cutBefore = (await db.trips.get(cut)).planText;
    const cutAfter = cityBlock(cutBefore, 'Tirana', ['Verona', 'Tirana']);
    const cutScope = rev.editedScope(cutBefore, cutAfter, await legsOf(cut));
    const removed = await revise(cut, cutAfter, cutScope);

    // Where the scope comes from.
    const vt = await seed(
      '# Verona\n## Route\n### Arena\nRoman arena\n# Tirana\n## Route\n### Pyramid\nConcrete',
      ['Verona', 'Tirana'],
    );
    const vtLegs = await legsOf(vt);
    const vtPlan = (await db.trips.get(vt)).planText;
    const mislabelled = replaceCityBlock(
      vtPlan,
      'Verona',
      '# Tirana: by mistake\n## Route\n### Arena\nRoman arena\n### Castelvecchio\nBridge',
      ['Verona', 'Tirana'],
    );
    return {
      bc,
      po,
      one,
      two,
      scope2,
      momentAfter,
      park: park.id,
      v1,
      sb,
      v2,
      viennaHofburg,
      salzburg,
      vienna,
      vtbScope,
      legOrder: legOrder.after.map((s: any) => [s.name, !!s.offPlan]),
      cutScope,
      removed: {
        flags: removed.after.map((s: any) => [s.name, !!s.offPlan]),
        tirana: removed.after.find((s: any) => s.name === 'Pyramid'),
        tiranaBefore: removed.before.find((s: any) => s.name === 'Pyramid'),
      },
      scopes: {
        none: rev.pastedScope('# Verona\n## Route\n### Arena\n# Overview\nAll of it', vtLegs),
        two: rev.pastedScope('# Verona and Tirana\n## Route\n### Arena', vtLegs),
        unlabelled: rev.pastedScope('## Route\n### Arena', vtLegs),
        chatter: rev.pastedScope('Here you go!\n# Verona\n## Route\n### Arena', vtLegs),
        edited: rev.editedScope(
          vtPlan,
          vtPlan.replace('Roman arena', 'Roman arena, at dusk'),
          vtLegs,
        ),
      },
      mislabelled: {
        headings: mislabelled.split('\n').filter((l: string) => /^#\s/.test(l)),
        tirana: cityBlock(mislabelled, 'Tirana', ['Verona', 'Tirana'])?.trim(),
        tiranaBefore: cityBlock(vtPlan, 'Tirana', ['Verona', 'Tirana'])?.trim(),
        cities: st
          .extractStopsFromPlan(mislabelled, ['Verona', 'Tirana'])
          .map((c: any) => [c.name, c.city]),
        kept: mislabelled.includes('Tirana: by mistake'),
      },
    };
  });

  // Every Stop outside the scope keeps every field but its order number, its
  // on- or off-route state, and its place relative to the others outside.
  // A row is written only when its order number moved, and a write stamps
  // updatedAt for sync; a row whose number stayed is not written at all.
  const body = ({ order: _order, updatedAt: _updatedAt, ...s }: any) => s;
  const unwritten = (run: any, outOfScope: (s: any) => boolean) =>
    run.after.filter(
      (s: any) =>
        outOfScope(s) &&
        run.before.some(
          (b: any) => b.id === s.id && b.order === s.order && b.updatedAt !== s.updatedAt,
        ),
    );
  const outside = (rows: any[], legs: string[]) =>
    rows.filter((s) => legs.includes(s.cityId)).map(body);
  const onLegs = (legs: string[]) => (s: any) => legs.includes(s.cityId);
  const viennaPlace = (s: any) =>
    s.cityId === out.v1 || s.cityId === out.v2 || s.id === out.viennaHofburg;
  expect(unwritten(out.one, onLegs([out.bc, out.po]))).toEqual([]);
  expect(unwritten(out.two, onLegs([out.bc]))).toEqual([]);
  expect(unwritten(out.salzburg, viennaPlace)).toEqual([]);
  expect(unwritten(out.vienna, onLegs([out.sb]))).toEqual([]);
  expect(outside(out.one.after, [out.bc, out.po])).toEqual(
    outside(out.one.before, [out.bc, out.po]),
  );
  // The other city's hand order, which the city action used to reset.
  expect(out.one.after.filter((s: any) => s.cityId === out.bc).map((s: any) => s.name)).toEqual([
    'Born',
    'Dinner',
    'Sagrada',
    'Park',
    'Montjuïc',
    'Picasso',
  ]);
  expect(out.scope2).toEqual(['Bologna', 'Porto']);
  expect(outside(out.two.after, [out.bc])).toEqual(outside(out.two.before, [out.bc]));
  expect(out.two.after.filter((s: any) => s.cityId === out.bc).map((s: any) => s.name)).toEqual([
    'Born',
    'Dinner',
    'Sagrada',
    'Park',
    'Montjuïc',
    'Picasso',
  ]);
  expect(out.momentAfter).toBe(out.park);

  // Revising Salzburg leaves Vienna alone and never takes a Vienna place.
  expect(out.salzburg.after.filter(viennaPlace).map(body)).toEqual(
    out.salzburg.before.filter(viennaPlace).map(body),
  );
  const viennaIds = out.salzburg.before.filter(viennaPlace).map((s: any) => s.id);
  expect(out.salzburg.matches.filter((id: string) => viennaIds.includes(id))).toEqual([]);
  // Revising Vienna keeps each leg's places where that leg is, and retires the
  // stale Vienna place that had no leg.
  expect(out.vienna.after.map((s: any) => [s.name, s.cityId, !!s.offPlan])).toEqual([
    ['Belvedere', out.v1, false],
    ['Naschmarkt', out.v1, false],
    ['Stephansdom', null, false],
    ['Fortress', out.sb, false],
    ['Hofburg', out.sb, false],
    ['Prater', out.v2, false],
    ['Café Central', out.v2, false],
    ['Hofburg', null, true],
  ]);
  expect(out.vienna.after.find((s: any) => s.id === out.viennaHofburg).offPlan).toBe(true);

  // Verona first, then Tirana's revised place, then what stays where it was.
  expect(out.vtbScope).toEqual(['Verona', 'Tirana']);
  expect(out.legOrder).toEqual([
    ['Arena', false],
    ['Museum', false],
    ['Own picnic', false],
    ['Basilica', false],
  ]);
  // Taking a city's block out is an instruction; Tirana's place keeps every field but its number.
  expect(out.cutScope).toEqual(['Verona']);
  expect(Object.fromEntries(out.removed.flags)).toEqual({
    Arena: true,
    Castelvecchio: true,
    Gelato: false,
    Pyramid: false,
  });
  expect(body(out.removed.tirana)).toEqual(body(out.removed.tiranaBefore));

  // A heading that names no trip city, or two, decides nothing on its own.
  expect(out.scopes).toEqual({
    none: null,
    two: null,
    unlabelled: null,
    chatter: ['Verona'],
    edited: ['Verona'],
  });
  // An answer headed with the other city, pasted through Verona's action, is
  // still Verona's: one heading per city, Tirana untouched, nothing lost.
  expect(out.mislabelled.headings).toEqual(['# Verona', '# Tirana']);
  expect(out.mislabelled.tirana).toBe(out.mislabelled.tiranaBefore);
  expect(out.mislabelled.cities).toEqual([
    ['Arena', 'Verona'],
    ['Castelvecchio', 'Verona'],
    ['Pyramid', 'Tirana'],
  ]);
  expect(out.mislabelled.kept).toBe(true);
});

/** Verona then Tirana; Tirana hand-ordered, with a visit, a booking reference, a note and a Moment. */
async function seedVeronaTirana(page: import('@playwright/test').Page) {
  return page.evaluate(async () => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const { createTrip, addCity } = await load('/src/lib/trips.ts');
    const st = await load('/src/lib/stops.ts');
    const { addMoment } = await load('/src/lib/moments.ts');
    const planText =
      '# Verona\n## Route\n### Arena\nRoman arena\n### Castelvecchio\nBridge\n' +
      "# Tirana\n## Route\n### Pyramid\nConcrete\n### Bunk'Art\nBunker\n### Skanderbeg Square\nCentre";
    const trip = await createTrip('custom');
    await addCity(trip, 'Verona', 'EUR');
    const tirana = await addCity(trip, 'Tirana', 'ALL');
    await db.trips.update(trip, { planText });
    const legs = await db.cities.where('tripId').equals(trip).sortBy('order');
    await st.importStopsFromPlan(trip, planText, [], legs);
    const rows = await db.stops.where('tripId').equals(trip).sortBy('order');
    const at = (n: string) => rows.find((s: any) => s.name === n);
    await st.updateStop(at('Pyramid').id, {
      visited: true,
      visitedAt: 2_000,
      bookingRef: 'TIR-7',
      booked: true,
    });
    await st.updateStop(at("Bunk'Art").id, { notes: 'Ask about the second bunker' });
    const moment = await addMoment({
      tripId: trip,
      cityId: tirana,
      stopId: at('Pyramid').id,
      title: 'Steps at sunset',
      at: 2_000,
    });
    await st.reorderStops(
      ['Arena', 'Castelvecchio', 'Skanderbeg Square', 'Pyramid', "Bunk'Art"].map(at),
    );
    return { trip, tirana, moment, pyramid: at('Pyramid').id, planText };
  });
}

/** A trip's plan text, and its Stops in order with everything but ids and stamps. */
const tripState = (page: import('@playwright/test').Page, trip: string) =>
  page.evaluate(async (trip) => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const legs = await db.cities.where('tripId').equals(trip).toArray();
    const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
    return {
      planText: (await db.trips.get(trip)).planText as string,
      stops: stops.map((s: any) => ({
        name: s.name,
        city: legs.find((c: any) => c.id === s.cityId)?.name ?? null,
        offPlan: !!s.offPlan,
        notes: s.notes,
        visited: s.visited,
        bookingRef: s.bookingRef,
        checklist: s.checklist.map((i: any) => [i.text, i.done]),
      })),
      raw: stops,
    };
  }, trip);

test('a one-city paste on the Plan tab revises only that city and matches the city action', async ({
  page,
}) => {
  await page.goto('/');
  const viaPlan = await seedVeronaTirana(page);
  const viaPrompt = await seedVeronaTirana(page);
  const before = await tripState(page, viaPlan.trip);
  const paste =
    'Here is the revised Verona plan.\n# Verona\n## Route\n### Castelvecchio\nBridge at dusk\n### Arena\nRoman arena\n### San Zeno\nBasilica';

  // Plan tab > Paste revised plan, with only Verona's answer.
  await page.goto(`/#/trip/${viaPlan.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByLabel('Plan text', { exact: true }).fill(paste);
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Verona's plan; Tirana stays as it is.",
  );
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const after = await tripState(page, viaPlan.trip);

  const block = (plan: string, city: string) =>
    page.evaluate(
      async ([plan, city]) => {
        const { cityBlock } = await import(/* @vite-ignore */ '/src/lib/headings.ts');
        return cityBlock(plan, city, ['Verona', 'Tirana'])?.trim();
      },
      [plan, city] as const,
    );
  expect(await block(after.planText, 'Tirana')).toBe(await block(before.planText, 'Tirana'));
  const tirana = (s: { city: string | null }) => s.city === 'Tirana';
  expect(after.stops.filter(tirana)).toEqual(before.stops.filter(tirana));
  expect(after.stops.filter(tirana).map((s) => s.name)).toEqual([
    'Skanderbeg Square',
    'Pyramid',
    "Bunk'Art",
  ]);
  const headings = after.planText.split('\n').filter((l) => /^#\s/.test(l));
  expect(headings).toEqual(['# Verona', '# Tirana']);
  expect(after.planText).toContain('Here is the revised Verona plan.');
  expect(after.stops.filter((s) => s.city === 'Verona').map((s) => [s.name, s.offPlan])).toEqual([
    ['Castelvecchio', false],
    ['Arena', false],
    ['San Zeno', false],
  ]);
  const moment = await page.evaluate(async (id) => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    return (await db.moments.get(id)).stopId;
  }, viaPlan.moment);
  expect(moment).toBe(viaPlan.pyramid);

  // The same answer through the prompt screen's city action stores the same.
  await page.goto(`/#/trip/${viaPrompt.trip}/prompt`);
  await page.getByRole('button', { name: 'Paste Verona plan' }).click();
  await page.locator('dialog[open]').getByLabel('Plan text').fill(paste);
  await page.locator('dialog[open]').getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Verona's plan; Tirana stays as it is.",
  );
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const prompted = await tripState(page, viaPrompt.trip);
  expect(prompted.planText).toBe(after.planText);
  expect(prompted.stops).toEqual(after.stops);

  // An answer with no city heading waits for a choice; the whole trip is today's revision.
  const unlabelled = await seedVeronaTirana(page);
  const today = await seedVeronaTirana(page);
  const bare = '## Route\n### Arena\nRoman arena\n### San Zeno\nBasilica';
  await page.goto(`/#/trip/${unlabelled.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  await sheet.getByLabel('Plan text', { exact: true }).fill(bare);
  const reviewButton = sheet.getByRole('button', { name: 'Review Stops', exact: true });
  await expect(reviewButton).toBeDisabled();
  await sheet.getByLabel('Which plan does this answer replace?').selectOption({
    label: "The whole trip's plan",
  });
  await reviewButton.click();
  await expect(sheet.getByRole('status')).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  await page.evaluate(
    async ([trip, bare]) => {
      const load = (p: string) => import(/* @vite-ignore */ p);
      const { db } = await load('/src/lib/db.ts');
      const st = await load('/src/lib/stops.ts');
      const rev = await load('/src/lib/plan-revision.ts');
      const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
      const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
      const candidates = st.extractStopsFromPlan(
        bare,
        cities.map((c: any) => c.name),
      );
      const matches = rev.reviewMatches(candidates, stops, cities);
      await rev.savePlanRevision(
        await db.trips.get(trip),
        bare,
        candidates,
        matches,
        stops,
        cities,
      );
    },
    [today.trip, bare] as const,
  );
  const whole = await tripState(page, unlabelled.trip);
  const expected = await tripState(page, today.trip);
  expect(whole.planText).toBe(bare);
  expect(whole.stops).toEqual(expected.stops);
});

test('re-pasting a lost city brings its kept-off-route places back with their visits', async ({
  page,
}) => {
  await page.goto('/');
  const ids = await seedVeronaTirana(page);
  // The affected state: a Verona-only paste applied as the whole plan, before
  // revisions had a scope — Tirana's text gone, its places kept off the route.
  await page.evaluate(async (trip) => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const st = await load('/src/lib/stops.ts');
    const rev = await load('/src/lib/plan-revision.ts');
    const text = '# Verona\n## Route\n### Arena\nRoman arena\n### Castelvecchio\nBridge';
    const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
    const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
    const candidates = st.extractStopsFromPlan(
      text,
      cities.map((c: any) => c.name),
    );
    await rev.savePlanRevision(
      await db.trips.get(trip),
      text,
      candidates,
      rev.reviewMatches(candidates, stops, cities),
      stops,
      cities,
    );
  }, ids.trip);
  const lost = await tripState(page, ids.trip);
  expect(lost.planText).not.toContain('# Tirana');
  expect(lost.raw.filter((s: any) => s.cityId === ids.tirana).every((s: any) => s.offPlan)).toBe(
    true,
  );

  await page.goto(`/#/trip/${ids.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  const sheet = page.locator('dialog[open]');
  await sheet
    .getByLabel('Plan text', { exact: true })
    .fill(
      "# Tirana\n## Route\n### Skanderbeg Square\nCentre\n### Pyramid\nConcrete\n### Bunk'Art\nBunker",
    );
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Tirana's plan; Verona stays as it is.",
  );
  await expect(sheet.getByText('Keeps your record · Tirana · visited')).toBeVisible();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const back = await tripState(page, ids.trip);
  const was = (id: string) => lost.raw.find((s: any) => s.id === id);
  const tiranaNow = back.raw.filter((s: any) => s.cityId === ids.tirana);
  // The same records, on the route, with their visit, note and booking.
  expect(tiranaNow.map((s: any) => [s.id, s.name, !!s.offPlan])).toEqual(
    ['Skanderbeg Square', 'Pyramid', "Bunk'Art"].map((n) => {
      const s = lost.raw.find((r: any) => r.name === n);
      return [s.id, n, false];
    }),
  );
  const kept = (s: any) => [s.visited, s.visitedAt, s.notes, s.bookingRef];
  expect(tiranaNow.map(kept)).toEqual(tiranaNow.map((s: any) => kept(was(s.id))));
  expect(tiranaNow.find((s: any) => s.id === ids.pyramid)).toMatchObject({
    visited: true,
    bookingRef: 'TIR-7',
  });
  expect(back.raw).toHaveLength(lost.raw.length);
  expect(new Set(back.raw.map((s: any) => s.name)).size).toBe(back.raw.length);
  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.moments.get(id)).stopId;
    }, ids.moment),
  ).toBe(ids.pyramid);
  expect(back.planText).toContain('# Tirana');
});

// Family: what Apply saves is what was reviewed — the plan text, its scope,
// its headings, the saved plan it was started from, and which city's places
// each row may keep. Checked at savePlanRevision, the one boundary every way
// in (Plan tab paste, Edit plan, the prompt screen's city action) goes
// through, and on the Plan tab, where the scope follows the text as edited.
test('a scoped revision applies only text, matches and a saved plan that agree with its scope', async ({
  page,
}) => {
  await page.goto('/');
  const ids = await seedVeronaTirana(page);
  const out = await page.evaluate(async (trip) => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const st = await load('/src/lib/stops.ts');
    const rev = await load('/src/lib/plan-revision.ts');
    const { replaceCityBlock } = await load('/src/lib/headings.ts');
    const names = ['Verona', 'Tirana'];
    const legs = await db.cities.where('tripId').equals(trip).sortBy('order');
    const snapshot = async () => ({
      trip: await db.trips.get(trip),
      stops: await db.stops.where('tripId').equals(trip).sortBy('order'),
    });
    const before = await snapshot();
    const plan = before.trip.planText as string;
    const candidatesOf = (text: string, scope: string[]) =>
      rev.scopedCandidates(
        st.extractStopsFromPlan(
          text,
          legs.map((c: any) => c.name),
        ),
        scope,
      );
    const attempt = async (
      text: string,
      scope: string[],
      opts: { previous?: string; candidates?: any[]; matches?: string[] } = {},
    ) => {
      const candidates = opts.candidates ?? candidatesOf(text, scope);
      try {
        await rev.savePlanRevision(
          before.trip,
          text,
          candidates,
          opts.matches ?? rev.reviewMatches(candidates, before.stops, legs, scope),
          before.stops,
          legs,
          opts.previous ?? plan,
          scope,
        );
        return 'saved';
      } catch (err) {
        return (err as Error).message;
      }
    };
    const verona = replaceCityBlock(
      plan,
      'Verona',
      '# Verona\n## Route\n### Arena\nAt dusk',
      names,
    );
    const refusals = {
      // Edit pasted text changed Tirana too, under a review scoped to Verona.
      otherCity: await attempt(verona.replace('Concrete', 'Concrete, repainted'), ['Verona']),
      // The editor's draft was started before a sync changed the saved plan.
      staleBase: await attempt(verona, ['Verona'], { previous: plan.replace('Bridge', 'Old') }),
      // Places reviewed for another text.
      otherPlaces: await attempt(verona, ['Verona'], {
        candidates: candidatesOf(plan, ['Verona']),
      }),
      // A block that is no city's would stay beside the revised one.
      unknownHeading: await attempt(`${verona}\n# Overview\nAll of it\n`, ['Verona'], {
        previous: plan,
      }),
      // A second Tirana block is part of Tirana's plan, which this leaves alone.
      duplicate: await attempt(`${verona}\n# Tirana\nAgain\n`, ['Verona']),
    };
    const untouched = JSON.stringify(await snapshot()) === JSON.stringify(before);

    // A heading that only mentions a city is no city's, and an answer of
    // notes headed with the other city, through Verona's action, reads no place.
    const mentions = rev.pastedScope(
      '# Verona\n## Route\n### Arena\n# Getting to Tirana\nBus 7 from the coach station',
      legs,
    );
    const notesOnly = replaceCityBlock(plan, 'Verona', '# Tirana\nNotes on the food only.', names);

    // A place with no leg, from Tirana's plan, and visited: only Tirana's rows may keep it.
    const pyramid = before.stops.find((s: any) => s.name === 'Pyramid');
    await db.stops.update(pyramid.id, { cityId: null, name: 'Arena' });
    const loose = await snapshot();
    const both = replaceCityBlock(
      verona,
      'Tirana',
      '# Tirana\n## Route\n### Arena\nConcrete',
      names,
    );
    const bothCandidates = candidatesOf(both, names);
    const choices = rev.planChoices(bothCandidates, loose.stops, legs, names);
    const veronaArena = bothCandidates.findIndex((c: any) => c.city === 'Verona');
    const stolen = bothCandidates.map((_: any, i: number) => (i === veronaArena ? pyramid.id : ''));
    let ownership = 'saved';
    try {
      await rev.savePlanRevision(
        loose.trip,
        both,
        bothCandidates,
        stolen,
        loose.stops,
        legs,
        undefined,
        names,
      );
    } catch (err) {
      ownership = (err as Error).message;
    }
    const afterOwnership = await db.stops.get(pyramid.id);
    return {
      refusals,
      untouched,
      mentions,
      notesOnly: {
        headings: notesOnly.split('\n').filter((l: string) => /^#\s/.test(l)),
        places: candidatesOf(notesOnly, ['Verona']).map((c: any) => c.name),
        kept: notesOnly.includes('**Tirana**') && notesOnly.includes('Notes on the food only.'),
      },
      choices: choices.map((ids: string[], i: number) => [
        bothCandidates[i].city,
        ids.includes(pyramid.id),
      ]),
      ownership,
      source: afterOwnership.planSource.city,
    };
  }, ids.trip);

  expect(out.refusals).toEqual({
    otherCity: expect.stringMatching(/also changes Tirana's plan/),
    staleBase: expect.stringMatching(/saved plan changed after this text was started/),
    otherPlaces: expect.stringMatching(/places reviewed are not the ones this plan lists/),
    unknownHeading: expect.stringMatching(/“# Overview” is not one of this trip's cities/),
    duplicate: expect.stringMatching(/also changes Tirana's plan/),
  });
  expect(out.untouched).toBe(true);
  expect(out.mentions).toBeNull();
  expect(out.notesOnly).toEqual({ headings: ['# Verona', '# Tirana'], places: [], kept: true });
  expect(out.choices).toEqual([
    ['Verona', false],
    ['Tirana', true],
  ]);
  expect(out.ownership).toMatch(/can't keep a place from Tirana's plan/);
  expect(out.source).toBe('Tirana');

  // On the Plan tab: Edit plan changes Verona, review says so; editing the
  // text again to change Tirana too makes the review say both, and Apply
  // revises both.
  const sheet = page.locator('dialog[open]');
  await page.goto(`/#/trip/${ids.trip}/plan`);
  await page.getByRole('button', { name: 'Edit plan' }).click();
  const editor = page.getByLabel('Itinerary (Markdown)');
  await editor.fill(ids.planText.replace('Roman arena', 'Roman arena at dusk'));
  await page.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Verona's plan; Tirana stays as it is.",
  );
  await sheet.getByRole('button', { name: 'Edit pasted text' }).click();
  const text = sheet.getByLabel('Plan text', { exact: true });
  await text.fill(
    ids.planText.replace('Roman arena', 'Roman arena at dusk').replace('Centre', 'Centre at night'),
  );
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Verona's and Tirana's plans.",
  );
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const applied = await tripState(page, ids.trip);
  // Tirana's unedited plan text follows the plan now; its personal note stays.
  expect(applied.stops.find((s) => s.name === 'Skanderbeg Square')?.notes).toBe('Centre at night');
  expect(applied.stops.find((s) => s.name === "Bunk'Art")?.notes).toBe(
    'Ask about the second bunker',
  );

  // A sync lands while the editor is open: review says the saved plan moved
  // on, Apply stays off, and the synced plan is kept.
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await editor.fill(applied.planText.replace('at dusk', 'at night'));
  const synced = applied.planText.replace('Concrete', 'Concrete, from the sync');
  await page.evaluate(
    async ([trip, synced]) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      await db.trips.update(trip, { planText: synced });
    },
    [ids.trip, synced] as const,
  );
  await page.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-problem')).toContainText(
    'The saved plan changed after this text was started from it',
  );
  await expect(sheet.getByRole('button', { name: 'Apply plan' })).toBeDisabled();
  expect((await tripState(page, ids.trip)).planText).toBe(synced);
});

// Family: every way into a revision keeps the cities its text was given, and
// reads a change as the Stop extractor reads the text. The ways in: the Plan
// tab's paste and Edit plan, the prompt screen's city action and the Stops
// tab's review of the saved plan. The earlier proofs handed the scope to the
// code under test, so they missed the Stops tab review, a city gone before
// Review, an indented heading and places imported before the trip had legs.
test('every way into a plan revision keeps its city scope, read as Stops are read', async ({
  page,
}) => {
  await page.goto('/');
  const sheet = page.locator('dialog[open]');

  // Stops > Review Stops from plan reviews the saved plan as it stands, for the
  // whole trip: its text can't become another plan there.
  const viaStops = await seedVeronaTirana(page);
  await page.goto(`/#/trip/${viaStops.trip}/stops`);
  await page.getByRole('button', { name: 'Review Stops from plan' }).click();
  await expect(sheet.locator('#revision-title')).toHaveText('Review Stops');
  await expect(sheet.getByRole('button', { name: 'Edit pasted text' })).toHaveCount(0);
  await expect(sheet.getByLabel('Plan text (for copying)')).not.toBeEditable();
  await expect(sheet.getByLabel('Plan text (for copying)')).toHaveValue(viaStops.planText);
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toHaveCount(0);

  // The city action keeps its city when a sync deletes it before Review: the
  // answer is refused, never read as the whole trip's, and nothing is written.
  const gone = await seedVeronaTirana(page);
  const unchanged = async () => {
    const { planText, raw } = await tripState(page, gone.trip);
    return { planText, raw };
  };
  const before = await unchanged();
  await page.goto(`/#/trip/${gone.trip}/prompt`);
  await page.getByRole('button', { name: 'Paste Verona plan' }).click();
  await sheet.getByLabel('Plan text').fill('## Route\n### Arena\nAt dusk\n### San Zeno\nBasilica');
  await page.evaluate(async (trip) => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const legs = await db.cities.where('tripId').equals(trip).toArray();
    await db.cities.delete(legs.find((c: any) => c.name === 'Verona').id);
  }, gone.trip);
  await sheet.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-problem')).toContainText(
    "Verona is no longer one of this trip's cities",
  );
  await expect(sheet.getByRole('button', { name: 'Apply plan' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  expect(await unchanged()).toEqual(before);

  // A concurrent plan write while the Prompt paste is still open doesn't
  // become the draft's base. The newer saved plan and route must survive.
  const stale = await seedVeronaTirana(page);
  await page.goto(`/#/trip/${stale.trip}/prompt`);
  await page.getByRole('button', { name: 'Paste Verona plan' }).click();
  await sheet.getByLabel('Plan text').fill('# Verona\n## Route\n### Arena\nAn earlier draft');
  const updated = stale.planText.replace('Roman arena', 'New on the other device');
  await page.evaluate(
    async ([trip, planText]) => {
      const { db } = await import('/src/lib/db.ts');
      await db.trips.update(trip, { planText });
    },
    [stale.trip, updated] as const,
  );
  await sheet.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.getByRole('alert')).toContainText(
    'The saved plan changed after this text was started',
  );
  await expect(sheet.getByRole('button', { name: 'Apply plan' })).toBeDisabled();
  expect((await tripState(page, stale.trip)).planText).toBe(updated);
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // A new unknown heading inside a named city may not silently expand an
  // edit to the whole trip, including a different city's existing route.
  const mixed = await seedVeronaTirana(page);
  const mixedBefore = await tripState(page, mixed.trip);
  await page.goto(`/#/trip/${mixed.trip}/plan`);
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await page
    .getByLabel('Itinerary (Markdown)')
    .fill(mixed.planText.replace('# Tirana', '# Transport notes\nTake the bus\n# Tirana'));
  await page.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.getByLabel('Which plan does this edit replace?')).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Review Stops' })).toBeDisabled();
  await expect(sheet.getByRole('button', { name: 'Apply plan' })).toHaveCount(0);
  expect(await tripState(page, mixed.trip)).toEqual(mixedBefore);
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // Edit plan: blank lines and trailing spaces in Tirana's block are layout,
  // but an indented heading is no place, so it changes Tirana's plan — the
  // review says so, and only then does Pyramid leave the route.
  const edited = await seedVeronaTirana(page);
  await page.goto(`/#/trip/${edited.trip}/plan`);
  await page.getByRole('button', { name: 'Edit plan' }).click();
  const veronaOnly = edited.planText.replace('Roman arena', 'Roman arena at dusk');
  await page
    .getByLabel('Itinerary (Markdown)')
    .fill(
      veronaOnly
        .replace('### Pyramid\n', '### Pyramid  \n\n')
        .replace("### Bunk'Art", "\n### Bunk'Art"),
    );
  await page.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Verona's plan; Tirana stays as it is.",
  );
  await sheet.getByRole('button', { name: 'Edit pasted text' }).click();
  await sheet
    .getByLabel('Plan text', { exact: true })
    .fill(veronaOnly.replace('### Pyramid', '    ### Pyramid'));
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Verona's and Tirana's plans.",
  );
  await expect(sheet.getByRole('region', { name: 'Kept off the route' })).toContainText(
    'Pyramid · visited',
  );
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const indented = await tripState(page, edited.trip);
  expect(indented.stops.find((s) => s.name === 'Pyramid')).toMatchObject({
    city: 'Tirana',
    offPlan: true,
    visited: true,
    bookingRef: 'TIR-7',
  });

  // Places imported before the trip had legs, from a plan with no city
  // heading, keep no leg and no city: a named answer keeps the visited one.
  const legacy = (legs: string[]) =>
    page.evaluate(async (legs) => {
      const load = (p: string) => import(/* @vite-ignore */ p);
      const { db } = await load('/src/lib/db.ts');
      const { createTrip, addCity } = await load('/src/lib/trips.ts');
      const st = await load('/src/lib/stops.ts');
      const planText = '## Route\n### Arena\nRoman arena\n### Castelvecchio\nBridge';
      const trip = await createTrip('custom');
      await db.trips.update(trip, { planText });
      await st.importStopsFromPlan(trip, planText, [], []);
      for (const name of legs) await addCity(trip, name, 'EUR');
      const arena = (await db.stops.where('tripId').equals(trip).toArray()).find(
        (s: any) => s.name === 'Arena',
      );
      await st.updateStop(arena.id, { visited: true, visitedAt: 3_000, notes: 'Mine' });
      return { trip, arena: arena.id, source: arena.planSource.city ?? null, leg: arena.cityId };
    }, legs);
  const answer = '# Verona\n## Route\n### Arena\nRoman arena\n### San Zeno\nBasilica';
  // One city: the answer is the whole plan, so the old text does not stay above it.
  const one = await legacy(['Verona']);
  expect([one.source, one.leg]).toEqual([null, null]);
  await page.goto(`/#/trip/${one.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  await sheet.getByLabel('Plan text', { exact: true }).fill(answer);
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.getByText('Keeps your record · visited')).toBeVisible();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const single = await tripState(page, one.trip);
  expect(single.planText).toBe(answer);
  expect(single.raw.filter((s: any) => s.name === 'Arena').map((s: any) => s.id)).toEqual([
    one.arena,
  ]);
  expect(single.stops.find((s) => s.name === 'Arena')).toMatchObject({
    visited: true,
    notes: 'Mine',
    offPlan: false,
  });
  // Two cities, Verona's answer through its city action: Verona keeps it too.
  const two = await legacy(['Verona', 'Tirana']);
  await page.goto(`/#/trip/${two.trip}/prompt`);
  await page.getByRole('button', { name: 'Paste Verona plan' }).click();
  await sheet.getByLabel('Plan text').fill(answer);
  await sheet.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Verona's plan; Tirana stays as it is.",
  );
  await expect(sheet.getByText('Keeps your record · visited')).toBeVisible();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const scoped = await tripState(page, two.trip);
  expect(scoped.raw.filter((s: any) => s.name === 'Arena').map((s: any) => s.id)).toEqual([
    two.arena,
  ]);
  expect(scoped.stops.find((s) => s.name === 'Arena')).toMatchObject({
    visited: true,
    notes: 'Mine',
  });
});

// Family: every reader of a city's plan reads all its blocks — the Plan tab's
// city filter, and the city's own prompt that enriches its plan — before and
// after a revision of the city, or of another one. The earlier proofs only
// wrote such plans, so the Plan tab's duplicate key and the first-block-only
// readers went unseen.
test('a city the trip returns to reads whole on the Plan tab and in its prompt, before and after a revision', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const viennaA = '# Vienna — tours\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
  const viennaB = '# Vienna, day two\n## Route\n### Prater\nWheel\n### Hofburg\nPalace';
  const { trip, legs } = await page.evaluate(async (planText) => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const { createTrip, addCity } = await load('/src/lib/trips.ts');
    const st = await load('/src/lib/stops.ts');
    const trip = await createTrip('custom');
    for (const name of ['Vienna', 'Salzburg', 'Vienna', 'Tours']) await addCity(trip, name, 'EUR');
    await db.trips.update(trip, { planText });
    const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
    await st.importStopsFromPlan(trip, planText, [], cities);
    // A city visited twice leaves its places unassigned; the traveller chose each visit's.
    for (const s of await db.stops.where('tripId').equals(trip).toArray())
      if (!s.cityId)
        await db.stops.update(s.id, {
          cityId: cities[['Prater', 'Hofburg'].includes(s.name) ? 2 : 0].id,
        });
    return { trip, legs: cities.map((c: any) => c.id) };
  }, `${viennaA}\n# Salzburg\n## Route\n### Fortress\nAbove the river\n${viennaB}\n# Tours\n## Route\n### Cathedral\n`);
  const sheet = page.locator('dialog[open]');
  const chips = page.locator('.city-filter .chip');
  const prose = page.locator('article.prose');
  // The Plan tab: one chip per city, and Vienna's shows both its visits.
  const planTab = async (vienna: string[], not: string[]) => {
    await page.goto(`/#/trip/${trip}/plan`);
    await expect(chips).toHaveText(['All cities', 'Vienna', 'Salzburg', 'Tours']);
    await chips.filter({ hasText: 'Vienna' }).click();
    for (const place of vienna) await expect(prose).toContainText(place);
    for (const place of not) await expect(prose).not.toContainText(place);
    await chips.filter({ hasText: 'All cities' }).click();
    await expect(prose).toContainText('Fortress');
  };
  // Vienna's own prompt, enriching the plan it has: every visit's places.
  const prompt = () =>
    page.evaluate(
      async ([trip, leg]) => {
        const load = (p: string) => import(/* @vite-ignore */ p);
        const { db } = await load('/src/lib/db.ts');
        const { buildCityPrompt, promptPrefsFor } = await load('/src/lib/prompt.ts');
        const t = await db.trips.get(trip);
        const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
        const prefs = { ...promptPrefsFor(t, cities), mode: 'have-plan' };
        return buildCityPrompt(prefs, t, cities, leg);
      },
      [trip, legs[0]] as const,
    );
  const cityPaste = async (city: string, answer: string) => {
    await page.goto(`/#/trip/${trip}/prompt`);
    await page.getByRole('button', { name: `Paste ${city} plan` }).click();
    await sheet.getByLabel('Plan text').fill(answer);
    await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
    await expect(sheet.locator('.revision-problem')).toHaveCount(0);
    await sheet.getByRole('button', { name: 'Apply plan' }).click();
    await expect(sheet).toHaveCount(0);
  };

  await planTab(['Belvedere', 'Naschmarkt', 'Prater', 'Hofburg'], ['Fortress']);
  for (const place of ['Belvedere', 'Prater', 'Hofburg']) expect(await prompt()).toContain(place);
  expect(await prompt()).not.toContain('Fortress');

  // Another city's revision leaves both Vienna blocks, and both still read.
  await cityPaste('Salzburg', '## Route\n### Fortress\nAbove the river\n### Mirabell\nGardens');
  await planTab(['Belvedere', 'Prater'], ['Fortress', 'Mirabell']);
  expect(await prompt()).toContain('### Prater');

  // Vienna's own revision makes one block where the first was; each place
  // keeps its own visit's leg, and the filter shows the answer whole.
  await cityPaste('Vienna', '## Route\n### Belvedere\nGarden side\n### Prater\nWheel at night');
  await planTab(['Belvedere', 'Wheel at night'], ['Naschmarkt', 'Hofburg', 'Mirabell']);
  expect(await prompt()).toContain('Wheel at night');
  const route = await page.evaluate(async (trip) => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
    return stops.filter((s: any) => !s.offPlan).map((s: any) => [s.name, s.cityId]);
  }, trip);
  expect(route).toEqual([
    ['Belvedere', legs[0]],
    ['Fortress', legs[1]],
    ['Mirabell', legs[1]],
    ['Prater', legs[2]],
    ['Cathedral', legs[3]],
  ]);
  expect(errors).toEqual([]);
});

// The heading rule above never stands in the way of a real plan: a city the
// trip returns to may have a block per visit, as the whole-trip prompt's
// itinerary order writes it, and its plan is all of them; a heading that is
// no city's stops only a one-city revision, which says to mend it with Edit
// plan — and Edit plan, reading such a plan as the whole trip's, always can.
test('a repeated city keeps a block per visit, and a stray heading is mended with Edit plan', async ({
  page,
}) => {
  await page.goto('/');
  const seed = (planText: string, legs: string[]) =>
    page.evaluate(
      async ([planText, legs]) => {
        const load = (p: string) => import(/* @vite-ignore */ p);
        const { db } = await load('/src/lib/db.ts');
        const { createTrip, addCity } = await load('/src/lib/trips.ts');
        const st = await load('/src/lib/stops.ts');
        const trip = await createTrip('custom');
        for (const name of legs) await addCity(trip, name, 'EUR');
        await db.trips.update(trip, { planText });
        const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
        await st.importStopsFromPlan(trip, planText, [], cities);
        const rows = await db.stops.where('tripId').equals(trip).toArray();
        const first = rows.find((s: any) => ['Belvedere', 'Arena'].includes(s.name));
        await st.updateStop(first.id, { visited: true, visitedAt: 2_000, notes: 'Mine' });
        return trip;
      },
      [planText, legs] as const,
    );
  const sheet = page.locator('dialog[open]');
  const cityPaste = async (trip: string, city: string, answer: string) => {
    await page.goto(`/#/trip/${trip}/prompt`);
    await page.getByRole('button', { name: `Paste ${city} plan` }).click();
    await page.getByLabel('Plan text').fill(answer);
    await page.getByRole('button', { name: 'Review Stops', exact: true }).click();
  };
  const applied = async () => {
    await sheet.getByRole('button', { name: 'Apply plan' }).click();
    await expect(sheet).toHaveCount(0);
  };
  const plain = (stops: any[]) =>
    stops.map(({ name, notes, visited, offPlan }) => ({ name, notes, visited, offPlan }));

  // Vienna, Salzburg, Vienna, planned a block per visit.
  const viennaA = '# Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
  const viennaB = '# Vienna\n## Route\n### Prater\nWheel\n### Hofburg\nPalace';
  const vsv = await seed(
    `${viennaA}\n# Salzburg\n## Route\n### Fortress\nAbove the river\n${viennaB}\n`,
    ['Vienna', 'Salzburg', 'Vienna'],
  );
  const vienna = (t: Awaited<ReturnType<typeof tripState>>) =>
    plain(t.stops.filter((s) => ['Belvedere', 'Naschmarkt', 'Prater', 'Hofburg'].includes(s.name)));
  const start = await tripState(page, vsv);
  // Salzburg's answer is applied; both Vienna blocks and their places stay as they were.
  await cityPaste(
    vsv,
    'Salzburg',
    '## Route\n### Fortress\nAbove the river\n### Mirabell\nGardens',
  );
  await expect(sheet.locator('.revision-problem')).toHaveCount(0);
  await applied();
  const salzburg = await tripState(page, vsv);
  expect(salzburg.planText).toContain(`${viennaA}\n`);
  expect(salzburg.planText.trimEnd().endsWith(viennaB)).toBe(true);
  expect(vienna(salzburg)).toEqual(vienna(start));
  expect(salzburg.stops.map((s) => s.name)).toContain('Mirabell');
  // Vienna's answer replaces both its blocks with one; what it leaves out is
  // kept off the route, with its visit and notes.
  await cityPaste(vsv, 'Vienna', '## Route\n### Belvedere\nGarden side\n### Prater\nWheel');
  await expect(sheet.locator('.revision-problem')).toHaveCount(0);
  await applied();
  const both = await tripState(page, vsv);
  expect(both.planText.match(/^# Vienna$/gm)).toHaveLength(1);
  expect(both.planText).toContain('### Mirabell');
  expect(plain(both.stops.filter((s) => s.name === 'Belvedere'))).toEqual([
    { name: 'Belvedere', notes: 'Mine', visited: true, offPlan: false },
  ]);
  expect(both.stops.find((s) => s.name === 'Naschmarkt')?.offPlan).toBe(true);

  // A whole-trip answer that opened with a heading of its own.
  const vt = await seed(
    '# Trip overview\nTwo cities, five days.\n' +
      '# Verona\n## Route\n### Arena\nRoman arena\n# Tirana\n## Route\n### Pyramid\nConcrete\n',
    ['Verona', 'Tirana'],
  );
  const before = await tripState(page, vt);
  // A one-city answer can't say whose that block is: it says so, and how to mend it.
  await cityPaste(vt, 'Verona', '## Route\n### Arena\nAt dusk');
  await expect(sheet.locator('.revision-problem')).toContainText(
    "The heading “# Trip overview” is not one of this trip's cities",
  );
  await expect(sheet.locator('.revision-problem')).toContainText('Edit plan');
  await expect(sheet.getByRole('button', { name: 'Apply plan' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  expect(await tripState(page, vt)).toEqual(before);
  // Edit plan can explicitly review the whole trip when it has an unowned heading.
  await page.goto(`/#/trip/${vt}/plan`);
  const editor = page.getByLabel('Itinerary (Markdown)');
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await editor.fill(before.planText.replace('Concrete', 'Concrete steps'));
  await page.getByRole('button', { name: 'Review Stops' }).click();
  await sheet
    .getByLabel('Which plan does this edit replace?')
    .selectOption({ label: "The whole trip's plan" });
  await sheet.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText("Replaces the whole trip's plan.");
  await applied();
  // ...and so does mending the heading, with every place, visit and note kept.
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await editor.fill(
    (await tripState(page, vt)).planText.replace('# Trip overview', '**Trip overview**'),
  );
  await page.getByRole('button', { name: 'Review Stops' }).click();
  await sheet
    .getByLabel('Which plan does this edit replace?')
    .selectOption({ label: "The whole trip's plan" });
  await sheet.getByRole('button', { name: 'Review Stops' }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText("Replaces the whole trip's plan.");
  await applied();
  const mended = await tripState(page, vt);
  expect(mended.planText).not.toMatch(/^# Trip overview/m);
  expect(plain(mended.stops)).toEqual(
    plain(before.stops).map((s) => (s.name === 'Pyramid' ? { ...s, notes: 'Concrete steps' } : s)),
  );
  // Then the city's own answer applies.
  await cityPaste(vt, 'Verona', '## Route\n### Arena\nAt dusk');
  await expect(sheet.locator('.revision-problem')).toHaveCount(0);
  await applied();
  expect((await tripState(page, vt)).planText).toContain('### Arena\nAt dusk');
});
