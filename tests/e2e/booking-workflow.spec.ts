import { readFileSync } from 'node:fs';
import { test, expect, seedWalkthrough } from './fixtures';
import type { Page } from '@playwright/test';
import { FakeNas, device, sync } from './nas-fake';

async function seed(page: Page, quote = false) {
  await page.goto('/');
  return page.evaluate(async (quote) => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const id = await createTrip('same-day');
    await updateTrip(id, {
      outbound: { at: '2027-02-12T08:00', hub: 'STN', tz: 'Europe/London' },
      homeward: {
        transport: 'Train',
        transferAt: '22:30',
        transferArr: '23:15',
        transferRef: 'HOME',
      },
    });
    const cityId = await addCity(id, 'Faro', 'EUR', {
      arrival: '2027-02-12T11:00',
      departure: '2027-02-13T19:00',
      exit: {
        hub: 'FAO',
        ref: 'FLIGHT-HOME',
        transferAt: '16:00',
        transferArr: '16:30',
        transport: 'Train',
      },
    });
    if (quote)
      await db.expenses
        .where('tripId')
        .equals(id)
        .filter((e) => e.need === 'flight:outbound')
        .modify({ quote: { amountGBP: 80, note: '£40 each × 2, as quoted' } });
    return { id, cityId };
  }, quote);
}

async function capture(page: Page, name: string) {
  if (test.info().project.name !== 'mobile-safari') return;
  const path = test.info().outputPath(`${name}.png`);
  await page.screenshot({ path, scale: 'css' });
  await test.info().attach(name, { path, contentType: 'image/png' });
}

const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true }).click();
const sorted = (page: Page) => page.locator('.before-done > summary').click();
const need = (page: Page, label: string) => page.locator('.need', { hasText: label });

for (const direction of ['out', 'home']) {
  test(`reference-first ticket ${direction} confirms booked, then records one payment with no rate`, async ({
    page,
  }) => {
    await page.route('https://api.frankfurter.dev/**', (r) => r.abort());
    const { id } = await seed(page);
    const label = direction === 'out' ? 'Ticket out' : 'Ticket home';
    const key = direction === 'out' ? 'flight:outbound' : 'flight:inbound';
    // The homeward flight in the seed starts reserved; exercise an unreserved ticket here.
    if (direction === 'home')
      await page.evaluate(async () => {
        const { db } = await import('/src/lib/db.ts');
        const city = await db.cities.toCollection().first();
        await db.cities.update(city!.id, { exit: { ...city!.exit, ref: undefined } });
      });
    await page.goto(`/#/trip/${id}/plan`);
    await need(page, label).getByRole('button').click();
    await page.getByLabel('Paid in', { exact: true }).selectOption('EUR');
    await page.getByLabel('Booking reference', { exact: true }).fill('REF-FIRST');
    await save(page);
    await expect(page.getByRole('status')).toHaveText(`${label}: booked.`);
    await sorted(page);
    await need(page, label).scrollIntoViewIfNeeded();
    await capture(page, `02-reference-${direction}`);
    await expect(need(page, label)).toContainText('Booking REF-FIRST');
    await need(page, label).getByRole('button').click();
    await expect(page.getByRole('dialog', { name: label })).toBeVisible();
    await expect(page.getByLabel('Booking reference', { exact: true })).toHaveValue('REF-FIRST');
    await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('');
    await page.getByLabel('Paid in', { exact: true }).selectOption('EUR');
    await page.getByLabel('What it cost, for everyone').fill('100');
    await save(page);
    await expect(page.getByRole('status')).toContainText(
      'paid, saved in Expenses with GBP still awaiting a rate',
    );
    const result = await page.evaluate(
      async ({ id, key }) => {
        const { db } = await import('/src/lib/db.ts');
        const { tripNeeds } = await import('/src/lib/needs.ts');
        const rows = await db.expenses.where('tripId').equals(id).toArray();
        return {
          rows: rows.filter((e) => e.need === key),
          state: tripNeeds((await db.trips.get(id))!, await db.cities.toArray(), rows, []).find(
            (n) => n.key === key,
          )!.state,
        };
      },
      { id, key },
    );
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      amountGBP: 0,
      amountLocal: 100,
      fxPending: true,
      skeleton: false,
      notes: 'Booking REF-FIRST',
    });
    expect(result.state).toBe('paid');
    await page.getByRole('link', { name: 'Expenses', exact: true }).click();
    await expect(
      page.locator('.expense-list .expense-row:not(.expense-row--skeleton)'),
    ).toHaveCount(1);
    await expect(page.getByText('1 unpriced expense excluded.', { exact: false })).toBeVisible();
  });
}

test('departure details prefill Price it; return tickets keep their two timetables through payment and editing', async ({
  page,
}) => {
  const { id } = await seed(page);
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const trip = (await db.trips.get(id))!;
    await db.trips.update(id, {
      homeward: { ...trip.homeward, at: '2027-02-13T22:00', tz: 'Europe/London', hub: 'STN' },
    });
  }, id);
  await page.goto(`/#/trip/${id}/edit`);
  await page.getByRole('button', { name: /Flight out ·/ }).click();
  await page.getByLabel('By', { exact: true }).fill('National Express');
  await page.getByLabel('It leaves at').fill('04:00');
  await page.getByLabel('…and arrives', { exact: true }).fill('05:00');
  await page.getByLabel('Transfer booking ref').fill('COACH-RETURN');
  await save(page);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await sorted(page);
  await need(page, 'Getting to STN').getByRole('button').click();
  await expect(page.getByLabel('How you get there')).toHaveValue('National Express');
  await capture(page, '03-transport-prefill');
  await expect(page.getByLabel('It leaves at')).toHaveValue('04:00');
  await expect(page.getByLabel('…and arrives', { exact: true })).toHaveValue('05:00');
  await expect(page.getByLabel('Booking reference', { exact: true })).toHaveValue('COACH-RETURN');
  await page.getByLabel('The same ticket covers the way back.', { exact: false }).check();
  await page.getByLabel('What it cost, for everyone').fill('22');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('already has a ticket of its own');
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('22');
  const state = () =>
    page.evaluate(async (id) => {
      const { db } = await import('/src/lib/db.ts');
      const { homeJourney, tripDepartures } = await import('/src/lib/readiness.ts');
      const trip = (await db.trips.get(id))!;
      const rows = await db.expenses
        .where('tripId')
        .equals(id)
        .filter((e) => !e.skeleton)
        .toArray();
      const cities = await db.cities.where('tripId').equals(id).toArray();
      return {
        outbound: trip.outbound,
        homeward: trip.homeward,
        rows,
        homeAt: homeJourney(trip)?.homeAt,
        leaveBy: tripDepartures(trip, cities, rows)[0].leaveBy,
      };
    }, id);
  expect((await state()).rows).toHaveLength(0);
  // It is one ticket after all, so this ride gets the reference the other one has.
  await page.getByLabel('Booking reference', { exact: true }).fill('HOME');
  await save(page);
  await expect(need(page, 'Getting to STN')).toContainText('£22');
  expect((await state()).homeward).toMatchObject({
    transferRef: 'HOME',
    coveredBy: 'transfer-uk:out',
  });
  const ticket = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const { addDocuments } = await import('/src/lib/attachments.ts');
    const trip = (await db.trips.get(id))!;
    // An older record can carry a reference on the covered ride.
    await db.trips.update(id, { homeward: { ...trip.homeward, transferRef: 'HISTORICAL' } });
    const { ids } = await addDocuments(
      id,
      [new File(['%PDF-1.4'], 'Return.pdf')],
      [{ kind: 'need', ref: 'transfer-uk:out' }],
    );
    return ids[0];
  }, id);
  expect(ticket).toBeTruthy();
  const before = await state();
  expect(before.rows).toHaveLength(1);
  expect(before.rows[0]).toMatchObject({
    amountGBP: 22,
    description: 'Airport transfer (UK) (Return)',
  });
  await need(page, 'Getting home from STN')
    .getByRole('button', { name: /: Edit/ })
    .click();
  await expect(page.getByRole('dialog', { name: 'Getting home from STN' })).toBeVisible();
  await expect(page.getByLabel('It leaves at')).toHaveValue('22:30');
  await expect(page.getByLabel('What it cost, for everyone')).toHaveCount(0);
  await expect(
    page
      .getByRole('dialog', { name: 'Getting home from STN' })
      .getByRole('button', { name: 'Open Return.pdf', exact: true }),
  ).toBeVisible();
  await page.getByLabel('It leaves at').fill('23:40');
  await page.getByLabel('…and arrives', { exact: true }).fill('00:35');
  await save(page);
  await expect(page.getByRole('dialog', { name: 'Getting home from STN' })).toHaveCount(0);
  await page.reload();
  await sorted(page);
  expect(await state()).toMatchObject({
    outbound: before.outbound,
    rows: before.rows,
    homeward: {
      ...before.homeward,
      transferAt: '23:40',
      transferArr: '00:35',
      transferRef: 'HISTORICAL',
      coveredBy: 'transfer-uk:out',
    },
    homeAt: Date.parse('2027-02-14T00:35:00Z'),
    leaveBy: before.leaveBy,
  });
  await expect(page.getByRole('region', { name: 'Next departure' })).toContainText(
    /home at .*00:35/,
  );

  await need(page, 'Getting home from STN')
    .getByRole('button', { name: /: Edit/ })
    .click();
  await page.getByRole('button', { name: 'Open shared ticket' }).click();
  await expect(page.getByRole('dialog', { name: 'Getting to STN' })).toBeVisible();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('22');
  await page.getByLabel('The same ticket covers the way back.', { exact: false }).uncheck();
  await save(page);
  const split = await state();
  expect(split.homeward?.coveredBy).toBeUndefined();
  expect(split.homeward).toMatchObject({
    transferAt: '23:40',
    transferArr: '00:35',
    transferRef: 'HISTORICAL',
  });
  expect(split.rows.map(({ id, amountGBP }) => ({ id, amountGBP }))).toEqual([
    { id: before.rows[0].id, amountGBP: 22 },
  ]);

  // The way out loses its payment, leaving the return with its own reference and
  // an old pointer. Ticking the box there makes the return the ticket for both.
  await page.evaluate(
    async ({ id, payment }) => {
      const { db } = await import('/src/lib/db.ts');
      const { deleteExpense } = await import('/src/lib/expenses.ts');
      const trip = (await db.trips.get(id))!;
      await db.trips.update(id, {
        outbound: { ...trip.outbound, transferRef: undefined },
        homeward: { ...trip.homeward, coveredBy: 'transfer-uk:out' },
      });
      await deleteExpense(payment);
    },
    { id, payment: before.rows[0].id },
  );
  await expect(need(page, 'Getting to STN')).toContainText('not booked yet');
  await need(page, 'Getting home from STN')
    .getByRole('button', { name: /: Price it/ })
    .click();
  await page.getByLabel('The same ticket covers the way back.', { exact: false }).check();
  await save(page);
  await expect(need(page, 'Getting to STN')).toContainText('on the same return ticket');
  const joined = await state();
  expect(joined.rows).toHaveLength(0);
  expect(joined.outbound?.coveredBy).toBe('transfer-uk:back');
  expect(joined.homeward?.coveredBy).toBeUndefined();

  await page.clock.setFixedTime(new Date('2027-02-14T00:10:00Z'));
  await page.goto('/');
  await expect(page.locator('.trip-card')).toContainText('Home about 00:35');

  // The same rules for every ground ride, through the writer the screens use.
  const rides = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const { addExpense, deleteExpense } = await import('/src/lib/expenses.ts');
    const { bookNeed, tripNeeds } = await import('/src/lib/needs.ts');
    const id = await createTrip('custom');
    const cityId = await addCity(id, 'Faro', 'EUR', {
      arrival: '2027-02-12T11:00',
      departure: '2027-02-13T19:00',
    });
    const stored = async () => ({
      trip: (await db.trips.get(id))!,
      city: (await db.cities.get(cityId))!,
      rows: await db.expenses.where('tripId').equals(id).sortBy('order'),
    });
    const results = [];
    for (const [own, other, first] of [
      ['transfer-uk:out', 'transfer-uk:back', true],
      ['transfer-uk:back', 'transfer-uk:out', false],
      [`transfer-in:${cityId}`, `transfer-out:${cityId}`, true],
      [`transfer-out:${cityId}`, `transfer-in:${cityId}`, false],
    ] as const) {
      const needs = async () => {
        const { trip, city, rows } = await stored();
        const all = tripNeeds(trip, [city], rows, []);
        return [own, other].map((key) => all.find((n) => n.key === key)!);
      };
      const start = async (mine: object, theirs: object, paid?: [number, object]) => {
        const [there, back] = first ? [mine, theirs] : [theirs, mine];
        await db.trips.update(id, { outbound: there, homeward: back });
        await db.cities.update(cityId, { entry: there, exit: back });
        await db.expenses.where('tripId').equals(id).delete();
        if (!paid) return;
        const [amountGBP, stamp] = paid;
        const ride = (await needs())['need' in stamp ? 1 : 0].book!;
        await addExpense(id, {
          category: ride.category,
          subcategory: ride.subcategory,
          description: ride.description,
          cityId: ride.cityId ?? null,
          destination: 'Faro',
          date: '2027-01-05',
          paymentMethod: 'Card',
          amountGBP,
          amountLocal: 0,
          currency: 'GBP',
          fxRate: null,
          notes: '',
          ...stamp,
        });
      };
      // Save on this ride, then: each ride's stored pointer, what each reads as,
      // and every payment with the ride it is for and whether it is worded as a return.
      const name = (key?: string) => (key === own ? 'own' : key === other ? 'other' : key);
      const uk = own.startsWith('transfer-uk');
      const plans = async () => {
        const { trip, city } = await stored();
        const rides = uk ? [trip.outbound, trip.homeward] : [city.entry, city.exit];
        return first ? rides : rides.reverse();
      };
      const save = async (input: object) => {
        await bookNeed((await stored()).trip, (await needs())[0], { amountGBP: 0, ...input });
        const rows = (await stored()).rows.filter((e) => e.amountGBP);
        return {
          pointers: (await plans()).map((plan) => name(plan?.coveredBy)),
          reads: (await needs()).map((n) => `${n.state}${n.coveredBy ? ' on the other' : ''}`),
          paid: rows.map((e) => [name(e.need), e.amountGBP, e.description.endsWith('(Return)')]),
        };
      };

      await start({ transferRef: 'OWN', coveredBy: other }, {});
      const ticked = await save({ bothWays: true });
      // Older records can point both ways: a new time is not a new purchase.
      await start({ coveredBy: other, transferAt: '22:30' }, { coveredBy: own }, [
        22,
        { need: other },
      ]);
      const timesOnly = await save({ transferAt: '23:40' });
      // Another device paid for the other ride by itself. Correcting this fare says
      // nothing about that ride: only the tick does, and that payment going brings
      // the return ticket back into play.
      await start({}, { coveredBy: own }, [11, { need: other }]);
      await save({ amountGBP: 22 });
      const corrected = await save({ amountGBP: 23 });
      const [theirs] = (await stored()).rows;
      await deleteExpense(theirs.id);
      const alone = (await needs()).map((n) => `${n.state}${n.coveredBy ? ' on the other' : ''}`);
      await db.expenses.add(theirs);
      const unticked = await save({ amountGBP: 23, bothWays: false });
      // Paid for itself before booking keys: still its own payment to correct.
      await start({ coveredBy: other }, { transferRef: 'THEIRS' }, [17, {}]);
      const older = await save({ amountGBP: 18 });
      // One reference on both rides is one ticket: priced or not, stored on both or typed
      // now, or still in the flight's slot, where an older way out kept it. Each ride has
      // its own copy as it was written, and none is left behind to pass for the flight's.
      const ref = { transferRef: 'NX123' };
      const slot = { ref: 'NX123' };
      const named: [number, object] = [0, { need: `transfer:${cityId}`, notes: 'Booking NX123' }];
      const joined = [];
      for (const [mine, theirs, input, row] of [
        [ref, ref, {}],
        [ref, ref, { amountGBP: 22 }],
        [{}, ref, { amountGBP: 22, ref: 'nx123' }],
        ...(uk ? [] : [[first ? ref : slot, first ? slot : ref, {}, named] as const]),
      ] as const) {
        await start(mine, theirs, row);
        const saved = await save({ bothWays: true, ...input });
        const refs = (await plans()).map((plan) => ({ ...plan, coveredBy: undefined }));
        joined.push({ ...saved, refs });
      }
      // A different reference there, or none here to match it, is a ticket of its own.
      const separate = [];
      for (const mine of [{ transferRef: 'OTHER' }, {}]) {
        await start(mine, ref);
        const before = JSON.stringify(await stored());
        const refused = await save({ bothWays: true, amountGBP: 22 }).catch((e) => e.message);
        separate.push({ refused, unchanged: JSON.stringify(await stored()) === before });
      }
      results.push({ ticked, timesOnly, corrected, alone, unticked, older, joined, separate });
    }
    return results;
  });
  expect(rides).toEqual(
    // Only a UK fare says in words that it is a return.
    [true, true, false, false].map((worded) => ({
      ticked: {
        pointers: [undefined, 'own'],
        reads: ['booked', 'booked on the other'],
        paid: [],
      },
      timesOnly: {
        pointers: ['other', 'own'],
        reads: ['booked on the other', 'paid'],
        paid: [['other', 22, false]],
      },
      corrected: {
        pointers: [undefined, 'own'],
        reads: ['paid', 'paid'],
        paid: [
          ['other', 11, false],
          ['own', 23, worded],
        ],
      },
      alone: ['paid', 'booked on the other'],
      unticked: {
        pointers: [undefined, undefined],
        reads: ['paid', 'paid'],
        paid: [
          ['other', 11, false],
          ['own', 23, false],
        ],
      },
      older: {
        pointers: [undefined, undefined],
        reads: ['paid', 'booked'],
        paid: [['own', 18, false]],
      },
      joined: [
        { paid: [], transferRef: 'NX123' },
        { paid: [['own', 22, worded]], transferRef: 'NX123' },
        { paid: [['own', 22, worded]], transferRef: 'nx123' },
        ...(worded ? [] : [{ paid: [], transferRef: 'NX123' }]),
      ].map(({ paid, transferRef }) => ({
        pointers: [undefined, 'own'],
        reads: [paid.length ? 'paid' : 'booked', 'booked on the other'],
        paid,
        refs: [{ transferRef }, { transferRef: 'NX123' }],
      })),
      separate: Array(2).fill({
        refused: expect.stringContaining('already has a ticket of its own'),
        unchanged: true,
      }),
    })),
  );
});

