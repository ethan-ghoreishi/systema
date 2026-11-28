import { describe, it, expect } from 'vitest';
import {
  compareCities,
  dataQuality,
  destTransferByCity,
  hotelNightCost,
  transitRows,
  tripRhythm,
  ukTransferByAirport,
} from '../../src/lib/insights';
import type { City, Expense, Stop, Trip } from '../../src/lib/db';

function trip(over: Partial<Trip>): Trip {
  return {
    id: 't',
    name: '',
    type: 'custom',
    startDate: '',
    endDate: '',
    partySize: 2,
    returnFlightAt: '',
    accommodation: false,
    status: 'done',
    planText: '',
    order: 0,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  };
}

let seq = 0;
function exp(over: Partial<Expense>): Expense {
  seq += 1;
  return {
    id: `e${seq}`,
    tripId: 't',
    cityId: null,
    date: '2024-10-01',
    destination: 'Vienna',
    category: 'Food',
    subcategory: 'Snacks',
    description: '',
    paymentMethod: '',
    amountGBP: 0,
    amountLocal: 0,
    notes: '',
    currency: 'EUR',
    fxRate: null,
    skeleton: false,
    order: seq,
    createdAt: 0,
    ...over,
  };
}

const city = (over: Partial<City>): City => ({
  id: 'c',
  tripId: 't',
  name: 'Vienna',
  currency: 'EUR',
  order: 0,
  ...over,
});

describe('compareCities', () => {
  // Two-city trip with leg times, plus an imported single-city trip without.
  const trips = [
    trip({ id: 'x', partySize: 2 }),
    trip({ id: 'v', startDate: '2024-10-01', endDate: '2024-10-03' }),
  ];
  const cities = [
    city({
      id: 'blq',
      tripId: 'x',
      name: 'Bologna',
      order: 0,
      arrival: '2026-10-16T09:00',
      departure: '2026-10-16T21:00',
      tz: 'Europe/Rome',
    }),
    city({
      id: 'bcn',
      tripId: 'x',
      name: 'Barcelona',
      order: 1,
      arrival: '2026-10-16T22:00',
      departure: '2026-10-17T22:00',
      tz: 'Europe/Madrid',
    }),
    city({ id: 'vie', tripId: 'v', name: 'Vienna' }),
  ];
  const expenses = [
    exp({ tripId: 'x', cityId: 'blq', destination: 'Bologna', amountGBP: 30 }), // half a day
    exp({ tripId: 'x', destination: 'Barcelona', amountGBP: 40 }), // linked by name
    exp({
      tripId: 'x',
      destination: 'Bologna/Barcelona',
      category: 'Transportation',
      subcategory: 'Flight',
      amountGBP: 200,
    }),
    exp({ tripId: 'v', destination: 'Vienna', amountGBP: 90 }),
    exp({
      tripId: 'x',
      cityId: 'bcn',
      category: 'Transportation',
      subcategory: 'Airport Transfer (Abroad)',
      description: 'Aerobús',
      amountGBP: 12,
    }),
  ];

  it('uses real leg time and never splits shared spend into cities', () => {
    const { rows } = compareCities(trips, cities, expenses, [], 'perDay');
    const byName = Object.fromEntries(rows.map((r) => [r.name, r]));
    expect(byName.Bologna.value).toBe(60); // £30 over 12 hours
    expect(byName.Barcelona.value).toBe(52); // (£40 + £12) over 24 hours; the £200 flight isn't in it
    expect(byName.Vienna).toMatchObject({ value: 30, approximate: true, thin: true }); // 3 calendar days
  });

  it('names the cities it has no data for, and ranks without calling one best', () => {
    const r = compareCities(trips, cities, expenses, [], 'transferPP');
    expect(r.rows).toEqual([
      { name: 'Barcelona', value: 6, visits: 1, days: 1, thin: true, approximate: false },
    ]);
    expect(r.missing).toEqual(['Bologna', 'Vienna']);
  });

  it('discloses what the numbers rest on', () => {
    const q = dataQuality(trips, cities, [
      ...expenses,
      exp({ tripId: 'v', destination: 'Graz', amountGBP: 5 }),
    ]);
    expect(q.shared).toEqual({ count: 1, total: 200 });
    expect(q.unlinked).toEqual({ count: 1, total: 5 });
    expect(q.legsTimed).toBe(2);
    expect(q.legs).toBe(3);
  });

  it('reports airport transfers per person with the plan beside them', () => {
    const withPlan = cities.map((c) =>
      c.id === 'bcn'
        ? { ...c, exit: { transport: 'Aerobús', journeyMin: 35, notes: 'Buy at the stop' } }
        : c,
    );
    expect(transitRows(trips, withPlan, expenses)).toEqual([
      expect.objectContaining({
        city: 'Barcelona',
        mode: 'Aerobús',
        costPP: 6,
        journeyMin: 35,
        notes: 'Buy at the stop',
      }),
    ]);
  });

  it('reads a trip rhythm: planned against visited, off-plan, rides, slack', () => {
    const stops: Stop[] = ['a', 'b', 'c'].map((id, i) => ({
      id,
      tripId: 'x',
      cityId: 'blq',
      name: id,
      notes: '',
      checklist: [],
      visited: i < 2,
      order: i,
      createdAt: 0,
    }));
    const rides = [
      exp({
        tripId: 'x',
        category: 'Transportation',
        subcategory: 'Local Transport (Abroad)',
        amountGBP: 2,
      }),
    ];
    const [r] = tripRhythm(trips, cities, [...expenses, ...rides], stops, [
      {
        id: 'm',
        tripId: 'x',
        cityId: 'blq',
        title: 'Concert',
        note: '',
        at: 1,
        stopId: null,
        createdAt: 1,
      },
      // Part of a planned stop: it happened inside the plan, not off it.
      {
        id: 'm2',
        tripId: 'x',
        cityId: 'blq',
        title: 'The guide stopped mid-sentence',
        note: '',
        at: 2,
        stopId: 'a',
        createdAt: 2,
      },
    ]);
    expect(
      tripRhythm(
        trips,
        cities,
        [],
        stops.map((s) => ({ ...s, offPlan: true })),
        [],
      )[0],
    ).toMatchObject({ planned: 0, visited: 2 });
    expect(r).toMatchObject({
      planned: 3,
      visited: 2,
      offPlan: 1,
      rides: 1,
      departures: 2,
      slackMin: 105,
    });
  });
});

