import { describe, it, expect } from 'vitest';
import type { City, Trip } from '../../src/lib/db';
import {
  tripDisplayName,
  tripDateLabel,
  tripDateRange,
  tripShape,
  tripDays,
  tripHotelNights,
  tripStartIso,
  tripEndIso,
  tripsByDate,
  tripCityNames,
  derivedTripFields,
  tripDateSources,
  stopoverShape,
  stopoverNotes,
  legOrderProblem,
  legIssues,
  activeLegId,
  journeyRhythm,
  shortDateSpan,
  isMultiCity,
  knownStayNights,
} from '../../src/lib/trip-shape';
import { rebaseEdit } from '../../src/lib/trips';
import { isIsoDay, wallParts, wallToInstant } from '../../src/lib/tz';

function trip(over: Partial<Trip> = {}): Trip {
  return {
    id: 't',
    name: '',
    type: 'custom',
    startDate: '',
    endDate: '',
    partySize: 2,
    returnFlightAt: '',
    accommodation: false,
    status: 'planning',
    planText: '',
    order: 0,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  };
}

let seq = 0;
function city(over: Partial<City>): City {
  seq += 1;
  return { id: `c${seq}`, tripId: 't', name: '', currency: 'EUR', order: seq, ...over };
}

describe('tripShape — the real trip archetypes', () => {
  it('same-day dash: one city, out and back the same day, no hotel', () => {
    const t = trip();
    const cities = [
      city({
        name: 'Bruges',
        arrival: '2025-06-14T08:00',
        departure: '2025-06-14T21:30',
        sleep: 'none',
        order: 0,
      }),
    ];
    expect(tripShape(t, cities).label).toBe('same-day dash');
    expect(tripDays(t, cities)).toBe(1);
  });

  it('airport sleep: land in the small hours, doze at the airport, fly out that night', () => {
    const t = trip();
    const cities = [
      city({
        name: 'Larnaca',
        arrival: '2025-03-01T01:00',
        departure: '2025-03-01T23:00',
        sleep: 'airport',
        order: 0,
      }),
    ];
    expect(tripShape(t, cities).label).toBe('airport sleep');
  });

  it('Cairo: arrive Wed afternoon, hotel, fly back Fri night → 2-night city break', () => {
    const t = trip();
    const cities = [
      city({
        name: 'Cairo',
        arrival: '2025-01-15T15:00',
        departure: '2025-01-17T21:45',
        sleep: 'hotel',
        order: 0,
      }),
    ];
    expect(tripShape(t, cities).key).toBe('city-break');
    expect(tripHotelNights(t, cities)).toBe(2);
    expect(tripDays(t, cities)).toBe(3);
  });

  it('Rome → Yerevan: airport doze in Rome, then a hotel night in Yerevan → multi-city break', () => {
    const t = trip();
    const cities = [
      city({
        name: 'Rome',
        arrival: '2025-05-10T01:15',
        departure: '2025-05-10T15:40',
        sleep: 'airport',
        order: 0,
      }),
      city({
        name: 'Yerevan',
        currency: 'AMD',
        arrival: '2025-05-10T22:35',
        departure: '2025-05-11T23:30',
        sleep: 'hotel',
        order: 1,
      }),
    ];
    expect(tripShape(t, cities).key).toBe('multi-city-break');
    expect(tripDisplayName(t, cities)).toBe('Rome → Yerevan');
    expect(tripStartIso(t, cities)).toBe('2025-05-10');
    expect(tripEndIso(t, cities)).toBe('2025-05-11');
  });

  it('Barcelona → Bologna: direct out, indirect return via an overnight in Bologna', () => {
    const t = trip();
    const cities = [
      city({
        name: 'Barcelona',
        arrival: '2024-10-07T10:10',
        departure: '2024-10-07T23:25',
        sleep: 'none',
        order: 0,
      }),
      city({
        name: 'Bologna',
        arrival: '2024-10-08T01:10',
        departure: '2024-10-08T22:35',
        sleep: 'hotel',
        order: 1,
      }),
    ];
    expect(tripShape(t, cities).key).toBe('multi-city-break');
    expect(tripDisplayName(t, cities)).toBe('Barcelona → Bologna');
    expect(tripDateLabel(t, cities)).toBe('Oct 2024');
  });

  it('imported trip: no leg times, falls back to stored dates and city name', () => {
    const t = trip({
      name: 'Bergamo (Sept 2025)',
      type: 'custom',
      startDate: '2025-09-12',
      endDate: '2025-09-12',
    });
    const cities = [city({ name: 'Bergamo', order: 0 })];
    expect(tripDisplayName(t, cities)).toBe('Bergamo');
    expect(tripDateLabel(t, cities)).toBe('Sept 2025'); // en-GB abbreviates September as 'Sept'
    // Single day, no hotel info → same-day dash by fallback.
    expect(tripShape(t, cities).label).toBe('same-day dash');
  });

  it('imported trip with accommodation flag but no leg info → city break', () => {
    const t = trip({
      name: 'Vienna',
      accommodation: true,
      startDate: '2024-11-01',
      endDate: '2024-11-03',
    });
    const cities = [city({ name: 'Vienna', order: 0 })];
    expect(tripShape(t, cities).key).toBe('city-break');
  });
});

