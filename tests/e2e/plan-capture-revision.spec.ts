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
  await sheet
    .getByLabel('Which plan does this answer replace?')
    .selectOption({ label: "The whole trip's plan" });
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
  await page.getByRole('button', { name: 'Review Stops for whole trip', exact: true }).click();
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
  await page.getByRole('button', { name: 'Review Stops for whole trip', exact: true }).click();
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

test("an explicitly scoped revision preserves every other city's plan and Stops", async ({
  page,
}) => {
  await page.goto('/');
  const out = await page.evaluate(async () => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const { createTrip, addCity } = await load('/src/lib/trips.ts');
    const st = await load('/src/lib/stops.ts');
    const rev = await load('/src/lib/plan-revision.ts');
    const { addMoment } = await load('/src/lib/moments.ts');
    const stopsOf = (trip: string) => db.stops.where('tripId').equals(trip).sortBy('order');
    const legsOf = (trip: string) => db.cities.where('tripId').equals(trip).sortBy('order');
    async function review(trip: string, draft: string, city: string) {
      const row = await db.trips.get(trip);
      const cities = await legsOf(trip);
      const stops = await stopsOf(trip);
      const candidates = st.extractStopsFromPlan(
        draft,
        cities.map((c: any) => c.name),
      );
      const matches = rev.reviewMatches(candidates, stops, cities, city);
      const apply = (picked = matches) =>
        rev.savePlanRevision(row, draft, candidates, picked, stops, cities, row.planText, city);
      return { apply, matches, offered: rev.scopePool(stops, cities, city), stops };
    }
    async function refusal(run: () => Promise<unknown>) {
      try {
        await run();
      } catch (error) {
        return String(error);
      }
      return '';
    }
    const state = async (trip: string) => ({
      text: (await db.trips.get(trip)).planText,
      stops: await stopsOf(trip),
    });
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
      'Overview.  \n\n\n# Bologna\n## Route\n### Archiginnasio\nAnatomy theatre\n### Neptune\nFountain\n' +
      '\n# Barcelona\n## Route\n### Sagrada\nBasilica\n- [ ] Find the side door\n### Park\nGaudí\n### Born\nQuarter\n### Picasso\nMuseum\n### Montjuïc\nHill\n' +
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

    const neptune = await find(trip, 'Neptune');
    await st.updateStop(neptune.id, { notes: 'My own note', visited: true, visitedAt: 1500 });
    const first = await review(
      trip,
      '# Bologna\n## Route\n### Neptune\nFountain, revised\n### Santo Stefano\nSeven churches',
      'Bologna',
    );
    await first.apply();
    const one = await state(trip);
    // A neighbour the renderer shows as a heading, though plans are not read by it,
    // cannot be told apart from Bologna's text: the one-city Apply refuses and writes nothing.
    const underlined = await seed(
      '# Bologna\n## Route\n### Neptune\nFountain\n\nBarcelona\n=========\n## Route\n### Sagrada',
      ['Bologna', 'Barcelona'],
    );
    const underlinedBefore = await state(underlined);
    const underlinedRefused = await refusal(
      (await review(underlined, '# Bologna\n## Route\n### Neptune\nRevised', 'Bologna')).apply,
    );
    const underlinedAfter = await state(underlined);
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
    const hofburg = await find(vsv, 'Hofburg', null);
    const viennaHofburg = hofburg.id;
    await db.stops.update(hofburg.id, {
      planSource: { ...hofburg.planSource, city: 'Day 2 in Vienna2027' },
    });

    const answer = '# Salzburg\n## Route\n### Fortress\nFunicular\n### Hofburg\nNot the Vienna one';
    const r = await review(vsv, answer, 'Salzburg');
    const forced = await refusal(() => r.apply([r.matches[0], viennaHofburg]));
    await r.apply();
    const salzburg = await state(vsv);
    const oldStop = await review(vsv, answer, 'Salzburg');
    await st.updateStop((await find(vsv, 'Fortress')).id, { notes: 'Edited elsewhere' });
    const stopRejected = await refusal(oldStop.apply);
    const oldLeg = await review(vsv, answer, 'Salzburg');
    await db.cities.update(sb, { currency: 'GBP' });
    const legRejected = await refusal(oldLeg.apply);
    const oldPlan = await review(vsv, answer, 'Salzburg');
    await db.trips.update(vsv, { planText: 'Updated elsewhere\n\n' + salzburg.text });
    const planRejected = await refusal(oldPlan.apply);
    return {
      one,
      prior: first.stops,
      bc,
      po,
      original: plan3,
      neptune: neptune.id,
      moment: (await db.moments.get(moment)).stopId,
      park: park.id,
      salzburg,
      priorVienna: r.stops,
      vsvPlan,
      v1,
      v2,
      viennaHofburg,
      offered: r.offered.map((s: any) => s.id),
      forced,
      stopRejected,
      legRejected,
      planRejected,
      final: await state(vsv),
      underlinedBefore,
      underlinedRefused,
      underlinedAfter,
    };
  });
  const withoutOrder = (rows: any[]) => rows.map(({ order: _order, ...stop }) => stop);
  const untouched = (rows: any[]) => rows.filter((s) => [out.bc, out.po].includes(s.cityId));
  expect(withoutOrder(untouched(out.one.stops))).toEqual(withoutOrder(untouched(out.prior)));
  expect(out.one.text.split('# Bologna')[0]).toBe(out.original.split('# Bologna')[0]);
  expect(out.one.text.slice(out.one.text.indexOf('# Barcelona'))).toBe(
    out.original.slice(out.original.indexOf('# Barcelona')),
  );
  expect(out.one.stops.find((s: any) => s.id === out.neptune)).toMatchObject({
    notes: 'My own note',
    visited: true,
    visitedAt: 1500,
  });
  expect(out.moment).toBe(out.park);
  expect(out.underlinedRefused).toMatch(/may not read as it shows. Review the whole trip/);
  expect(out.underlinedAfter).toEqual(out.underlinedBefore);
  const vienna = (rows: any[]) =>
    rows.filter((s) => [out.v1, out.v2].includes(s.cityId) || s.id === out.viennaHofburg);
  expect(withoutOrder(vienna(out.salzburg.stops))).toEqual(withoutOrder(vienna(out.priorVienna)));
  expect(out.salzburg.text.split('# Salzburg')[0]).toBe(out.vsvPlan.split('# Salzburg')[0]);
  expect(out.salzburg.text.slice(out.salzburg.text.lastIndexOf('# Vienna'))).toBe(
    out.vsvPlan.slice(out.vsvPlan.lastIndexOf('# Vienna')),
  );
  expect(out.offered).not.toContain(out.viennaHofburg);
  expect(out.forced).toMatch(/belongs to a city/);
  expect(out.salzburg.stops.filter((s: any) => s.name === 'Hofburg')).toHaveLength(2);
  for (const error of [out.stopRejected, out.legRejected, out.planRejected])
    expect(error).toMatch(/changed elsewhere/);
  expect(out.final.text).toBe('Updated elsewhere\n\n' + out.salzburg.text);
  expect(out.final.stops.find((s: any) => s.name === 'Fortress')?.notes).toBe('Edited elsewhere');
});

