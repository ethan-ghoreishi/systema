import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures';
import { device, FakeNas, sync } from './nas-fake';

/**
 * The whole lifecycle, in the browser: a finder search arrives, the options are
 * compared with the traveller's own costs, one is chosen, it becomes an
 * ordinary trip, and booking the coach settles the requirement and the expense
 * at once.
 */

// Real Cheap-Trip Finder output.
const HEAD =
  'City,Country,Out date,Back date,Trip,£/usable h,True £pp,Fare £pp,Status,Usable h,Ground,Cities,Overnight,Paid nights,Out,Out flights,Out £pp,Back,Back flights,Back £pp,Out link,Back link,Checked,Notes';
const ROWS = [
  'Faro,Portugal,2027-02-12,2027-02-13,Fri→Sat · 1 night,4.99,96.0,34.5,OK,19.2,31h15,FAO 19h,Hotel ×1,1,LTN→FAO 09:25→12:15,Ryanair 5767,19.0,FAO→LTN 19:30→22:20,easyJet 2412,15.5,https://example.test/o,https://example.test/b,2027-01-20 00:46,',
  'Faro,Portugal,2027-02-19,2027-02-20,Fri→Sat · 1 night,6.10,120.0,52.0,OK,19.7,31h15,FAO 19h,Hotel ×1,1,STN→FAO 06:00→08:50,Ryanair 5769,26.0,FAO→STN 19:30→22:20,Ryanair 5770,26.0,https://example.test/o2,https://example.test/b2,2027-01-20 00:46,',
  'Nantes,France,2027-02-12,2027-02-13,Sat→Sun · 1 night,5.23,108.0,33.0,OK,20.7,32h40,NTE 21h,Hotel ×1,1,STN→NTE 06:00→08:25,Ryanair 2232,18.0,NTE→STN 17:05→17:30,Ryanair 2231,15.0,https://example.test/o3,https://example.test/b3,2027-01-20 00:46,',
].join('\n');

async function seedHistory(page: import('@playwright/test').Page) {
  // One past trip, so the ledger has something to say about Luton and hotels.
  await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await db.open();
    await db.trips.put({
      id: 'past',
      name: '',
      type: 'weekend',
      startDate: '2026-01-14',
      endDate: '2026-01-16',
      partySize: 2,
      returnFlightAt: '2026-01-16T18:00',
      accommodation: true,
      status: 'done',
      planText: '',
      order: 0,
      createdAt: 1,
      updatedAt: 1,
    });
    await db.cities.put({
      id: 'past-city',
      tripId: 'past',
      name: 'Cairo',
      currency: 'EGP',
      order: 0,
      sleep: 'hotel',
      arrival: '2026-01-14T15:00',
      departure: '2026-01-16T18:00',
    });
    await db.expenses.bulkPut([
      {
        id: 'past-uk',
        tripId: 'past',
        cityId: null,
        date: '2026-01-14',
        destination: 'Cairo',
        category: 'Transportation',
        subcategory: 'Airport Transfer (UK)',
        description: 'London to Luton Airport Bus Tickets (Return)',
        paymentMethod: 'Card Payment',
        amountGBP: 40,
        amountLocal: 0,
        notes: '',
        currency: 'GBP',
        fxRate: null,
        skeleton: false,
        order: 0,
        createdAt: 1,
      },
      {
        id: 'past-hotel',
        tripId: 'past',
        cityId: 'past-city',
        date: '2026-01-14',
        destination: 'Cairo',
        category: 'Accommodation',
        subcategory: 'Hotel',
        description: 'Hotel',
        paymentMethod: 'Online Payment',
        amountGBP: 43.2,
        amountLocal: 0,
        notes: '',
        currency: 'GBP',
        fxRate: null,
        skeleton: false,
        order: 1,
        createdAt: 1,
      },
    ]);
  });
}

test('a finder search becomes a compared shortlist, a trip, and a booked coach', async ({
  page,
}) => {
  await page.goto('/');
  await seedHistory(page);
  await page.reload();

  // --- The hand-off: paste the table, choose what is worth comparing ---
  await page.getByRole('button', { name: 'Add a finder search' }).click();
  await page.locator('summary', { hasText: 'Or paste the table' }).click();
  await page.getByLabel('Finder table').fill(`${HEAD}\n${ROWS}`);
  await page.getByRole('button', { name: 'Read the table' }).click();
  await expect(page.getByText('3 trips found')).toBeVisible();

  // Three rows, two destinations, all pre-ticked because the search is small.
  await page.locator('.finder-row', { hasText: 'Nantes' }).locator('input').uncheck();
  await page.getByRole('button', { name: /^Add 2$/ }).click();
  await expect(page.getByText(/Added 2 options across 1 destination/)).toBeVisible();

  // --- Home now has the destination under consideration ---
  const card = page.locator('.trip-card', { hasText: 'Faro' });
  await expect(card).toBeVisible();
  await expect(card).toContainText('2 options');
  await card.click();

  // --- The comparison: re-priced against this traveller's own costs ---
  const first = page.locator('.opt').first();
  await expect(first).toContainText('Fri 12 – Sat 13 Feb');
  // The finder assumed £9 each way at Luton and £60 a night; the ledger says
  // £10 and £43.20, so the honest figure is higher than £96.
  await expect(first.locator('.opt-total')).toContainText('£');
  await first.getByRole('group').or(first.locator('details')).first().click();
  await expect(first).toContainText('LTN transfer out');
  await expect(first).toContainText('past journey');
  await expect(first).toContainText('hotel night');

  // A second option, and a sentence saying how it differs.
  await expect(page.locator('.opt')).toHaveCount(2);
  await expect(page.locator('.opt').nth(1).locator('.opt-diff')).toContainText(/more|less/);

  // Leaving home is a real clock time, not a £25 penalty.
  await expect(page.locator('.opt').nth(1)).toContainText('03:30');

  // --- Choosing makes an ordinary trip ---
  await first.getByRole('button', { name: 'Choose this' }).click();
  await expect(page.getByText(/Trip created/)).toBeVisible();
  await expect(page.locator('.opp-chosen')).toContainText('Faro');
  await page.locator('.opp-chosen').click();

  // --- The trip holds what the row said ---
  const trip = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const t = (await db.trips.toArray()).find((x) => x.opportunityId);
    const legs = await db.cities.where('tripId').equals(t.id).toArray();
    return {
      outbound: t.outbound,
      leg: {
        name: legs[0].name,
        arrival: legs[0].arrival,
        departure: legs[0].departure,
        sleep: legs[0].sleep,
        exit: legs[0].exit,
      },
      linked: !!t.optionId,
    };
  });
  expect(trip.outbound).toMatchObject({
    at: '2027-02-12T09:25',
    hub: 'LTN',
    number: 'Ryanair 5767',
  });
  expect(trip.leg).toMatchObject({
    name: 'Faro',
    arrival: '2027-02-12T12:15',
    departure: '2027-02-13T19:30',
    sleep: 'hotel',
  });
  expect(trip.leg.exit).toMatchObject({ hub: 'FAO', number: 'easyJet 2412' });
  expect(trip.linked).toBe(true);

  // --- Before you go: derived, not a checklist ---
  const before = page.locator('.before');
  await expect(before).toContainText('to sort out');
  await expect(before.locator('.need-label', { hasText: 'Ticket out' })).toBeVisible();
  await expect(before.locator('.need-label', { hasText: 'Getting to LTN' })).toBeVisible();
  await expect(
    before.locator('.need-label', { hasText: 'Somewhere to stay in Faro' }),
  ).toBeVisible();

  // --- Booking the coach once: the requirement and the expense together ---
  await before.locator('.need', { hasText: 'Getting to LTN' }).getByRole('button').click();
  await page.getByLabel('What it cost, for everyone').fill('22');
  await page.getByLabel('How you get there').fill('National Express');
  await page.getByLabel('Or how long it takes (minutes)').fill('75');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/£22.00 is in Expenses/)).toBeVisible();

  // It leaves the outstanding list for the settled one, and the 75 minutes
  // reach the countdown: leave-by stops being a guess.
  await expect(before.locator('.before > .need', { hasText: 'Getting to LTN' })).toHaveCount(0);
  await expect(before.locator('.before-done')).toContainText('1 already sorted');
  await expect(page.locator('.depart')).toContainText('Leave for LTN by Fri 12 Feb, 06:25');
  const booked = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const t = (await db.trips.toArray()).find((x) => x.opportunityId);
    const rows = (await db.expenses.where('tripId').equals(t.id).toArray()).filter(
      (e) => e.need === 'transfer-uk:out',
    );
    return {
      count: rows.length,
      amount: rows[0]?.amountGBP,
      skeleton: rows[0]?.skeleton,
      shared: rows[0]?.shared,
      transport: t.outbound.transport,
      journeyMin: t.outbound.journeyMin,
    };
  });
  expect(booked).toEqual({
    count: 1,
    amount: 22,
    skeleton: false,
    shared: true,
    transport: 'National Express',
    journeyMin: 75,
  });

  // Booking the hotel fills the placeholder the preset seeded rather than
  // sitting beside it: one Accommodation row, and no skeleton left over.
  await before
    .locator('.need', { hasText: 'Somewhere to stay in Faro' })
    .getByRole('button')
    .click();
  await page.getByLabel('What it cost, for everyone').fill('58');
  await page.getByLabel('Where you are staying').fill('Hotel Faro Boutique');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/£58.00 is in Expenses/)).toBeVisible();
  const hotel = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const t = (await db.trips.toArray()).find((x) => x.opportunityId);
    const rows = (await db.expenses.where('tripId').equals(t.id).toArray()).filter(
      (e) => e.category === 'Accommodation',
    );
    const leg = (await db.cities.where('tripId').equals(t.id).toArray())[0];
    return {
      rows: rows.length,
      skeletons: rows.filter((e) => e.skeleton).length,
      amount: rows[0]?.amountGBP,
      base: leg.base?.name,
    };
  });
  expect(hotel).toEqual({ rows: 1, skeletons: 0, amount: 58, base: 'Hotel Faro Boutique' });

  // A return bus into town is one purchase. The two journeys keep their own
  // lines — they happen at different hours — but buying it settles both.
  await before
    .locator('.need', { hasText: 'Getting into Faro from FAO' })
    .getByRole('button')
    .click();
  await page.getByLabel('What it cost, for everyone').fill('9');
  await page.getByLabel('How you get there').fill('Próximo bus 16');
  await page.getByLabel('Or how long it takes (minutes)').fill('20');
  await page.getByText('The same ticket covers the way back').click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(before.locator('.before > .need', { hasText: 'Getting into Faro' })).toHaveCount(0);
  await expect(before.locator('.before > .need', { hasText: 'Getting from Faro' })).toHaveCount(0);

  // And it shows up in Expenses as a real row, never to be typed again.
  await page.getByRole('link', { name: 'Expenses' }).click();
  await expect(
    page.locator('.expense-row', { hasText: 'Airport transfer (UK) — outbound' }),
  ).toContainText('22');
});

