import { test, expect } from './fixtures';

// Quick expense capture and the Travel Spending CSV contract. Synthetic data;
// FX answered locally (no network).

test('amount + one tap, a duplicate warning, a trip-wide flight, and the same CSV', async ({
  page,
}) => {
  await page.route('https://api.frankfurter.dev/**', (r) =>
    r.fulfill({ json: { date: '2026-10-16', rates: { GBP: 0.85 } } }),
  );
  await page.clock.setFixedTime(new Date('2026-10-17T10:00:00Z')); // in Barcelona
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const id = await createTrip('custom');
    await addCity(id, 'Bologna', 'EUR', {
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
    return id;
  });
  await page.goto(`/#/trip/${id}/expenses`);

  const add = async (amount: string, pick: string) => {
    await page.getByRole('button', { name: 'Add' }).click();
    const sheet = page.locator('dialog.modal[open]');
    for (const k of amount) await sheet.getByRole('button', { name: k, exact: true }).click();
    await sheet.getByRole('button', { name: pick, exact: true }).click();
    return sheet;
  };

  let sheet = await add('18', 'Museum');
  await expect(sheet.getByRole('button', { name: 'Barcelona' })).toHaveClass(/chip--on/);
  await expect(sheet.getByRole('button', { name: 'Card Payment' })).toHaveClass(/chip--on/);
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.expense-row')).toHaveCount(1);

  sheet = await add('18', 'Museum');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet.getByRole('alert')).toContainText('Looks like one already saved');
  await sheet.getByRole('button', { name: 'Save anyway' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.expense-row')).toHaveCount(2);

  sheet = await add('80', 'Flight');
  await sheet.getByRole('button', { name: 'GBP', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Whole trip' })).toHaveClass(/chip--on/);
  await expect(sheet.getByRole('button', { name: 'Online Payment' })).toHaveClass(/chip--on/);
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);

  const stored = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    return (await db.expenses.toArray()).filter((e: any) => !e.skeleton);
  });
  const flight = stored.find((e: any) => e.subcategory === 'Flight');
  expect(flight).toMatchObject({
    shared: true,
    cityId: null,
    destination: 'Bologna/Barcelona',
    amountGBP: 80,
  });
  const museum = stored.find((e: any) => e.subcategory === 'Museum');
  expect(museum).toMatchObject({
    destination: 'Barcelona',
    amountLocal: 18,
    amountGBP: 15.3,
    fxDate: '2026-10-16',
  });

  await page.getByRole('link', { name: 'Export' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download expenses (CSV)' }).click();
  const csv = Buffer.concat(await (await (await download).createReadStream()).toArray()).toString();
  const lines = csv.trim().split('\n');
  expect(lines[0]).toBe(
    'Date,Transaction#,Destination,Category,Subcategory,Description,Payment Method,Amount (GBP),Amount (Local),Notes,Subtotal',
  );
  expect(lines).toHaveLength(5); // header, 3 rows, subtotal
  expect(lines.some((l) => l.includes(',Bologna/Barcelona,Transportation,Flight,'))).toBe(true);
  expect(lines.at(-1)).toBe(',,,,,,,,,,110.6');
});

test('a £ typed by hand is never re-priced, even when the date or amount changes', async ({
  page,
}) => {
  await page.route('https://api.frankfurter.dev/**', (r) =>
    r.fulfill({ json: { date: '2026-10-16', rates: { GBP: 0.85 } } }),
  );
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const id = await createTrip('custom');
    await addCity(id, 'Yerevan', 'AMD');
    // As an older version (or the sheet import) stored it: no rate, no flag.
    await db.expenses.add({
      id: 'manual',
      tripId: id,
      cityId: null,
      date: '2026-10-16',
      destination: 'Yerevan',
      category: 'Experiences',
      subcategory: 'Museum',
      description: 'Matenadaran',
      paymentMethod: 'Cash Payment',
      amountGBP: 4.2,
      amountLocal: 2000,
      notes: '',
      currency: 'AMD',
      fxRate: null,
      skeleton: false,
      order: 0,
      createdAt: 1,
    });
    return id;
  });
  await page.goto(`/#/trip/${id}/expenses`);
  await page.getByText('Matenadaran').click();
  const sheet = page.locator('dialog.modal[open]');
  await expect(sheet.getByText('The £ was entered by hand and is kept')).toBeVisible();
  await sheet.getByLabel('Date').fill('2026-10-17');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  const e = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    return db.expenses.get('manual');
  });
  expect(e).toMatchObject({ date: '2026-10-17', amountGBP: 4.2, gbpManual: true, fxRate: null });
});