describe('naming and labels', () => {
  it('manual override wins over the derived name', () => {
    const t = trip({ nameManual: 'Honeymoon' });
    const cities = [city({ name: 'Rome', order: 0 }), city({ name: 'Florence', order: 1 })];
    expect(tripDisplayName(t, cities)).toBe('Honeymoon');
  });

  it('collapses a repeated return city in the name', () => {
    const t = trip();
    const cities = [
      city({ name: 'Larnaca', order: 0 }),
      city({ name: 'Nicosia', order: 1 }),
      city({ name: 'Larnaca', order: 2 }),
    ];
    expect(tripCityNames(cities)).toEqual(['Larnaca', 'Nicosia', 'Larnaca']);
    expect(tripDisplayName(t, cities)).toBe('Larnaca → Nicosia → Larnaca');
  });

  it('spans months and years in the date label', () => {
    const t = trip();
    const across = [
      city({
        name: 'A',
        arrival: '2024-12-30T10:00',
        departure: '2025-01-02T10:00',
        sleep: 'hotel',
        order: 0,
      }),
    ];
    expect(tripDateLabel(t, across)).toBe('Dec 2024 – Jan 2025');
  });

  it('empty trip name falls back gracefully', () => {
    expect(tripDisplayName(trip(), [])).toBe('New trip');
  });
});

it('counts hotel calendar nights independently of arrival and departure hours', () => {
  for (const [arrival, departure, nights] of [
    ['2026-09-01T06:00', '2026-09-02T23:00', 1],
    ['2026-09-01T23:00', '2026-09-03T06:00', 2],
  ] as const) {
    expect(
      tripHotelNights(trip(), [city({ name: 'Test', arrival, departure, sleep: 'hotel' })]),
    ).toBe(nights);
  }
});