test('an option whose dates have gone stops asking, and the research is kept', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await db.open();
    await db.opportunities.put({
      id: 'old-idea',
      city: 'Gdansk',
      country: 'Poland',
      research: 'Bus 210 from the airport, about 35 minutes.',
      options: [
        {
          id: 'gone',
          outDate: '2026-03-01',
          backDate: '2026-03-02',
          outRoute: ['STN', 'GDN'],
          backRoute: ['GDN', 'STN'],
          finderPP: 99,
        },
      ],
      createdAt: 1,
    });
  });
  await page.reload();

  // Fares that have been overtaken are research to come back to, not a
  // shortlist to read past: they fold away behind one line.
  await page.locator('summary', { hasText: /dates have gone/ }).click();
  const card = page.locator('.trip-card', { hasText: 'Gdansk' });
  await expect(card).toContainText('dates passed');
  await card.click();
  await expect(page.getByText('Nothing still ahead')).toBeVisible();
  await expect(page.getByText('Bus 210 from the airport')).toBeVisible();
  // Kept, not dropped: what that trip would have cost is the best guide to
  // what the next one will cost.
  await page.locator('summary', { hasText: /dates have gone/ }).click();
  await expect(page.locator('.opt')).toContainText('STN → GDN');
});

// The search writes a price map beside its results, with the same first four
// columns. Reading that as trips made destinations with no flights and no
// fares — nothing you could act on.
test('the search’s price map is refused, by name', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add a finder search' }).click();
  await page.locator('summary', { hasText: 'Or paste the table' }).click();
  await page
    .getByLabel('Finder table')
    .fill(
      'City,Country,Out date,Back date,Trip,From £pp,Trip £pp,Fits,Details\n' +
        'Tirane,Albania,2027-03-05,2027-03-06,Fri→Sat · 1 night,41.0,41.0,True,found',
    );
  await page.getByRole('button', { name: 'Read the table' }).click();
  await expect(page.getByRole('alert')).toContainText('price map');
  await expect(page.locator('.finder-row')).toHaveCount(0);
});

test('a Finder preview preserves literal quotes and refuses an unmarked clipboard line', async ({
  page,
}) => {
  await page.goto('/');
  const [header, row] = readFileSync(FIXTURE, 'utf8').split('\n');
  const copy = `\t${header.replaceAll(',', '\t')}\n1\t${row.replaceAll(',', '\t')}"Check"`;
  await page.getByRole('button', { name: 'Add a finder search' }).click();
  const sheet = page.locator('dialog[open]');
  await sheet.getByText('Or paste the table').click();
  const table = sheet.getByLabel('Finder table');
  const read = sheet.getByRole('button', { name: 'Read the table' });
  await table.fill(`${copy}\nTruncated city`);
  await read.click();
  await expect(sheet.getByRole('alert')).toContainText(/Line 3.*no row number.*Tab view/);
  await expect(sheet.locator('.finder-row')).toHaveCount(0);
  await table.fill(copy);
  await read.click();
  await expect(sheet.locator('.finder-row')).toContainText('Testhaven');
  await expect(sheet.locator('.finder-row')).toContainText('"Check"');
  await sheet.getByRole('button', { name: 'Add 1' }).click();
  await expect(page.getByText('Added 1 option across 1 destination')).toBeVisible();
});

// Manual Google Flights research is the way in, not a lesser path: a
// destination and a way of getting there, typed, compared and chosen.
test('a destination and an option written by hand go all the way to a trip', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add a destination' }).click();
  await page.getByLabel('Where').fill('Valencia');
  await page.getByLabel('Country').fill('Spain');
  await page.getByRole('button', { name: 'Add' }).click();

  await expect(page.getByRole('heading', { name: 'Valencia' })).toBeVisible();
  await page.getByRole('button', { name: 'Add an option' }).click();
  const form = page.locator('dialog[open] .modal-body');
  await form.getByLabel('Out on').fill('2027-04-16');
  await form.getByLabel('Back on').fill('2027-04-18');
  const fill = async (label: string | RegExp, i: number, value: string) =>
    form
      .getByLabel(label, typeof label === 'string' ? { exact: true } : undefined)
      .nth(i)
      .fill(value);
  for (const [i, leg] of [
    { from: 'stn', to: 'vlc', dep: '07:10', arr: '10:45', no: 'Ryanair 3012', fare: '28' },
    { from: 'vlc', to: 'stn', dep: '19:20', arr: '21:05', no: 'Ryanair 3013', fare: '34' },
  ].entries()) {
    await fill('From', i, leg.from);
    await fill('To', i, leg.to);
    // Each clock names the airport it belongs to: 'Departs · STN time'.
    await fill(/^Departs · /, i, leg.dep);
    await fill(/^Arrives · /, i, leg.arr);
    await form.locator('summary', { hasText: 'More about this flight' }).nth(i).click();
    await fill('Flight number', i, leg.no);
    await fill('Fare, each', i, leg.fare);
  }
  await form.getByLabel('Where you sleep').selectOption('hotel');
  await form.getByLabel('Nights to pay for').fill('2');
  await page.getByRole('button', { name: 'Save' }).click();

  // Added up from its own parts — fares plus transfers and nights — and said
  // to be, rather than sinking to the bottom of the list with no figure.
  const card = page.locator('.opt').first();
  await expect(card).toContainText('STN → VLC');
  await expect(card.locator('.opt-total')).not.toContainText('—');
  await card.locator('summary').first().click();
  await expect(card).toContainText('Added up from what you typed');

  await card.getByRole('button', { name: 'Choose this' }).click();
  await expect(page.getByText(/Trip created/)).toBeVisible();
  const trip = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const t = (await db.trips.toArray()).find((x) => x.opportunityId);
    const legs = await db.cities.where('tripId').equals(t.id).toArray();
    return { at: t.outbound?.at, hub: t.outbound?.hub, leg: legs[0]?.name, sleep: legs[0]?.sleep };
  });
  expect(trip).toMatchObject({
    at: '2027-04-16T07:10',
    hub: 'STN',
    leg: 'Valencia',
    sleep: 'hotel',
  });

  // And the research is still a tap away from the trip it became.
  await page.locator('.opp-chosen').click();
  await expect(page.getByText(/What you know about Valencia/)).toBeVisible();
});

// The obvious thing to do is pick everything the search saved — results, price
// map and settings — so the results have to be found among them, and the
// settings have to be read rather than silently defaulted.
test('picking everything the search saved finds the results and its settings', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add a finder search' }).click();
  await page.locator('input[type=file]').setInputFiles([
    {
      name: 'trips_custom_20270212_price_map.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'City,Country,Out date,Back date,Trip,From £pp,Trip £pp,Fits,Details\n' +
          'Faro,Portugal,2027-02-12,2027-02-13,Fri→Sat · 1 night,34.5,34.5,True,found\n',
      ),
    },
    {
      name: 'trips_custom_20270212.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(`${HEAD}\n${ROWS}\n`),
    },
    {
      name: 'trips_custom_20270212.config.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"travellers":3,"dest_transfer_pp":14,"hotel_per_night":72}'),
    },
  ]);

  await expect(page.getByText('3 trips found')).toBeVisible();
  await expect(page.getByText(/Priced for 3 travellers/)).toContainText('£14 a transfer');
  await expect(page.getByRole('alert')).toHaveCount(0);

  // And what the run priced for travels with each option, so a re-priced
  // figure is measured against that run and not against a copied constant.
  await page.locator('.finder-row', { hasText: 'Nantes' }).locator('input').uncheck();
  await page.getByRole('button', { name: /^Add 2$/ }).click();
  await expect(page.getByText(/Added 2 options across 1 destination/)).toBeVisible();
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const opp = await db.opportunities.toCollection().first();
      return opp?.options[0]?.finderAssumptions;
    }),
  ).toEqual({
    travellers: 3,
    destTransferPP: 14,
    hotelPerNight: 72,
    bagStoragePerDay: undefined,
    esimPerTrip: undefined,
    earlyDepPenalty: undefined,
  });
});

// The half of a trip no booking covers. The rules are unit-tested; what the
// browser has to prove is that a tick survives, since it lives on the trip and
// so travels with it through backup and sync.
test('getting ready appears close to the day, and a tick sticks', async ({ page }) => {
  await page.goto('/');
  const tripId = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await db.open();
    const at = new Date(Date.now() + 36 * 3_600_000).toISOString().slice(0, 16);
    await db.trips.put({
      id: 'soon',
      name: '',
      type: 'weekend',
      startDate: at.slice(0, 10),
      endDate: at.slice(0, 10),
      partySize: 2,
      returnFlightAt: '',
      accommodation: true,
      status: 'planning',
      planText: '',
      outbound: { at: `${at.slice(0, 10)}T05:40`, tz: 'Europe/London', hub: 'STN' },
      order: 0,
      createdAt: 1,
      updatedAt: 1,
    });
    await db.cities.put({
      id: 'soon-city',
      tripId: 'soon',
      name: 'Faro',
      currency: 'EUR',
      order: 0,
      sleep: 'hotel',
      arrival: `${at.slice(0, 10)}T09:25`,
      tz: 'Europe/Lisbon',
    });
    return 'soon';
  });

  await page.goto(`/#/trip/${tripId}/plan`);
  const prep = page.locator('.card', { hasText: 'Getting ready' });
  await expect(prep).toBeVisible();
  // The reason is this trip's own: a 05:40 flight means leaving in the dark.
  await expect(prep).toContainText('nothing is open on the way');
  // 'Buy the food' also appears in what the next step waits for, so this is
  // the line itself, not the one that names it.
  await prep.getByRole('checkbox', { name: /^Buy the food/ }).check();
  // The card reads the trip back through its own live query, so this is the
  // write landing — reloading before it has is a race, not a test.
  await expect(prep.locator('.need--done', { hasText: 'nuts, coffee' })).toBeVisible();
  await page.reload();
  await expect(prep.locator('.need--done', { hasText: 'nuts, coffee' })).toBeVisible();
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.trips.get('soon'))?.prep?.done;
    }),
  ).toEqual(['food:buy']);
});