/** Verona then Tirana; Tirana hand-ordered, with a visit, a booking reference, a note and a Moment. */
async function seedVeronaTirana(page: import('@playwright/test').Page, tiranaDepth = 1) {
  return page.evaluate(async (tiranaDepth) => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { db } = await load('/src/lib/db.ts');
    const { createTrip, addCity } = await load('/src/lib/trips.ts');
    const st = await load('/src/lib/stops.ts');
    const { addMoment } = await load('/src/lib/moments.ts');
    const canonical =
      '# Verona\n## Route\n### Arena\nRoman arena\n### Castelvecchio\nBridge\n' +
      "# Tirana\n## Route\n### Pyramid\nConcrete\n### Bunk'Art\nBunker\n### Skanderbeg Square\nCentre";
    const planText =
      tiranaDepth === 1 ? canonical : canonical.replace('# Tirana\n## Route', '## Tirana');
    const trip = await createTrip('custom');
    await addCity(trip, 'Verona', 'EUR');
    const tirana = await addCity(trip, 'Tirana', 'ALL');
    await db.trips.update(trip, { planText: canonical });
    const legs = await db.cities.where('tripId').equals(trip).sortBy('order');
    await st.importStopsFromPlan(trip, canonical, [], legs);
    if (planText !== canonical) await db.trips.update(trip, { planText });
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
  }, tiranaDepth);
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