// The question the traveller has re-answered by hand on every trip: what does
// getting to Stansted cost? No historic trip carries a structured departure,
// so the airport is read from the transfer's own description — exactly as the
// ledger writes it.
describe('what the London airports have cost', () => {
  const trips = [trip({ id: 'a', partySize: 2 }), trip({ id: 'b', partySize: 2 })];
  const rows = [
    exp({
      tripId: 'a',
      subcategory: 'Airport Transfer (UK)',
      description: 'London to Stansted Airport Bus Tickets (Return)',
      amountGBP: 25.16,
    }),
    exp({
      tripId: 'a',
      subcategory: 'Airport Transfer (UK)',
      description: 'Stansted Airport to London Bus Tickets',
      amountGBP: 11.9,
    }),
    exp({
      tripId: 'b',
      subcategory: 'Airport Transfer (UK)',
      description: 'London to Gatwick Airport Train Tickets',
      amountGBP: 21.4,
    }),
    // Names no airport: left out rather than attributed to a guess.
    exp({
      tripId: 'b',
      subcategory: 'Airport Transfer (UK)',
      description: 'Home to Baker Street Station Underground Tickets',
      amountGBP: 5.8,
    }),
  ];

  it('halves a return, divides by the party, and keeps the airport apart', () => {
    const by = ukTransferByAirport(trips, rows);
    // £25.16 return for two = £6.29 each one way; £11.90 one way for two = £5.95.
    expect(by.STN).toMatchObject({ perPerson: 6.12, samples: 2, low: 5.95, high: 6.29 });
    expect(by.LGW).toMatchObject({ perPerson: 10.7, samples: 1 });
    expect(Object.keys(by).sort()).toEqual(['LGW', 'STN']);
  });

  it('uses the departure airport on the trip when the row names none', () => {
    const by = ukTransferByAirport(
      [trip({ id: 'c', partySize: 2, outbound: { hub: 'LTN' } })],
      [
        exp({
          tripId: 'c',
          subcategory: 'Airport Transfer (UK)',
          description: 'Coach to the airport',
          amountGBP: 20.4,
        }),
      ],
    );
    expect(by.LTN?.perPerson).toBe(10.2);
  });

  // The app's own return transfer is one journey home, not half a round trip:
  // the words "— return" name the direction, and only "(Return)" — the way the
  // spending sheet wrote it — ever meant both.
  it('never halves a transfer the app stamped, whatever its description says', () => {
    const by = ukTransferByAirport(
      [trip({ id: 'e', partySize: 2, outbound: { hub: 'STN' }, homeward: { hub: 'STN' } })],
      [
        exp({
          tripId: 'e',
          subcategory: 'Airport Transfer (UK)',
          description: 'Airport transfer (UK) — return',
          need: 'transfer-uk:back',
          notes: 'Stansted',
          amountGBP: 24,
        }),
      ],
    );
    expect(by.STN?.perPerson).toBe(12);
  });

  // One ticket for both directions, bought once: £24 for two is £6 a journey,
  // not £12. The app records a return ticket the way the sheet always has.
  it('halves a return ticket the app recorded as one', () => {
    const by = ukTransferByAirport(
      [trip({ id: 'g', partySize: 2, outbound: { hub: 'STN' }, homeward: { hub: 'STN' } })],
      [
        exp({
          tripId: 'g',
          subcategory: 'Airport Transfer (UK)',
          description: 'Airport transfer (UK) (Return)',
          need: 'transfer-uk:out',
          amountGBP: 24,
        }),
      ],
    );
    expect(by.STN?.perPerson).toBe(6);
  });

  // The ride home arrives wherever the flight home landed, which the trip now
  // records — a different airport from the one it set off from, often enough.
  it('attributes the ride home to the airport it actually lands at', () => {
    const by = ukTransferByAirport(
      [trip({ id: 'h', partySize: 2, outbound: { hub: 'STN' }, homeward: { hub: 'LHR' } })],
      [
        exp({
          tripId: 'h',
          subcategory: 'Airport Transfer (UK)',
          description: 'Airport transfer (UK) — return',
          need: 'transfer-uk:back',
          notes: 'Outbound was Stansted',
          amountGBP: 30,
        }),
      ],
    );
    expect(by.LHR?.perPerson).toBe(15);
    expect(by.STN).toBeUndefined();
  });

  // Nothing records where it landed: better silent than wrong.
  it('leaves the ride home out when the row names no airport', () => {
    const by = ukTransferByAirport(
      [trip({ id: 'f', partySize: 2, outbound: { hub: 'STN' } })],
      [
        exp({
          tripId: 'f',
          subcategory: 'Airport Transfer (UK)',
          description: 'Airport transfer (UK) — return',
          need: 'transfer-uk:back',
          amountGBP: 24,
        }),
      ],
    );
    expect(by).toEqual({});
  });

  it('keeps a combined fare out when only one airport is recorded', () => {
    const onlyOut = trip({ id: 'f', partySize: 2, outbound: { hub: 'STN' } });
    const combined = exp({
      tripId: onlyOut.id,
      subcategory: 'Airport Transfer (UK)',
      description: 'Coach (Return)',
      notes: 'Outbound was Stansted',
      amountGBP: 24,
    });
    expect(ukTransferByAirport([onlyOut], [combined])).toEqual({});
    expect(ukTransferByAirport([onlyOut], [{ ...combined, need: 'transfer-uk:out' }])).toEqual({});
    expect(
      ukTransferByAirport([onlyOut], [{ ...combined, description: 'Luton and Gatwick coach' }]),
    ).toEqual({});
  });

  it('takes the middle, so a voucher or a taxi does not become the usual fare', () => {
    const by = ukTransferByAirport(
      [trip({ id: 'd', partySize: 2 })],
      [7.2, 24.6, 25.16].map((amountGBP) =>
        exp({
          tripId: 'd',
          subcategory: 'Airport Transfer (UK)',
          description: 'London to Luton Airport Train+Shuttle Tickets',
          amountGBP,
        }),
      ),
    );
    expect(by.LTN?.perPerson).toBe(12.3);
  });

  it('has nothing to say with no history, rather than saying zero', () => {
    expect(ukTransferByAirport(trips, [])).toEqual({});
    expect(hotelNightCost(trips, [], [])).toBeNull();
  });
});