// Before you go is one card: the derived lines, then the traveller's own list.
// Nothing on the own list is a booking, and every write reads the stored trip.
test('a personal line in Before you go can be edited and never settles a booking', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const page = await device(makeContext, nas);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await db.open();
    const day = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
    await db.trips.put({
      id: 'far',
      name: '',
      type: 'weekend',
      startDate: day,
      endDate: day,
      partySize: 2,
      returnFlightAt: '',
      accommodation: true,
      status: 'planning',
      planText: '',
      outbound: { at: `${day}T05:40`, tz: 'Europe/London', hub: 'STN' },
      order: 0,
      createdAt: 1,
      updatedAt: 1,
    });
    await db.cities.put({
      id: 'far-city',
      tripId: 'far',
      name: 'Faro',
      currency: 'EUR',
      order: 0,
      sleep: 'hotel',
      arrival: `${day}T09:25`,
      tz: 'Europe/Lisbon',
    });
  });
  const records = () =>
    page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const { prep, ...trip } = (await db.trips.get('far'))!;
      return {
        trip: { ...trip, updatedAt: 0 },
        prep,
        cities: await db.cities.toArray(),
        expenses: await db.expenses.toArray(),
        stops: await db.stops.toArray(),
        quotes: (await db.opportunities.toArray()).length,
      };
    });
  const start = await records();

  await page.goto('/#/trip/far/plan');
  const before = page.getByRole('region', { name: 'Before you go' });
  const count = before.locator('.before-count');
  const derived = before.locator(':scope > .need, :scope > .before-done .need');
  await expect(count).toHaveText(/^\d+ to sort out$/);
  const outstanding = await count.textContent();
  const lines = await derived.allTextContents();
  const unchanged = async () => {
    await expect(count).toHaveText(outstanding!);
    expect(await derived.allTextContents()).toEqual(lines);
    const now = await records();
    expect({ ...now, prep: undefined }).toEqual({ ...start, prep: undefined });
    return now.prep;
  };

  // Twenty days out the list is folded, and Add is still offered.
  await expect(before.getByText('Getting ready')).toBeVisible();
  await expect(before.getByRole('checkbox').first()).toBeHidden();
  await before.getByRole('button', { name: 'Add your own' }).click();
  await before.getByLabel('Something else to do').fill('Book the ticket out');
  await before.getByRole('button', { name: 'Add', exact: true }).click();
  const own = (name: string) => before.getByRole('checkbox', { name: new RegExp(`^${name}`) });
  await own('Book the ticket out').check();
  await expect(before.locator('.need--done', { hasText: 'Book the ticket out' })).toBeVisible();
  await unchanged();

  await before.getByRole('button', { name: 'Reword Book the ticket out' }).click();
  await before.getByLabel('Reword this line').fill('Print the boarding pass');
  await before.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(own('Print the boarding pass')).toBeChecked();
  await before.getByRole('button', { name: 'Add your own' }).click();
  await before.getByLabel('Something else to do').fill('Water the plants');
  await before.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(own('Water the plants')).not.toBeChecked();
  const kept = await unchanged();

  // Rewording onto a line already there is refused, and nothing moves.
  await before.getByRole('button', { name: 'Reword Print the boarding pass' }).click();
  await before.getByLabel('Reword this line').fill('water the plants');
  await before.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(before.getByRole('alert')).toHaveText(
    'Not saved: “Water the plants” is already on the list.',
  );
  await expect(before.getByLabel('Reword this line')).toHaveValue('water the plants');
  expect(await unchanged()).toEqual(kept);
  await before.getByRole('button', { name: 'Cancel', exact: true }).click();
  await before.getByRole('button', { name: 'Delete Water the plants' }).click();
  await expect(own('Water the plants')).toHaveCount(0);
  const prep = await unchanged();
  // Trip.prep keeps its shape: four lists, the own lines plain strings.
  expect(Object.keys(prep!).sort()).toEqual(['done', 'extra', 'groups', 'skipped']);
  expect(prep).toEqual({
    done: ['own:Print the boarding pass'],
    extra: ['Print the boarding pass'],
    skipped: [],
    groups: { 'Print the boarding pass': 'other' },
  });

  // Two ticks written from the same stale copy of the trip both stay.
  const done = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const { setPrepDone } = await import(/* @vite-ignore */ '/src/lib/prep.ts');
    const stale = (await db.trips.get('far'))!;
    await setPrepDone(stale, 'food:buy', true);
    await setPrepDone(stale, 'devices:charge', true);
    return (await db.trips.get('far'))!.prep!.done;
  });
  expect(done).toEqual(['own:Print the boarding pass', 'food:buy', 'devices:charge']);

  // The row gone before this screen has heard — a sync landing between the
  // live query and a tap: the save says so, writes nothing, and the typed line
  // stays to be saved once the trip is back.
  const trip = (await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    return db.trips.get('far');
  }))!;
  await before.getByRole('button', { name: 'Add your own' }).click();
  await before.getByLabel('Something else to do').fill('Pick up the parcel');
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('systema');
        open.onsuccess = () => {
          const tx = open.result.transaction('trips', 'readwrite');
          tx.objectStore('trips').delete('far');
          tx.oncomplete = () => (open.result.close(), resolve());
          tx.onerror = () => reject(tx.error);
        };
        open.onerror = () => reject(open.error);
      }),
  );
  await before.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(before.getByRole('alert')).toContainText('This trip has been deleted');
  await expect(before.getByLabel('Something else to do')).toHaveValue('Pick up the parcel');
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return db.trips.get('far');
    }),
  ).toBeUndefined();
  await page.evaluate(async (t) => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await db.trips.put(t);
  }, trip);
  await before.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(own('Pick up the parcel')).not.toBeChecked();

  // Through a real sync, the live query listening: another device rewords the
  // line being reworded here, so the editor's line is gone — the words stay,
  // to add as a line of their own.
  const phone = await device(makeContext, nas);
  expect((await sync(page)).ok).toBe(true);
  expect((await sync(phone)).ok).toBe(true);
  await before.getByRole('button', { name: 'Reword Print the boarding pass' }).click();
  await before.getByLabel('Reword this line').fill('Print both boarding passes');
  await phone.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const { renameOwnPrep } = await import(/* @vite-ignore */ '/src/lib/prep.ts');
    await renameOwnPrep(
      (await db.trips.get('far'))!,
      'Print the boarding pass',
      'Print the passes',
    );
  });
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(page)).ok).toBe(true);
  await expect(own('Print the passes')).toBeChecked();
  await expect(before.getByText('“Print the boarding pass” was changed elsewhere')).toBeVisible();
  await expect(before.getByLabel('Reword this line')).toHaveValue('Print both boarding passes');
  await before.getByRole('button', { name: 'Add as a new line' }).click();
  await expect(own('Print both boarding passes')).not.toBeChecked();
  await expect(before.getByLabel('Reword this line')).toHaveCount(0);

  // The trip deleted on the other device, synced here with an Add and a reword
  // half typed: the screen goes, the words are on the trip list to copy.
  await before.getByRole('button', { name: 'Add your own' }).click();
  await before.getByLabel('Something else to do').fill('Feed the cat');
  await before.getByRole('button', { name: 'Reword Print the passes' }).click();
  await before.getByLabel('Reword this line').fill('Print the passes twice');
  expect((await sync(page)).ok).toBe(true);
  expect((await sync(phone)).ok).toBe(true);
  await phone.evaluate(() => (window as any).m.deleteTrip('far'));
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(page)).ok).toBe(true);
  await expect(page.getByText('Trip not found')).toBeVisible();
  await page.getByRole('link', { name: 'Back to trips' }).click();
  const lost = page.getByRole('region', { name: 'Words not saved' });
  await expect(lost).toContainText('Faro was deleted before what you typed for it was saved');
  await expect(lost.locator('p')).toHaveText([
    /was deleted/,
    'Feed the cat',
    'Print the passes twice',
  ]);
  await page.reload();
  await expect(lost).toContainText('Feed the cat');
  await lost.getByRole('button', { name: 'Dismiss' }).click();
  await expect(lost).toHaveCount(0);
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return db.trips.get('far');
    }),
  ).toBeUndefined();
  expect(errors).toEqual([]);
});

// Family: a tick, skip, reword or delete reaches the personal line it was
// aimed at — named by its words — or is refused; never a line those words no
// longer name, nor one added under them later. Checked at the prep.ts writes
// every screen uses, and on the card, where quick taps end as the box was left.
// With the trip over, a kept personal list never brings the derived lines back.
test('a personal line is changed only while its words are on the list', async ({ page }) => {
  await page.goto('/');
  const out = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const prep = await import(/* @vite-ignore */ '/src/lib/prep.ts');
    await db.open();
    const day = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
    const trip = {
      id: 'mine',
      name: '',
      type: 'weekend',
      startDate: day,
      endDate: day,
      partySize: 2,
      returnFlightAt: '',
      accommodation: true,
      status: 'planning',
      planText: '',
      order: 0,
      createdAt: 1,
      updatedAt: 1,
      // A tick an older version left under words no line has now.
      prep: { done: ['own:Charger'], skipped: [], extra: ['Pack'], groups: { Pack: 'other' } },
    };
    await db.trips.put(trip);
    const read = async () => (await db.trips.get('mine'))!.prep!;
    const refused = async (run: () => Promise<void>) => {
      try {
        await run();
        return 'saved';
      } catch (err) {
        return (err as Error).message;
      }
    };
    // This screen drew "Pack"; another reworded it to "Pack camera".
    const stale = (await db.trips.get('mine'))!;
    await prep.renameOwnPrep(stale, 'Pack', 'Pack camera');
    const tick = await refused(() => prep.setPrepDone(stale, 'own:Pack', true));
    const skip = await refused(() => prep.setPrepSkipped(stale, 'own:Pack', true));
    const del = await refused(() => prep.setOwnPrep(stale, 'Pack', false));
    const afterStale = await read();
    const replaced = {
      ...afterStale,
      extra: ['Pack'],
      groups: { Pack: 'pack' },
      skipped: ['own:Pack'],
    };
    await db.trips.update('mine', { prep: replaced });
    const replacementWrites = await Promise.all([
      refused(() => prep.setPrepDone(stale, 'own:Pack', true)),
      refused(() => prep.setPrepSkipped(stale, 'own:Pack', true)),
      refused(() => prep.setPrepSkipped(stale, 'own:Pack', false)),
      refused(() => prep.setOwnPrep(stale, 'Pack', false)),
      refused(() => prep.renameOwnPrep(stale, 'Pack', 'Pack cables')),
    ]);
    const afterReplacement = await read();
    await db.trips.update('mine', { prep: afterStale });
    // A line added under words an old tick still names starts unticked.
    await prep.setOwnPrep(stale, 'Pack', true);
    await prep.setOwnPrep(stale, 'Charger', true);
    return {
      tick,
      skip,
      del,
      afterStale,
      added: await read(),
      replacementWrites,
      afterReplacement,
    };
  });
  expect(out.tick).toBe('“Pack” is no longer on the list');
  expect(out.skip).toBe('“Pack” is no longer on the list');
  expect(out.del).toBe('“Pack” is no longer on the list');
  expect(out.afterStale).toEqual({
    done: ['own:Charger'],
    skipped: [],
    extra: ['Pack camera'],
    groups: { 'Pack camera': 'other' },
  });
  expect(out.added).toEqual({
    done: [],
    skipped: [],
    extra: ['Pack camera', 'Pack', 'Charger'],
    groups: { 'Pack camera': 'other', Pack: 'other', Charger: 'other' },
  });

  expect(out.replacementWrites).toEqual(Array(5).fill(expect.stringContaining('changed section')));
  expect(out.afterReplacement).toEqual({
    done: ['own:Charger'],
    extra: ['Pack'],
    groups: { Pack: 'pack' },
    skipped: ['own:Pack'],
  });

  // Quick taps on the card end where the box was left.
  await page.goto('/#/trip/mine/plan');
  const before = page.getByRole('region', { name: 'Before you go' });
  await before.locator('summary', { hasText: 'Getting ready' }).click();
  await before.getByRole('button', { name: 'Reword Pack', exact: true }).click();
  const reword = before.getByLabel('Reword this line');
  await reword.fill('Pack a spare cable');
  await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const trip = (await db.trips.get('mine'))!;
    await db.trips.update('mine', {
      prep: { ...trip.prep, groups: { ...trip.prep?.groups, Pack: 'pack' } },
    });
  });
  await expect(before.getByRole('button', { name: 'Add as a new line' })).toBeVisible();
  await expect(reword).toHaveValue('Pack a spare cable');
  await page.goto('/#/trip/mine/stops');
  await page.goto('/#/trip/mine/plan');
  await expect(reword).toHaveValue('Pack a spare cable');
  await before.getByRole('button', { name: 'Cancel', exact: true }).click();
  const box = before.getByRole('checkbox', { name: /^Pack camera/ });
  await box.click();
  await box.click();
  await box.click();
  await expect(box).toBeChecked();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
        return (await db.trips.get('mine'))!.prep!.done;
      }),
    )
    .toEqual(['own:Pack camera']);
  await box.click();
  await box.click();
  await expect(box).toBeChecked();
  await box.click();
  await expect(box).not.toBeChecked();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
        return (await db.trips.get('mine'))!.prep!.done;
      }),
    )
    .toEqual([]);

  // The trip is over: the personal list keeps the card, the derived lines stay gone.
  await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const day = new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10);
    await db.trips.update('mine', { startDate: day, endDate: day });
    await db.cities.put({
      id: 'mine-city',
      tripId: 'mine',
      name: 'Faro',
      currency: 'EUR',
      order: 0,
      sleep: 'hotel',
      arrival: `${day}T09:25`,
      departure: `${day}T20:00`,
      tz: 'Europe/Lisbon',
    });
  });
  await page.reload();
  await expect(before.getByText('Pack camera')).toBeVisible();
  await expect(before.locator(':scope > .need, :scope > .before-done .need')).toHaveCount(0);
  await expect(before.locator('.before-count')).toHaveCount(0);
  await expect(before.getByRole('button', { name: /^Book/ })).toHaveCount(0);
});