describe('derivedTripFields — stored trip dates mirror the legs', () => {
  it('derives dates and the countdown target from leg wall-clock times', () => {
    const legs = [
      city({ arrival: '2026-10-02T09:00', departure: '2026-10-04T18:00', sleep: 'hotel' }),
      city({ arrival: '2026-10-04T21:00', departure: '2026-10-06T07:30', sleep: 'hotel' }),
    ];
    expect(derivedTripFields(trip(), legs)).toEqual({
      startDate: '2026-10-02',
      endDate: '2026-10-06',
      returnFlightAt: '2026-10-06T07:30',
      accommodation: true,
    });
    // Only what changed is returned.
    expect(
      derivedTripFields(
        trip({
          startDate: '2026-10-02',
          endDate: '2026-10-06',
          returnFlightAt: '2026-10-06T07:30',
          accommodation: true,
        }),
        legs,
      ),
    ).toEqual({});
  });

  it('keeps a legacy trip’s stored dates when its legs carry none', () => {
    const legacy = trip({ startDate: '2024-10-03', endDate: '2024-10-06', accommodation: true });
    expect(derivedTripFields(legacy, [city({ name: 'Vienna' })])).toEqual({});
  });

  it('writes newly chosen date sources and keeps independent fields when sources are unchanged', () => {
    const imported = trip({ startDate: '2027-03-10', endDate: '2027-03-15' });
    const legs = [city({ arrival: '2027-03-12', departure: '2027-03-18' })];
    const before = tripDateSources(imported, []);
    const after = tripDateSources(imported, legs);
    expect(derivedTripFields(imported, legs, [before])).toEqual({
      startDate: '2027-03-12',
      endDate: '2027-03-18',
    });
    expect(derivedTripFields(imported, legs, [after])).toEqual({});
    expect(derivedTripFields(imported, legs, [before, after])).toEqual({}); // incoming source already known
    expect(derivedTripFields(imported, [], [after])).toEqual({}); // clearing reveals recorded dates
  });

  // Direction and precision of what is known: a day without a clock still dates the trip.
  it('dates a trip by a departure’s known day while its clock time is not set', () => {
    const verona = city({ name: 'Verona', exit: { hub: 'VRN', day: '2027-03-14' } });
    const out = trip({ outbound: { hub: 'STN', day: '2027-03-12' } });
    expect(derivedTripFields(out, [verona])).toMatchObject({
      startDate: '2027-03-12',
      endDate: '2027-03-14',
    });
    expect([tripStartIso(out, [verona]), tripEndIso(out, [verona])]).toEqual([
      '2027-03-12',
      '2027-03-14',
    ]);
    // Only the flight home known, the way back: that day ends the trip, and
    // when it starts is not known yet — never the same day.
    expect(derivedTripFields(trip(), [verona])).toEqual({ endDate: '2027-03-14' });
    expect([tripStartIso(trip(), [verona]), tripEndIso(trip(), [verona])]).toEqual([
      '',
      '2027-03-14',
    ]);
    // A landing time known, the flight home's clock not: the return day still ends it.
    const landed = city({ ...verona, arrival: '2027-03-12T09:30' });
    expect(derivedTripFields(out, [landed])).toMatchObject({
      startDate: '2027-03-12',
      endDate: '2027-03-14',
    });
    // Once a clock time is set it says the day itself; the kept day is not read.
    const timed = city({ ...verona, departure: '2027-03-13T19:00' });
    expect(
      derivedTripFields(trip({ outbound: { at: '2027-03-12T06:00', day: '2027-03-01' } }), [timed]),
    ).toMatchObject({
      endDate: '2027-03-13',
    });
    // Leaving London is the trip's first day, as landing back is its last.
    expect(
      tripStartIso(trip({ outbound: { at: '2027-03-12T06:00', day: '2027-03-01' } }), [timed]),
    ).toBe('2027-03-12');
  });

  it('clears stale dates and the countdown when the last leg date is removed', () => {
    const stale = trip({
      startDate: '2026-10-02',
      endDate: '2026-10-06',
      returnFlightAt: '2026-10-06T07:30',
    });
    expect(
      derivedTripFields(
        stale,
        [city({ name: 'Vienna' })],
        [
          tripDateSources(stale, [
            city({ arrival: '2026-10-02T10:00', departure: '2026-10-06T07:30' }),
          ]),
        ],
      ),
    ).toEqual({
      startDate: '',
      endDate: '',
      returnFlightAt: '',
    });
  });

  it('starts on a lone arrival and leaves the end unknown until a departure says', () => {
    const legs = [city({ arrival: '2026-10-02T09:00' })];
    expect(derivedTripFields(trip(), legs)).toEqual({
      startDate: '2026-10-02',
    });
    expect(tripDays(trip(), legs)).toBe(0);
  });

  it('is the same in every time zone (string order, not parsed instants)', () => {
    const legs = [city({ arrival: '2026-03-29T01:30', departure: '2026-03-29T02:30' })];
    // 02:30 doesn't exist in London that night (clocks go forward); a parsed
    // Date would shift it. The stored target must stay as written.
    expect(derivedTripFields(trip(), legs).returnFlightAt).toBe('2026-03-29T02:30');
  });
});