describe('what a hotel night has cost', () => {
  it('divides the stay by the nights its legs actually slept', () => {
    const trips = [
      trip({ id: 'h', partySize: 2, accommodation: true }),
      trip({ id: 'i', partySize: 2, accommodation: true }),
    ];
    const legs = [
      city({
        id: 'h1',
        tripId: 'h',
        name: 'Cairo',
        sleep: 'hotel',
        arrival: '2026-01-14T15:00',
        departure: '2026-01-16T18:00',
      }),
      city({ id: 'i1', tripId: 'i', name: 'Fes', sleep: 'hotel' }),
    ];
    const rows = [
      exp({
        tripId: 'h',
        destination: 'Cairo',
        category: 'Accommodation',
        subcategory: 'Hotel',
        amountGBP: 43.2,
      }),
      exp({
        tripId: 'i',
        destination: 'Fes',
        category: 'Accommodation',
        subcategory: 'Hotel',
        amountGBP: 27.4,
      }),
    ];
    // Cairo: £43.20 over two nights = £21.60. Fes has no dates: a stay of
    // unknown length, so £27.40 is no figure for a night.
    expect(hotelNightCost(trips, legs, rows)).toMatchObject({
      perPerson: 21.6,
      samples: 1,
      low: 21.6,
      high: 21.6,
    });
  });

  it('prices each stay by what was paid for that stay alone', () => {
    const two = [trip({ id: 't', partySize: 2, accommodation: true })];
    const night = (id: string, day: string) =>
      city({
        id,
        tripId: 't',
        name: id,
        sleep: 'hotel',
        arrival: `${day}T15:00`,
        departure: `2026-01-${String(Number(day.slice(-2)) + 1).padStart(2, '0')}T10:00`,
      });
    const legs = [night('a', '2026-01-14'), night('b', '2026-01-15')];
    const room = (over: Partial<Expense>) =>
      exp({ tripId: 't', category: 'Accommodation', subcategory: 'Hotel', ...over });
    // £100 for the first night, nothing yet for the second: £100 a night, never £50.
    expect(hotelNightCost(two, legs, [room({ cityId: 'a', amountGBP: 100 })])).toMatchObject({
      perPerson: 100,
      samples: 1,
    });
    // Booked through the second's need: that stay's.
    expect(
      hotelNightCost(two, legs, [
        room({ cityId: 'a', amountGBP: 100 }),
        room({ cityId: null, need: 'hotel:b', amountGBP: 80 }),
      ]),
    ).toMatchObject({ perPerson: 90, samples: 2, low: 80, high: 100 });
    // Money that cannot be told apart between the two stays is neither's.
    expect(hotelNightCost(two, legs, [room({ cityId: null, amountGBP: 180 })])).toBeNull();
    // An older trip with no legs, a hotel, and dates: one stay as long as them.
    const old = [
      trip({
        id: 'o',
        partySize: 2,
        accommodation: true,
        startDate: '2024-10-03',
        endDate: '2024-10-06',
      }),
    ];
    expect(
      hotelNightCost(old, [], [exp({ tripId: 'o', category: 'Accommodation', amountGBP: 150 })]),
    ).toMatchObject({ perPerson: 50, samples: 1 });
    // …and without dates, no length to divide by.
    expect(
      hotelNightCost(
        [trip({ id: 'o', partySize: 2, accommodation: true })],
        [],
        [exp({ tripId: 'o', category: 'Accommodation', amountGBP: 150 })],
      ),
    ).toBeNull();
  });

  it('counts a room-night only from that stay’s own money, over nights it really lasted', () => {
    const two = [trip({ id: 't', partySize: 2, accommodation: true })];
    const room = (over: Partial<Expense>) =>
      exp({ tripId: 't', category: 'Accommodation', subcategory: 'Hotel', ...over });
    const verona = city({
      id: 'vr',
      tripId: 't',
      name: 'Verona',
      sleep: 'hotel',
      arrival: '2027-03-12T15:00',
      departure: '2027-03-13T10:00',
    });
    const tirana = city({ id: 'ti', tripId: 't', name: 'Tirana', sleep: 'none' });
    // £120 paid for Tirana is not a night in Verona, though Verona is the one stay.
    expect(
      hotelNightCost(two, [verona, tirana], [room({ cityId: 'ti', amountGBP: 120 })]),
    ).toBeNull();
    expect(
      hotelNightCost(
        two,
        [verona, tirana],
        [room({ cityId: 'ti', amountGBP: 120 }), room({ cityId: 'vr', amountGBP: 90 })],
      ),
    ).toMatchObject({ perPerson: 90, samples: 1 });
    for (const destination of ['Tirana', 'Elsewhere'])
      expect(
        hotelNightCost(two, [verona, tirana], [room({ destination, amountGBP: 120 })]),
      ).toBeNull();
    expect(
      hotelNightCost(two, [verona, tirana], [room({ destination: 'Verona', amountGBP: 90 })]),
    ).toMatchObject({ perPerson: 90 });
    // Money naming no place is the one stay's, as before.
    expect(
      hotelNightCost(
        two,
        [verona, tirana],
        [room({ cityId: null, destination: '', amountGBP: 70 })],
      ),
    ).toMatchObject({
      perPerson: 70,
    });
    // A stay that leaves before it arrives has no length to divide by.
    const reversed = { ...verona, departure: '2027-03-11T10:00' };
    expect(hotelNightCost(two, [reversed], [room({ cityId: 'vr', amountGBP: 90 })])).toBeNull();
  });
});