/**
 * The money path, end to end, in the browser — the one that was broken.
 *
 * A trip typed by hand with the two tickets priced in different currencies;
 * choosing it carries the fares forward as quotes, not as spending; booking
 * writes the real price once; and correcting that price afterwards in Expenses
 * actually sticks (it used to spring back to the original figure).
 */
test('a quoted fare becomes a booking, and a corrected price stays corrected', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add a destination' }).click();
  await page.getByLabel('Where').fill('Amman');
  await page.getByLabel('Country').fill('Jordan');
  await page.getByRole('button', { name: 'Add' }).click();

  await page.getByRole('button', { name: 'Add an option' }).click();
  const form = page.locator('dialog[open] .modal-body');

  // Coming back before you set off is not offered at all now: moving the
  // outbound past the return takes the return with it.
  await form.getByLabel('Out on').fill('2027-05-14');
  await form.getByLabel('Back on').fill('2027-05-17');
  await form.getByLabel('Out on').fill('2027-05-20');
  await expect(form.getByLabel('Back on')).toHaveValue('2027-05-20');
  await form.getByLabel('Out on').fill('2027-05-14');
  await form.getByLabel('Back on').fill('2027-05-17');

  const nth = (label: string | RegExp, i: number) =>
    form.getByLabel(label, typeof label === 'string' ? { exact: true } : undefined).nth(i);
  await nth('From', 0).fill('stn');
  await nth('To', 0).fill('amm');
  await nth(/^Departs · /, 0).fill('09:30');
  await nth(/^Arrives · /, 0).fill('17:05');
  await nth('From', 1).fill('amm');
  await nth('To', 1).fill('stn');
  await nth(/^Departs · /, 1).fill('11:00');
  await nth(/^Arrives · /, 1).fill('14:40');

  // The clocks name the airport whose time they are: a 09:30 departure and a
  // 17:05 arrival are two different clocks, and the card has to say so.
  await expect(nth(/^Departs · /, 0)).toHaveAttribute('id', 'out-dep');
  await expect(form.getByText('Departs · STN time')).toBeVisible();
  await expect(form.getByText('Arrives · AMM time')).toBeVisible();

  // Two tickets, two currencies. The dinar has no published rate, so the £ is
  // asked for rather than promised.
  await nth('Fare, each', 0).fill('180');
  await nth('Paid in', 0).selectOption('GBP');
  await nth('Fare, each', 1).fill('95');
  await nth('Paid in', 1).selectOption('JOD');
  await expect(form.getByText(/No JOD rate is published/)).toBeVisible();
  await nth(/^…which is, in £ each$/, 0).fill('106');

  await form.getByLabel('Where you sleep').selectOption('hotel');
  await form.getByLabel('Nights to pay for').fill('3');
  await page.getByRole('button', { name: 'Save' }).click();

  // The fare is shown as it was really quoted, with the sterling beside it.
  const card = page.locator('.opt').first();
  await card.locator('summary').first().click();
  await expect(card).toContainText('£180 + 95 JOD each (£180 + £106)');

  await card.getByRole('button', { name: 'Choose this' }).click();
  await expect(page.getByText(/Trip created/)).toBeVisible();
  await page.locator('.opp-chosen').click();

  // Jordan spends dinars, so nothing has to be typed for that either.
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.cities.toArray()).find((c) => c.name === 'Amman')?.currency;
    }),
  ).toBe('JOD');

  // --- A quote is not a payment ---
  const before = page.getByRole('region', { name: 'Before you go' });
  await expect(before.locator('.need', { hasText: 'Ticket out' })).toContainText(
    'historical quote £360',
  );
  await expect(before.locator('.need', { hasText: 'Ticket home' })).toContainText(
    'historical quote £212',
  );
  await page.getByRole('link', { name: 'Expenses' }).click();
  // Nothing has been spent: the quotes are beside the rows, not in the total.
  await expect(
    page.locator('.expense-row--skeleton', { hasText: 'Outbound flight' }),
  ).toContainText('quoted £360.00');
  await expect(page.getByText('£0.00').first()).toBeVisible();

  // --- Booking it offers the quote, and records what was really paid ---
  await page.getByRole('link', { name: 'Plan' }).click();
  await before.locator('.need', { hasText: 'Ticket out' }).getByRole('button').click();
  await expect(page.getByLabel('What it cost, for everyone')).toHaveValue('360');
  await page.getByLabel('What it cost, for everyone').fill('372');
  await page.getByLabel('Booking reference').fill('RY-99KL');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/£372.00 is in Expenses/)).toBeVisible();

  // --- And a mistake in Expenses can be corrected ---
  await page.getByRole('link', { name: 'Expenses' }).click();
  const row = page.locator('.expense-row', { hasText: 'Outbound flight' });
  await expect(row).toContainText('372');
  await row.click();
  await expect(page.getByText(/answers for the ticket out/)).toBeVisible();
  // The booking wrote the £ as a hand-typed one, which used to be held in a
  // hidden field and written straight back over any correction.
  const keypad = page.locator('dialog[open]');
  for (let i = 0; i < 3; i += 1)
    await keypad.getByRole('button', { name: 'Delete', exact: true }).click();
  for (const k of ['3', '0', '8'])
    await keypad.getByRole('button', { name: k, exact: true }).click();
  await keypad.getByRole('button', { name: 'Save' }).click();
  await expect(row).toContainText('308');
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const e = (await db.expenses.toArray()).find((x) => x.need === 'flight:outbound');
      return { amountGBP: e?.amountGBP, ref: e?.notes, quote: e?.quote?.amountGBP };
    }),
  ).toEqual({ amountGBP: 308, ref: 'Booking RY-99KL', quote: 360 });

  // The reference went onto the flight, not into the ledger's description.
  expect(
    await page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      return (await db.trips.toArray()).find((t) => t.opportunityId)?.outbound?.ref;
    }),
  ).toBe('RY-99KL');
});

/**
 * A field you empty has to stay empty. The editor is handed the stored plan to
 * start from, so laying its result back over that plan put every cleared field
 * straight back — including a coach reference written into the flight's slot,
 * which is how a trip read as having a booked flight it did not have.
 */
test('a detail cleared on the London end stays cleared', async ({ page }) => {
  await page.goto('/');
  const tripId = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const { createTrip, addCity, updateTrip } = await import(
      /* @vite-ignore */ '/src/lib/trips.ts'
    );
    await db.open();
    const id = await createTrip('weekend');
    await updateTrip(id, {
      outbound: {
        at: '2027-06-18T06:30',
        tz: 'Europe/London',
        hub: 'STN',
        ref: 'WRONG-REF',
        transport: 'National Express',
        payOnDay: true,
      },
    });
    await addCity(id, 'Faro', 'EUR', {
      arrival: '2027-06-18T09:20',
      departure: '2027-06-20T19:30',
      sleep: 'hotel',
    });
    return id;
  });

  await page.goto(`/#/trip/${tripId}/edit`);
  await page.getByRole('button', { name: /Flight out/ }).click();
  const editor = page.locator('dialog.modal[open]');
  await editor.getByLabel('Flight booking ref').fill('');
  await editor.getByLabel(/pay on the day/i).uncheck();
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(editor).toHaveCount(0);
  await page.reload();

  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const t = await db.trips.get(id);
      return {
        ref: t?.outbound?.ref ?? null,
        payOnDay: t?.outbound?.payOnDay ?? null,
        // Everything the editor was not asked about is still there.
        at: t?.outbound?.at,
        hub: t?.outbound?.hub,
      };
    }, tripId),
  ).toEqual({ ref: null, payOnDay: null, at: '2027-06-18T06:30', hub: 'STN' });

  // And the ticket out is outstanding again, because nothing books it now.
  await page.goto(`/#/trip/${tripId}/plan`);
  const before = page.getByRole('region', { name: 'Before you go' });
  await expect(before.locator('.need-label', { hasText: 'Ticket out' })).toBeVisible();
  await expect(before.locator('.need', { hasText: 'Getting to STN' })).toContainText(
    'not booked yet',
  );
});

/**
 * Editing an option must not quietly re-price it. Re-opening one whose fare is
 * in another currency used to carry its stored £ in a hidden field: change the
 * fare and the £ stayed as it was — the same defect as the ledger's, in the
 * other direction.
 */
test('a fare in another currency re-prices when it changes, and only then', async ({ page }) => {
  await page.goto('/');
  await page.route('https://api.frankfurter.dev/**', (r) =>
    r.fulfill({ json: { date: '2027-01-02', rates: { GBP: 0.85 } } }),
  );
  await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    await db.open();
    await db.opportunities.put({
      id: 'eur',
      city: 'Nantes',
      country: 'France',
      options: [
        {
          id: 'o-eur',
          source: 'manual',
          outDate: '2027-09-10',
          backDate: '2027-09-12',
          outRoute: ['STN', 'NTE'],
          backRoute: ['NTE', 'STN'],
          outFarePP: 40,
          outFareLocal: 50,
          outFareCcy: 'EUR',
          backFarePP: 30,
          // Checked long ago: an untouched save must not make it look fresh.
          checked: '2027-01-02 00:00',
        },
      ],
      createdAt: 1,
    });
  });
  await page.goto('/#/opp/eur');

  const stored = async () =>
    page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const o = (await db.opportunities.get('eur'))!.options[0];
      return { outFarePP: o.outFarePP, outFareLocal: o.outFareLocal, checked: o.checked };
    });

  // Saving without touching the fare keeps the £ it was recorded with — and
  // keeps saying how old the fare is.
  await page.locator('.opt').first().getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('dialog.modal[open]')).toHaveCount(0);
  expect(await stored()).toEqual({
    outFarePP: 40,
    outFareLocal: 50,
    checked: '2027-01-02 00:00',
  });

  // Changing it re-prices at the day's rate, and the fare is fresh again.
  await page.locator('.opt').first().getByRole('button', { name: 'Edit' }).click();
  const form = page.locator('dialog[open] .modal-body');
  await form.getByLabel('Fare, each', { exact: true }).first().fill('80');
  await expect(form.getByText('About £68 each in sterling')).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('dialog.modal[open]')).toHaveCount(0);
  const after = await stored();
  expect(after.outFarePP).toBe(68);
  expect(after.outFareLocal).toBe(80);
  expect(after.checked).not.toBe('2027-01-02 00:00');
});

