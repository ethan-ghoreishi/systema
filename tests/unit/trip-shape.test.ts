import { describe, it, expect } from 'vitest';
import type { City, Trip } from '../../src/lib/db';
import {
  tripDisplayName,
  tripDateLabel,
  tripShape,
  tripDays,
  tripHotelNights,
  tripStartIso,
  tripEndIso,
  tripCityNames,
  derivedTripFields,
  stopoverShape,
  stopoverNotes,
  legOrderProblem,
  legIssues,
  activeLegId,
  journeyRhythm,
  shortDateSpan,
  isMultiCity,
} from '../../src/lib/trip-shape';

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
    // Only the flight home known, the way back: that day is the trip's.
    expect(derivedTripFields(trip(), [verona])).toMatchObject({
      startDate: '2027-03-14',
      endDate: '2027-03-14',
    });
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
    expect(
      tripStartIso(trip({ outbound: { at: '2027-03-12T06:00', day: '2027-03-01' } }), [timed]),
    ).toBe('2027-03-13');
  });

  it('clears stale dates and the countdown when the last leg date is removed', () => {
    const stale = trip({
      startDate: '2026-10-02',
      endDate: '2026-10-06',
      returnFlightAt: '2026-10-06T07:30',
    });
    expect(derivedTripFields(stale, [city({ name: 'Vienna' })], true)).toEqual({
      startDate: '',
      endDate: '',
      returnFlightAt: '',
    });
  });

  it('ends on the last arrival when no departure is set yet', () => {
    expect(derivedTripFields(trip(), [city({ arrival: '2026-10-02T09:00' })])).toMatchObject({
      startDate: '2026-10-02',
      endDate: '2026-10-02',
    });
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