// A figure that says "the middle of 3 past visits (£3–£9)" has to be exactly
// that: the comparison screen answers a different question, with a mean and no
// spread, and borrowing its answer put a claim on the card the data did not make.
describe('what a transfer in a city has really cost', () => {
  const trips = [
    trip({ id: 'r1', partySize: 2 }),
    trip({ id: 'r2', partySize: 2 }),
    trip({ id: 'r3', partySize: 1 }),
  ];
  const cities = [
    city({ id: 'c1', tripId: 'r1', name: 'Faro' }),
    city({ id: 'c2', tripId: 'r2', name: 'Faro' }),
    city({ id: 'c3', tripId: 'r3', name: 'Faro' }),
  ];
  const rows = [
    exp({ tripId: 'r1', cityId: 'c1', subcategory: 'Airport Transfer (Abroad)', amountGBP: 6 }),
    exp({ tripId: 'r2', cityId: 'c2', subcategory: 'Airport Transfer (Abroad)', amountGBP: 18 }),
    exp({ tripId: 'r3', cityId: 'c3', subcategory: 'Airport Transfer (Abroad)', amountGBP: 8 }),
  ];

  it('is the middle of the visits that logged one, with their real spread', () => {
    const by = destTransferByCity(trips, cities, rows, []);
    // £3, £9 and £8 each: the middle is £8, not the £6.67 mean.
    expect(by.faro).toMatchObject({ perPerson: 8, samples: 3, low: 3, high: 9 });
  });

  it('says nothing about a city that never logged one', () => {
    expect(destTransferByCity(trips, cities, [], [])).toEqual({});
  });
});

it('uses booked coverage independently of supplier wording and attributes legacy returns', () => {
  const there = trip({
    id: 'both',
    partySize: 2,
    outbound: { hub: 'STN' },
    homeward: { hub: 'STN', coveredBy: 'transfer-uk:out' },
  });
  const different = trip({
    id: 'different',
    partySize: 2,
    outbound: { hub: 'LTN' },
    homeward: { hub: 'LGW' },
  });
  const transfer = (tripId: string, description: string, amountGBP: number, need?: string) =>
    exp({ tripId, description, amountGBP, subcategory: 'Airport Transfer (UK)', need });
  const facts = ukTransferByAirport(
    [there, different],
    [
      transfer(there.id, 'National Express', 24, 'transfer-uk:out'),
      transfer(different.id, 'Airport transfer (UK) — return', 28),
      transfer(different.id, 'Airport transfer (UK) (Return)', 80),
    ],
  );
  expect(facts.STN?.perPerson).toBe(6);
  expect(facts.LGW?.perPerson).toBe(14);
  expect(facts.LTN).toBeUndefined();
});