// A dinar has no published rate and never will, so a booking in one with no £
// would sit in the ledger as nothing paid while the sheet said it was.
test('a booking in a currency with no rate asks for the £ before it saves', async ({ page }) => {
  await page.goto('/');
  const tripId = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const { createTrip, addCity, updateTrip } = await import(
      /* @vite-ignore */ '/src/lib/trips.ts'
    );
    await db.open();
    const id = await createTrip('weekend');
    await updateTrip(id, { outbound: { at: '2027-07-02T09:30', tz: 'Europe/London', hub: 'STN' } });
    await addCity(id, 'Amman', 'JOD', {
      arrival: '2027-07-02T17:05',
      departure: '2027-07-05T11:00',
      sleep: 'hotel',
    });
    return id;
  });
  await page.goto(`/#/trip/${tripId}/plan`);
  const before = page.getByRole('region', { name: 'Before you go' });
  await before.locator('.need', { hasText: 'Getting into Amman' }).getByRole('button').click();

  await page.getByLabel('What it cost, for everyone').fill('12');
  await page.getByLabel('Paid in').selectOption('JOD');
  await expect(page.getByText(/No JOD rate is available/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();

  await page.getByLabel('Amount (GBP)').fill('13.40');
  await page.getByLabel('How you get there').fill('Airport bus 1');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/£13.40 is in Expenses/)).toBeVisible();

  expect(
    await page.evaluate(async (id) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const e = (await db.expenses.where('tripId').equals(id).toArray()).find((x) =>
        x.need?.startsWith('transfer-in:'),
      );
      return {
        amountGBP: e?.amountGBP,
        amountLocal: e?.amountLocal,
        currency: e?.currency,
        fxPending: e?.fxPending ?? false,
        gbpManual: e?.gbpManual,
      };
    }, tripId),
  ).toEqual({
    amountGBP: 13.4,
    amountLocal: 12,
    currency: 'JOD',
    fxPending: false,
    gbpManual: true,
  });
});

test('manual fares use decimal commas and refuse ambiguous GBP equivalents', async ({ page }) => {
  await page.route('https://api.frankfurter.dev/**', (r) => r.abort());
  await page.goto('/');
  await page.getByRole('button', { name: 'Add a destination' }).click();
  await page.getByLabel('Where').fill('Money test');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Add an option' }).click();
  await page.locator('#out-from').fill('STN');
  await page.locator('#out-to').fill('FAO');
  await page.locator('#out-dep').fill('08:00');
  await page.locator('#out-arr').fill('11:00');
  await page.locator('#back-from').fill('FAO');
  await page.locator('#back-to').fill('STN');
  await page.locator('#back-dep').fill('18:00');
  await page.locator('#back-arr').fill('21:00');
  await page.locator('#out-fare').fill('12,50');
  await page.locator('#back-fare').fill('1,234');
  const save = page.getByRole('button', { name: 'Save', exact: true });
  await expect(save).toBeDisabled();
  await page.locator('#back-fare').fill('1.234,56');
  await page.locator('#back-ccy').selectOption('JOD');
  await page.locator('#back-gbp').fill('1,234');
  await expect(save).toBeDisabled();
  await page.locator('#back-gbp').fill('300,50');
  await save.click();
  const options = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    return (await db.opportunities.toArray())[0].options;
  });
  expect(options[0]).toMatchObject({ outFarePP: 12.5, backFareLocal: 1234.56, backFarePP: 300.5 });
});

// ---- Fares and estimates, side by side ----

const FIXTURE = 'tests/fixtures/reliability/finder-results.csv';

test('a bad table is recovered from with nothing left over, and rows are never imported twice', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));
  await page.goto('/');
  const good = readFileSync(FIXTURE);
  const config = (travellers: number) =>
    Buffer.from(JSON.stringify({ travellers, dest_transfer_pp: 14, hotel_per_night: 72 }));
  const file = (name: string, buffer: Buffer) => ({
    name,
    mimeType: name.endsWith('.json') ? 'application/json' : 'text/csv',
    buffer,
  });
  await page.getByRole('button', { name: 'Add a finder search' }).click();
  const sheet = page.locator('dialog.modal[open]');
  const pick = sheet.locator('input[type="file"]');

  // Somebody else's settings, with a table that cannot be read.
  await pick.setInputFiles([
    file('other.csv', Buffer.from('Place,Price\nSomewhere,10')),
    file('other.config.json', config(4)),
  ]);
  await expect(sheet.getByRole('alert')).toContainText('does not look like');
  // The good table, on its own: priced by the usual allowances, not by those.
  await pick.setInputFiles([file('trips.csv', good)]);
  await expect(sheet.getByText('3 trips found')).toBeVisible();
  await expect(sheet).toContainText('No settings file came with this');
  await expect(sheet).toContainText('priced for 2');
  await expect(sheet).not.toContainText('4 travellers');
  await sheet.getByRole('button', { name: 'Start again' }).click();
  // Settings that are not settings are said to be, and change nothing.
  await pick.setInputFiles([
    file('trips.csv', good),
    file('trips.config.json', Buffer.from('not json')),
  ]);
  await expect(sheet).toContainText('could not be read');
  await expect(sheet).toContainText('priced for 2');
  await sheet.getByRole('button', { name: 'Start again' }).click();
  await pick.setInputFiles([file('trips.csv', good), file('trips.config.json', config(3))]);
  await expect(sheet).toContainText('Priced for 3 travellers');
  await sheet.getByRole('button', { name: 'Start again' }).click();
  // Another search's settings picked with it are said to be, and price nothing.
  await pick.setInputFiles([file('trips.csv', good), file('august.config.json', config(4))]);
  await expect(sheet).toContainText("(august.config.json) is another search's");
  await expect(sheet).toContainText('priced for 2');
  await sheet.getByRole('button', { name: 'Start again' }).click();
  // Renamed, but saying it wrote this table: its own.
  const wrote = (travellers: number, extra: object = {}) =>
    Buffer.from(JSON.stringify({ travellers, csv_path: 'outputs/trips.csv', ...extra }));
  await pick.setInputFiles([file('trips.csv', good), file('settings.json', wrote(3))]);
  // What it says is its own; what it leaves out is the usual allowance, said so.
  await expect(sheet).toContainText(
    "Priced for 3 travellers — the search's own settings; £12 a transfer and £60 a hotel night, the usual allowances, since they do not say.",
  );
  await sheet.getByRole('button', { name: 'Start again' }).click();
  // Nobody to price for is not a party.
  await pick.setInputFiles([file('trips.csv', good), file('trips.config.json', config(0))]);
  await expect(sheet).toContainText('could not be read');
  await expect(sheet).toContainText('priced for 2');
  await sheet.getByRole('button', { name: 'Start again' }).click();
  // Settings still being read: nothing can be added on them, and a pick made
  // meanwhile is never priced by them.
  await page.evaluate(() => {
    const text = File.prototype.text;
    File.prototype.text = async function (this: File) {
      if (this.name.endsWith('.json')) await new Promise((r) => setTimeout(r, 600));
      return text.call(this);
    };
  });
  await pick.setInputFiles([file('trips.csv', good), file('trips.config.json', config(3))]);
  await expect(sheet).toContainText("Reading the search's settings");
  await expect(sheet.getByRole('button', { name: /^Add/ })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Start again' }).click();
  await pick.setInputFiles([file('trips.csv', good)]);
  await page.waitForTimeout(900);
  await expect(sheet).toContainText('No settings file came with this');
  await expect(sheet).not.toContainText('Priced for 3 travellers');
  await sheet.getByRole('button', { name: 'Start again' }).click();

  // Pasted as it copies off a notebook: the header one cell short of its rows.
  const [head, ...rows] = good.toString().split('\n').slice(0, 3);
  const tabbed = [
    head.replace(/,/g, '\t'),
    ...rows.map((r, i) => `${i + 1}\t${r.replace(/"([^"]*)"|,/g, (_, q) => q ?? '\t')}`),
  ].join('\n');
  await sheet.locator('summary', { hasText: 'Or paste the table' }).click();
  await sheet.getByLabel('Finder table').fill(tabbed);
  await sheet.getByRole('button', { name: 'Read the table' }).click();
  await expect(sheet.getByText('2 trips found')).toBeVisible();
  await expect(sheet).toContainText('No settings file came with this');
  const row = sheet.locator('.finder-row', { hasText: 'Testhaven' });
  await expect(row).toContainText('fare £34 each');
  await expect(row).toContainText('search estimate £96 each');
  await expect(row).toContainText('19.2 h between 08:00 and 20:00');
  await sheet.locator('.finder-row', { hasText: 'Examplia' }).locator('input').uncheck();
  await sheet.getByRole('button', { name: 'Add 1' }).click();
  await expect(page.getByText('Added 1 option across 1 destination')).toBeVisible();

  // The same search again, from the file: said to be here, and refreshed.
  await page.getByRole('button', { name: 'Add a finder search' }).click();
  await pick.setInputFiles([file('trips.csv', good)]);
  await expect(sheet.locator('.finder-row', { hasText: 'Testhaven' })).toContainText(
    'Already listed',
  );
  await expect(sheet.locator('.finder-row', { hasText: 'Examplia' })).not.toContainText(
    'Already listed',
  );
  await sheet.locator('.finder-row', { hasText: 'Port Sample' }).locator('input').uncheck();
  await sheet.getByRole('button', { name: 'Add 2' }).click();
  await expect(page.getByText(/1 with a fresher fare/)).toBeVisible();
  const held = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    return (await db.opportunities.toArray())
      .map((o) => [o.city, o.options.length, o.options[0].finderFarePP])
      .sort();
  });
  expect(held).toEqual([
    ['Examplia', 1, 35.01],
    ['Testhaven', 1, 34],
  ]);
});