test('Expenses offers the quote, keeps a reference-only save unpaid, and purchases into the same row', async ({
  page,
}) => {
  const { id } = await seed(page, true);
  await page.goto(`/#/trip/${id}/expenses`);
  const row = page.locator('.expense-row', { hasText: 'Outbound flight' });
  await expect(row).toContainText('quoted £80.00');
  await row.click();
  await expect(page.getByRole('dialog', { name: 'Ticket out' })).toBeVisible();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('80');
  await expect(page.getByLabel('Record this amount as paid')).not.toBeChecked();
  await capture(page, '04-quote-ready-to-purchase');
  await page.getByLabel('Booking reference', { exact: true }).fill('QUOTED-REF');
  await save(page);
  await expect(page.getByRole('status')).toHaveText('Ticket out: booked.');
  await expect(row).toHaveClass(/skeleton/);
  await expect(page.locator('.total-value')).toHaveText('£0.00');
  await row.click();
  await page.getByLabel('Paid in', { exact: true }).selectOption('JOD');
  await page.getByLabel('What it cost, for everyone').fill('95');
  await page.getByLabel('Amount (GBP)', { exact: true }).fill('100');
  await page.getByLabel('Record this amount as paid').uncheck();
  await save(page);
  await expect(page.locator('.total-value')).toHaveText('£0.00');
  await expect(row).toHaveClass(/skeleton/);
  await row.click();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('80');
  await expect(page.getByLabel('Booking reference', { exact: true })).toHaveValue('QUOTED-REF');
  await page.getByLabel('Record this amount as paid').check();
  await save(page);
  await expect(page.locator('.total-value')).toHaveText('£80.00');
  await page.getByRole('link', { name: 'Plan', exact: true }).click();
  await sorted(page);
  await need(page, 'Ticket out').getByRole('button').click();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('80');
  await page.getByLabel('What it cost, for everyone').fill('83');
  await save(page);
  await page.getByRole('link', { name: 'Expenses', exact: true }).click();
  await expect(row).not.toHaveClass(/skeleton/);
  await expect(page.locator('.total-value')).toHaveText('£83.00');
  await capture(page, '05-purchased-once');
  await expect(page.locator('.expense-row', { hasText: 'Outbound flight' })).toHaveCount(1);
  await page.getByRole('link', { name: 'Plan', exact: true }).click();
  await sorted(page);
  await need(page, 'Ticket out').getByRole('button').click();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('83');
  await expect(page.getByLabel('Booking reference', { exact: true })).toHaveValue('QUOTED-REF');
});

test('a reference cannot claim to save a ticket home without a destination leg', async ({
  page,
}) => {
  await page.goto('/');
  const id = await page.evaluate(async () =>
    (await import('/src/lib/trips.ts')).createTrip('custom'),
  );
  await page.goto(`/#/trip/${id}/plan`);
  await need(page, 'Ticket home').getByRole('button').click();
  await page.getByLabel('Booking reference', { exact: true }).fill('NO-HOME-LEG');
  await save(page);
  await expect(page.getByRole('alert')).toContainText(
    'Add the city you fly home from in Edit trip first',
  );
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByLabel('Booking reference', { exact: true })).toHaveValue('NO-HOME-LEG');
  expect(
    await page.evaluate(async () => (await import('/src/lib/db.ts')).db.expenses.count()),
  ).toBe(0);
});

test('Edit trip keeps bottom fields clear of a reduced and panned visual viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const { id } = await seed(page);
  await page.goto(`/#/trip/${id}/edit`);
  await page.getByLabel('Custom name (optional)').focus();
  await page.evaluate(() => {
    Object.defineProperties(window.visualViewport!, {
      height: { configurable: true, value: 300 },
      offsetTop: { configurable: true, value: 0 },
    });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  const fieldBottom = () =>
    page.getByLabel('Custom name (optional)').evaluate((el) => el.getBoundingClientRect().bottom);
  await expect.poll(fieldBottom).toBeLessThanOrEqual(276);
  await capture(page, '01-edit-trip-reduced-viewport');
  // Safari can pan after resize without another resize event.
  await page.evaluate(() => {
    Object.defineProperties(window.visualViewport!, {
      height: { configurable: true, value: 260 },
      offsetTop: { configurable: true, value: 250 },
    });
    window.visualViewport!.dispatchEvent(new Event('scroll'));
  });
  await expect
    .poll(() =>
      page.getByLabel('Custom name (optional)').evaluate((el) => el.getBoundingClientRect().top),
    )
    .toBeGreaterThanOrEqual(274);
  await expect.poll(fieldBottom).toBeLessThanOrEqual(486);
  await page.getByLabel('Custom name (optional)').fill('Keyboard journey');
  await page.getByLabel('Status', { exact: true }).focus();
  await expect
    .poll(() =>
      page
        .getByLabel('Status', { exact: true })
        .evaluate((el) => el.getBoundingClientRect().bottom),
    )
    .toBeLessThanOrEqual(486);
  await page.getByLabel('Status', { exact: true }).blur();
  await page.evaluate(() => {
    Object.defineProperties(window.visualViewport!, {
      height: { configurable: true, value: window.innerHeight },
      offsetTop: { configurable: true, value: 0 },
    });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('header.topbar')).toContainText('Keyboard journey');
});

test('money-only edits preserve a reserved return, and legacy payments are updated rather than duplicated', async ({
  page,
}) => {
  const { id, cityId } = await seed(page);
  const result = await page.evaluate(
    async ({ id, cityId }) => {
      const { db } = await import('/src/lib/db.ts');
      const { tripNeeds, bookNeed } = await import('/src/lib/needs.ts');
      const trip = (await db.trips.get(id))!;
      const needs = async () =>
        tripNeeds(
          (await db.trips.get(id))!,
          await db.cities.where('tripId').equals(id).toArray(),
          await db.expenses.where('tripId').equals(id).toArray(),
          [],
        );
      const key = `transfer-in:${cityId}`;
      await bookNeed(trip, (await needs()).find((n) => n.key === key)!, {
        amountGBP: 0,
        ref: 'RESERVED-RETURN',
        bothWays: true,
        transport: 'Bus',
        transferAt: '11:30',
        transferArr: '12:00',
      });
      const first = await bookNeed(trip, (await needs()).find((n) => n.key === key)!, {
        amountGBP: 12,
      });
      await db.expenses.update(first.expenseId!, {
        description: 'My return bus ticket',
        notes: 'Keep my note · Booking RESERVED-RETURN',
        date: '2026-10-01',
      });
      await bookNeed(trip, (await needs()).find((n) => n.key === key)!, { amountGBP: 14 });
      await bookNeed(trip, (await needs()).find((n) => n.key === key)!, {
        amountGBP: 0,
        ref: 'UPDATED-RETURN',
      });
      const city = await db.cities.get(cityId);
      const row = await db.expenses.get(first.expenseId!);
      // A legacy manually entered flight payment already settles the need.
      const flight = (await needs()).find((n) => n.key === 'flight:outbound')!;
      const old = await db.expenses
        .where('tripId')
        .equals(id)
        .filter((e) => e.need === flight.key)
        .first();
      await db.expenses.update(old!.id, {
        need: undefined,
        skeleton: false,
        amountGBP: 50,
        // A reference this trip no longer carries anywhere structured: an
        // older backup, or one changed in the departure editor since.
        notes: 'Personal note · Booking OLD-FLIGHT',
        currency: 'GBP',
        date: '2026-10-02',
      });
      const updated = await bookNeed(trip, flight, { amountGBP: 55, ref: 'LEGACY-FLIGHT' });
      return {
        city,
        row,
        legacyNotes: (await db.expenses.get(old!.id))!.notes,
        covered: (await needs()).find((n) => n.key === `transfer-out:${cityId}`)!.done,
        reused: updated.expenseId === old!.id,
        flightRows: await db.expenses
          .where('tripId')
          .equals(id)
          .filter((e) => e.subcategory === 'Flight')
          .count(),
      };
    },
    { id, cityId },
  );
  expect(result.city!.entry).toMatchObject({
    transport: 'Bus',
    transferAt: '11:30',
    transferArr: '12:00',
    transferRef: 'UPDATED-RETURN',
  });
  expect(result.city!.exit).toMatchObject({
    transport: 'Train',
    transferAt: '16:00',
    transferArr: '16:30',
    ref: 'FLIGHT-HOME',
    coveredBy: `transfer-in:${cityId}`,
  });
  expect(result.row).toMatchObject({
    amountGBP: 14,
    description: 'My return bus ticket',
    notes: 'Keep my note · Booking UPDATED-RETURN',
    date: '2026-10-01',
  });
  expect(result.covered).toBe(true);
  expect(result.reused).toBe(true);
  expect(result.flightRows).toBe(2);
  // One booking line, and the author's own note still there.
  expect(result.legacyNotes).toBe('Personal note · Booking LEGACY-FLIGHT');
});

test('Opportunity mutations advance sync timestamps and country determines an ambiguous city currency', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const { createOpportunity, putOption, removeOption, addFinderRows, chooseOption } =
      await import('/src/lib/opportunities.ts');
    const tripId = await createTrip('custom');
    await addCity(tripId, 'Tripoli', 'EUR');
    const id = await createOpportunity('Tripoli', 'Lebanon');
    const option = {
      id: 'fare',
      outDate: '2027-03-01',
      backDate: '2027-03-01',
      outRoute: ['STN', 'BEY'],
      backRoute: ['BEY', 'STN'],
      outFarePP: 30,
      backFarePP: 35,
      paidNights: 0,
      source: 'manual' as const,
    };
    const timestamps: number[] = [];
    await db.opportunities.update(id, { updatedAt: 1 });
    await putOption(id, option);
    timestamps.push((await db.opportunities.get(id))!.updatedAt!);
    await db.opportunities.update(id, { updatedAt: 1 });
    await removeOption(id, option.id);
    timestamps.push((await db.opportunities.get(id))!.updatedAt!);
    await db.opportunities.update(id, { updatedAt: 1 });
    await addFinderRows([{ city: 'Tripoli', country: 'Lebanon', option }]);
    const opp = (await db.opportunities.get(id))!;
    timestamps.push(opp.updatedAt!);
    const chosen = await chooseOption(opp, opp.options[0]);
    const currency = (await db.cities.where('tripId').equals(chosen.tripId).first())!.currency;
    return { timestamps, currency, toFill: chosen.toFill };
  });
  expect(result.timestamps.every((t) => t > 1)).toBe(true);
  // Lebanon is not in the currency table: ask for it, rather than inherit another Tripoli's euro.
  expect(result.currency).toBe('');
  expect(result.toFill).toContain('the currency for Tripoli');
});

