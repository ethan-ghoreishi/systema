import { describe, it, expect } from 'vitest';
import type { City, DepartPlan, Trip } from '../../src/lib/db';
import {
  departuresIcs,
  homeJourney,
  homeUntil,
  nextDeparture,
  readiness,
  stageAt,
  tripDepartures,
} from '../../src/lib/readiness';
import { legIssues } from '../../src/lib/trip-shape';

const Z = (s: string) => Date.parse(`${s}Z`);
const MIN = 60_000;

const trip = (over: Partial<Trip> = {}): Trip => ({
  id: 't',
  name: '',
  type: 'weekend',
  startDate: '',
  endDate: '',
  partySize: 2,
  returnFlightAt: '',
  accommodation: true,
  status: 'active',
  planText: '',
  order: 0,
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

// Barcelona → Bologna, home from Bologna (each leg in its own zone).
const cities: City[] = [
  {
    id: 'bcn',
    tripId: 't',
    name: 'Barcelona',
    currency: 'EUR',
    order: 0,
    arrival: '2026-10-16T09:00',
    departure: '2026-10-16T19:00',
    tz: 'Europe/Madrid',
    exit: { hub: 'BCN', journeyMin: 35, bufferMin: 90, contingencyMin: 15, transport: 'Aerobús' },
  },
  {
    id: 'blq',
    tripId: 't',
    name: 'Bologna',
    currency: 'EUR',
    order: 1,
    arrival: '2026-10-16T21:00',
    departure: '2026-10-17T15:10',
    tz: 'Europe/Rome',
    exit: { hub: 'BLQ', journeyMin: 25, bufferMin: 90, contingencyMin: 15 },
  },
];

describe('tripDepartures', () => {
  it('computes leaveBy = departure − buffer − journey − contingency, in each zone', () => {
    const [bcn, blq] = tripDepartures(trip(), cities);
    // 19:00 Madrid (17:00Z) − 140 min = 14:40 local.
    expect(bcn.leaveBy).toBe(Z('2026-10-16T14:40'));
    // 15:10 Rome (13:10Z) − 130 min = 13:00 local (11:00Z).
    expect(blq.leaveBy).toBe(Z('2026-10-17T11:00'));
    expect(blq.to).toBe('home');
  });

  it('includes leaving home when set, and fills defaults it says it assumed', () => {
    const deps = tripDepartures(trip({ outbound: { at: '2026-10-16T06:10' } }), cities);
    expect(deps[0].key).toBe('outbound');
    expect(deps[0].tz).toBe('Europe/London');
    expect(deps[0].assumed).toEqual(['journey', 'buffer']);
    expect(deps[0].leaveBy).toBe(Z('2026-10-16T05:10') - (90 + 45 + 15) * MIN);
  });

  it('defaults to the next unresolved departure, not the final flight home', () => {
    const deps = tripDepartures(trip(), cities);
    expect(nextDeparture(deps, Z('2026-10-16T10:00'))?.key).toBe('bcn');
    expect(nextDeparture(deps, Z('2026-10-16T18:00'))?.key).toBe('blq');
    expect(nextDeparture(deps, Z('2026-10-17T14:00'))).toBeNull();
  });
});

describe('stages', () => {
  const blq = tripDepartures(trip(), cities)[1];
  const at = (s: string) => stageAt(blq, Z(s));
  it('moves Later → Prepare → Leave by → Time to go → Plan B', () => {
    expect(at('2026-10-17T08:00')).toBe('later');
    expect(at('2026-10-17T10:20')).toBe('prepare'); // leaveBy 11:00Z − 45 min
    expect(at('2026-10-17T10:55')).toBe('leave-by');
    expect(at('2026-10-17T11:05')).toBe('go');
    expect(at('2026-10-17T11:20')).toBe('plan-b');
  });

  it('speaks plainly, in local time, with no seconds', () => {
    const r = readiness(blq, Z('2026-10-17T08:00'), 'Europe/Rome');
    expect(r.title).toBe('Leave for BLQ by 13:00.');
    expect(r.detail).toBe("You are on track. That's in 3 h.");
    const away = readiness(blq, Z('2026-10-17T08:00'), 'Europe/London');
    expect(away.title).toBe('Leave for BLQ by 13:00 (Bologna time).');
    const late = readiness(blq, Z('2026-10-17T12:00'), 'Europe/Rome');
    expect(late.title).toBe('Plan B for BLQ.');
    expect(late.detail).toMatch(/about 45 min before departure/);
  });
});

describe('departuresIcs', () => {
  it('writes a ready reminder and a leave-now reminder per upcoming departure', () => {
    const ics = departuresIcs(
      't',
      'Barcelona → Bologna',
      tripDepartures(trip(), cities),
      Z('2026-10-16T12:00'),
    );
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4);
    expect(ics).toContain('DTSTART:20261016T135500Z'); // BCN prepare: 14:40 − 45 min
    expect(ics).toContain('DTSTART:20261017T110000Z'); // BLQ leave
    expect(ics).toContain('UID:t-blq-leave@systema');
    expect(ics).toContain('SUMMARY:Leave now for BLQ');
    for (const line of ics.split('\r\n'))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it('skips reminders already in the past', () => {
    const ics = departuresIcs('t', 'x', tripDepartures(trip(), cities), Z('2026-10-17T10:30'));
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1); // only BLQ leave-now
  });
});

// A booked coach has a timetable, and it does not wait. Counting back from an
// assumed journey length when the ticket says 04:35 is a guess laid over a
// fact — and the fact is what decides whether you make the flight.
describe('a ride to the airport with its own clock', () => {
  const withCoach = (over: Partial<DepartPlan> = {}) =>
    tripDepartures(
      trip({
        outbound: {
          at: '2026-10-16T06:30',
          tz: 'Europe/London',
          hub: 'STN',
          transport: 'National Express',
          transferAt: '03:50',
          transferArr: '05:00',
          contingencyMin: 10,
          ...over,
        },
      }),
      [],
    )[0];

  it('counts back from the service, not from an assumed journey', () => {
    const d = withCoach();
    expect(d.serviceAt).toBe(Z('2026-10-16T02:50'));
    // 03:50 London (02:50Z) − 10 min to reach the stop.
    expect(d.leaveBy).toBe(Z('2026-10-16T02:40'));
    // The ticket's own two times are the journey; nothing is assumed about it.
    expect(d.journeyMin).toBe(70);
    expect(d.assumed).not.toContain('journey');
    // 05:00 at Stansted for a 06:30 flight.
    expect(d.slackMin).toBe(90);
    expect(readiness(d, Z('2026-10-16T00:00'), 'Europe/London').detail).toContain('03:50');
  });

  it('says so when the booked ride cuts the margin fine', () => {
    const d = withCoach({ transferAt: '05:10', transferArr: '06:05' });
    expect(d.slackMin).toBe(25);
    expect(readiness(d, Z('2026-10-16T00:00'), 'Europe/London').detail).toContain(
      'only 25 min before',
    );
  });

  // The 23:10 coach for the 06:30 flight leaves the night before.
  it('reads a ride timed before midnight as the previous evening', () => {
    const d = withCoach({ transferAt: '23:10', transferArr: '00:30' });
    expect(d.serviceAt).toBe(Z('2026-10-15T22:10'));
    expect(d.leaveBy).toBe(Z('2026-10-15T22:00'));
  });

  // The night the clocks go forward is 23 hours long, so "a day earlier"
  // cannot be a day's worth of milliseconds: that lands two days back and the
  // coach reads as leaving on the wrong night.
  it('finds the previous evening across a clock change', () => {
    const d = tripDepartures(
      trip({
        outbound: {
          at: '2026-03-29T06:30',
          tz: 'Europe/London',
          hub: 'STN',
          transport: 'National Express',
          transferAt: '23:10',
          contingencyMin: 10,
        },
      }),
      [],
    )[0];
    // 23:10 on 28 March is still GMT, so 23:10Z — the night of the 28th.
    expect(d.serviceAt).toBe(Z('2026-03-28T23:10'));
  });

  // You cannot leave later than the coach: there is no cushion past it.
  it('makes the service the last moment you can leave', () => {
    const d = withCoach();
    expect(d.latestLeave).toBe(d.serviceAt);
    expect(stageAt(d, Z('2026-10-16T02:45'))).toBe('go');
    expect(stageAt(d, Z('2026-10-16T02:55'))).toBe('plan-b');
  });
});

// Arrival follows the ride's departure, even when the ride misses the flight.
describe('transfer arrival dates', () => {
  const timed = (at: string, leaves: string, arrives: string) =>
    tripDepartures(
      trip({
        outbound: {
          at,
          tz: 'Europe/London',
          transport: 'Coach',
          transferAt: leaves,
          transferArr: arrives,
        },
      }),
      [],
    )[0];

  it('keeps an arrival after the flight on the same day and warns in every early stage', () => {
    const d = timed('2027-02-12T06:30', '05:10', '06:45');
    expect(d.serviceArr).toBe(Z('2027-02-12T06:45'));
    expect(d.slackMin).toBe(-15);
    expect(d.journeyMin).toBe(95);
    for (const now of [d.prepareAt - MIN, d.prepareAt, d.leaveBy - MIN, d.leaveBy + MIN]) {
      expect(readiness(d, now).detail).toContain('after the departure');
      expect(readiness(d, now).detail).not.toContain('on track');
    }
  });

  it('rolls an overnight arrival forward from the previous evening', () => {
    const d = timed('2027-02-12T06:30', '23:10', '00:45');
    expect(d.serviceAt).toBe(Z('2027-02-11T23:10'));
    expect(d.serviceArr).toBe(Z('2027-02-12T00:45'));
    expect(d.journeyMin).toBe(95);
  });

  // A 07:00 coach for a 06:30 flight has no same-day reading that leaves in
  // time, so it is read as the day before — which must never pass for a plan.
  it('warns at every stage when the ride reaches the hub the day before', () => {
    const d = timed('2027-02-12T06:30', '07:00', '07:45');
    expect(d.serviceAt).toBe(Z('2027-02-11T07:00'));
    expect(d.hubDayBefore).toBe(true);
    for (const now of [
      d.prepareAt - MIN,
      d.prepareAt,
      d.leaveBy - MIN,
      d.leaveBy + MIN,
      d.at - MIN,
    ]) {
      const { detail } = readiness(d, now);
      expect(detail).toContain('day before the flight');
      expect(detail).not.toContain('on track');
      expect(detail).not.toContain('still reach');
      // Never a bare minute count for most of a day.
      expect(detail).not.toMatch(/\d{3,} min/);
    }
  });

  // A 00:30 flight is reached the evening before. That is the plan, not a slip.
  it('stays quiet when a late-night flight is reached the evening before', () => {
    const d = timed('2027-02-12T00:30', '22:00', '23:00');
    expect(d.serviceAt).toBe(Z('2027-02-11T22:00'));
    expect(d.hubDayBefore).toBeUndefined();
    expect(d.slackMin).toBe(90);
    expect(readiness(d, d.prepareAt).detail).not.toContain('day before');
  });

  it('stays quiet for the overnight coach that lands on the flight day', () => {
    const d = timed('2027-02-12T06:30', '23:10', '00:45');
    expect(d.hubDayBefore).toBeUndefined();
    expect(readiness(d, d.prepareAt).detail).not.toContain('day before');
  });

  // Equal times are not a timetable, so the ride is not instant: the slack has
  // to come off an assumed journey, not off the moment it leaves.
  it('does not credit a zero-length ride with the time it takes', () => {
    const d = timed('2027-02-12T06:30', '05:10', '05:10');
    expect(d.serviceArr).toBeUndefined();
    expect(d.journeyMin).toBe(45);
    expect(d.slackMin).toBe(35);
  });

  it('uses calendar days across the spring clock change', () => {
    const d = timed('2026-03-29T06:30', '23:10', '03:00');
    expect(d.serviceAt).toBe(Z('2026-03-28T23:10'));
    expect(d.serviceArr).toBe(Z('2026-03-29T02:00'));
    expect(d.journeyMin).toBe(170);
  });
});

// Travel and slack are different things: the walk to the coach has to happen,
// the cushion is what is left if something goes wrong. Every expected time
// here is worked out by hand and written as the instant it falls at.
it('counts travel to the coach separately from the boarding cushion', () => {
  const coach = (plan: DepartPlan, at = '2027-03-12T06:30', tz = 'Europe/London') =>
    tripDepartures(trip({ outbound: { at, tz, hub: 'STN', transport: 'Coach', ...plan } }), [])[0];
  const d = coach({
    transferAt: '03:02',
    transferArr: '04:20',
    approachMin: 34,
    contingencyMin: 15,
    prepareMin: 45,
  });
  expect(d.leaveBy).toBe(Z('2027-03-12T02:13'));
  expect(d.latestLeave).toBe(Z('2027-03-12T02:28'));
  expect(d.prepareAt).toBe(Z('2027-03-12T01:28'));
  expect(d.serviceAt).toBe(Z('2027-03-12T03:02'));
  expect(d.slackMin).toBe(130); // 04:20 at the airport, 06:30 away
  expect(
    ['01:20', '01:30', '02:05', '02:13', '02:27', '02:28'].map((t) =>
      stageAt(d, Z(`2027-03-12T${t}`)),
    ),
  ).toEqual(['later', 'prepare', 'leave-by', 'go', 'go', 'plan-b']);
  expect(readiness(d, Z('2027-03-12T01:30')).detail).toContain('It takes 34 min to reach');
  expect(readiness(d, Z('2027-03-12T02:15')).detail).toContain('go by 02:28');
  expect(readiness(d, Z('2027-03-12T02:30')).detail).toContain('no longer reach the 03:02');

  // Nobody has said how long it takes is not the same as it taking no time:
  // both leave the cushion before the coach, and only one is claimed as known.
  const unsaid = coach({ transferAt: '03:02', transferArr: '04:20', contingencyMin: 15 });
  const door = coach({
    transferAt: '03:02',
    transferArr: '04:20',
    contingencyMin: 15,
    approachMin: 0,
  });
  for (const x of [unsaid, door]) {
    expect(x.leaveBy).toBe(Z('2027-03-12T02:47'));
    expect(x.latestLeave).toBe(Z('2027-03-12T03:02'));
  }
  expect([unsaid.approachMin, unsaid.assumed.includes('approach')]).toEqual([undefined, true]);
  expect([door.approachMin, door.assumed.includes('approach')]).toEqual([0, false]);
  expect(readiness(unsaid, Z('2027-03-12T00:00')).detail).toContain('is not set');
  expect(readiness(door, Z('2027-03-12T00:00')).detail).not.toContain('is not set');

  // No timetable: the whole journey is one figure, and nothing is added to it.
  for (const approachMin of [undefined, 34]) {
    const u = coach({ journeyMin: 70, bufferMin: 90, contingencyMin: 15, approachMin });
    expect(u.leaveBy).toBe(Z('2027-03-12T03:35'));
    expect(u.latestLeave).toBe(Z('2027-03-12T03:50'));
    expect([u.approachMin, u.assumed]).toEqual([undefined, []]);
  }

  // Before midnight is the day before, on the calendar.
  const midnight = coach(
    { transferAt: '00:10', transferArr: '01:15', approachMin: 34, contingencyMin: 15 },
    '2027-03-12T02:40',
  );
  expect(midnight.leaveBy).toBe(Z('2027-03-11T23:21'));
  expect(midnight.latestLeave).toBe(Z('2027-03-11T23:36'));
  const evening = coach({
    transferAt: '23:50',
    transferArr: '01:00',
    approachMin: 34,
    contingencyMin: 15,
  });
  expect(evening.leaveBy).toBe(Z('2027-03-11T23:01'));
  // Tirana's clocks go forward at 02:00 on 28 March: 03:20 there is 01:20Z, and
  // 49 minutes before it is 01:31 on the old time, not 02:31.
  const spring = coach(
    { transferAt: '03:20', transferArr: '04:00', approachMin: 34, contingencyMin: 15 },
    '2027-03-28T06:30',
    'Europe/Tirane',
  );
  expect(spring.leaveBy).toBe(Z('2027-03-28T00:31'));

  // A coach that arrives after the flight is said to, whatever the approach.
  const late = coach({ transferAt: '05:20', transferArr: '06:50', approachMin: 34 });
  expect(late.slackMin).toBe(-20);
  expect(readiness(late, late.prepareAt).detail).toContain('after the departure');

  // Landing is on the ticket; being home needs the ride. Tirana 22:55 (21:55Z)
  // lands at 00:35 in London, the next day.
  const last: City = {
    id: 'tia',
    tripId: 't',
    name: 'Tirana',
    currency: 'ALL',
    order: 0,
    arrival: '2027-03-13T21:00',
    departure: '2027-03-14T22:55',
    tz: 'Europe/Tirane',
  };
  const homeward = (plan: DepartPlan) =>
    trip({ homeward: { at: '2027-03-15T00:35', tz: 'Europe/London', hub: 'STN', ...plan } });
  const flight = tripDepartures(homeward({}), [last])[0];
  expect(flight.at).toBe(Z('2027-03-14T21:55'));
  expect(flight.lands).toEqual({
    at: Z('2027-03-15T00:35'),
    wall: '2027-03-15T00:35',
    tz: 'Europe/London',
    where: 'STN',
  });
  const home = (plan: DepartPlan) => homeJourney(homeward(plan))!;
  expect(home({}).landsAt).toBe(Z('2027-03-15T00:35'));
  expect(home({}).homeAt).toBeUndefined(); // unknown
  expect(home({ journeyMin: 0 }).homeAt).toBe(Z('2027-03-15T00:35')); // known to be nothing
  expect(home({ journeyMin: 75 }).homeAt).toBe(Z('2027-03-15T01:50'));
  expect(home({ transferAt: '01:05', transferArr: '02:20' })).toMatchObject({
    homeAt: Z('2027-03-15T02:20'),
    timetabled: true,
  });
  // The last coach went before you landed: not tomorrow's, and no time home.
  const gone = home({ transferAt: '00:10', transferArr: '01:20', journeyMin: 75 });
  expect([gone.homeAt, gone.problem]).toEqual([
    undefined,
    'The 00:10 ride leaves before you land.',
  ]);
  // A landing the evening before takes the coach after midnight.
  expect(
    homeJourney(
      trip({
        homeward: { at: '2027-03-14T23:50', transferAt: '00:30', transferArr: '01:40' },
      }),
    )!.homeAt,
  ).toBe(Z('2027-03-15T01:40'));
  expect(homeJourney(trip({ homeward: { hub: 'STN', journeyMin: 60 } }))).toBeNull();
  // Landing before the flight has left is a wrong date, and is reported.
  expect(
    legIssues(trip({ homeward: { at: '2027-03-14T20:35' } }), [last]).map((i) => i.kind),
  ).toContain('home');
  expect(legIssues(homeward({}), [last])).toEqual([]);

  // The calendar carries the same times, until you are at the airport.
  const ics = departuresIcs('t', 'Trip', [d], Z('2027-03-10T00:00')).replace(/\r\n /g, '');
  expect(ics).toContain('DTSTART:20270312T021300Z\r\nDTEND:20270312T042000Z');
  expect(ics).toContain('the 03:02 Coach to STN\\, 34 min to reach it');
});

it('reads a ride from the airport against the actual day you land, and keeps it until home', () => {
  const landing = (at: string, plan: DepartPlan = {}) =>
    homeJourney(trip({ homeward: { at, hub: 'STN', ...plan } }))!;
  // Landing at 06:00 and a 19:00 coach the same day: a long day, not a mistake.
  const longDay = landing('2027-03-15T06:00', { transferAt: '19:00', transferArr: '20:30' });
  expect(longDay.problem).toBeUndefined();
  expect([longDay.rideAt, longDay.homeAt]).toEqual([Z('2027-03-15T19:00'), Z('2027-03-15T20:30')]);
  // Ten minutes before landing is gone; the next day's is not the one meant.
  expect(landing('2027-03-15T06:00', { transferAt: '05:50' }).problem).toBe(
    'The 05:50 ride leaves before you land.',
  );
  // A landing late in the evening takes the ride just after midnight.
  expect(landing('2027-03-14T23:40', { transferAt: '00:15' })).toMatchObject({
    rideAt: Z('2027-03-15T00:15'),
  });
  expect(landing('2027-03-14T23:40', { transferAt: '00:15' }).problem).toBeUndefined();
  // Still under way after landing while the ride or the way home is known.
  expect(homeUntil(longDay)).toBe(Z('2027-03-15T20:30'));
  expect(homeUntil(landing('2027-03-15T06:00', { transferAt: '19:00' }))).toBe(
    Z('2027-03-15T19:00'),
  );
  expect(homeUntil(landing('2027-03-15T06:00'))).toBe(Z('2027-03-15T06:00'));
});