test('a typed option and an imported one change places between fare and estimate, each figure named', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));
  await page.goto('/');
  // The imported one: £52 of fares in a search estimate of £78, same day.
  const head = readFileSync(FIXTURE, 'utf8').split('\n')[0];
  await page.getByRole('button', { name: 'Add a finder search' }).click();
  const sheet = page.locator('dialog.modal[open]');
  await sheet.locator('summary', { hasText: 'Or paste the table' }).click();
  await sheet
    .getByLabel('Finder table')
    .fill(
      `${head}\nTesthaven,Portugal,2027-04-17,2027-04-17,Sat same day,7.72,78.0,52.0,OK,10.1,10h40,FAO 10h,Same day,0,STN→FAO 07:00→09:50,ZZ 11,22.0,FAO→STN 20:30→23:20,ZZ 12,30.0,https://example.test/o,https://example.test/b,2026-11-20 09:00,`,
    );
  await sheet.getByRole('button', { name: 'Read the table' }).click();
  await sheet.getByRole('button', { name: 'Add 1' }).click();
  await page.locator('.trip-card', { hasText: 'Testhaven' }).click();

  // The typed one, from its link: £15.50 + £18.50, one hotel night.
  const type = async (fares: [string, string], date: [string, string], nights = true) => {
    await page.getByRole('button', { name: 'Add an option' }).click();
    const [out, back] = [page.locator('#out-fare'), page.locator('#back-fare')];
    // No date is suggested.
    await expect(page.getByLabel('Out on')).toHaveValue('');
    await page.getByLabel('Out on').fill(date[0]);
    await page.getByLabel('Back on').fill(date[1]);
    for (const [leg, a, b] of [
      ['out', 'STN', 'FAO'],
      ['back', 'FAO', 'STN'],
    ]) {
      await page.locator(`#${leg}-from`).fill(a);
      await page.locator(`#${leg}-to`).fill(b);
    }
    await page.locator('#out-dep').fill('09:00');
    await page.locator('#out-arr').fill('11:50');
    await page.locator('#back-dep').fill('19:30');
    await page.locator('#back-arr').fill('22:20');
    await out.fill(fares[0]);
    await back.fill(fares[1]);
    if (nights) {
      await page.getByLabel('Where you sleep').selectOption('hotel');
      await page.getByLabel('Nights to pay for').fill('1');
    }
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('dialog.modal[open]')).toHaveCount(0);
  };
  await type(['15,50', '18.50'], ['2027-04-09', '2027-04-10']);
  // And one with a fare missing, which must never look cheapest.
  await type(['9', ''], ['2027-04-23', '2027-04-24']);

  const cards = page.locator('.opt');
  const [typed, imported, partial] = [
    page.locator('.opt', { hasText: 'Fri 9 – Sat 10 Apr' }),
    page.locator('.opt', { hasText: 'Sat 17 Apr' }),
    page.locator('.opt', { hasText: 'Fri 23 – Sat 24 Apr' }),
  ];
  // Fares first, as they open.
  await expect(page.getByRole('button', { name: 'Lowest fare' })).toHaveClass(/chip--on/);
  await expect(cards.nth(0)).toContainText('Fri 9 – Sat 10 Apr');
  await expect(typed.locator('.opt-total')).toHaveText('£34 each, fare');
  await expect(typed).toContainText('Fare: both legs as you entered them, checked today.');
  await expect(typed).toContainText('Estimate about £97 each, added up from its parts');
  await expect(typed.locator('.opt-diff--best')).toHaveText('Lowest fare here.');
  await expect(imported.locator('.opt-total')).toHaveText('£52 each, fare');
  await expect(imported).toContainText('Fare: as the search quoted it, checked 5 days ago.');
  await expect(imported).toContainText("Estimate about £78 each, from the search's own total");
  await expect(imported.locator('.opt-diff')).toContainText('Fare £18 more');
  await expect(partial.locator('.opt-total')).toHaveText('— each, fare');
  await expect(partial).toContainText('Fare incomplete: £9 each for one way');
  await expect(partial).toContainText('Estimate not worked out');
  await expect(cards.nth(2)).toContainText('Fri 23 – Sat 24 Apr');

  // Estimates: the other way round, and why.
  await page.getByRole('button', { name: 'Lowest estimate' }).click();
  await expect(cards.nth(0)).toContainText('Sat 17 Apr');
  await expect(imported.locator('.opt-diff--best')).toHaveText(
    'Lowest estimate here, using these estimates.',
  );
  await expect(typed.locator('.opt-total')).toHaveText('£34 each, fare');
  await expect(cards.nth(2)).toContainText('Fri 23 – Sat 24 Apr');
  await page
    .locator('summary', { hasText: "Why the lowest fare isn't the lowest estimate" })
    .click();
  await expect(page.locator('.opt-reversal')).toHaveText(
    "Fri 9 – Sat 10 Apr has the lower fare (£34 against £52) and Sat 17 Apr the lower estimate (£78 against £96.50). Beyond the fare, the first adds £62.50 each (transfers £31, nights £30, allowances £1.50) and the second £26 (the search's own allowances £26).",
  );
  // What each pound of it rests on, and nothing in it presented as required.
  await typed.locator('summary', { hasText: 'Where about £97 comes from' }).click();
  await expect(typed.locator('.opt-adjust .status-row', { hasText: 'eSIM' })).toContainText(
    'you may not need it',
  );
  await expect(typed.locator('.opt-tag').first()).toHaveText('allowance');
  await expect(page.locator('.screen-body')).not.toContainText(/taxi|daylight/i);

  // Editing the imported fares drops the search's own totals for them.
  await imported.getByRole('button', { name: 'Edit' }).click();
  await page.locator('#back-fare').fill('40');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(imported.locator('.opt-total')).toHaveText('£62 each, fare');
  await expect(imported).toContainText('both legs as you entered them');
  await expect(imported).not.toContainText("search's own total");

  // Home says which figure is which, with each one's own dates.
  await page.goto('/');
  const home = page.locator('.trip-card', { hasText: 'Testhaven' });
  await expect(home).toContainText('3 options');
  await expect(home).toContainText('lowest fare £34 each, Fri 9 – Sat 10 Apr');
  await expect(home).toContainText(/lowest estimate about £\d+ each/);

  // Choosing carries every fact, the link included, and pays for nothing.
  await home.click();
  await page
    .locator('.opt', { hasText: 'Sat 17 Apr' })
    .getByRole('button', { name: 'Choose this' })
    .click();
  await expect(page.getByText(/Trip created/)).toBeVisible();
  const trip = await page.evaluate(async () => {
    const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
    const t = (await db.trips.toArray())[0];
    const [leg] = await db.cities.toArray();
    const rows = await db.expenses.toArray();
    return {
      outbound: t.outbound,
      homeward: t.homeward,
      leg: [leg.arrival, leg.departure, leg.exit],
      paid: rows.reduce((a, e) => a + e.amountGBP, 0),
      quotes: rows
        .filter((e) => e.quote)
        .map((e) => [e.need, e.quote!.amountGBP, e.quote!.note])
        .sort(),
    };
  });
  expect(trip).toEqual({
    outbound: {
      at: '2027-04-17T07:00',
      tz: 'Europe/London',
      mode: 'flight',
      hub: 'STN',
      number: 'ZZ 11',
      link: 'https://example.test/o',
    },
    homeward: { hub: 'STN', at: '2027-04-17T23:20', tz: 'Europe/London' },
    leg: [
      '2027-04-17T09:50',
      '2027-04-17T20:30',
      { mode: 'flight', hub: 'FAO', number: 'ZZ 12', link: 'https://example.test/b' },
    ],
    paid: 0,
    quotes: [
      ['flight:inbound', 80, '£40 each × 2, as quoted'],
      ['flight:outbound', 44, '£22 each × 2, as quoted'],
    ],
  });
});

test('an option can be a link alone, finished by hand whenever the rest is known', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Add a destination' }).click();
  await page.getByLabel('Where', { exact: true }).fill('Testhaven');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Add an option' }).click();
  const sheet = page.locator('dialog.modal[open]');
  const save = sheet.getByRole('button', { name: 'Save', exact: true });
  await expect(save).toBeDisabled();
  await sheet.locator('#out-link').fill('notalink');
  await expect(sheet).toContainText("isn't an ordinary web address");
  await sheet.locator('#out-link').fill('https://example.test/some-fare');
  await save.click();
  const card = page.locator('.opt');
  await expect(card).toContainText('No date yet');
  await expect(card).toContainText('No fare yet');
  await expect(card.getByRole('link', { name: 'Re-check out' })).toHaveAttribute(
    'href',
    'https://example.test/some-fare',
  );
  // Still one of the options, not one whose dates have gone.
  await expect(page.locator('summary', { hasText: 'dates have gone' })).toHaveCount(0);

  await card.getByRole('button', { name: 'Edit' }).click();
  await sheet
    .locator('#out-link')
    .fill(
      'https://www.google.com/travel/flights?q=Flights%20from%20STN%20to%20FAO%20on%202027-03-12%20one%20way',
    );
  await expect(sheet.locator('#out-from')).toHaveValue(''); // offered, not filled in
  await sheet.getByRole('button', { name: 'Use STN → FAO, Fri 12 Mar' }).click();
  await expect(sheet.locator('#out-from')).toHaveValue('STN');
  await expect(sheet.getByLabel('Out on')).toHaveValue('2027-03-12');
  await sheet.locator('#out-fare').fill('0');
  await sheet.locator('#back-fare').fill('18.50');
  // The way home is not known yet: it stays blank, never the day out.
  await expect(sheet.getByLabel('Back on')).toHaveValue('');
  // A flight home pasted as the way out is said to be one, not used as the way out.
  await sheet
    .locator('#back-link')
    .fill(
      'https://www.google.com/travel/flights?q=Flights%20from%20STN%20to%20FAO%20on%202027-03-15',
    );
  await expect(sheet.getByText('That link is for a flight out (STN → FAO)')).toBeVisible();
  await expect(sheet.getByRole('button', { name: /Use STN → FAO, Mon 15 Mar/ })).toHaveCount(0);
  await sheet.locator('#back-link').fill('');
  await save.click();
  await expect(card.locator('.opt-total')).toHaveText('£18.50 each, fare');
  await expect(card).toContainText('Fri 12 Mar, return not set');
  const option = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    return (await db.opportunities.toArray())[0].options[0];
  });
  expect([option.outDate, option.backDate, option.outDep]).toEqual(['2027-03-12', '', undefined]);
  // Made a trip of: the day out is kept without a clock time, and no return is invented.
  const trip = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { chooseOption } = await import('/src/lib/opportunities.ts');
    const opp = (await db.opportunities.toArray())[0];
    const { tripId } = await chooseOption(opp, opp.options[0]);
    const t = (await db.trips.get(tripId))!;
    const legs = await db.cities.where('tripId').equals(tripId).toArray();
    return {
      startDate: t.startDate,
      endDate: t.endDate,
      outbound: { at: t.outbound?.at, day: t.outbound?.day },
      departure: legs[0]?.departure,
      homeDay: legs[0]?.exit?.day,
    };
  });
  // The day out starts it; when it ends is not known, and is not the same day.
  expect(trip).toEqual({
    startDate: '2027-03-12',
    endDate: '',
    outbound: { at: undefined, day: '2027-03-12' },
    departure: undefined,
    homeDay: undefined,
  });
});