test('a planned destination never becomes an asserted previous visit in the research prompt', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) => {
          (window as any).copiedPrompt = text;
          return Promise.resolve();
        },
      },
    }),
  );
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const { createOpportunity } = await import('/src/lib/opportunities.ts');
    // No country: a destination with one never claims a visit (see below).
    const id = await createOpportunity('Faro');
    const tripId = await createTrip('custom');
    await updateTrip(tripId, { opportunityId: id });
    await addCity(tripId, 'Faro', 'EUR');
    return id;
  });
  await page.goto(`/#/opp/${id}`);
  await page.getByRole('button', { name: 'Copy a prompt' }).click();
  const prompt = await page.evaluate(() => (window as any).copiedPrompt as string);
  expect(prompt).toContain('Do not assume this is my first visit');
  expect(prompt).not.toContain('I have been to Faro before');
  await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    await db.trips.toCollection().modify({ status: 'done' });
  });
  await expect
    .poll(async () => {
      await page.getByRole('button', { name: 'Copy a prompt' }).click();
      return page.evaluate(() => (window as any).copiedPrompt as string);
    })
    .toContain('I have been to Faro before');
  // Nothing records whether the country was there when the trip was chosen.
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.opportunities.update(id, { country: 'Portugal' });
  }, id);
  await expect
    .poll(async () => {
      await page.getByRole('button', { name: 'Copy a prompt' }).click();
      return page.evaluate(() => (window as any).copiedPrompt as string);
    })
    .toContain('There is no confirmed previous visit to Faro');
});

test('editing a legacy transfer keeps its reference out of the flight slot when restamping its payment', async ({
  page,
}) => {
  const { id, cityId } = await seed(page);
  const result = await page.evaluate(
    async ({ id, cityId }) => {
      const { db } = await import('/src/lib/db.ts');
      const { tripNeeds, bookNeed, bookingDetails } = await import('/src/lib/needs.ts');
      const { addExpense } = await import('/src/lib/expenses.ts');
      await db.cities.update(cityId, { exit: { ref: 'OLD-COACH', hub: 'FAO', transport: 'Bus' } });
      const expenseId = await addExpense(id, {
        cityId,
        destination: 'Faro',
        date: '2026-10-01',
        category: 'Transportation',
        subcategory: 'Airport Transfer (Abroad)',
        description: 'Airport transfer',
        amountGBP: 10,
        amountLocal: 0,
        currency: 'GBP',
        paymentMethod: 'Card Payment',
        fxRate: null,
        notes: 'Booking OLD-COACH',
      });
      await db.expenses.update(expenseId, { need: `transfer:${cityId}` });
      const trip = (await db.trips.get(id))!;
      const cities = await db.cities.where('tripId').equals(id).toArray();
      const rows = await db.expenses.where('tripId').equals(id).toArray();
      const need = tripNeeds(trip, cities, rows, []).find(
        (n) => n.key === `transfer-out:${cityId}`,
      )!;
      const ref = bookingDetails(trip, need, cities, [], rows).ref;
      const updated = await bookNeed(trip, need, { amountGBP: 12 });
      const after = tripNeeds(
        (await db.trips.get(id))!,
        await db.cities.where('tripId').equals(id).toArray(),
        await db.expenses.where('tripId').equals(id).toArray(),
        [],
      );
      return {
        ref,
        reused: updated.expenseId === expenseId,
        exit: (await db.cities.get(cityId))!.exit,
        flight: after.find((n) => n.key === 'flight:inbound')!.state,
        transfer: updated.need.state,
      };
    },
    { id, cityId },
  );
  expect(result).toMatchObject({
    ref: 'OLD-COACH',
    reused: true,
    transfer: 'paid',
    flight: 'open',
    exit: { transferRef: 'OLD-COACH', transport: 'Bus', hub: 'FAO' },
  });
  expect(result.exit!.ref).toBeUndefined();
});

test('a reference-only quote sheet never overwrites a payment arriving from sync', async ({
  page,
}) => {
  const { id } = await seed(page, true);
  await page.goto(`/#/trip/${id}/expenses`);
  await page.locator('.expense-row', { hasText: 'Outbound flight' }).click();
  await expect(page.getByLabel('Record this amount as paid')).not.toBeChecked();
  await page.getByLabel('Booking reference', { exact: true }).fill('AFTER-SYNC');
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .modify({
        skeleton: false,
        amountGBP: 91,
        currency: 'GBP',
        date: '2026-10-01',
        quote: { amountGBP: 81 },
      });
  }, id);
  // Saying the payment arrived proves the live query has observed the synced
  // row, and the sheet stops offering a quote that has been overtaken.
  await expect(page.getByRole('status')).toContainText('A payment of £91.00 was recorded');
  await expect(page.getByText(/Quote: £81.00/)).toBeHidden();
  await expect(page.getByLabel('Record this amount as paid')).not.toBeChecked();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('80');
  await save(page);
  await expect(page.getByRole('status')).toHaveText('Ticket out: paid.');
  await expect(page.locator('.total-value')).toHaveText('£91.00');
  const rows = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    return db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .toArray();
  }, id);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ amountGBP: 91, date: '2026-10-01', notes: 'Booking AFTER-SYNC' });
});

/** A €100 flight whose £85 was typed by hand, with the day's rate available. */
async function seedManualGBP(page: Page) {
  await page.route('https://api.frankfurter.dev/**', (r) =>
    r.fulfill({ json: { date: '2026-10-01', rates: { GBP: 0.9 } } }),
  );
  const { id } = await seed(page);
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .modify({
        skeleton: false,
        currency: 'EUR',
        amountLocal: 100,
        amountGBP: 85,
        fxRate: null,
        gbpManual: true,
        date: '2026-10-01',
      });
  }, id);
  await page.goto(`/#/trip/${id}/plan`);
  await sorted(page);
  await need(page, 'Ticket out').getByRole('button', { name: 'Ticket out: Edit' }).click();
  return id;
}

const flightRow = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    return (
      await db.expenses
        .where('tripId')
        .equals(id)
        .filter((e) => e.need === 'flight:outbound')
        .toArray()
    )[0];
  }, id);

test('a hand-typed GBP conversion stays on screen and editable once a rate exists', async ({
  page,
}) => {
  const id = await seedManualGBP(page);
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('100');
  // The label says "override" only once a rate is in hand, so finding it this
  // way proves the figure is deciding the row against an available rate.
  const override = page.getByLabel('Amount (GBP) override', { exact: true });
  await expect(override).toHaveValue('85');
  await page.getByLabel('What it cost, for everyone').fill('200');
  await expect(override).toHaveValue('85');
  await expect(page.getByText(/at the rate for the payment date/)).toBeHidden();
  await capture(page, '11-manual-gbp-visible');
  await override.fill('');
  await expect(page.getByText('About £180.00 at the rate for the payment date.')).toBeVisible();
  await save(page);
  expect(await flightRow(page, id)).toMatchObject({
    amountGBP: 180,
    amountLocal: 200,
    currency: 'EUR',
    fxRate: 0.9,
    gbpManual: false,
  });
});

test('clearing a hand-typed £ on its own hands the row back to the rate', async ({ page }) => {
  const id = await seedManualGBP(page);
  const override = page.getByLabel('Amount (GBP) override', { exact: true });
  await expect(override).toHaveValue('85');
  // An emptied field is a decision, not an absence: nothing else moves, and
  // the £ the sheet now promises is the one it saves.
  await override.fill('');
  await expect(page.getByText('About £90.00 at the rate for the payment date.')).toBeVisible();
  await save(page);
  expect(await flightRow(page, id)).toMatchObject({
    amountGBP: 90,
    amountLocal: 100,
    currency: 'EUR',
    fxRate: 0.9,
    gbpManual: false,
  });
});

test('a confirmed quote never replaces a payment that arrived while the sheet was open', async ({
  page,
}) => {
  const { id } = await seed(page, true);
  await page.goto(`/#/trip/${id}/expenses`);
  await page.locator('.expense-row', { hasText: 'Outbound flight' }).click();
  await page.getByLabel('Record this amount as paid').check();
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .modify({ skeleton: false, amountGBP: 91, currency: 'GBP', date: '2026-10-01' });
  }, id);
  await expect(page.getByRole('alert')).toContainText('£91.00');
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.total-value')).toHaveText('£91.00');
});

test('erasing the last booking detail saves the clear instead of disabling Save', async ({
  page,
}) => {
  const { id, cityId } = await seed(page);
  await page.evaluate(async (cityId) => {
    const { db } = await import('/src/lib/db.ts');
    await db.cities.update(cityId, { sleep: 'hotel', base: { name: 'The wrong hotel' } });
  }, cityId);
  await page.goto(`/#/trip/${id}/plan`);
  // Chosen but not held, so it is still outstanding.
  await need(page, 'Somewhere to stay in Faro').getByRole('button').click();
  const name = page.getByLabel('Where you are staying');
  await expect(name).toHaveValue('The wrong hotel');
  await name.fill('');
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
  await save(page);
  expect(
    await page.evaluate(async (cityId) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.cities.get(cityId))!.base?.name ?? null;
    }, cityId),
  ).toBeFalsy();
});

test('a booking opened with a payment refuses a newer payment synced from another device', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const phone = await device(makeContext, nas);
  const mac = await device(makeContext, nas);
  const id = await phone.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const id = await createTrip('same-day');
    await addCity(id, 'Faro', 'EUR', {
      arrival: '2027-02-12T09:00',
      departure: '2027-02-12T19:00',
    });
    await db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .modify({ skeleton: false, amountGBP: 80, currency: 'GBP' });
    return id;
  });
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  await phone.goto(`/#/trip/${id}/plan`);
  await sorted(phone);
  await need(phone, 'Ticket out').getByRole('button').click();
  await expect(phone.getByLabel('What it cost, for everyone')).toHaveValue('80');
  await phone.getByLabel('What it cost, for everyone').fill('82');
  // An idle sync writes nothing, so it must not read as someone else's edit:
  // the snapshot comparison and the merge judge a change the same way.
  expect((await sync(phone)).ok).toBe(true);
  await expect(phone.getByText('payment changed elsewhere')).toHaveCount(0);
  await expect(phone.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
  await mac.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .modify({ amountGBP: 95, date: '2026-10-02', notes: 'Newer statement' });
  }, id);
  expect((await sync(mac)).ok).toBe(true);
  expect((await sync(phone)).ok).toBe(true);
  await expect(phone.getByRole('alert')).toContainText('payment changed elsewhere');
  await expect(phone.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await expect(phone.getByLabel('What it cost, for everyone')).toHaveValue('82');
  expect(await flightRow(phone, id)).toMatchObject({
    amountGBP: 95,
    date: '2026-10-02',
    notes: 'Newer statement',
  });
  await phone.getByRole('button', { name: 'Cancel' }).click();
  await need(phone, 'Ticket out').getByRole('button').click();
  await expect(phone.getByLabel('What it cost, for everyone')).toHaveValue('95');
  await phone.getByLabel('What it cost, for everyone').fill('96');
  await save(phone);
  expect(await flightRow(phone, id)).toMatchObject({ amountGBP: 96, notes: 'Newer statement' });
});