describe('two-city stopover (derived, never stored)', () => {
  const legs = (firstSleep: 'hotel' | 'none', ticket?: 'outbound' | 'return') => [
    city({
      id: 'a',
      name: 'Bologna',
      order: 0,
      sleep: firstSleep,
      exit: ticket ? { throughTicket: ticket } : undefined,
    }),
    city({
      id: 'b',
      name: 'Barcelona',
      order: 1,
      sleep: firstSleep === 'hotel' ? 'none' : 'hotel',
    }),
  ];

  it('names all four scenarios from the night and the hop ticket', () => {
    expect(stopoverShape(trip(), legs('none', 'outbound'))?.scenario).toBe(1);
    expect(stopoverShape(trip(), legs('hotel', 'outbound'))?.scenario).toBe(2);
    expect(stopoverShape(trip(), legs('none', 'return'))?.scenario).toBe(3);
    expect(stopoverShape(trip(), legs('hotel', 'return'))?.scenario).toBe(4);
    expect(tripShape(trip(), legs('none', 'outbound')).label).toBe(
      'two-city stopover 1 · out via Bologna, night in Barcelona',
    );
    expect(tripShape(trip(), legs('none', 'return')).label).toBe(
      'two-city stopover 3 · back via Barcelona, night in Barcelona',
    );
  });

  it('a plain two-city break on separate tickets is not a stopover', () => {
    expect(stopoverShape(trip(), legs('none'))).toBeUndefined();
    expect(tripShape(trip(), legs('none')).key).toBe('multi-city-break');
    expect(tripShape(trip({ preset: 'two-city' }), legs('none')).label).toBe(
      'two-city stopover · Bologna → Barcelona, night in Barcelona',
    );
  });

  it('notes, without blocking, a hop that drifts from the pattern', () => {
    const cs = legs('none', 'outbound');
    cs[0].arrival = '2026-10-16T12:30';
    cs[0].departure = '2026-10-16T16:00';
    const notes = stopoverNotes(trip(), cs).map((n) => n.message);
    expect(notes[0]).toMatch(/Landing in Bologna at 12:30/);
    expect(notes[1]).toMatch(/Leaving Bologna at 16:00/);
  });
});

describe('chronology', () => {
  it('flags a departure before its arrival, with repair guidance', () => {
    const c = city({ name: 'Rome', arrival: '2026-10-16T09:00', departure: '2026-10-15T21:00' });
    expect(legOrderProblem(c)).toMatch(/Rome: departure \(Thu 15 Oct, 21:00\) is before arrival/);
    expect(legIssues(trip(), [c])[0].kind).toBe('order');
  });

  it('compares across legs on real instants (a westward hop is fine)', () => {
    // Leave Athens 07:00 (04:00Z), land Lisbon 08:45 (07:45Z): later on the clock and in time.
    // Leave Athens 07:00, land Lisbon 06:50 local (05:50Z): earlier on the clock, still after.
    const athens = city({
      id: 'ath',
      name: 'Athens',
      order: 0,
      arrival: '2026-06-01T09:00',
      departure: '2026-06-02T07:00',
      tz: 'Europe/Athens',
    });
    const lisbon = city({
      id: 'lis',
      name: 'Lisbon',
      order: 1,
      arrival: '2026-06-02T06:50',
      departure: '2026-06-02T21:00',
      tz: 'Europe/Lisbon',
    });
    expect(legIssues(trip(), [athens, lisbon])).toEqual([]);
    lisbon.arrival = '2026-06-02T05:30'; // 04:30Z: half an hour after leaving Athens — fine
    expect(legIssues(trip(), [athens, lisbon])).toEqual([]);
    lisbon.arrival = '2026-06-02T04:00'; // 03:00Z: before leaving Athens
    expect(legIssues(trip(), [athens, lisbon])[0]).toMatchObject({
      cityId: 'lis',
      kind: 'overlap',
    });
  });

  it('finds the leg you are in', () => {
    const a = city({
      id: 'a',
      order: 0,
      arrival: '2026-06-01T09:00',
      departure: '2026-06-01T19:00',
      tz: 'Europe/Rome',
    });
    const b = city({
      id: 'b',
      order: 1,
      arrival: '2026-06-01T21:00',
      departure: '2026-06-02T19:00',
      tz: 'Europe/Rome',
    });
    expect(activeLegId([a, b], Date.parse('2026-06-01T12:00Z'))).toBe('a');
    expect(activeLegId([a, b], Date.parse('2026-06-01T18:00Z'))).toBe('b');
    expect(activeLegId([a, b], Date.parse('2026-05-01T12:00Z'))).toBe('a');
    expect(activeLegId([a, b], Date.parse('2026-07-01T12:00Z'))).toBe('b');
  });
});