test('editing a Finder note preserves its source row and respects concurrent fare edits and removal', async ({
  page,
}) => {
  await page.goto('/');
  const csv = readFileSync('tests/fixtures/reliability/finder-results.csv', 'utf8');
  const opportunities = await page.evaluate(async (csv) => {
    const { db } = await import('/src/lib/db.ts');
    const { parseFinderCsv } = await import('/src/lib/options.ts');
    const { addFinderRows } = await import('/src/lib/opportunities.ts');
    await addFinderRows(parseFinderCsv(csv).rows);
    return db.opportunities.toArray();
  }, csv);
  const sheet = page.getByRole('dialog');
  for (const city of ['Port Sample', 'Examplia', 'Testhaven']) {
    const opp = opportunities.find((o) => o.city === city)!;
    await page.goto('/#/opp/' + opp.id);
    await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
    await sheet.getByLabel('Note', { exact: true }).fill('Keep this connection');
    if (city === 'Testhaven')
      await page.evaluate(async (id) => {
        const { db } = await import('/src/lib/db.ts');
        const { putOption } = await import('/src/lib/opportunities.ts');
        const o = (await db.opportunities.get(id))!.options[0];
        await putOption(id, { ...o, outFarePP: 85 }, o);
      }, opp.id);
    await sheet.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(sheet).toHaveCount(0);
    const got = await page.evaluate(async (id) => {
      const { db } = await import('/src/lib/db.ts');
      return (await db.opportunities.get(id))!.options[0];
    }, opp.id);
    if (city === 'Testhaven') {
      expect(got.outFarePP).toBe(85);
      expect(got.finderPP).toBeUndefined();
      await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
      await page.evaluate(async (opp) => {
        const { removeOption } = await import('/src/lib/opportunities.ts');
        await removeOption(opp.id, opp.options[0].id);
      }, opp);
      await sheet.getByLabel('Note', { exact: true }).fill('Stale edit');
      await sheet.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(sheet).toContainText('removed since you opened');
      expect(
        await page.evaluate(async (id) => {
          const { db } = await import('/src/lib/db.ts');
          return (await db.opportunities.get(id))!.options.length;
        }, opp.id),
      ).toBe(0);
    } else {
      expect(got).toEqual({ ...opp.options[0], note: 'Keep this connection' });
      expect(got.finderPP).toBe(city === 'Port Sample' ? 1164.5 : 69);
      if (city === 'Port Sample')
        expect(
          await page.evaluate(async (opp) => {
            const { db } = await import('/src/lib/db.ts');
            const { chooseOption } = await import('/src/lib/opportunities.ts');
            const current = (await db.opportunities.get(opp.id))!;
            const chosen = await chooseOption(current, current.options[0]);
            return (await db.cities.where('tripId').equals(chosen.tripId).sortBy('order')).map(
              (c) => c.name,
            );
          }, opp),
        ).toEqual(['Port Sample', 'BCN']);
    }
  }
});

test('ambiguous Finder cities keep each country and a rebased edit cannot reverse the dates', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(
    async (csv) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const { parseFinderCsv } = await import(/* @vite-ignore */ '/src/lib/options.ts');
      const { addFinderRows, createOpportunity, putOption } = await import(
        /* @vite-ignore */ '/src/lib/opportunities.ts'
      );
      const [first, second] = parseFinderCsv(csv).rows;
      await createOpportunity('Valencia');
      const chosen = [
        { ...first, city: 'Valencia', country: 'Spain' },
        { ...second, city: 'Valencia', country: 'Venezuela' },
      ];
      const added = await addFinderRows(chosen);
      const refreshed = await addFinderRows([...chosen].reverse());
      const spain = (await db.opportunities.toArray()).find((o) => o.country === 'Spain');
      const original = { ...spain.options[0], outDate: '2027-03-12', backDate: '2027-03-16' };
      await putOption(spain.id, original);
      await putOption(spain.id, { ...original, outDate: '2027-03-15' }, original);
      const error = await putOption(
        spain.id,
        { ...original, backDate: '2027-03-13' },
        original,
      ).then(
        () => '',
        (err: Error) => err.message,
      );
      const trips = await db.opportunities.toArray();
      return {
        added,
        refreshed,
        error,
        destinations: trips.map((o) => [o.country ?? '', o.options.length]).sort(),
        dates: trips.find((o) => o.id === spain.id).options.map((o) => [o.outDate, o.backDate]),
      };
    },
    HEAD + '\n' + ROWS,
  );
  expect(result.added).toEqual({ opportunities: 2, added: 2, refreshed: 0 });
  expect(result.refreshed).toEqual({ opportunities: 0, added: 0, refreshed: 2 });
  expect(result.destinations).toEqual([
    ['', 0],
    ['Spain', 1],
    ['Venezuela', 1],
  ]);
  expect(result.error).toContain('return is dated before');
  expect(result.dates).toEqual([['2027-03-15', '2027-03-16']]);
});

test('Finder preserves distinct services and promotes only the current option with both open-jaw endpoints', async ({
  page,
}) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { addFinderRows, chooseOption, listedOption, putOption, removeOption } =
      await import('/src/lib/opportunities.ts');
    const option = {
      id: 'synthetic-a',
      outDate: '2027-03-12',
      backDate: '2027-03-14',
      outRoute: ['STN', 'VRN'],
      backRoute: ['TIA', 'LGW'],
      outDep: '09:00',
      outArr: '12:00',
      outFlights: 'ZZ 101',
      backDep: '18:00',
      backArr: '20:00',
      backFlights: 'ZZ 201',
      paidNights: 1,
      outFarePP: 15,
      backFarePP: 20,
    };
    const first = { city: 'Verona', country: 'Italy', option };
    const second = {
      ...first,
      option: { ...option, id: 'synthetic-b', outArr: '13:00', outFlights: 'ZZ 102' },
    };
    const added = await addFinderRows([first, second]);
    const refreshed = await addFinderRows([second, first]);
    const opp = (await db.opportunities.toCollection().first())!;
    const shown = [listedOption([opp], first)?.id, listedOption([opp], second)?.id];
    const refusal = async (candidate: typeof option) =>
      await chooseOption(opp, candidate).then(
        () => '',
        (error: Error) => error.message,
      );
    await putOption(opp.id, { ...option, backFarePP: 22 });
    const stale = await refusal(option);
    await removeOption(opp.id, second.option.id);
    const removed = await refusal(second.option);
    const count = await db.trips.count();
    const current = (await db.opportunities.get(opp.id))!;
    const { tripId } = await chooseOption(current, current.options[0]);
    const legs = await db.cities.where('tripId').equals(tripId).sortBy('order');
    const expenses = await db.expenses.where('tripId').equals(tripId).toArray();
    const home = expenses.find((e) => e.need === 'flight:inbound');
    return {
      added,
      refreshed,
      shown,
      stale,
      removed,
      count,
      legs: legs.map((l) => [l.name, l.entry?.hub, l.arrival, l.exit?.hub, l.departure]),
      quote: [home?.needLeg === legs[1]?.id, home?.quote?.amountGBP, home?.skeleton],
      landing: (await db.trips.get(tripId))?.homeward?.hub,
    };
  });
  expect(result).toEqual({
    added: { opportunities: 1, added: 2, refreshed: 0 },
    refreshed: { opportunities: 0, added: 0, refreshed: 2 },
    shown: ['synthetic-a', 'synthetic-b'],
    stale: expect.stringContaining('changed'),
    removed: expect.stringContaining('removed'),
    count: 0,
    legs: [
      ['Verona', 'VRN', '2027-03-12T12:00', undefined, undefined],
      ['TIA', undefined, undefined, 'TIA', '2027-03-14T18:00'],
    ],
    quote: [true, 44, true],
    landing: 'LGW',
  });
});

// Copies from JupyterLab's Tab view used to file each row under "<n>\t<city>",
// a new destination per row. The tidy puts each city back together.
// Family: the tidy keeps every option (by id, and beside one it holds with
// other content), every research entry whole, and each trip on the option it
// chose. Proved over the real paths a late change takes: a choice made
// offline through Choose, an offline edit to a record the tidy removed coming
// back through sync, a write that fails half-way, and a restore of a backup
// taken before the tidy. Repeating it changes nothing.
test('Finder chosen badges, removal warnings and research links use the destination and option pair', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00Z'));
  await page.goto('/');
  const trip = await page.evaluate(
    async (csv) => {
      const { db } = await import('/src/lib/db.ts');
      const { parseFinderCsv } = await import('/src/lib/options.ts');
      const { chooseOption } = await import('/src/lib/opportunities.ts');
      const option = { ...parseFinderCsv(csv).rows[0].option, id: 'shared' };
      const france = {
        id: 'fr',
        city: 'Nantes',
        country: 'France',
        options: [option],
        createdAt: 1,
      };
      await db.opportunities.bulkPut([france, { ...france, id: 'be', country: 'Belgium' }]);
      return (await chooseOption(france, option)).tripId;
    },
    `${HEAD}\n${ROWS.split('\n')[2]}`,
  );
  const warning = async () => {
    const dialog = page.waitForEvent('dialog');
    const click = page.getByRole('button', { name: 'Remove', exact: true }).click();
    const prompt = await dialog;
    const message = prompt.message();
    await prompt.dismiss();
    await click;
    return message;
  };
  await page.goto('/#/opp/fr');
  await expect(page.locator('.opt-diff', { hasText: 'Chosen' })).toHaveAttribute(
    'href',
    `#/trip/${trip}/plan`,
  );
  expect(await warning()).toContain('The trip made from it stays');
  await page.goto('/#/opp/be');
  await expect(page.getByRole('heading', { name: 'Nantes' })).toBeVisible();
  await expect(page.locator('.opt-diff', { hasText: 'Chosen' })).toHaveCount(0);
  expect(await warning()).toMatch(/^Remove .* from the comparison\?$/);
  await page.goto(`/#/trip/${trip}/plan`);
  await expect(page.getByRole('link', { name: /What you know about Nantes/ })).toHaveAttribute(
    'href',
    '#/opp/fr',
  );
  await page.evaluate(async () => {
    const { removeOption } = await import('/src/lib/opportunities.ts');
    await removeOption('fr', 'shared');
  });
  await expect(page.getByRole('link', { name: /What you know about Nantes/ })).toHaveCount(0);
  // Older trips record the destination without recording an option choice.
  await page.evaluate(async (trip) => {
    const { db } = await import('/src/lib/db.ts');
    await db.trips.update(trip, { optionId: undefined });
  }, trip);
  await expect(page.getByRole('link', { name: /What you know about Nantes/ })).toHaveAttribute(
    'href',
    '#/opp/fr',
  );
});