test('the transaction rejects stale payment edits even without a live-query warning, rolling back booking details', async ({
  page,
}) => {
  const { id } = await seed(page);
  const result = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const { bookNeed, tripNeeds, expenseForNeed } = await import('/src/lib/needs.ts');
    const trip = (await db.trips.get(id))!;
    const legs = await db.cities.where('tripId').equals(id).toArray();
    const rows = await db.expenses.where('tripId').equals(id).toArray();
    const need = tripNeeds(trip, legs, rows, []).find((n) => n.key === 'flight:outbound')!;
    const row = expenseForNeed(rows, need)!;
    const errors: string[] = [];
    // Covers an unpaid form, an existing payment edited remotely, and a deleted payment.
    for (const scenario of ['unpaid', 'paid', 'deleted']) {
      const expected = {
        ...row,
        skeleton: scenario === 'unpaid',
        amountGBP: scenario === 'unpaid' ? 0 : 80,
      };
      if (scenario === 'deleted') await db.expenses.delete(row.id);
      else await db.expenses.put({ ...row, skeleton: false, amountGBP: 95, date: '2026-10-02' });
      try {
        await bookNeed(trip, need, {
          expectedExpense: expected,
          amountGBP: 82,
          ref: 'MUST-NOT-SAVE',
        });
      } catch (err) {
        errors.push((err as Error).message);
      }
    }
    return {
      errors,
      ref: (await db.trips.get(id))!.outbound?.ref,
      row: await db.expenses.get(row.id),
    };
  }, id);
  expect(result.errors).toHaveLength(3);
  expect(result.errors.every((e) => e.includes('payment changed elsewhere'))).toBe(true);
  expect(result.ref).toBeUndefined();
  expect(result.row).toBeUndefined();
});

test('historical flight quotes retain their party basis and do not seed a payment for a changed party', async ({
  page,
}) => {
  const { id } = await seed(page, true);
  await page.goto(`/#/trip/${id}/edit`);
  await page.getByRole('button', { name: 'Increase party size' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(need(page, 'Ticket out')).toContainText('£40 each × 2, as quoted');
  await need(page, 'Ticket out').getByRole('button').click();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('');
  await expect(
    page.getByText('This is not a quote for the current party of 3.', { exact: false }),
  ).toBeVisible();
  await expect(page.getByLabel('Record this amount as paid')).toHaveCount(0);
  await page.getByLabel('Booking reference', { exact: true }).fill('REFERENCE-ONLY');
  await save(page);
  expect(await flightRow(page, id)).toMatchObject({
    skeleton: true,
    amountGBP: 0,
    quote: { amountGBP: 80, note: '£40 each × 2, as quoted' },
  });
  await page.getByRole('link', { name: 'Expenses', exact: true }).click();
  const row = page.locator('.expense-row', { hasText: 'Outbound flight' });
  await expect(row).toContainText('£40 each × 2, as quoted');
  await row.click();
  await page.getByLabel('What it cost, for everyone').fill('125');
  await save(page);
  expect(await flightRow(page, id)).toMatchObject({ skeleton: false, amountGBP: 125 });
});

test('a party change while a quoted payment is open clears the quote and is checked again at save', async ({
  page,
}) => {
  const { id } = await seed(page, true);
  await page.goto(`/#/trip/${id}/plan`);
  await need(page, 'Ticket out').getByRole('button').click();
  await page.getByLabel('Record this amount as paid').check();
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.trips.update(id, { partySize: 3 });
  }, id);
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('');
  await expect(page.getByLabel('Record this amount as paid')).toHaveCount(0);
  const result = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const { bookNeed, tripNeeds } = await import('/src/lib/needs.ts');
    const trip = (await db.trips.get(id))!;
    const rows = await db.expenses.where('tripId').equals(id).toArray();
    const needs = tripNeeds(trip, await db.cities.toArray(), rows, []);
    try {
      await bookNeed(trip, needs.find((n) => n.key === 'flight:outbound')!, {
        amountGBP: 80,
        quotePartySize: 2,
        ref: 'MUST-NOT-SAVE',
      });
    } catch (err) {
      return (err as Error).message;
    }
    return 'Saved unexpectedly';
  }, id);
  expect(result).toContain('party size changed');
  expect(await flightRow(page, id)).toMatchObject({ skeleton: true, amountGBP: 0 });
});

test('decimal commas record the actual payment; invalid amounts cannot silently save booking details', async ({
  page,
}) => {
  const { id } = await seed(page);
  await page.goto(`/#/trip/${id}/plan`);
  await need(page, 'Ticket out').getByRole('button').click();
  await page.getByLabel('Booking reference', { exact: true }).fill('COMMA-TEST');
  const amount = page.getByLabel('What it cost, for everyone');
  for (const value of ['1,234', '12bad', '-12']) {
    await amount.fill(value);
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    await expect(page.getByRole('alert')).toContainText('valid amount');
  }
  await amount.fill('');
  await save(page);
  await expect(page.getByRole('status')).toContainText('booked');
  await sorted(page);
  await need(page, 'Ticket out').getByRole('button').click();
  await amount.fill('12,50');
  await save(page);
  await expect(page.getByRole('status')).toContainText('£12.50');
  const payment = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    return db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .toArray();
  }, id);
  expect(payment).toHaveLength(1);
  expect(payment[0]).toMatchObject({ amountGBP: 12.5, skeleton: false });
  await page.getByRole('link', { name: 'Expenses', exact: true }).click();
  await page.locator('.expense-row:not(.expense-row--skeleton)').click();
  await expect(page.getByText('£12.5', { exact: true })).toBeVisible();
});

// ---- Three tickets, one original each, and what they are for ----

const ticketPdf = {
  name: 'ZZ middle ticket.pdf',
  mimeType: 'application/pdf',
  buffer: readFileSync('tests/fixtures/reliability/sample-ticket.pdf'),
};
const screenshot = {
  name: 'IMG_0042.PNG',
  mimeType: 'image/png',
  buffer: readFileSync('tests/fixtures/reliability/sample.png'),
};
const stored = (page: Page) =>
  page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const docs = (await db.photos.toArray()).filter((p) => p.kind === 'receipt');
    const links = await db.kv.where('key').startsWith('doc-link:').toArray();
    const name = (id: string) => docs.find((d) => d.id === id)?.name;
    return {
      docs: docs.map((d) => d.name).sort(),
      links: links
        .map((l) => l.value as { docId: string; kind: string; ref: string; off?: boolean })
        .filter((l) => !l.off)
        .map((l) => `${name(l.docId)} → ${l.kind === 'need' ? l.ref : 'payment'}`)
        .sort(),
    };
  });

test('a document saved before it is placed opens from the trip, the booking and the expense, stored once', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
  await page.goto('/');
  const t = await seedWalkthrough(page);
  await page.goto(`/#/trip/${t.trip}/plan`);
  const docs = page.getByRole('region', { name: 'Tickets and documents' });
  await docs
    .locator('input[type="file"]')
    .setInputFiles([
      ticketPdf,
      screenshot,
      { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not a ticket') },
    ]);
  await expect(docs.getByRole('status')).toHaveText('2 saved with the trip.');
  await expect(docs.getByRole('alert')).toContainText('notes.txt is not a picture or a PDF');
  await expect(docs.getByText('Not matched yet')).toHaveCount(2);
  await capture(page, 'documents-unmatched');

  // Book the middle flight and pay for it: one payment.
  const middle = need(page, 'Ticket Verona → Tirana');
  await expect(middle).toContainText('VRN ZZ 202');
  await middle.getByRole('button', { name: /Book it/ }).click();
  const sheet = page.locator('dialog.modal[open]');
  await sheet.getByLabel('What it cost, for everyone').fill('41.50');
  await sheet.getByLabel('Booking reference').fill('SAMPLE-MID-7');
  await save(page);
  await expect(page.getByText(/£41.50 is in Expenses/)).toBeVisible();

  // Matched later, twice, without picking the file again.
  await docs.getByRole('button', { name: 'Match ZZ middle ticket.pdf' }).click();
  const what = docs.getByLabel('What it is for');
  await what.selectOption({ label: 'Ticket Verona → Tirana' });
  await expect(docs.getByRole('status')).toHaveText('Matched to Ticket Verona → Tirana.');
  await what.selectOption({ label: 'Flight — Verona to Tirana, £41.50' });
  await expect(docs.locator('.doc', { hasText: 'ZZ middle ticket.pdf' })).toContainText(
    'For Ticket Verona → Tirana · Flight — Verona to Tirana, £41.50',
  );
  expect(await stored(page)).toEqual({
    docs: ['IMG_0042.PNG', 'ZZ middle ticket.pdf'],
    links: [
      'ZZ middle ticket.pdf → need'.replace('need', `flight:${t.verona}`),
      'ZZ middle ticket.pdf → payment',
    ],
  });

  // From the line on Before you go.
  await page.reload();
  await sorted(page);
  await page
    .getByRole('button', { name: 'Open ZZ middle ticket.pdf for Ticket Verona → Tirana' })
    .click();
  const viewer = page.getByRole('dialog', { name: 'Document' });
  await expect(viewer).toContainText('ZZ middle ticket.pdf');
  const href = await viewer.getByRole('link', { name: 'Open the PDF' }).getAttribute('href');
  expect(
    await page.evaluate(
      async (u) => Array.from(new Uint8Array(await (await fetch(u!)).arrayBuffer())),
      href,
    ),
  ).toEqual(Array.from(ticketPdf.buffer));
  // Escape closes it, and the focus is back on what opened it.
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Open ZZ middle ticket.pdf for Ticket Verona → Tirana' }),
  ).toBeFocused();

  // From the booking's own sheet, and the screenshot added to it from there.
  await page.getByRole('button', { name: 'Ticket Verona → Tirana: Edit' }).click();
  await expect(sheet.getByRole('button', { name: 'Open ZZ middle ticket.pdf' })).toBeVisible();
  await sheet.getByLabel('Use one already saved').selectOption({ label: 'IMG_0042.PNG' });
  await expect(sheet.getByRole('button', { name: 'Open IMG_0042.PNG' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Open IMG_0042.PNG' }).click();
  await expect(page.getByRole('dialog', { name: 'Photograph' }).locator('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Photograph' })).toHaveCount(0);
  await expect(sheet.getByRole('heading', { name: 'Ticket Verona → Tirana' })).toBeVisible();
  // Added there, it is saved with the booking.
  await save(page);
  await expect(sheet).toHaveCount(0);

  // From the reopened expense; taken off there, it stays with the booking.
  await page.goto(`/#/trip/${t.trip}/expenses`);
  await page.locator('.expense-row', { hasText: 'Verona to Tirana' }).click();
  await sheet.getByRole('button', { name: 'Open ZZ middle ticket.pdf' }).click();
  await expect(viewer.getByRole('link', { name: 'Open the PDF' })).toBeVisible();
  await viewer.getByRole('button', { name: 'Close document' }).click();
  await sheet.getByRole('button', { name: 'Take off ZZ middle ticket.pdf' }).click();
  await sheet.getByRole('button', { name: 'Cancel' }).click(); // dropped with the edit
  expect((await stored(page)).links).toContain('ZZ middle ticket.pdf → payment');
  await page.locator('.expense-row', { hasText: 'Verona to Tirana' }).click();
  await sheet.getByRole('button', { name: 'Take off ZZ middle ticket.pdf' }).click();
  await sheet.getByLabel('Use one already saved').selectOption({ label: 'IMG_0042.PNG' });
  await sheet.locator('input[type="file"]').setInputFiles({ ...screenshot, name: 'till.png' });
  await expect(sheet.getByText('Saved with this expense')).toBeVisible();
  await save(page);
  await expect(sheet).toHaveCount(0);
  expect(await stored(page)).toEqual({
    docs: ['IMG_0042.PNG', 'ZZ middle ticket.pdf', 'till.png'],
    links: [
      `IMG_0042.PNG → flight:${t.verona}`,
      'IMG_0042.PNG → payment',
      `ZZ middle ticket.pdf → flight:${t.verona}`,
      'till.png → payment',
    ],
  });

  // Deleting the payment leaves every original, and reopens nothing booked.
  page.on('dialog', (d) => d.accept());
  await page.locator('.expense-row', { hasText: 'Verona to Tirana' }).click();
  await sheet.getByRole('button', { name: 'Delete expense' }).click();
  await expect(sheet).toHaveCount(0);
  expect((await stored(page)).docs).toEqual(['IMG_0042.PNG', 'ZZ middle ticket.pdf', 'till.png']);
  await page.goto(`/#/trip/${t.trip}/plan`);
  await sorted(page);
  await expect(need(page, 'Ticket Verona → Tirana').first()).toContainText('Booking SAMPLE-MID-7');

  // The original goes only when it is itself deleted, and from everywhere.
  await docs.getByRole('button', { name: 'Match ZZ middle ticket.pdf' }).click();
  await docs.getByRole('button', { name: 'Delete document' }).click();
  await expect(docs.getByRole('status')).toHaveText('Document deleted.');
  expect((await stored(page)).docs).toEqual(['IMG_0042.PNG', 'till.png']);

  // None of it is in anything shown or shared as the trip's own pictures.
  await page.goto(`/#/trip/${t.trip}/export`);
  await page.locator('summary', { hasText: 'Photo list (2' }).click(); // the two journal photos
  await page.locator('summary', { hasText: 'Preview trip pack' }).click();
  await expect(page.locator('.pack-preview')).not.toContainText(/IMG_0042|till\.png|middle ticket/);
});

test('managing a shared document preserves its booking and expense through replacement and deletion', async ({
  page,
  context,
}) => {
  const { id } = await seed(page);
  const original = await page.evaluate(
    async ({ id, bytes }) => {
      const { db } = await import('/src/lib/db.ts');
      const { tripNeeds, bookNeed } = await import('/src/lib/needs.ts');
      const { addDocuments, unlinkDocument } = await import('/src/lib/attachments.ts');
      const trip = (await db.trips.get(id))!;
      const cities = await db.cities.where('tripId').equals(id).toArray();
      const rows = await db.expenses.where('tripId').equals(id).toArray();
      const need = tripNeeds(trip, cities, rows, []).find((n) => n.key === 'flight:outbound')!;
      const { expenseId } = await bookNeed(trip, need, { amountGBP: 61, ref: 'ORIGINAL' });
      if (!expenseId) throw new Error('Expected the one payment for this booking');
      const {
        ids: [docId],
      } = await addDocuments(
        id,
        [new File([new Uint8Array(bytes)], 'Original.pdf', { type: 'application/pdf' })],
        [{ kind: 'need', ref: need.key }],
      );
      // This is how a legacy receipt expressed the expense match before link rows.
      await db.photos.update(docId, { expenseId });
      await unlinkDocument(docId, { kind: 'need', ref: 'transfer-uk:back' });
      return { docId, expenseId };
    },
    { id, bytes: Array.from(ticketPdf.buffer) },
  );
  const corrected = {
    ...ticketPdf,
    name: 'Corrected.pdf',
    buffer: Buffer.concat([ticketPdf.buffer, Buffer.from('\n% corrected copy\n')]),
  };
  const selection = () =>
    page.evaluate(async (id) => {
      const { targetsOf, tripDocLinks, tripDocuments } = await import('/src/lib/attachments.ts');
      const links = await tripDocLinks(id);
      return (await tripDocuments(id)).map((doc) => ({
        id: doc.id,
        name: doc.name,
        targets: targetsOf(doc, links),
      }));
    }, id);
  const oldMatches = [
    { kind: 'need' as const, ref: 'flight:outbound' },
    { kind: 'expense' as const, ref: original.expenseId },
  ];
  const old = [{ id: original.docId, name: 'Original.pdf', targets: oldMatches }];
  expect(await selection()).toEqual(old);
  await page.goto(`/#/trip/${id}/plan`);
  const docs = page.getByRole('region', { name: 'Tickets and documents' });
  await docs.getByRole('button', { name: 'Manage or match Original.pdf' }).click();
  await expect(docs.getByText('Ticket out', { exact: true }).first()).toBeVisible();
  await expect(docs.locator('input[type="file"]')).toHaveCount(1);
  const choose = docs.getByRole('button', { name: 'Replace file', exact: true });
  await choose.click();
  const pick = docs.getByLabel('Choose replacement');
  const replace = docs.getByRole('button', { name: 'Replace document', exact: true });
  await expect(docs.locator('input[type="file"]')).toHaveCount(1);
  await pick.setInputFiles(corrected);
  await docs.getByRole('button', { name: 'Cancel replacement' }).click();
  expect(await selection()).toEqual(old);
  await choose.click();
  await pick.setInputFiles({
    name: 'Invalid.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('not a PDF'),
  });
  await replace.click();
  await expect(docs.getByRole('alert')).toContainText('is not a picture or a PDF');
  expect(await selection()).toEqual(old);

  await pick.setInputFiles(corrected);
  await page.evaluate(async (docId) => {
    const { linkDocument } = await import('/src/lib/attachments.ts');
    await linkDocument(docId, { kind: 'need', ref: 'transfer-uk:out' });
  }, original.docId);
  await replace.click();
  await expect(docs.getByRole('alert')).toContainText('The matches changed');
  expect(await selection()).toHaveLength(1);
  await docs.getByRole('button', { name: /Take Original.pdf off Getting to STN/ }).click();
  expect(await selection()).toEqual(old);

  await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    let writes = 0;
    const fail = (key: string) => {
      if (key.startsWith('doc-link:') && ++writes === 2) {
        db.kv.hook('creating').unsubscribe(fail);
        throw new Error('Synthetic second link write failed');
      }
    };
    db.kv.hook('creating', fail);
  });
  await pick.setInputFiles(corrected);
  await replace.click();
  await expect(docs.getByRole('alert')).toContainText('Synthetic second link write failed');
  expect(await selection()).toEqual(old);
  await replace.click();
  await expect(docs.getByRole('status')).toContainText('Original.pdf, is still with the trip');
  const moved = await selection();
  expect(moved).toEqual([
    { id: original.docId, name: 'Original.pdf', targets: [] },
    { id: expect.any(String), name: 'Corrected.pdf', targets: oldMatches },
  ]);
  expect(moved[1].id).not.toBe(original.docId);
  const staleDelete = await page.evaluate(
    async ({ id, docId, targets }) => {
      const { deleteDocument } = await import('/src/lib/attachments.ts');
      return deleteDocument(docId, { tripId: id, targets }).then(
        () => '',
        (err: Error) => err.message,
      );
    },
    { id, docId: original.docId, targets: old[0].targets },
  );
  expect(staleDelete).toContain('The matches changed');

  await sorted(page);
  // Playwright's WebKit offline switch also blocks blob: reads. Block only
  // real network requests there so the same saved-byte reader can be exercised.
  const network = /^https?:/;
  if (test.info().project.name === 'mobile-safari')
    await page.route(network, (route) => route.abort());
  else await context.setOffline(true);
  const viewer = page.getByRole('dialog', { name: 'Document' });
  const read = async (button: string, bytes: Buffer) => {
    await page.getByRole('button', { name: button, exact: true }).click();
    const link = viewer.getByRole('link', { name: 'Open the PDF' });
    await expect(link).toBeVisible();
    const href = await link.getAttribute('href');
    const got = await page.evaluate(
      async (u) => Array.from(new Uint8Array(await (await fetch(u!)).arrayBuffer())),
      href,
    );
    expect(got).toEqual(Array.from(bytes));
    await viewer.getByRole('button', { name: 'Close document' }).click();
  };
  await read('Open Corrected.pdf for Ticket out', corrected.buffer);
  await read('Open Original.pdf', ticketPdf.buffer);
  if (test.info().project.name === 'mobile-safari') await page.unroute(network);
  else await context.setOffline(false);
  await page.getByRole('link', { name: 'Expenses', exact: true }).click();
  await page
    .locator('.expense-row:not(.expense-row--skeleton)', { hasText: 'Outbound flight' })
    .click();
  await read('Open Corrected.pdf', corrected.buffer);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('link', { name: 'Plan', exact: true }).click();
  await docs.getByRole('button', { name: 'Manage or match Corrected.pdf' }).click();
  page.once('dialog', async (d) => {
    expect(d.message()).toContain('It is used by Ticket out and Outbound flight, £61.00');
    await d.accept();
  });
  await docs.getByRole('button', { name: 'Delete document' }).click();
  await expect(docs.getByRole('status')).toHaveText('Document deleted.');
  expect(await selection()).toEqual(moved.slice(0, 1));
});