test('one-city Apply preserves other rendered plans and refuses ambiguous headings', async ({
  page,
}) => {
  await page.goto('/');
  const { trip, plan, firstMissing } = await page.evaluate(async () => {
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const trip = await createTrip('custom');
    for (const city of ['Verona', 'Tirana', 'Oslo']) await addCity(trip, city, 'EUR');
    const firstMissing =
      'Overview.\n\n[map]: https://example.com/map\n\n' +
      '# Tirana\n## Route\n### Pyramid\nUse the [map].\n\n# Oslo\n## Harbour';
    const plan =
      '# Verona\n## Route\n### Arena\n\n' +
      firstMissing
        .slice(firstMissing.indexOf('# Tirana'))
        .replace('Use the [map].', '[Jump to route](#route-1).');
    await updateTrip(trip, { planText: plan });
    return { trip, plan, firstMissing };
  });
  await page.goto(`/#/trip/${trip}/plan`);
  const prose = page.locator('article.prose');
  await expect(prose.getByRole('link', { name: 'Jump to route' })).toHaveAttribute(
    'href',
    '#route-1',
  );
  await expect(prose.locator('#route-1')).toHaveText('Route');
  const dialog = page.locator('dialog[open]');
  const show = async (text: string) => {
    await page.getByRole('button', { name: 'Paste revised plan' }).click();
    await dialog.getByLabel('Plan text', { exact: true }).fill(text);
    await dialog
      .getByLabel('Which plan does this answer replace?')
      .selectOption({ label: "Verona's plan" });
  };
  const refuse = async (text: string, message: RegExp) => {
    await show(text);
    await expect(dialog.getByRole('button', { name: 'Review Stops', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('alert')).toHaveText(message);
    await expect(dialog.getByLabel('Plan text', { exact: true })).toHaveValue(text);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
  };
  await refuse('## Walk\n### Arena', /change how another part/);
  for (const heading of [
    'Ti\u00adra\u00adna',
    'Ti&#8203;rana',
    'Ti**ra**na',
    'Tir&#97;na',
    '![Tirana](t.png)',
  ])
    await refuse(`## Route\n### ${heading}`, /could belong to another city/);
  expect((await tripState(page, trip)).planText).toBe(plan);
  const renderedCases = await page.evaluate(async () => {
    const { prepareCityRevision } = await import('/src/lib/plan-revision.ts');
    const cases = [
      ['# Verona / Ti**ra**na\n### Arena\n\n# Tirana\n### Pyramid', '### Arena'],
      ['# Verona\n[map]: https://example.com/v\n\n# Tirana\nUse the [map].', '### Arena'],
      [
        '# Verona\n### Arena\n\n# Tirana\nUse the [map].',
        '### Arena\n\n[map]: https://example.com/v',
      ],
      [
        '# Verona\n[local]: https://example.com/v\n\n# Tirana\n### Pyramid',
        '## Caf&eacute;\n\nUse [new].\n\n[new]: https://example.com/new',
      ],
    ];
    return cases.map(([saved, draft]) => {
      try {
        return prepareCityRevision(saved, 'Verona', draft, ['Verona', 'Tirana']);
      } catch (err) {
        return String(err);
      }
    });
  });
  expect(renderedCases[0]).toMatch(/could belong to another city/);
  expect(renderedCases.slice(1, 3)).toEqual([
    expect.stringMatching(/change how another part/),
    expect.stringMatching(/change how another part/),
  ]);
  expect(renderedCases[3]).toContain('Use [new].');

  // A caller bypassing preview still cannot write a plan that changes another view.
  const write = async (draft: string) =>
    page.evaluate(
      async ({ trip, draft }) => {
        const { db } = await import('/src/lib/db.ts');
        const { extractStopsFromPlan } = await import('/src/lib/stops.ts');
        const { reviewMatches, savePlanRevision } = await import('/src/lib/plan-revision.ts');
        const row = (await db.trips.get(trip))!;
        const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
        const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
        const candidates = extractStopsFromPlan(
          `# Verona\n${draft}`,
          cities.map((c) => c.name),
        );
        const matches = reviewMatches(candidates, stops, cities, 'Verona');
        try {
          await savePlanRevision(
            row,
            draft,
            candidates,
            matches,
            stops,
            cities,
            row.planText,
            'Verona',
          );
          return '';
        } catch (err) {
          return String(err);
        }
      },
      { trip, draft },
    );
  expect(await write('## Walk')).toMatch(/change how another part/);
  await show('## Route\n### Arena\nWalk at dusk');
  await dialog.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await dialog.getByRole('button', { name: 'Apply plan' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(prose.locator('#route-1')).toHaveText('Route');
  const saveFixture = (planText: string) =>
    page.evaluate(
      async ({ trip, planText }) => {
        const { updateTrip } = await import('/src/lib/trips.ts');
        await updateTrip(trip, { planText });
      },
      { trip, planText },
    );
  await saveFixture(firstMissing);
  await page.locator('.city-filter').getByRole('button', { name: 'Tirana', exact: true }).click();
  await expect(prose).toContainText('Overview.');
  await expect(prose.getByRole('link', { name: 'map' })).toHaveAttribute(
    'href',
    'https://example.com/map',
  );
  await refuse('## Walk\n### Arena', /change how another part/);
  expect((await tripState(page, trip)).planText).toBe(firstMissing);

  const route = '## Route\n### Gate #2\nNorth gate\n### Gate 2\nSouth gate';
  const swapped = '## Route\n### Gate 2\nSouth gate\n### Gate #2\nNorth gate';
  const linked = `# Verona\n${route}\n\n# Tirana\n[Jump to gate](#gate-2-1)`;
  await saveFixture(linked);
  await page.locator('.city-filter').getByRole('button', { name: 'All cities' }).click();
  const target = () =>
    prose.getByRole('link', { name: 'Jump to gate' }).evaluate((link) => {
      const fragment = decodeURIComponent((link as HTMLAnchorElement).hash.slice(1));
      return link.ownerDocument.getElementById(fragment)?.textContent ?? null;
    });
  await expect.poll(target).toBe('Gate 2');
  const beforeLink = await tripState(page, trip);
  const crossCityLink = /another part of the plan links into this city/i;
  await refuse(swapped, crossCityLink);
  await refuse(`${route} after dark`, crossCityLink);
  expect(await write(swapped)).toMatch(crossCityLink);
  expect(await tripState(page, trip)).toEqual(beforeLink);
  await expect.poll(target).toBe('Gate 2');

  // A reference link in the overview can acquire a target only after replacement.
  const missingTarget =
    `[Jump to gate][gate]\n\n[gate]: ${page.url().split('#')[0]}#ga%74e-2-1\n\n` +
    '# Verona\n## Route\n### Arena\n\n# Tirana\n### Pyramid';
  await saveFixture(missingTarget);
  await expect.poll(target).toBeNull();
  await refuse(swapped, crossCityLink);
  expect((await tripState(page, trip)).planText).toBe(missingTarget);
});

test('Extract Stops refuses stale text before adding places or filling guides', async ({
  page,
}) => {
  await page.goto('/');
  const { trip, stale, latest } = await page.evaluate(async () => {
    const { createTrip, updateTrip } = await import('/src/lib/trips.ts');
    const trip = await createTrip('custom');
    const stale = '## Route\n### Square\nAnchor: Obsolete fountain\n### Old Market';
    const latest = '## Route\n### Square\nAnchor: North gate\n### Pyramid';
    await updateTrip(trip, { planText: stale });
    return { trip, stale, latest };
  });
  await page.goto(`/#/trip/${trip}/stops`);
  await expect(page.getByRole('button', { name: 'Extract 2 stops from the plan' })).toBeVisible();
  const tryStale = async (withExisting: boolean) =>
    page.evaluate(
      async ({ trip, stale, latest, withExisting }) => {
        const { db } = await import('/src/lib/db.ts');
        const { addStop, importStopsFromPlan } = await import('/src/lib/stops.ts');
        if (withExisting) await addStop(trip, 'Square');
        await db.trips.update(trip, { planText: latest });
        const before = await db.stops.where('tripId').equals(trip).toArray();
        try {
          await importStopsFromPlan(trip, stale, []);
          return '';
        } catch (err) {
          const after = await db.stops.where('tripId').equals(trip).toArray();
          return JSON.stringify(after) === JSON.stringify(before) ? String(err) : 'Stops changed';
        }
      },
      { trip, stale, latest, withExisting },
    );
  expect(await tryStale(false)).toMatch(/saved plan changed/i);
  await page.getByRole('button', { name: 'Extract 2 stops from the plan' }).click();
  await expect(page.getByRole('button', { name: 'Pyramid', exact: true })).toBeVisible();
  expect((await tripState(page, trip)).raw.map((s: any) => [s.name, s.guide?.anchor])).toEqual([
    ['Square', 'North gate'],
    ['Pyramid', undefined],
  ]);
  await page.evaluate(async (trip) => {
    const { db } = await import('/src/lib/db.ts');
    await db.stops.where('tripId').equals(trip).delete();
  }, trip);
  expect(await tryStale(true)).toMatch(/saved plan changed/i);
});

test('both paste routes honour explicit scope and keep the plan structure', async ({ page }) => {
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
  const selection = sheet.getByLabel('Which plan does this answer replace?');
  const review = sheet.getByRole('button', { name: 'Review Stops', exact: true });
  await expect(review).toBeDisabled();
  await selection.selectOption({ label: "Verona's plan" });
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
  const tiranaText = before.planText.slice(before.planText.indexOf('# Tirana'));
  expect(after.planText.endsWith(tiranaText)).toBe(true);
  expect(await block(after.planText, 'Tirana')).toBe(tiranaText);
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

  // Review 11: after a Verona-only Apply, a jump written in Tirana and the
  // generated contents stay on the itinerary and reach the plan's own heading,
  // never an app heading with the same id, in All cities and Tirana's view.
  const jumps = await seedVeronaTirana(page);
  const jumpPlan = `${jumps.planText}\n\n[Back to Pyramid](#pyramid)\n\n## Docs title\nPassport copies`;
  await page.evaluate(
    async ({ trip, planText }) => {
      const { updateTrip } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
      await updateTrip(trip, { planText });
    },
    { trip: jumps.trip, planText: jumpPlan },
  );
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.width, height: 480 });
  await page.goto(`/#/trip/${jumps.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  await sheet.getByLabel('Plan text', { exact: true }).fill(paste);
  await selection.selectOption({ label: "Verona's plan" });
  await review.click();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  expect((await tripState(page, jumps.trip)).planText).toContain('[Back to Pyramid](#pyramid)');
  const planUrl = page.url();
  const prose = page.locator('article.prose');
  for (const view of ['All cities', 'Tirana']) {
    await page.locator('.city-filter').getByRole('button', { name: view, exact: true }).click();
    await prose.getByRole('link', { name: 'Back to Pyramid' }).click();
    await expect(prose.locator('#pyramid')).toBeInViewport();
    await page
      .getByRole('navigation', { name: 'Contents' })
      .getByRole('button', { name: 'Docs title' })
      .click();
    await expect(prose.locator('#docs-title')).toBeInViewport();
    await expect(page.getByRole('heading', { name: 'Tickets and documents' })).not.toBeInViewport();
    expect(page.url()).toBe(planUrl);
    await expect(page.getByText("That screen doesn't exist")).toHaveCount(0);
  }
  await page.setViewportSize(size);
  await page.goto(`/#/trip/${viaPrompt.trip}/prompt`);

  const linkedPlan = prompted.planText.replace(
    '# Tirana\n',
    '# Tirana\n[Jump to Arena](#arena)\n\n',
  );
  await page.evaluate(
    async ({ trip, planText }) => {
      const { updateTrip } = await import('/src/lib/trips.ts');
      await updateTrip(trip, { planText });
    },
    { trip: viaPrompt.trip, planText: linkedPlan },
  );
  await page.getByRole('button', { name: 'Paste Verona plan' }).click();
  const linkedDraft = sheet.getByLabel('Plan text', { exact: true });
  await linkedDraft.fill(paste);
  await review.click();
  await expect(sheet.getByRole('alert')).toContainText(
    'Another part of the plan links into this city',
  );
  await expect(review).toBeDisabled();
  await expect(linkedDraft).toHaveValue(paste);
  await selection.selectOption({ label: "The whole trip's plan" });
  await linkedDraft.fill(linkedPlan);
  await expect(review).toBeEnabled();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  const linkedState = await tripState(page, viaPrompt.trip);
  expect(linkedState.planText).toBe(linkedPlan);
  expect(linkedState.raw).toEqual(prompted.raw);

  // Saved Tirana text under a lower heading inside Verona's block cannot be told
  // apart from Verona's: a one-city Apply would delete it, so the review refuses,
  // keeps the draft, and the whole-trip choice stays open.
  const nested = await seedVeronaTirana(page, 2);
  await page.goto(`/#/trip/${nested.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  await sheet.getByLabel('Plan text', { exact: true }).fill(paste);
  await selection.selectOption({ label: "Verona's plan" });
  await expect(sheet.getByRole('alert')).toContainText(
    'could belong to another city. Review the whole trip',
  );
  await expect(review).toBeDisabled();
  await expect(sheet.getByLabel('Plan text', { exact: true })).toHaveValue(paste);
  await selection.selectOption({ label: "The whole trip's plan" });
  await expect(review).toBeEnabled();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  expect((await tripState(page, nested.trip)).planText).toBe(nested.planText);

  const revised = await seedVeronaTirana(page);
  await page.goto(`/#/trip/${revised.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  const text = sheet.getByLabel('Plan text', { exact: true });
  await selection.selectOption({ label: "Verona's plan" });
  for (const answer of [
    '# Tirana\n## Route\n### Pyramid',
    '## Tirana\n### Pyramid',
    '   # Tirana\n## Route\n### Market',
    'Tirana\n=====\n## Route\n### Market',
    '# VERONA / tirana\n## Route\n### Arena',
    '# Verona\n## Route\n### Arena\n# Verona again\n## Castelvecchio',
  ]) {
    await text.fill(answer);
    await expect(sheet.getByRole('alert')).toContainText(/review the whole trip/i);
    await expect(review).toBeDisabled();
    await expect(text).toHaveValue(answer);
  }
  await text.fill(
    '## History\nFirst paragraph.\n\nSecond paragraph.\n\n## Day 1\n#### Garden Walk\nWalk west.\n\n' +
      '## Route\n### Arena\nRoman arena\n### San Zeno\nBasilica',
  );
  await review.click();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const layoutBefore = await tripState(page, revised.trip);
  expect(layoutBefore.planText).toContain('# Verona\n\n## History');
  const layout = layoutBefore.planText
    .replace('paragraph.\n\nSecond', 'paragraph.\nSecond')
    .replace('Walk west.', 'Walk east.');
  const editor = page.getByLabel('Itinerary (Markdown)');
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await editor.fill(layout);
  await page.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText('Keeps the existing Stops.');
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const formatted = await tripState(page, revised.trip);
  expect(formatted.raw).toEqual(layoutBefore.raw);
  expect(formatted.planText).toBe(layout);

  const whole = layout.replace('### Pyramid', '    ### Pyramid');
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await editor.fill(whole);
  await page.getByRole('button', { name: 'Review Stops for whole trip', exact: true }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText("Replaces the whole trip's plan.");
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const saved = await tripState(page, revised.trip);
  expect(saved.planText).toBe(whole);
  expect(saved.stops.find((s) => s.name === 'Pyramid')).toMatchObject({
    city: 'Tirana',
    offPlan: true,
    visited: true,
    bookingRef: 'TIR-7',
  });
  await page.goto(`/#/trip/${revised.trip}/stops`);
  await page.getByRole('button', { name: 'Review Stops from plan' }).click();
  await expect(sheet.getByLabel('Plan text (for copying)')).toHaveValue(whole);
  await expect(sheet.getByLabel('Plan text (for copying)')).not.toBeEditable();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await checkRepeatedPlan(page);
  await checkTiedHeading(page);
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
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const stop = (await db.stops.get(id))!;
    await db.stops.update(id, {
      cityId: null,
      planSource: { ...stop.planSource!, city: 'Day 1 in TiranaWeekend' },
    });
  }, ids.pyramid);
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
  await sheet
    .getByLabel('Which plan does this answer replace?')
    .selectOption({ label: "Tirana's plan" });
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.locator('.revision-scope')).toHaveText(
    "Replaces Tirana's plan; Verona stays as it is.",
  );
  await expect(sheet.getByText('Keeps your record · visited', { exact: true })).toBeVisible();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const back = await tripState(page, ids.trip);
  const was = (id: string) => lost.raw.find((s: any) => s.id === id);
  const tiranaNow = back.raw.filter((s: any) => s.cityId === ids.tirana || s.id === ids.pyramid);
  // The same records, on the route, with their visit, note and booking.
  expect(tiranaNow.map((s: any) => [s.id, s.name, !!s.offPlan])).toEqual(
    ['Skanderbeg Square', "Bunk'Art", 'Pyramid'].map((n) => {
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
test('the city paste keeps its target and saved base through concurrent edits', async ({
  page,
}) => {
  await page.goto('/');
  const sheet = page.locator('dialog[open]');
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
    'This city is no longer on the trip',
  );
  await expect(sheet.getByRole('button', { name: 'Review Stops' })).toBeDisabled();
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

  await page.goto(`/#/trip/${stale.trip}/plan`);
  await page.getByRole('button', { name: 'Edit plan' }).click();
  const editor = page.getByLabel('Itinerary (Markdown)');
  const draft = updated.replace('New on the other device', 'My unsaved draft');
  await editor.fill(draft);
  await page.goto(`/#/trip/${stale.trip}/stops`);
  const newest = updated.replace('New on the other device', 'A second sync');
  await page.evaluate(
    async ([id, planText]) => {
      const { db } = await import('/src/lib/db.ts');
      await db.trips.update(id, { planText });
    },
    [stale.trip, newest] as const,
  );
  const afterSync = await tripState(page, stale.trip);
  await page.goto(`/#/trip/${stale.trip}/plan`);
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await expect(editor).toHaveValue(draft);
  await expect(page.getByRole('alert')).toContainText('The saved plan changed');
  await expect(page.getByRole('button', { name: /^Review Stops/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Discard draft and load saved plan' }).click();
  await expect(editor).toHaveValue(newest);
  expect(await tripState(page, stale.trip)).toEqual(afterSync);
  // Review 8: a city paste applied while an Edit plan draft waits leaves that
  // draft to reopen, against the plan it was written on.
  const kept = newest.replace('A second sync', 'Kept through a paste');
  await editor.fill(kept);
  await page.goto(`/#/trip/${stale.trip}/stops`);
  await page.goto(`/#/trip/${stale.trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  const tiranaAnswer = `${newest.slice(newest.indexOf('# Tirana'))}\nRevised by a paste`;
  await sheet.getByLabel('Plan text', { exact: true }).fill(tiranaAnswer);
  await sheet
    .getByLabel('Which plan does this answer replace?')
    .selectOption({ label: "Tirana's plan" });
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  expect((await tripState(page, stale.trip)).planText).toContain('Revised by a paste');
  await page.getByRole('button', { name: 'Edit plan' }).click();
  await expect(editor).toHaveValue(kept);
  await expect(page.getByRole('alert')).toContainText('The saved plan changed');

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

// A single read and write fixture reaches the Plan filter, city prompt,
// Stop extractor and derived needs before and after a scoped change.
async function checkRepeatedPlan(page: import('@playwright/test').Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  // Qualified headings: one visit read flat, the other through its Route, whose
  // place keeps its nested details.
  const viennaA = '# A morning in Vienna\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
  const viennaB =
    '# ViennaWeekend, day two\n## Route\n### Prater\nWheel\n### Hofburg\nPalace\n#### Visit details\n' +
    'Anchor: Courtyard\nBook ahead: Treasury tickets\nLocation: 48.2065, 16.3655\n- [ ] Sisi rooms';
  const { trip, legs, added, hofburg } = await page.evaluate(async (planText) => {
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
    // Extract stored the nested details; emptied, the same Extract fills them back.
    const read = async () =>
      (await db.stops.where('tripId').equals(trip).toArray()).find(
        (s: any) => s.name === 'Hofburg',
      );
    const extracted = await read();
    await db.stops.update(extracted.id, {
      guide: undefined,
      bookAhead: undefined,
      lat: undefined,
      lng: undefined,
    });
    const added = await st.importStopsFromPlan(trip, planText, [], cities);
    const hofburg = [extracted, await read()].map((s: any) => [
      s.notes,
      s.guide,
      s.bookAhead,
      s.lat,
      s.lng,
      s.checklist.map((i: any) => i.text),
    ]);
    return { trip, legs: cities.map((c: any) => c.id), added, hofburg };
  }, `${viennaA}\n# Salzburg\n## Route\n### Fortress\nAbove the river\n${viennaB}\n# Tours\n## Route\n### Cathedral\n`);
  const details = [
    'Palace\n\n#### Visit details',
    { anchor: 'Courtyard' },
    'Treasury tickets',
    48.2065,
    16.3655,
    ['Sisi rooms'],
  ];
  expect(added).toBe(0);
  expect(hofburg).toEqual([details, details]);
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
  await page.getByRole('button', { name: 'Edit plan' }).click();
  const editor = page.getByLabel('Itinerary (Markdown)');
  const salzburgDone = (await tripState(page, trip)).planText;
  // A changed detail nested under a Route place is a route change, never formatting.
  await editor.fill(salzburgDone.replace('Treasury tickets', 'Crown tickets'));
  await expect(page.getByRole('button', { name: 'Review Stops for whole trip' })).toBeVisible();
  await editor.fill(salzburgDone.replace('Hofburg', 'Augarten'));
  await expect(page.getByRole('button', { name: 'Review Stops for whole trip' })).toBeVisible();
  await page.getByRole('button', { name: 'Review Stops for whole trip' }).click();
  await expect(
    sheet.getByRole('button', { name: /match an existing place for .*Augarten/i }),
  ).toBeVisible();
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  const before = await tripState(page, trip);
  await page.goto(`/#/trip/${trip}/prompt`);
  await page.getByRole('button', { name: 'Paste Vienna plan' }).click();
  const answer = before.planText
    .replace('Wheel', 'Wheel at night')
    .replace('Treasury tickets', 'Crown tickets');
  await sheet.getByLabel('Plan text').fill(answer);
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await expect(sheet.getByRole('alert')).toContainText('This city has several visits');
  await expect(sheet.getByLabel('Plan text', { exact: true })).toHaveValue(answer);
  await sheet
    .getByLabel('Which plan does this answer replace?')
    .selectOption({ label: "The whole trip's plan" });
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const applied = await tripState(page, trip);
  expect(applied.planText).toBe(answer);
  expect(applied.raw.find((s: any) => s.name === 'Hofburg')).toMatchObject({
    bookAhead: 'Crown tickets',
    guide: { anchor: 'Courtyard' },
    lat: 48.2065,
  });
  // The same whole plan applied again changes no Stop's content (whole-trip Apply rewrites every row, as before).
  await page.goto(`/#/trip/${trip}/plan`);
  await page.getByRole('button', { name: 'Paste revised plan' }).click();
  await sheet.getByLabel('Plan text', { exact: true }).fill(answer);
  await sheet
    .getByLabel('Which plan does this answer replace?')
    .selectOption({ label: "The whole trip's plan" });
  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);
  const content = (rows: any[]) => rows.map(({ updatedAt: _, ...row }) => row);
  expect(content((await tripState(page, trip)).raw)).toEqual(content(applied.raw));
  await planTab(['Belvedere', 'Wheel at night'], ['Mirabell']);
  expect(await prompt()).toContain('Wheel at night');
  const route = await page.evaluate(async (trip) => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
    return stops
      .filter((s: any) => !s.offPlan)
      .map((s: any) => [s.name, s.cityId, s.planSource?.city]);
  }, trip);
  expect(route).toEqual([
    ['Belvedere', legs[0], 'Vienna'],
    ['Naschmarkt', legs[0], 'Vienna'],
    ['Fortress', legs[1], 'Salzburg'],
    ['Mirabell', legs[1], 'Salzburg'],
    ...['Prater', 'Hofburg'].map((name) => [name, legs[2], 'Vienna']),
    ['Cathedral', legs[3], 'Tours'],
  ]);
  const written = await page.evaluate(async (trip) => {
    const { db } = await import('/src/lib/db.ts');
    const { tripNeeds } = await import('/src/lib/needs.ts');
    const row = await db.trips.get(trip);
    const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
    return tripNeeds(row, cities, [], [])
      .filter((n) => n.kind === 'plan')
      .map((n) => [n.label, n.state]);
  }, trip);
  expect(written).toEqual([
    ['A plan for Vienna', 'settled'],
    ['A plan for Salzburg', 'settled'],
    ['A plan for Tours', 'settled'],
  ]);
  expect(errors).toEqual([]);
}

async function checkTiedHeading(page: import('@playwright/test').Page) {
  const trip = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip } = await import('/src/lib/trips.ts');
    const tripId = await createTrip('custom');
    // The index puts Oslo first. The itinerary puts Rome first.
    await db.cities.bulkAdd([
      { id: 'z', tripId, name: 'Rome', currency: 'EUR', order: 0 },
      { id: 'a', tripId, name: 'Oslo', currency: 'EUR', order: 1 },
      { id: 'm', tripId, name: 'Rome', currency: 'EUR', order: 2 },
    ]);
    const planText =
      '# Rome via Oslo\n## Route\n### Forum\nBook ahead: Timed admission\n' +
      '# Oslo\n### Opera\n# Rome again\n### Pantheon';
    await db.trips.update(tripId, { planText });
    return tripId;
  });
  await page.goto(`/#/trip/${trip}/stops`);
  await page.getByRole('button', { name: 'Extract 3 stops from the plan' }).click();
  await page.getByRole('button', { name: 'Review Stops from plan' }).click();
  const original = await tripState(page, trip);
  const sheet = page.locator('dialog[open]');
  await sheet.getByRole('button', { name: 'Apply plan' }).click();
  await expect(sheet).toHaveCount(0);

  const applied = await tripState(page, trip);
  expect(applied.raw.map((stop: any) => stop.id)).toEqual(original.raw.map((stop: any) => stop.id));
  expect(applied.raw.filter((stop: any) => stop.bookAhead)).toMatchObject([
    { name: 'Forum', cityId: null, planSource: { city: 'Rome' }, bookAhead: 'Timed admission' },
  ]);
}