test('tidying numbered duplicates keeps research, options and the chosen trip in one destination', async ({
  makeContext,
}) => {
  const nas = new FakeNas();
  const mac = await device(makeContext, nas);
  const nantesRow = ROWS.split('\n')[2];
  const ids = await mac.evaluate(
    async ([head, row]) => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const { parseFinderCsv } = await import(/* @vite-ignore */ '/src/lib/options.ts');
      const { createTrip, updateTrip } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
      const base = parseFinderCsv(`${head}\n${row}`).rows[0].option;
      const first = { ...base, id: 'opt-31', note: 'The early one, bag in the hold' };
      const put = (id: string, city: string, country: string, at: number, extra: object) =>
        db.opportunities.put({ id, city, country, createdAt: at, options: [], ...extra });
      await put('control', 'Testhaven', 'Portugal', 500, {
        research: 'Bus 16 from the airport',
        options: [{ ...base, id: 'opt-t' }],
      });
      await put('n31', '31\tNantes', 'France', 1_000, {
        research: 'Tram 1 to the château',
        options: [first],
      });
      await put('n32', '32\tNantes', 'Belgium', 1_500, { options: [{ ...base, id: 'opt-32' }] });
      await put('n33', '33\tNantes', 'France', 2_000, {
        research: 'Market at Talensac on Sunday',
        options: [
          { ...base, id: 'opt-33', outFarePP: 22, note: 'Same flights, a week later price' },
          { ...first, id: 'opt-copy' },
          // n31's option, back from an earlier merge with a note of its own.
          { ...first, note: 'The early one, seat by the window' },
        ],
      });
      const planning = await createTrip('custom');
      await updateTrip(planning, { opportunityId: 'n31', optionId: 'opt-31' });
      const other = await createTrip('custom');
      await updateTrip(other, { opportunityId: 'n33', optionId: 'opt-33' });
      return { planning, other };
    },
    [HEAD, nantesRow] as const,
  );
  // A backup from before the tidy, restored at the end.
  const preTidy = await mac.evaluate(() => (window as any).m.buildDataBackup());
  expect((await sync(mac)).ok).toBe(true);
  const phone = await device(makeContext, nas);
  expect((await sync(phone)).ok).toBe(true);
  const tablet = await device(makeContext, nas);
  expect((await sync(tablet)).ok).toBe(true);
  for (const page of [phone, tablet])
    await page.evaluate(async () => {
      (window as any).opps = await import(/* @vite-ignore */ '/src/lib/opportunities.ts');
    });
  // Offline, before they hear of the tidy: the phone chooses the exact copy —
  // an option no trip on the Mac points to — and the tablet edits n33's copy
  // of n31's option, and n33's research.
  await phone.context().setOffline(true);
  const offline = await phone.evaluate(async () => {
    const { db } = (window as any).m;
    const opp = await db.opportunities.get('n33');
    const copy = opp.options.find((o: any) => o.id === 'opt-copy');
    return (await (window as any).opps.chooseOption(opp, copy)).tripId as string;
  });
  await tablet.context().setOffline(true);
  await tablet.evaluate(async () => {
    const { db } = (window as any).m;
    const { putOption, updateOpportunity } = (window as any).opps;
    const opt = (await db.opportunities.get('n33')).options.find((o: any) => o.id === 'opt-31');
    await putOption('n33', { ...opt, note: 'Seat 12A, edited offline' }, opt);
    await updateOpportunity('n33', {
      research: 'Market at Talensac on Sunday\n\nClosed in August',
    });
  });

  const state = (page: import('@playwright/test').Page) =>
    page.evaluate(async () => {
      const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
      const opps = (await db.opportunities.toArray())
        .sort((a: any, b: any) => a.id.localeCompare(b.id))
        .map(({ updatedAt: _u, ...o }: any) => o);
      const trips = (await db.trips.toArray())
        .map((t: any) => [t.opportunityId, t.optionId])
        .sort();
      return { opps, trips };
    });
  const tidyAgain = (page: import('@playwright/test').Page) =>
    page.evaluate(async () => {
      const { tidyDestinations } = await import(/* @vite-ignore */ '/src/lib/opportunities.ts');
      return tidyDestinations();
    });
  const before = await state(mac);

  // A write that fails half-way changes nothing: destinations and trips are one write.
  await mac.goto('/#/');
  const notice = mac.getByRole('region', { name: 'Numbered destinations' });
  await mac.evaluate(() => {
    (window as any).diskFull = () => {
      throw new Error('Disk full');
    };
    (window as any).m.db.trips.hook('updating', (window as any).diskFull);
  });
  await notice.getByRole('button', { name: 'Tidy destinations' }).click();
  await notice.getByRole('button', { name: 'Tidy now' }).click();
  await expect(notice.getByRole('alert')).toContainText('Not tidied:');
  await expect(notice.getByRole('alert')).toContainText('Nothing was changed.');
  expect(await state(mac)).toEqual(before);
  await mac.evaluate(() =>
    (window as any).m.db.trips.hook('updating').unsubscribe((window as any).diskFull),
  );
  await notice.getByRole('button', { name: 'Tidy now' }).click();
  await expect(mac.getByRole('status')).toContainText('1 duplicate merged into 2 destinations');
  await expect(notice).toHaveCount(0);
  const after = await state(mac);
  const byId = (id: string) => after.opps.find((o: any) => o.id === id);
  // One Nantes, France: the oldest record, both research entries, every option
  // with its id and note — the exact copy too, which the phone has chosen, and
  // n33's other note on n31's option, beside it.
  expect(after.opps.map((o: any) => [o.id, o.city, o.country])).toEqual([
    ['control', 'Testhaven', 'Portugal'],
    ['n31', 'Nantes', 'France'],
    ['n32', 'Nantes', 'Belgium'],
  ]);
  expect(byId('n31').research).toBe('Tram 1 to the château\n\n⁂\n\nMarket at Talensac on Sunday');
  const merged = [
    ['opt-31', 'The early one, bag in the hold'],
    ['opt-33', 'Same flights, a week later price'],
    ['opt-copy', 'The early one, bag in the hold'],
    ['opt-31~n33', 'The early one, seat by the window'],
  ];
  expect(byId('n31').options.map((o: any) => [o.id, o.note])).toEqual(merged);
  expect(byId('n32').options).toEqual(before.opps.find((o: any) => o.id === 'n32').options);
  expect(byId('control')).toEqual(before.opps.find((o: any) => o.id === 'control'));
  expect(after.trips).toEqual([
    ['n31', 'opt-31'],
    ['n31', 'opt-33'],
  ]);
  // Each trip's research link opens the one destination.
  for (const trip of [ids.planning, ids.other]) {
    await mac.goto(`/#/trip/${trip}/plan`);
    await mac.getByRole('link', { name: /What you know about Nantes/ }).click();
    await expect(mac).toHaveURL(/#\/opp\/n31$/);
    await expect(mac.locator('.opp-research')).toContainText('Market at Talensac on Sunday');
  }

  // Tidying again changes nothing, and with no numbered name nothing is offered.
  expect(await tidyAgain(mac)).toEqual({ merged: 0, renamed: 0, relinked: 0 });
  expect(await state(mac)).toEqual(after);
  await mac.goto('/#/');
  await expect(mac.getByText('Considering', { exact: true })).toBeVisible();
  await expect(notice).toHaveCount(0);

  // The same Tab-view copy, imported twice, lands in Nantes and adds nothing.
  const copy = `\t${HEAD}\n1\t${nantesRow}\n`;
  for (let round = 0; round < 2; round++) {
    await mac.getByRole('button', { name: 'Add a finder search' }).click();
    const sheet = mac.locator('dialog[open]');
    await sheet.getByText('Or paste the table').click();
    await sheet.getByLabel('Finder table').fill(copy);
    await sheet.getByRole('button', { name: 'Read the table' }).click();
    await sheet.getByRole('button', { name: /^Add 1/ }).click();
    await expect(sheet).toHaveCount(0);
    await expect(mac.getByRole('status')).toContainText('with a fresher fare');
    expect((await state(mac)).opps.map((o: any) => o.id)).toEqual(['control', 'n31', 'n32']);
  }

  // The Mac syncs the tidy before the phone is back. Once it is, the phone's
  // trip names a destination that is gone, so it is offered the repair, which
  // relinks it to where its option now is — the same city, and the option its
  // outbound was chosen from — keeping its id; the Mac then has it.
  expect((await sync(mac)).ok).toBe(true);
  await phone.context().setOffline(false);
  expect((await sync(phone)).ok).toBe(true);
  expect((await state(phone)).trips).toContainEqual(['n33', 'opt-copy']);
  await phone.goto('/#/');
  const phoneNotice = phone.getByRole('region', { name: 'Numbered destinations' });
  await expect(phoneNotice).toContainText('A trip chosen on another device');
  await phoneNotice.getByRole('button', { name: 'Tidy destinations' }).click();
  await phoneNotice.getByRole('button', { name: 'Tidy now' }).click();
  await expect(phone.getByRole('status')).toContainText('1 trip relinked');
  await expect(phoneNotice).toHaveCount(0);
  expect((await sync(phone)).ok).toBe(true);
  expect((await sync(mac)).ok).toBe(true);
  const chosen = [
    ['n31', 'opt-31'],
    ['n31', 'opt-33'],
    ['n31', 'opt-copy'],
  ];
  for (const page of [phone, mac]) expect((await state(page)).trips).toEqual(chosen);

  // The tablet's offline edit outlives the record the tidy removed: back
  // through sync, it is offered again, and tidying keeps the edited option
  // beside both notes Nantes holds for it, and the edited research as an entry
  // of its own.
  await tablet.context().setOffline(false);
  expect((await sync(tablet)).ok).toBe(true);
  expect((await state(tablet)).opps.map((o: any) => o.id)).toContain('n33');
  const lateChooser = await device(makeContext, nas);
  expect((await sync(lateChooser)).ok).toBe(true);
  await lateChooser.context().setOffline(true);
  const ambiguousTrip = await lateChooser.evaluate(async () => {
    const { db } = await import('/src/lib/db.ts');
    const { chooseOption } = await import('/src/lib/opportunities.ts');
    const source = (await db.opportunities.get('n33'))!;
    const edited = source.options.find((option) => option.note === 'Seat 12A, edited offline')!;
    return (await chooseOption(source, edited)).tripId;
  });
  await tablet.goto('/#/');
  const tabletNotice = tablet.getByRole('region', { name: 'Numbered destinations' });
  await tabletNotice.getByRole('button', { name: 'Tidy destinations' }).click();
  await tabletNotice.getByRole('button', { name: 'Tidy now' }).click();
  await expect(tablet.getByRole('status')).toContainText('1 duplicate merged');
  for (const page of [tablet, phone, mac, tablet]) expect((await sync(page)).ok).toBe(true);
  const kept = await state(mac);
  const nantes = kept.opps.find((o: any) => o.id === 'n31');
  expect(nantes.options.map((o: any) => [o.id, o.note])).toEqual([
    ...merged,
    ['opt-31~n33~2', 'Seat 12A, edited offline'],
  ]);
  expect(nantes.research.split('\n\n⁂\n\n')).toEqual([
    'Tram 1 to the château',
    'Market at Talensac on Sunday',
    'Market at Talensac on Sunday\n\nClosed in August',
  ]);
  for (const page of [phone, tablet]) expect(await state(page)).toEqual(kept);
  expect(kept.trips).toEqual(chosen);

  // All three trips open the survivor's research, on the phone as on the Mac.
  for (const trip of [ids.planning, ids.other, offline]) {
    await phone.goto(`/#/trip/${trip}/plan`);
    await phone.getByRole('link', { name: /What you know about Nantes/ }).click();
    await expect(phone).toHaveURL(/#\/opp\/n31$/);
    await expect(phone.locator('.opp-research')).toContainText('Market at Talensac on Sunday');
  }

  // This choice arrives only after both versions have moved. The recorded
  // flights match either option, so both devices must keep the old pair.
  await lateChooser.context().setOffline(false);
  expect((await sync(lateChooser)).ok).toBe(true);
  await lateChooser.goto('/#/');
  await expect(lateChooser.getByRole('region', { name: 'Numbered destinations' })).toHaveCount(0);
  expect(await tidyAgain(lateChooser)).toEqual({ merged: 0, renamed: 0, relinked: 0 });
  await lateChooser.goto(`/#/trip/${ambiguousTrip}/plan`);
  await expect(lateChooser.getByRole('link', { name: /What you know about Nantes/ })).toHaveCount(
    0,
  );
  expect((await state(lateChooser)).trips).toContainEqual(['n33', 'opt-31']);

  // A backup from before the tidy, restored (add only), brings the numbered
  // records back; tidying them again adds nothing and moves no trip.
  await mac.evaluate((backup) => (window as any).m.importBackup(backup), preTidy);
  expect((await state(mac)).opps.map((o: any) => o.id)).toEqual(['control', 'n31', 'n32', 'n33']);
  expect(await tidyAgain(mac)).toEqual({ merged: 1, renamed: 1, relinked: 0 });
  expect(await state(mac)).toEqual(kept);

  // Repeating the tidy, on any device, changes nothing.
  for (const page of [phone, mac, tablet]) {
    const was = await state(page);
    expect(await tidyAgain(page)).toEqual({ merged: 0, renamed: 0, relinked: 0 });
    expect(await state(page)).toEqual(was);
  }
});