test('a failed save of documents keeps what was saved and offers the rest again', async ({
  page,
}) => {
  await page.goto('/');
  const t = await seedWalkthrough(page);
  await page.goto(`/#/trip/${t.trip}/plan`);
  await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    let n = 0;
    const real = db.photos.bulkAdd.bind(db.photos);
    (db.photos as any).bulkAdd = (...a: any[]) => {
      n += 1;
      if (n === 2) throw new Error('Synthetic quota exceeded');
      return (real as any)(...a);
    };
  });
  const docs = page.getByRole('region', { name: 'Tickets and documents' });
  await docs.locator('input[type="file"]').setInputFiles([ticketPdf, screenshot]);
  await expect(docs.getByRole('alert')).toContainText('Not saved: Synthetic quota exceeded');
  expect((await stored(page)).docs).toEqual(['ZZ middle ticket.pdf']);
  await docs.getByRole('button', { name: 'Try the rest again (1)' }).click();
  await expect(docs.getByRole('status')).toHaveText('1 saved with the trip.');
  expect((await stored(page)).docs).toEqual(['IMG_0042.PNG', 'ZZ middle ticket.pdf']);
});

test('London → Verona → Tirana → London: three tickets, when to leave and land, and a connection that is not one', async ({
  makeContext,
}) => {
  // A UK phone: a device on another zone rightly adds "(UK time)" to the card.
  const context = await makeContext({ timezoneId: 'Europe/London' });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.clock.setFixedTime(new Date('2027-03-11T12:00:00Z'));
  await page.goto('/');
  const t = await seedWalkthrough(page);
  await page.goto(`/#/trip/${t.trip}/plan`);

  // Three tickets, and the times at each end of the trip.
  const labels = page.locator('.before > .need .need-label');
  await expect(labels.filter({ hasText: 'Ticket' })).toHaveText([
    'Ticket out',
    'Ticket Verona → Tirana',
    'Ticket home',
  ]);
  const card = page.getByRole('region', { name: 'Next departure' });
  await expect(card).toContainText('Leave for STN by Fri 12 Mar, 02:13.');
  await expect(card).toContainText('It takes 34 min to reach');
  await expect(card).toContainText('lands Verona Fri 12 Mar, 09:35');
  await expect(card).toContainText('Flight home lands Mon 15 Mar, 00:35 at STN · home at 02:20.');
  await capture(page, 'three-tickets');
  await page.goto('/');
  await expect(page.locator('.trip-card', { hasText: 'ZZ Verona' })).toContainText(
    'Leave for STN by Fri 12 Mar, 02:13',
  );
  await page.goto(`/#/trip/${t.trip}/plan`);

  // The calendar has the same two times.
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    card.getByRole('button', { name: 'Calendar reminders' }).click(),
  ]);
  const ics = Buffer.concat(await (await file.createReadStream()).toArray())
    .toString()
    .replace(/\r\n /g, '');
  expect(ics).toContain('DTSTART:20270312T012800Z\r\nDTEND:20270312T021300Z'); // get ready
  expect(ics).toContain('DTSTART:20270312T021300Z\r\nDTEND:20270312T042000Z'); // leave, until STN
  expect(ics).toContain('the 03:02 Coach to STN\\, 34 min to reach it');

  // The editor says the sum, and clearing the approach says it is not set.
  await card.getByRole('button', { name: 'Adjust Home → Verona' }).click();
  const sheet = page.locator('dialog.modal[open]');
  await expect(sheet.getByRole('status')).toContainText(
    'Leave by 02:13 — the 03:02 coach, 34 min to reach it, 15 min spare. Past 02:28 the spare is gone.',
  );
  await sheet.getByLabel('How long it takes to reach it (min)').fill('');
  await expect(sheet.getByRole('status')).toContainText(
    'Leave by 02:47 — the 03:02 coach, time to reach it not set, 15 min spare.',
  );
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // The phases, as the clock reaches them.
  for (const [at, stage, words] of [
    ['2027-03-12T01:40:00Z', 'Prepare', 'Start getting ready'],
    ['2027-03-12T02:05:00Z', 'Leave by', 'by 02:13'],
    ['2027-03-12T02:20:00Z', 'Time to go', 'go by 02:28'],
    ['2027-03-12T02:40:00Z', 'Plan B', 'no longer reach the 03:02'],
    ['2027-03-12T07:00:00Z', 'Later', 'Leave for VRN'],
  ]) {
    await page.clock.setFixedTime(new Date(at));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(card.locator('.depart-stage')).toHaveText(stage);
    await expect(card).toContainText(words);
  }
  await page.clock.setFixedTime(new Date('2027-03-11T12:00:00Z'));
  await page.reload();

  // The middle flight is said to be on the ticket out: nothing to buy for it,
  // and not sorted until that ticket is.
  await need(page, 'Ticket Verona → Tirana').getByRole('button').click();
  await sheet.getByLabel('This journey is on').selectOption({ label: 'The ticket out' });
  await expect(sheet.getByLabel('What it cost, for everyone')).toHaveCount(0);
  await expect(sheet.getByLabel('Booking reference')).toHaveCount(0);
  await save(page);
  await expect(sheet).toHaveCount(0);
  await expect(need(page, 'Ticket out').first()).toContainText('also covers Verona → Tirana');
  await expect(need(page, 'Ticket Verona → Tirana')).toContainText('on the ticket out');
  await expect(
    page.getByRole('region', { name: 'Before you go' }).locator('.before-count'),
  ).toHaveText('11 to sort out');
  await need(page, 'Ticket out').first().getByRole('button').click();
  await sheet.getByLabel('Booking reference').fill('THRU-1');
  await save(page);
  await expect(page.getByText('Ticket out: booked.')).toBeVisible();
  await sorted(page);
  await expect(page.locator('.before-done')).toContainText('On the ticket out');

  // A reference of its own is never thrown away by that choice: it says the
  // journey is not on another ticket, and has to be taken out in plain sight.
  await page.getByRole('button', { name: 'Ticket Verona → Tirana: Change' }).click();
  await sheet.getByLabel('This journey is on').selectOption({ label: 'A ticket of its own' });
  await sheet.getByLabel('Booking reference').fill('OWN-REF-9');
  await expect(sheet.getByLabel('This journey is on')).toBeDisabled();
  await save(page);
  await expect(sheet).toHaveCount(0);
  await page.getByRole('button', { name: 'Ticket Verona → Tirana: Price it' }).click();
  await expect(sheet.getByLabel('Booking reference')).toHaveValue('OWN-REF-9');
  await expect(sheet.getByLabel('This journey is on')).toBeDisabled();
  await sheet.getByLabel('Link to the flight or ticket').fill('https://example.test/mid');
  await save(page);
  await expect(sheet).toHaveCount(0);
  const exit = () =>
    page.evaluate(async (id) => {
      const { db } = await import('/src/lib/db.ts');
      const { ref, ticketBy, link } = (await db.cities.get(id))!.exit!;
      return { ref, ticketBy, link };
    }, t.verona);
  expect(await exit()).toEqual({
    ref: 'OWN-REF-9',
    ticketBy: undefined,
    link: 'https://example.test/mid',
  });
  await page.getByRole('button', { name: 'Ticket Verona → Tirana: Price it' }).click();
  await sheet.getByLabel('Booking reference').fill('');
  await sheet.getByLabel('This journey is on').selectOption({ label: 'The ticket out' });
  await save(page);
  await expect(sheet).toHaveCount(0);
  expect(await exit()).toEqual({
    ref: undefined,
    ticketBy: 'flight:outbound',
    link: 'https://example.test/mid',
  });

  // The ticket's PDF opens from both, kept once — saved with the booking.
  await page.getByRole('button', { name: 'Ticket out: Price it' }).click();
  await sheet.locator('input[type="file"]').setInputFiles(ticketPdf);
  await expect(sheet.getByText('Saved with this booking')).toBeVisible();
  await save(page);
  await expect(sheet).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Open ZZ middle ticket.pdf for Ticket Verona → Tirana' }),
  ).toBeVisible();
  await expect(card.getByRole('button', { name: 'Open ZZ middle ticket.pdf' })).toBeVisible();

  // Cancelled: it is a ticket of its own after all, and to be bought again.
  await page.getByRole('button', { name: 'Ticket Verona → Tirana: Change' }).click();
  await sheet.getByLabel('This journey is on').selectOption({ label: 'A ticket of its own' });
  await save(page);
  await expect(need(page, 'Ticket Verona → Tirana').first()).not.toContainText('ticket out');
  await expect(
    page.getByRole('region', { name: 'Before you go' }).locator('.before-count'),
  ).toHaveText('11 to sort out');

  // Entered from Expenses instead: matched to the flight as it is typed, and
  // edited there and here as the same one payment.
  await page.goto(`/#/trip/${t.trip}/expenses`);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await sheet.getByRole('button', { name: 'GBP', exact: true }).click();
  await sheet.getByLabel('Amount (GBP)').fill('41.50');
  await sheet.getByRole('button', { name: 'Flight', exact: true }).first().click();
  await sheet.locator('.more-details summary').click();
  await sheet.getByLabel('Pays for').selectOption({ label: 'Ticket Verona → Tirana' });
  await save(page);
  await expect(sheet).toHaveCount(0);
  await page.goto(`/#/trip/${t.trip}/plan`);
  await sorted(page);
  await expect(page.locator('.before-done')).toContainText('£41.50');
  await page.getByRole('button', { name: 'Ticket Verona → Tirana: Edit' }).click();
  await expect(sheet.getByLabel('What it cost, for everyone')).toHaveValue('41.5');
  // Its own payment answers for it, so it cannot also be on another ticket.
  await expect(sheet.getByLabel('This journey is on')).toHaveCount(0);
  await sheet.getByLabel('What it cost, for everyone').fill('45');
  await save(page);
  await page.goto(`/#/trip/${t.trip}/expenses`);
  await expect(page.locator('.expense-row')).toHaveCount(1);
  await expect(page.locator('.expense-row')).toContainText('£45.00');
  // Unlinked: still spent, and the flight is asked for again.
  await page.locator('.expense-row').click();
  await sheet.getByLabel('Pays for').selectOption({ label: 'Nothing on Before you go' });
  await save(page);
  await expect(sheet).toHaveCount(0);
  await page.goto(`/#/trip/${t.trip}/plan`);
  await expect(
    page.locator('.before > .need', { hasText: 'Ticket Verona → Tirana' }),
  ).toBeVisible();
  expect(
    await page.evaluate(async () => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.expenses.toArray()).map((e) => [e.amountGBP, e.need]);
    }),
  ).toEqual([[45, '']]);

  // Checking in is asked for close to each flight, the middle one included.
  await page.clock.setFixedTime(new Date('2027-03-12T20:00:00Z'));
  await page.reload();
  const checkIn = page.locator('.before > .need', { hasText: 'Check in — flight from Verona' });
  await checkIn.getByRole('button', { name: 'Checked in' }).click();
  await expect(checkIn).toHaveCount(0);

  // A city after Tirana: its flight home is a new one to book, and Tirana's
  // keeps whatever was bought for it.
  await page.evaluate(
    async ([trip]) => {
      const { db } = await import('/src/lib/db.ts');
      const { bookNeed, tripNeeds } = await import('/src/lib/needs.ts');
      const tr = (await db.trips.get(trip))!;
      const cities = await db.cities.where('tripId').equals(trip).toArray();
      const home = tripNeeds(tr, cities, [], []).find((n) => n.key === 'flight:inbound')!;
      await bookNeed(tr, home, { amountGBP: 60 });
    },
    [t.trip],
  );
  await page.goto(`/#/trip/${t.trip}/edit`);
  await page.getByLabel('Add a city').fill('Athens');
  await page.getByRole('button', { name: 'Add city' }).click();
  await expect(page.locator('.leg')).toHaveCount(3);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.before > .need', { hasText: 'Ticket home' })).toBeVisible();
  await sorted(page);
  await expect(
    page.locator('.before-done .need', { hasText: 'Ticket Tirana → Athens' }),
  ).toContainText('£60');
});