test('an operator used once is reused without typing, and editing the copy leaves the first alone', async ({
  page,
}) => {
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, addCity } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const id = await createTrip('custom');
    await addCity(id, 'Verona', 'GBP');
    return id;
  });
  await page.goto(`/#/trip/${id}/expenses`);
  const sheet = page.locator('dialog.modal[open]');
  const add = async (amount: string, pick: string) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    for (const k of amount) await sheet.getByRole('button', { name: k, exact: true }).click();
    await sheet.getByRole('button', { name: pick, exact: true }).click();
  };
  const save = async () => {
    await sheet.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(sheet).toHaveCount(0);
  };
  const used = sheet.getByRole('group', { name: 'Used before' });

  // Nothing to suggest yet, and nothing asked for: amount, one tap, saved.
  await add('7', 'Groceries');
  await expect(used).toHaveCount(0);
  await save();
  // The seeded words are the app's own, so they are never offered back.
  await add('12', 'Metro / bus / tram');
  await expect(used).toHaveCount(0);
  await sheet.locator('.more-details summary').click();
  await sheet.getByLabel('Description').fill('ATV day pass');
  await save();

  // The second time: one tap, with the details still closed.
  await add('9', 'Metro / bus / tram');
  await expect(used.getByRole('button')).toHaveText(['ATV day pass']);
  await used.getByRole('button', { name: 'ATV day pass' }).click();
  await expect(used.getByRole('button', { name: 'ATV day pass' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await save();
  const rows = () =>
    page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.expenses.orderBy('order').toArray()).map((e) => [
        e.description,
        e.amountGBP,
        e.subcategory,
        e.notes,
      ]);
    });
  const local = 'Local Transport (Abroad)';
  expect(await rows()).toEqual([
    ['Grocery Shopping', 7, 'Grocery Shopping', ''],
    ['ATV day pass', 12, local, ''],
    ['ATV day pass', 9, local, ''],
  ]);

  // The copy is edited, words and money; the first row keeps both of its own.
  await page.locator('.expense-row').nth(2).click();
  await sheet.getByLabel('Description').fill('ATV evening ticket');
  await sheet.getByLabel('Amount (GBP)').fill('9.50');
  await save();
  expect((await rows()).slice(1)).toEqual([
    ['ATV day pass', 12, local, ''],
    ['ATV evening ticket', 9.5, local, ''],
  ]);
  await page.locator('.expense-row').nth(1).click();
  await expect(sheet.getByLabel('Description')).toHaveValue('ATV day pass');
  await expect(sheet.getByLabel('Amount (GBP)')).toHaveValue('12');
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await page.locator('.expense-row').nth(2).click();
  await expect(sheet.getByLabel('Description')).toHaveValue('ATV evening ticket');
  await expect(sheet.getByLabel('Amount (GBP)')).toHaveValue('9.5');
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // Both are offered next time, newest first; another heading offers neither.
  await add('3', 'Metro / bus / tram');
  await expect(used.getByRole('button')).toHaveText(['ATV evening ticket', 'ATV day pass']);
  // A heading changed after choosing one takes the words back out, unseen as
  // they would be; words of your own stay.
  await used.getByRole('button', { name: 'ATV day pass' }).click();
  await sheet.getByRole('button', { name: 'Museum', exact: true }).first().click();
  await expect(used).toHaveCount(0);
  await save();
  expect((await rows()).at(-1)).toEqual(['Museum', 3, 'Museum', '']);
  await page.locator('.expense-row').nth(3).click();
  await sheet.getByLabel('Description').fill('Castelvecchio');
  await sheet.getByRole('button', { name: 'Landmark', exact: true }).first().click();
  await expect(sheet.getByLabel('Description')).toHaveValue('Castelvecchio');
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // Book it offers the operators used on earlier journeys, the same way.
  await page.evaluate(async () => {
    const { createTrip, addCity, updateTrip } = await import(
      /* @vite-ignore */ '/src/lib/trips.ts'
    );
    const old = await createTrip('custom');
    await updateTrip(old, { outbound: { transport: 'National Express' }, status: 'done' });
    await addCity(old, 'Faro', 'EUR', { exit: { transport: 'Próximo 16' } });
  });
  await page.goto(`/#/trip/${id}/plan`);
  await page.getByRole('button', { name: 'Getting to the airport: Book it' }).click();
  await expect(used.getByRole('button')).toHaveText(['National Express']);
  await used.getByRole('button', { name: 'National Express' }).click();
  await expect(sheet.getByLabel('How you get there')).toHaveValue('National Express');
  await sheet.getByLabel('How you get there').fill('National Express A6');
  await sheet.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.trips.orderBy('order').toArray()).map((t) => t.outbound?.transport);
    }),
  ).toEqual(['National Express A6', 'National Express']);
});