describe('journey card', () => {
  it('reads the rhythm and dates of a multi-city trip', () => {
    const cs = [
      city({
        name: 'Bologna',
        order: 0,
        arrival: '2026-10-16T09:00',
        departure: '2026-10-16T19:00',
        sleep: 'none',
      }),
      city({
        name: 'Barcelona',
        order: 1,
        arrival: '2026-10-16T21:00',
        departure: '2026-10-17T21:00',
        sleep: 'hotel',
      }),
    ];
    expect(journeyRhythm(cs)).toEqual([
      { name: 'Bologna', part: 'day' },
      { name: 'Barcelona', part: '1 night' },
    ]);
    expect(shortDateSpan(trip(), cs)).toBe('16–17 Oct');
    expect(isMultiCity(cs)).toBe(true);
    expect(isMultiCity([cs[0], { ...cs[0], id: 'x' }])).toBe(false);
  });
});

describe('each known travel day, with the end it speaks for', () => {
  it('spans from leaving London to landing back, not only the days in the city', () => {
    // Out on the 1st, in Verona from the small hours of the 2nd to late on the
    // 3rd, back in London after midnight on the 4th.
    const t = trip({
      outbound: { at: '2027-03-01T23:30', tz: 'Europe/London' },
      homeward: { at: '2027-03-04T00:40', tz: 'Europe/London' },
    });
    const legs = [
      city({ tz: 'Europe/Rome', arrival: '2027-03-02T02:30', departure: '2027-03-03T23:00' }),
    ];
    expect(derivedTripFields(t, legs)).toMatchObject({
      startDate: '2027-03-01',
      endDate: '2027-03-04',
    });
    expect(tripDays(t, legs)).toBe(4);
  });

  it('writes a lone day to its own end only, and never calls it a one-day trip', () => {
    const out = trip({ outbound: { day: '2027-03-12' } });
    expect([tripStartIso(out, []), tripEndIso(out, [])]).toEqual(['2027-03-12', '']);
    expect(derivedTripFields(out, [])).toEqual({ startDate: '2027-03-12' });
    const home = trip({ homeward: { at: '2027-03-14T22:00' } });
    expect([tripStartIso(home, []), tripEndIso(home, [])]).toEqual(['', '2027-03-14']);
    for (const t of [out, home]) {
      expect(tripDays(t, [])).toBe(0);
      expect(tripShape(t, []).key).not.toBe('same-day');
    }
    expect(shortDateSpan(out, [])).toBe('from 12 Mar');
    expect(shortDateSpan(home, [])).toBe('until 14 Mar');
    expect(tripDateRange(out, [])).toBe('From 12 Mar');
    expect(tripDateRange(home, [])).toBe('Until 14 Mar');
    expect(tripDateLabel(home, [])).toBe('Mar 2027');
    const dated = trip({ startDate: '2027-03-13' });
    const blank = trip();
    expect(tripsByDate([blank, dated, home, out], [], 'oldest')).toEqual([out, dated, home, blank]);
    expect(tripsByDate([blank, dated, home, out], [], 'newest')).toEqual([home, dated, out, blank]);
  });

  it('reads no date that is not a real one, wherever it is read', () => {
    for (const bad of ['2027-13-01', '2027-02-30', '2027-04-31T10:00', '2027-03-01T24:00'])
      expect([
        isIsoDay(bad.slice(0, 10)) && bad.length === 10,
        wallToInstant(bad, 'Europe/Rome'),
        wallParts(bad),
      ]).toEqual([false, undefined, undefined]);
    expect(isIsoDay('2028-02-29')).toBe(true);
    const t = trip({ outbound: { day: '2027-13-01' }, homeward: { at: '2027-02-30T10:00' } });
    expect([tripStartIso(t, []), tripEndIso(t, [])]).toEqual(['', '']);
  });

  it('counts no night for a stay that leaves before it arrives', () => {
    const c = { tz: 'Europe/Rome', arrival: '2027-03-12T18:00' };
    expect(knownStayNights({ ...c, departure: '2027-03-11T10:00' })).toBeUndefined();
    expect(knownStayNights({ ...c, departure: '2027-03-14T10:00' })).toBe(2);
    expect(knownStayNights({ ...c, departure: '2027-03-12T23:00' })).toBe(1);
  });
});