// ---- A ticket stays with the departure it was for ----

test('a ticket’s quote, coverage and payment stay with their departure as legs are added and deleted', async ({
  page,
}) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity, updateCity, deleteCity } = await import('/src/lib/trips.ts');
    const { bookNeed, tripNeeds } = await import('/src/lib/needs.ts');
    const trip = await createTrip('custom');
    const ver = await addCity(trip, 'Verona', 'EUR', { exit: { hub: 'VRN' } });
    const tia = await addCity(trip, 'Tirana', 'ALL', { exit: { hub: 'TIA' } });
    await db.expenses.add({
      id: 'quote-home',
      tripId: trip,
      cityId: null,
      date: '',
      destination: '',
      category: 'Transportation',
      subcategory: 'Flight',
      description: 'Inbound flight',
      paymentMethod: '',
      amountGBP: 0,
      amountLocal: 0,
      currency: 'GBP',
      fxRate: null,
      notes: '',
      skeleton: true,
      need: 'flight:inbound',
      quote: { amountGBP: 74, note: '£37 each × 2' },
      order: 0,
      createdAt: 1,
    });
    // The hop is on the ticket home, said while Tirana's flight was that.
    await updateCity(ver, { exit: { hub: 'VRN', ticketBy: 'flight:inbound' } });
    const needs = async () =>
      tripNeeds(
        (await db.trips.get(trip))!,
        await db.cities.where('tripId').equals(trip).toArray(),
        await db.expenses.where('tripId').equals(trip).toArray(),
        [],
      );
    const of = async (key: string) => (await needs()).find((n) => n.key === key)!;
    const opened = await of('flight:inbound'); // a form open on Tirana's flight home
    await addCity(trip, 'Athens', 'EUR', { exit: { hub: 'ATH' } });
    const afterAdd = {
      hop: (await of(`flight:${ver}`)).coveredBy,
      tiaQuote: (await of(`flight:${tia}`)).detail.includes('historical quote £74'),
      homeQuote: (await of('flight:inbound')).detail.includes('quote'),
    };
    // That open form now names another departure: refused, nothing written.
    const stale = await bookNeed((await db.trips.get(trip))!, opened, { amountGBP: 60 }).then(
      () => 'saved',
      (e: Error) => e.message,
    );
    const rowsAfterStale = await db.expenses.where('tripId').equals(trip).count();
    // Paid as what it now is: the hop from Tirana, filling its waiting row.
    await bookNeed((await db.trips.get(trip))!, await of(`flight:${tia}`), { amountGBP: 60 });
    const paidRows = (await db.expenses.where('tripId').equals(trip).toArray()).filter(
      (e) => e.amountGBP > 0,
    );
    await deleteCity(tia);
    return {
      afterAdd,
      stale,
      rowsAfterStale,
      paidRows: paidRows.map((e) => [e.id, e.need, e.amountGBP]),
      homeAfterDelete: (await of('flight:inbound')).state,
      stillSpent: (await db.expenses.get('quote-home'))?.amountGBP,
      tia,
    };
  });
  expect(r.afterAdd).toEqual({ hop: `flight:${r.tia}`, tiaQuote: true, homeQuote: false });
  expect(r.stale).toContain('This journey changed since it was opened');
  expect(r.rowsAfterStale).toBe(1);
  expect(r.paidRows).toEqual([['quote-home', `flight:${r.tia}`, 60]]);
  // Tirana gone: the £60 it bought is still spent, and pays for no other flight.
  expect(r.homeAfterDelete).toBe('open');
  expect(r.stillSpent).toBe(60);
});

test('Add expense for a booking fills the row waiting for it, and never pays for it twice', async ({
  page,
}) => {
  const { id } = await seed(page);
  const rows = () =>
    page.evaluate(async (id) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.expenses.where('tripId').equals(id).toArray())
        .filter((e) => e.need === 'flight:outbound')
        .map((e) => ({ skeleton: !!e.skeleton, amountGBP: e.amountGBP }));
    }, id);
  expect(await rows()).toEqual([{ skeleton: true, amountGBP: 0 }]);
  await page.goto(`/#/trip/${id}/expenses`);
  await expect(page.locator('.expense-row--skeleton', { hasText: 'Outbound flight' })).toHaveCount(
    1,
  );
  const sheet = page.locator('dialog[open]');
  const add = async (amount: string) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await sheet.getByRole('button', { name: 'GBP', exact: true }).click();
    await sheet.getByLabel('Amount (GBP)').fill(amount);
    await sheet.getByRole('button', { name: 'Flight', exact: true }).first().click();
    await sheet.locator('.more-details summary').click();
  };
  await add('64');
  await sheet.getByLabel('Pays for').selectOption({ label: 'Ticket out' });
  await save(page);
  await expect(sheet).toHaveCount(0);
  // One row for one purchase: the waiting one, filled — no longer one to add.
  expect(await rows()).toEqual([{ skeleton: false, amountGBP: 64 }]);
  await expect(page.locator('.expense-row--skeleton', { hasText: 'Outbound flight' })).toHaveCount(
    0,
  );

  // Paid elsewhere while this one was open: refused, the draft kept.
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.need === 'flight:outbound')
      .modify({ need: '' });
  }, id);
  await add('70');
  await sheet.getByLabel('Pays for').selectOption({ label: 'Ticket out' });
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.expenses
      .where('tripId')
      .equals(id)
      .filter((e) => e.amountGBP === 64)
      .modify({ need: 'flight:outbound' });
  }, id);
  await save(page);
  await expect(sheet.getByText('already has a payment in Expenses')).toBeVisible();
  await expect(sheet.getByLabel('Amount (GBP)')).toHaveValue('70');
  expect(await rows()).toEqual([{ skeleton: false, amountGBP: 64 }]);
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const trip = (await db.trips.get(id))!;
    await db.trips.update(id, { homeward: { ...trip.homeward, transferRef: undefined } });
  }, id);
  await add('17');
  await sheet.getByLabel('Pays for').selectOption('transfer-uk:back');
  const result = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const { bookNeed, tripNeeds } = await import('/src/lib/needs.ts');
    const trip = (await db.trips.get(id))!;
    const legs = await db.cities.where('tripId').equals(id).toArray();
    const rows = await db.expenses.where('tripId').equals(id).toArray();
    const needs = tripNeeds(trip, legs, rows, []);
    const before = needs.find((n) => n.key === 'transfer-uk:back')!;
    const { expenseId } = await bookNeed(trip, needs.find((n) => n.key === 'transfer-uk:out')!, {
      amountGBP: 22,
      bothWays: true,
    });
    const staleWrite = await bookNeed(trip, before, { amountGBP: 17, transferAt: '23:45' }).then(
      () => '',
      (err: Error) => err.message,
    );
    return { expenseId, staleWrite };
  }, id);
  expect(result.staleWrite).toContain('shared ticket');
  await expect(sheet.locator('#pays-for option[value="transfer-uk:back"]')).toHaveCount(0);
  await save(page);
  await expect(sheet.getByRole('alert')).toContainText('That journey is on a shared ticket');
  await expect(sheet.getByLabel('Amount (GBP)')).toHaveValue('17');
  const stored = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    return {
      at: (await db.trips.get(id))?.homeward?.transferAt,
      rows: (await db.expenses.where('tripId').equals(id).toArray())
        .filter((e) => !e.skeleton && e.need?.startsWith('transfer-uk:'))
        .map(({ id, amountGBP }) => ({ id, amountGBP })),
    };
  }, id);
  expect(stored).toEqual({ at: '22:30', rows: [{ id: result.expenseId, amountGBP: 22 }] });
  await sheet.getByRole('button', { name: 'Cancel' }).click();

  // Two devices can each record a payment for one booking. Correcting either one
  // says nothing about what it pays for, so it is an ordinary edit.
  const stamps = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const { addExpense } = await import('/src/lib/expenses.ts');
    const city = (await db.cities.where('tripId').equals(id).first())!;
    await db.cities.update(city.id, { sleep: 'hotel' });
    await db.expenses.where('tripId').equals(id).delete();
    // The last is how a way out was stamped before the two directions were told apart.
    const stamps = [`hotel:${city.id}`, 'transfer-uk:out', `transfer:${city.id}`];
    for (const [i, need] of stamps.entries())
      for (const [n, amountGBP] of [100, 40].entries())
        await addExpense(id, {
          cityId: i === 1 ? null : city.id,
          destination: 'Faro',
          date: '2027-01-05',
          category: i ? 'Transportation' : 'Accommodation',
          subcategory: ['Hotel', 'Airport Transfer (UK)', 'Airport Transfer (Abroad)'][i],
          description: `Booking ${i} payment ${n}`,
          paymentMethod: 'Card',
          amountGBP,
          amountLocal: 0,
          currency: 'GBP',
          fxRate: null,
          notes: '',
          need,
        });
    return stamps;
  }, id);
  // Both of each pair: which one the booking reads as its payment is down to row ids.
  for (const i of stamps.keys())
    for (const [n, amount] of ['105', '45'].entries()) {
      await page.locator('.expense-row', { hasText: `Booking ${i} payment ${n}` }).click();
      await sheet.getByLabel('Amount (GBP)').fill(amount);
      await save(page);
      await expect(sheet).toHaveCount(0);
    }
  const corrected = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    return (await db.expenses.where('tripId').equals(id).sortBy('order')).map((e) => [
      e.need,
      e.amountGBP,
    ]);
  }, id);
  expect(corrected).toEqual(
    stamps.flatMap((need) => [
      [need, 105],
      [need, 45],
    ]),
  );
});