test('an older receipt can be taken off its own expense and moved, leaving one link that counts', async ({
  page,
}) => {
  await page.goto('/');
  const t = await page.evaluate(async () => {
    const { createTrip } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
    const { addExpense } = await import(/* @vite-ignore */ '/src/lib/expenses.ts');
    const { addPhoto } = await import(/* @vite-ignore */ '/src/lib/photos.ts');
    const trip = await createTrip('custom');
    const row = (description: string, amountGBP: number) =>
      addExpense(trip, {
        cityId: null,
        destination: 'Verona',
        date: '2026-10-16',
        category: 'Food',
        subcategory: 'Café',
        description,
        paymentMethod: 'Card Payment',
        amountGBP,
        amountLocal: 0,
        currency: 'GBP',
        fxRate: null,
        notes: '',
      });
    const coffee = await row('Coffee', 3);
    const lunch = await row('Lunch', 12);
    // Saved the way receipts were before documents had links: on its expense's own row.
    const receipt = await addPhoto(
      new File([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])], 'till receipt.jpg', {
        type: 'image/jpeg',
      }),
      { tripId: trip, expenseId: coffee, kind: 'receipt' },
    );
    return { trip, coffee, lunch, receipt };
  });
  const what = () =>
    page.evaluate(async (t) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const { documentsFor, tripDocLinks, tripDocuments } = await import(
        /* @vite-ignore */ '/src/lib/attachments.ts'
      );
      const [docs, links] = await Promise.all([tripDocuments(t.trip), tripDocLinks(t.trip)]);
      const on = (ref: string) =>
        documentsFor(docs, links, { kind: 'expense', ref }).map((d: { id: string }) => d.id);
      return {
        coffee: on(t.coffee),
        lunch: on(t.lunch),
        bytes: (await db.photos.get(t.receipt))?.bytes,
      };
    }, t);
  expect(await what()).toEqual({ coffee: [t.receipt], lunch: [], bytes: 6 });

  await page.goto(`/#/trip/${t.trip}/expenses`);
  const sheet = page.locator('dialog.modal[open]');
  // On its own expense it can be taken off like any other.
  await page.locator('.expense-row', { hasText: 'Coffee' }).click();
  await sheet.getByRole('button', { name: 'Take off till receipt.jpg' }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  expect(await what()).toEqual({ coffee: [], lunch: [], bytes: 6 });
  await page.locator('.expense-row', { hasText: 'Coffee' }).click();
  await expect(sheet.getByRole('button', { name: 'Take off till receipt.jpg' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // Put on the other one: on that one only, still the same bytes.
  await page.locator('.expense-row', { hasText: 'Lunch' }).click();
  await sheet.getByLabel('Use one already saved').selectOption({ label: 'till receipt.jpg' });
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toHaveCount(0);
  expect(await what()).toEqual({ coffee: [], lunch: [t.receipt], bytes: 6 });
});