describe('an editor saves what it changed, onto the record as it is now', () => {
  const opened = { ref: 'OLD', hub: 'STN', notes: 'gate 4' };

  it('keeps what changed elsewhere since it opened, and applies its own edits and clears', () => {
    const now = { ...opened, ref: 'NEW', checkedIn: true };
    const edited = { ...opened, hub: 'LTN', notes: undefined };
    expect(rebaseEdit(opened, edited, now)).toEqual({ ref: 'NEW', hub: 'LTN', checkedIn: true });
  });

  it('refuses to combine independently edited parts of one quoted fare', () => {
    const opened = { gbp: 20, ccy: 'EUR', local: 24, note: '' };
    const now = { ...opened, gbp: 18 };
    const group: (keyof typeof opened)[][] = [['gbp', 'ccy', 'local']];
    expect(() => rebaseEdit(opened, { ...opened, ccy: 'USD' }, now, group)).toThrow(
      'changed elsewhere',
    );
    expect(rebaseEdit(opened, { ...opened, note: 'ticket' }, now, group)).toEqual({
      ...now,
      note: 'ticket',
    });
  });

  it('refuses a field changed both here and there, naming it', () => {
    const now = { ...opened, ref: 'NEW' };
    expect(() => rebaseEdit(opened, { ...opened, ref: 'MINE' }, now)).toThrow('(ref)');
    // The same change made in both places is no clash.
    expect(rebaseEdit(opened, { ...opened, ref: 'NEW' }, now)).toEqual(now);
  });
});

it('uses only an itinerary end to date that end and only a clock to time an alert', () => {
  const first = city({ id: 'a', order: 0, departure: '2027-03-13T18:00' });
  const last = city({
    id: 'b',
    name: 'Tirana',
    order: 1,
    arrival: '2027-03-14T09:00',
    sleep: 'hotel',
  });
  const t = trip({ outbound: { day: '2027-03-12' } });
  expect([
    tripStartIso(t, [last, first]),
    tripEndIso(t, [last, first]),
    tripDays(t, [last, first]),
  ]).toEqual(['2027-03-12', '', 0]);
  expect(
    derivedTripFields(
      { ...t, returnFlightAt: first.departure! },
      [last, first],
      [tripDateSources(t, [first])],
    ),
  ).toMatchObject({ returnFlightAt: '' });
  expect(tripShape(t, [last]).label).toBe('city break');
  expect(journeyRhythm([last])[0].part).toBe('hotel stay');
  expect(legOrderProblem({ ...last, departure: '2027-03-14' })).toBeUndefined();
  expect(legIssues(trip(), [first, { ...last, arrival: '2027-03-13' }])).toEqual([]);
  for (const wall of ['2027-03-12Txx:xx', '2027-03-12T03:02bad'])
    expect(wallToInstant(wall, 'Europe/London')).toBeUndefined();
});