// ---- What a booking or an expense sheet saves, and when ----

test('documents in Book it are saved with the booking or not at all, and Expenses asks before dropping an edit', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
  await page.goto('/');
  const t = await seedWalkthrough(page);
  const docsNow = () =>
    page.evaluate(async () => {
      const { db } = await import('/src/lib/db.ts');
      const docs = await db.photos.filter((p) => p.kind === 'receipt').toArray();
      const links = await db.kv.where('key').startsWith('doc-link:').toArray();
      return {
        docs: docs.map((d) => d.name).sort(),
        links: links
          .map((l) => l.value as { docId: string; ref: string; off?: boolean })
          .filter((l) => !l.off)
          .map((l) => `${docs.find((d) => d.id === l.docId)?.name} → ${l.ref}`)
          .sort(),
      };
    });
  await page.goto(`/#/trip/${t.trip}/plan`);
  const trip = page.getByRole('region', { name: 'Tickets and documents' });
  await trip.locator('input[type="file"]').setInputFiles(screenshot);
  await expect(trip.getByRole('status')).toHaveText('1 saved with the trip.');
  const start = await docsNow();
  const sheet = page.locator('dialog.modal[open]');
  const open = () => need(page, 'Ticket Verona → Tirana').getByRole('button').first().click();

  // Linked and picked, then cancelled: as it was.
  await open();
  await sheet.getByLabel('Use one already saved').selectOption({ index: 1 });
  await sheet.locator('input[type="file"]').setInputFiles(ticketPdf);
  await expect(sheet.getByText('Saved with this booking')).toBeVisible();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toHaveCount(0);
  expect(await docsNow()).toEqual(start);

  // A save that fails part-way (storage full): the booking, its payment and
  // its documents roll back together, and the draft is still on screen.
  const paid = () =>
    page.evaluate(async (trip) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.expenses.where('tripId').equals(trip).toArray()).filter(
        (e) => !e.skeleton && e.amountGBP > 0,
      ).length;
    }, t.trip);
  const paidBefore = await paid();
  await open();
  await sheet.getByLabel('Use one already saved').selectOption({ index: 1 });
  await sheet.locator('input[type="file"]').setInputFiles(ticketPdf);
  await sheet.getByLabel('What it cost, for everyone').fill('41.50');
  await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const original = db.photos.bulkAdd.bind(db.photos);
    db.photos.bulkAdd = (() => {
      throw new Error('Synthetic quota exceeded');
    }) as typeof db.photos.bulkAdd;
    (window as any).heal = () => (db.photos.bulkAdd = original);
  });
  await save(page);
  await expect(sheet.getByRole('alert')).toContainText('Not saved: Synthetic quota exceeded');
  expect(await docsNow()).toEqual(start);
  expect(await paid()).toBe(paidBefore);
  await expect(sheet.getByText('Saved with this booking')).toBeVisible();
  await expect(sheet.getByLabel('What it cost, for everyone')).toHaveValue('41.50');
  await page.evaluate(() => (window as any).heal());
  await save(page);
  await expect(sheet).toHaveCount(0);
  expect(await paid()).toBe(paidBefore + 1);
  expect((await docsNow()).links.length).toBe(start.links.length + 2);

  // Expenses: a payment method or a hand-typed £ changed is asked about
  // before going to the booking's own editor.
  await page.goto(`/#/trip/${t.trip}/expenses`);
  await page.locator('.expense-row', { hasText: '£41.50' }).click();
  await sheet.locator('.more-details summary').click();
  const method = await page.evaluate(async (trip) => {
    const { db } = await import('/src/lib/db.ts');
    return (await db.expenses.where('tripId').equals(trip).toArray()).find((e) => e.amountGBP > 0)!
      .paymentMethod;
  }, t.trip);
  expect(method).not.toBe('Cash Payment');
  await sheet.getByRole('button', { name: 'Cash Payment', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Cash Payment', exact: true })).toHaveClass(
    /chip--on/,
  );
  const asked: string[] = [];
  page.once('dialog', (d) => {
    asked.push(d.message());
    void d.dismiss();
  });
  await sheet.getByRole('button', { name: 'Reference and journey details' }).click();
  expect(asked).toEqual(['Leave this expense without saving the changes here?']);
  // Stayed, with the change still on screen.
  await expect(sheet.getByRole('button', { name: 'Cash Payment', exact: true })).toHaveClass(
    /chip--on/,
  );
});

test('the ride home stays on screen after landing until you are home, and a long day is not a mistake', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-03-15T10:00:00Z'));
  await page.goto('/');
  const id = await page.evaluate(async () => {
    const { createTrip, addCity, updateTrip } = await import('/src/lib/trips.ts');
    const id = await createTrip('custom');
    await addCity(id, 'Verona', 'EUR', {
      arrival: '2027-03-12T10:00',
      departure: '2027-03-15T04:00',
      tz: 'Europe/Rome',
      exit: { hub: 'VRN' },
    });
    // Lands at 06:00; the coach home is the 19:00, in at 20:30.
    await updateTrip(id, {
      status: 'active',
      homeward: {
        at: '2027-03-15T06:00',
        tz: 'Europe/London',
        hub: 'STN',
        transport: 'Coach',
        transferAt: '19:00',
        transferArr: '20:30',
      },
    });
    return id;
  });
  await page.goto(`/#/trip/${id}/plan`);
  const way = page.getByRole('region', { name: 'On the way home' });
  await expect(way).toContainText('home at 20:30');
  await expect(way).not.toContainText('before you land');
  await page.goto('/');
  await expect(page.getByText('Ride home at 19:00')).toBeVisible();
  // Home: nothing left to show.
  await page.clock.setFixedTime(new Date('2027-03-15T21:00:00Z'));
  await page.goto(`/#/trip/${id}/plan`);
  await expect(page.getByRole('region', { name: 'Tickets and documents' })).toBeVisible();
  await expect(way).toHaveCount(0);
});

test('an expense chosen to pay for the flight home is refused if that flight changes before it is saved', async ({
  page,
}) => {
  await page.goto('/');
  const { trip } = await page.evaluate(async () => {
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const trip = await createTrip('custom');
    await addCity(trip, 'Verona', 'EUR', { exit: { hub: 'VRN' } });
    await addCity(trip, 'Tirana', 'ALL', { exit: { hub: 'TIA' } });
    return { trip };
  });
  const paidFor = () =>
    page.evaluate(async (trip) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.expenses.where('tripId').equals(trip).toArray())
        .filter((e) => e.amountGBP > 0)
        .map((e) => [e.need, e.needLeg]);
    }, trip);
  await page.goto(`/#/trip/${trip}/expenses`);
  const sheet = page.locator('dialog.modal[open]');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await sheet.getByRole('button', { name: 'GBP', exact: true }).click();
  await sheet.getByLabel('Amount (GBP)').fill('60');
  await sheet.getByRole('button', { name: 'Flight', exact: true }).first().click();
  await sheet.locator('.more-details summary').click();
  // Chosen while Tirana's is the flight home…
  await sheet.getByLabel('Pays for').selectOption({ label: 'Ticket home' });
  // …and Athens added after it, elsewhere, before this is saved.
  await page.evaluate(async (trip) => {
    const { addCity } = await import('/src/lib/trips.ts');
    await addCity(trip, 'Athens', 'EUR', { exit: { hub: 'ATH' } });
  }, trip);
  await save(page);
  await expect(sheet.getByRole('alert')).toContainText('That journey changed since it was chosen');
  await expect(sheet.getByLabel('Amount (GBP)')).toHaveValue('60');
  expect(await paidFor()).toEqual([]);
});

test('a payment, a waiting row and a covering choice keep the departure they were about', async ({
  page,
}) => {
  await page.goto('/');
  const t = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const trip = await createTrip('custom');
    const ver = await addCity(trip, 'Verona', 'EUR', { exit: { hub: 'VRN' } });
    const tia = await addCity(trip, 'Tirana', 'ALL', { exit: { hub: 'TIA', ref: 'REF-TIA' } });
    const ath = await addCity(trip, 'Athens', 'EUR', { exit: { hub: 'ATH' } });
    const row = {
      tripId: trip,
      cityId: null,
      date: '2027-02-01',
      destination: '',
      category: 'Transportation',
      subcategory: 'Flight',
      paymentMethod: 'Online Payment',
      amountLocal: 0,
      currency: 'GBP',
      fxRate: null,
      skeleton: false,
      order: 0,
      createdAt: 1,
    };
    // An older payment, unstamped, whose booking reference is Tirana's flight.
    await db.expenses.add({
      ...row,
      id: 'old-home',
      description: 'Inbound flight',
      amountGBP: 60,
      notes: 'Booking REF-TIA',
    });
    return { trip, ver, tia, ath };
  });
  const state = () =>
    page.evaluate(async (t) => {
      const { db } = await import('/src/lib/db.ts');
      const { tripNeeds } = await import('/src/lib/needs.ts');
      const needs = tripNeeds(
        (await db.trips.get(t.trip))!,
        await db.cities.where('tripId').equals(t.trip).toArray(),
        await db.expenses.where('tripId').equals(t.trip).toArray(),
        [],
      );
      return {
        paid: needs.filter((n) => n.state === 'paid').map((n) => n.key),
        needLeg: (await db.expenses.get('old-home'))?.needLeg,
      };
    }, t);
  // Read as Tirana's flight, and anchored there when a city is added after Athens.
  expect(await state()).toEqual({ paid: [`flight:${t.tia}`], needLeg: undefined });
  await page.evaluate(async (t) => {
    const { addCity } = await import('/src/lib/trips.ts');
    await addCity(t.trip, 'Sofia', 'BGN', { exit: { hub: 'SOF' } });
  }, t);
  expect(await state()).toEqual({ paid: [`flight:${t.tia}`], needLeg: t.tia });

  // A covering choice made in Book it, with a city added before it is saved:
  // it stays the flight it was chosen as (Sofia's), not the new one home.
  await page.goto(`/#/trip/${t.trip}/plan`);
  await need(page, 'Ticket Verona → Tirana').getByRole('button').click();
  const sheet = page.locator('dialog.modal[open]');
  await sheet.getByLabel('This journey is on').selectOption({ label: 'The ticket home' });
  const sofia = await page.evaluate(async (t) => {
    const { db } = await import('/src/lib/db.ts');
    const { addCity } = await import('/src/lib/trips.ts');
    const legs = await db.cities.where('tripId').equals(t.trip).sortBy('order');
    await addCity(t.trip, 'Varna', 'BGN', { exit: { hub: 'VAR' } });
    return legs.at(-1)!.id;
  }, t);
  await save(page);
  await expect(sheet).toHaveCount(0);
  expect(
    await page.evaluate(async (ver) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.cities.get(ver))!.exit?.ticketBy;
    }, t.ver),
  ).toBe(`flight:${sofia}`);

  // A waiting row for a ticket whose leg has gone opens as the row it is, never
  // as the ticket home it is not.
  await page.evaluate(async (t) => {
    const { db } = await import('/src/lib/db.ts');
    await db.expenses.add({
      id: 'orphan',
      tripId: t.trip,
      cityId: null,
      date: '',
      destination: '',
      category: 'Transportation',
      subcategory: 'Flight',
      description: 'Inbound flight',
      paymentMethod: '',
      amountGBP: 0,
      amountLocal: 0,
      currency: 'GBP',
      fxRate: null,
      notes: '',
      skeleton: true,
      need: 'flight:inbound',
      needLeg: 'a-leg-since-deleted',
      order: 9,
      createdAt: 9,
    });
  }, t);
  await page.goto(`/#/trip/${t.trip}/expenses`);
  await page.locator('.skeleton-row, .expense-row', { hasText: 'Inbound flight' }).first().click();
  await expect(page.getByRole('dialog', { name: 'Ticket home' })).toHaveCount(0);
  await expect(page.locator('dialog.modal[open]')).toBeVisible();
});

test('saving one change keeps what was saved elsewhere since the form opened', async ({ page }) => {
  const { id, cityId } = await seed(page);
  const exit = () =>
    page.evaluate(async (cityId) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.cities.get(cityId))!.exit;
    }, cityId);
  // Book it opened with OLD; NEW is saved elsewhere; another detail is changed here.
  await page.goto(`/#/trip/${id}/plan`);
  await sorted(page);
  await need(page, 'Ticket home').getByRole('button').click();
  const sheet = page.locator('dialog.modal[open]');
  await expect(sheet.getByLabel('Booking reference', { exact: true })).toHaveValue('FLIGHT-HOME');
  await page.evaluate(async (cityId) => {
    const { db } = await import('/src/lib/db.ts');
    const c = (await db.cities.get(cityId))!;
    await db.cities.update(cityId, { exit: { ...c.exit, ref: 'NEW-REF' } });
  }, cityId);
  await sheet.getByLabel('Link to the flight or ticket').fill('https://example.test/home');
  await save(page);
  await expect(sheet).toHaveCount(0);
  expect(await exit()).toMatchObject({ ref: 'NEW-REF', link: 'https://example.test/home' });
  // The same field changed both here and there: refused, not overwritten.
  await need(page, 'Ticket home').getByRole('button').click();
  await page.evaluate(async (cityId) => {
    const { db } = await import('/src/lib/db.ts');
    const c = (await db.cities.get(cityId))!;
    await db.cities.update(cityId, { exit: { ...c.exit, ref: 'NEWER' } });
  }, cityId);
  await sheet.getByLabel('Booking reference', { exact: true }).fill('MINE');
  await save(page);
  await expect(sheet.getByRole('alert')).toContainText('This booking changed elsewhere');
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  expect((await exit())?.ref).toBe('NEWER');

  // Checking in from a screen that loaded the trip before a reference and hub
  // were changed keeps both.
  const kept = await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    const { setCheckedIn } = await import('/src/lib/needs.ts');
    const older = (await db.trips.get(id))!;
    await db.trips.update(id, { outbound: { ...older.outbound, ref: 'OUT-NEW', hub: 'LTN' } });
    await setCheckedIn(older, 'outbound', true);
    return (await db.trips.get(id))!.outbound;
  }, id);
  expect(kept).toMatchObject({ ref: 'OUT-NEW', hub: 'LTN', checkedIn: true });

  // The departure editor writes only what it changed.
  await page.goto(`/#/trip/${id}/edit`);
  await page.getByRole('button', { name: /^The flight home/ }).click();
  const editor = page.locator('dialog.modal[open]');
  await page.evaluate(async (cityId) => {
    const { db } = await import('/src/lib/db.ts');
    const c = (await db.cities.get(cityId))!;
    await db.cities.update(cityId, { exit: { ...c.exit, checkedIn: true, ref: 'SINCE' } });
  }, cityId);
  await editor.getByLabel('Terminal').fill('2');
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(editor).toHaveCount(0);
  expect(await exit()).toMatchObject({ terminal: '2', checkedIn: true, ref: 'SINCE' });
});

test('two stays with the same name keep independent payments and a legacy transfer stays with its coach', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, addCity } = await import('/src/lib/trips.ts');
    const { bookNeed, bookingDetails, tripNeeds, needForRow } = await import('/src/lib/needs.ts');
    const { tripDepartures } = await import('/src/lib/readiness.ts');
    const tripId = await createTrip('custom');
    const first = await addCity(tripId, 'Verona', 'EUR', {
      sleep: 'hotel',
      departure: '2027-03-12T10:00',
      exit: { ref: 'COACH-X' },
    });
    const second = await addCity(tripId, 'Verona', 'EUR', { sleep: 'hotel' });
    const third = await addCity(tripId, 'Tirana', 'ALL');
    const trip = (await db.trips.get(tripId))!;
    const rows = () => db.expenses.where('tripId').equals(tripId).toArray();
    const cities = () => db.cities.where('tripId').equals(tripId).sortBy('order');
    const needs = async () => tripNeeds(trip, await cities(), await rows(), []);
    const hotel = (id: string) => 'hotel:' + id;
    const initial = await bookNeed(trip, (await needs()).find((n) => n.key === hotel(first))!, {
      amountGBP: 120,
    });
    await db.expenses.update(initial.expenseId!, { need: undefined });
    const older = (await rows()).find((e) => e.id === initial.expenseId)!;
    const reported = needForRow(await needs(), older)?.key;
    await bookNeed(trip, (await needs()).find((n) => n.key === hotel(second))!, { amountGBP: 80 });
    await db.expenses.add({
      ...older,
      id: 'old-coach',
      need: 'transfer:' + first,
      notes: 'Booking COACH-X · other note',
      amountGBP: 0,
    });
    // Another itinerary order puts that coach first, middle, then last.
    const facts = [];
    for (const order of [
      [first, third, second],
      [second, first, third],
      [third, second, first],
    ]) {
      const legs = (await cities())
        .map((c) => ({ ...c, order: order.indexOf(c.id) }))
        .sort((a, b) => a.order - b.order);
      const p = await rows();
      const n = tripNeeds(trip, legs, p, []);
      const ticket = n.find((v) => v.kind === 'flight' && v.departureKey === first);
      const transfer = n.find((v) => v.key === 'transfer-out:' + first)!;
      if (ticket)
        facts.push([
          ticket.state,
          bookingDetails(trip, ticket, legs, [], p).ref ?? null,
          bookingDetails(trip, transfer, legs, [], p).ref,
          tripDepartures(trip, legs, p).find((d) => d.key === first)?.plan.transferRef,
        ]);
    }
    return {
      reported,
      first,
      second,
      payments: (await rows())
        .filter((e) => e.amountGBP > 0)
        .map((e) => [e.cityId, e.amountGBP])
        .sort(),
      facts,
    };
  });
  expect(result.reported).toBe('hotel:' + result.first);
  expect(result.payments).toEqual(
    [
      [result.first, 120],
      [result.second, 80],
    ].sort(),
  );
  expect(result.facts).toEqual(Array(3).fill(['open', null, 'COACH-X', 'COACH-X']));
});

test('notes-only departure edits preserve absence and a concurrent service mode on either London journey', async ({
  page,
}) => {
  const { id } = await seed(page);
  await page.evaluate(async (id) => {
    const { db } = await import('/src/lib/db.ts');
    await db.trips.update(id, { outbound: { at: '2027-03-12T10:00' }, homeward: { hub: 'STN' } });
  }, id);
  await page.goto('/#/trip/' + id + '/edit');
  for (const [key, button] of [
    ['outbound', /^Flight out/],
    ['homeward', /^Getting home from/],
  ] as const) {
    await page.getByRole('button', { name: button }).click();
    const dialog = page.getByRole('dialog');
    if (key === 'outbound')
      await page.evaluate(async (id) => {
        const { db } = await import('/src/lib/db.ts');
        await db.trips.update(id, { 'outbound.mode': 'train' });
      }, id);
    await dialog.getByLabel('Notes', { exact: true }).fill('Keep this note');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const saved = await page.evaluate(
      async ({ id, key }) => {
        const { db } = await import('/src/lib/db.ts');
        return (await db.trips.get(id))![key];
      },
      { id, key },
    );
    expect(saved?.notes).toBe('Keep this note');
    expect(saved?.mode).toBe(key === 'outbound' ? 'train' : undefined);
  }
});

test('clearing the last outbound date removes the derived span and contradictory times cannot fill or sync over an existing leg', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { createTrip, addCity, updateTrip, saveDeparture } = await import('/src/lib/trips.ts');
    const { db } = await import('/src/lib/db.ts');
    const { buildDataBackup, importBackup, toRecords } = await import('/src/lib/export.ts');
    const { mergeRecords } = await import('/src/lib/sync.ts');
    const trip = await createTrip('custom');
    const at = '2027-03-12T09:00';
    await updateTrip(trip, { outbound: { at } });
    const before = (await db.trips.get(trip))!;
    await saveDeparture(
      trip,
      'outbound',
      { plan: before.outbound!, wall: at },
      { plan: {}, wall: '' },
    );
    const after = (await db.trips.get(trip))!;
    const city = await addCity(trip, 'Verona', 'EUR');
    const base = await buildDataBackup();
    const invalid = {
      ...base,
      cities: base.cities.map((c) => ({
        ...c,
        arrival: '2027-03-12T13:00',
        departure: '2027-03-12T10:00',
      })),
    };
    const fill = await importBackup(invalid, new Map(), { fillEmpty: true });
    const saved = (await db.cities.get(city))!;
    const reasons = [
      [base, invalid],
      [invalid, base],
    ].map(([a, b]) => {
      try {
        mergeRecords(toRecords(base), toRecords(a), toRecords(b), true);
        return 'accepted';
      } catch (err) {
        return (err as Error).message;
      }
    });
    return {
      before: [before.startDate, before.endDate],
      after: [after.startDate, after.endDate],
      filled: fill.filled,
      arr: saved.arrival,
      dep: saved.departure,
      reasons,
    };
  });
  expect(result).toMatchObject({
    before: ['2027-03-12', ''],
    after: ['', ''],
    filled: 0,
    arr: undefined,
    dep: undefined,
  });
  for (const reason of result.reasons) expect(reason).toContain('before arrival');
});

test('add-only restore preserves recorded endpoints and a cleared return leaves duration unknown', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { createTrip, updateTrip } = await import('/src/lib/trips.ts');
    const { db } = await import('/src/lib/db.ts');
    const { buildDataBackup, importBackup } = await import('/src/lib/export.ts');
    const { tripStartIso, tripEndIso, tripDays } = await import('/src/lib/trip-shape.ts');
    const id = await createTrip('custom');
    await updateTrip(id, { startDate: '2027-03-12', homeward: { day: '2027-03-18' } });
    await db.trips.update(id, { endDate: '2027-03-17' });
    const backup = await buildDataBackup();
    const preview = await importBackup(backup, new Map(), { dryRun: true });
    const saved = await importBackup(backup);
    const unchanged = (await db.trips.get(id))!.endDate;
    await db.trips.update(id, { endDate: '2027-03-18' }); // This endpoint is derived.
    await updateTrip(id, { homeward: {} });
    const afterClear = (await db.trips.get(id))!;
    return {
      filled: [preview.filled, saved.filled],
      unchanged,
      dates: [afterClear.endDate, tripStartIso(afterClear, []), tripEndIso(afterClear, [])],
      days: tripDays(afterClear, []),
    };
  });
  expect(result).toEqual({
    filled: [0, 0],
    unchanged: '2027-03-17',
    dates: ['', '2027-03-12', ''],
    days: 0,
  });
});

test('legacy trip dates follow deliberate edits and restored dates agree across screens and exports', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { createTrip, updateTrip, addCity, updateCity, saveDeparture } =
      await import('/src/lib/trips.ts');
    const { importBackup, buildDataBackup, buildTripPack, buildMemoryPrompt } =
      await import('/src/lib/export.ts');
    const { addExpense } = await import('/src/lib/expenses.ts');
    const legacy = async (nameManual: string) => {
      const id = await createTrip('custom');
      await updateTrip(id, { nameManual, startDate: '2027-03-10', endDate: '2027-03-15' });
      return id;
    };
    const bounds = async (id: string) => {
      const t = (await db.trips.get(id))!;
      return [t.startDate, t.endDate];
    };

    const fromLeg = await legacy('Edited leg');
    const leg = await addCity(fromLeg, 'Verona', 'EUR', {
      arrival: '2027-03-12',
      departure: '2027-03-18',
    });
    const fromLondon = await legacy('Edited London flights');
    const blank = { wall: '', plan: {} };
    await saveDeparture(fromLondon, 'outbound', blank, { wall: '', plan: { day: '2027-03-12' } });
    const onlyOutbound = await bounds(fromLondon);
    await saveDeparture(fromLondon, 'homeward', blank, { wall: '', plan: { day: '2027-03-18' } });

    const restored = await legacy('Restored itinerary');
    await updateTrip(restored, { journalText: 'Synthetic history' });
    const backup = await buildDataBackup();
    backup.cities.push({
      ...(await db.cities.get(leg))!,
      id: 'restored-date-leg',
      tripId: restored,
    });
    const restoredLegs = (await importBackup(backup)).cities;
    await updateCity('restored-date-leg', { name: 'Verona, Italy' });
    const trip = (await db.trips.get(restored))!;
    const cities = await db.cities.where('tripId').equals(restored).toArray();
    const packed = buildTripPack({ trip, cities, stops: [], expenses: [], photos: [] });
    const prompt = buildMemoryPrompt(trip, cities, [], []);

    const earlier = await createTrip('custom');
    await updateTrip(earlier, {
      nameManual: 'Earlier itinerary',
      startDate: '2027-03-11',
      endDate: '2027-03-11',
    });
    for (const [id, description] of [
      [restored, 'Restored meal'],
      [earlier, 'Earlier meal'],
    ])
      await addExpense(id, {
        cityId: null,
        description,
        destination: '',
        date: '2027-03-11',
        category: 'Food',
        subcategory: 'Lunch',
        paymentMethod: 'Card',
        amountGBP: 5,
        amountLocal: 5,
        currency: 'GBP',
        fxRate: null,
        notes: '',
      });
    return {
      restored,
      restoredLegs,
      recorded: await bounds(restored),
      legDates: await bounds(fromLeg),
      onlyOutbound,
      londonDates: await bounds(fromLondon),
      packDate: packed.match(/^\*\*Dates:\*\* (.+)$/m)?.[1].trim(),
      promptDate: prompt.match(/^Dates: (.+)$/m)?.[1],
    };
  });
  expect(result).toMatchObject({
    restoredLegs: 1,
    recorded: ['2027-03-10', '2027-03-15'],
    legDates: ['2027-03-12', '2027-03-18'],
    onlyOutbound: ['2027-03-12', '2027-03-15'],
    londonDates: ['2027-03-12', '2027-03-18'],
    packDate: '12 Mar – 18 Mar',
    promptDate: '12 Mar – 18 Mar',
  });

  await page.goto(`/#/trip/${result.restored}/plan`);
  await expect(page.getByRole('region', { name: 'What you know so far' })).toContainText(
    '12–18 Mar',
  );
  await page.getByRole('tab', { name: 'Journal' }).click();
  await expect(page.locator('.journal-stats')).toContainText('12 Mar – 18 Mar');
  await page.goto('/#/insights');
  const rows = page.locator('a.bar-row--link[href$="/expenses"]');
  await expect(rows).toHaveText([
    /Restored itinerary\s*12 Mar – 18 Mar/,
    /Earlier itinerary\s*11 Mar/,
  ]);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download all expenses (CSV, sheet format)' }).click(),
  ]);
  const csv = readFileSync(await download.path(), 'utf8');
  expect(csv.trim().split('\n')[1]).toContain('Earlier meal');
  expect(csv.trim().split('\n')[3]).toContain('Restored meal');
});
