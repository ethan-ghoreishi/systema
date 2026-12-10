import { describe, it, expect } from 'vitest';
import {
  invalidateOptionEstimates,
  FINDER_DEST_TRANSFER_PP,
  fareWords,
  FINDER_EARLY_DEP_PENALTY,
  FINDER_ESIM_PER_TRIP,
  FINDER_HOTEL_PER_NIGHT,
  OptionParseError,
  blockers,
  cityCount,
  describeDifference,
  fareAgeDays,
  isPast,
  optionDates,
  optionRoute,
  parseFinderConfig,
  parseFinderCsv,
  parseGroundHours,
  priceOption,
  safeLink,
  sortPriced,
  viewOpportunity,
  explainReversal,
  flightLinkFacts,
  finderConfigTable,
  finderConfigFor,
  accommodationUndecided,
  type Facts,
  type PricedOption,
} from '../../src/lib/options';
import {
  destTransferByCity,
  hotelNightCost,
  transitRows,
  ukTransferByAirport,
} from '../../src/lib/insights';
import type { City, Expense, Trip } from '../../src/lib/db';
import { readFileSync } from 'node:fs';
import type { Opportunity, TripOption } from '../../src/lib/db';
import { tidyNeeded, tidyPlan, type TidyPlan } from '../../src/lib/opportunities';

// Real Cheap-Trip Finder output (outputs/trips_*.csv), header and all.
const HEAD =
  'City,Country,Out date,Back date,Trip,£/usable h,True £pp,Fare £pp,Status,Usable h,Ground,Cities,Overnight,Paid nights,Out,Out flights,Out £pp,Back,Back flights,Back £pp,Out link,Back link,Checked,Notes';
const FARO =
  'Faro,Portugal,2026-12-11,2026-12-12,Fri→Sat · 1 night,4.99,96.0,34.5,OK,19.2,31h15,FAO 19h,Hotel ×1,1,LTN→FAO 09:25→12:15,Ryanair 5767,19.0,FAO→LTN 19:30→22:20,easyJet 2412,15.5,https://x/out,https://x/back,2026-10-18 00:46,';
const MILAN =
  'Milan,Italy,2026-12-11,2026-12-12,Fri→Sat · 1 night,6.96,69.0,35.0,OK,9.9,17h45,MXP 10h,Airport sleep (~5h50),0,LGW→MXP 21:15→00:10+1,easyJet 8305,22.0,MXP→STN 17:55→19:00,Ryanair 8317,13.0,https://x/o,https://x/b,2026-10-18 00:46,';
const TANGIER =
  'Tangier,Morocco,2026-12-11,2026-12-12,Fri→Sat · 2 cities,8.7,164.5,78.0,OK,18.9,22h00,TNG 10h + BCN* 8h,"4 · back via BCN, night at the destination",1,STN→TNG 06:25→09:30,Region Airline 1377,26.0,TNG→BCN→LHR 07:30→20:05 (via BCN 8h25),Vueling 8515 + Vueling 7642,52.0,https://x/o,https://x/b,2026-10-17 04:54,"* = stopover city on a long layover (one ticket, connection protected)"';

const facts = (over: Partial<Facts> = {}): Facts => ({
  ukTransfer: {},
  destTransfer: {},
  hotelNight: null,
  partySize: 2,
  ...over,
});

describe('reading a finder search', () => {
  it('reads a row into an option, times, airports, fares and the finder’s own figures', () => {
    const [row] = parseFinderCsv(`${HEAD}\n${FARO}`).rows;
    expect(row.city).toBe('Faro');
    expect(row.country).toBe('Portugal');
    expect(row.option).toMatchObject({
      outDate: '2026-12-11',
      backDate: '2026-12-12',
      outRoute: ['LTN', 'FAO'],
      backRoute: ['FAO', 'LTN'],
      outDep: '09:25',
      outArr: '12:15',
      backDep: '19:30',
      backArr: '22:20',
      outFarePP: 19,
      backFarePP: 15.5,
      finderPP: 96,
      usableH: 19.2,
      groundH: 31.25,
      paidNights: 1,
      overnight: 'Hotel ×1',
      checked: '2026-10-18 00:46',
    });
    expect(row.option.scenario).toBeUndefined();
  });

  it('keeps a landing after midnight on the next day', () => {
    const [row] = parseFinderCsv(`${HEAD}\n${MILAN}`).rows;
    expect(row.option.outArr).toBe('00:10');
    expect(row.option.outArrDay).toBe(1);
  });

  it('reads a two-city row’s scenario, route through the stopover and quoted commas', () => {
    const [row] = parseFinderCsv(`${HEAD}\n${TANGIER}`).rows;
    expect(row.option.scenario).toBe(4);
    expect(row.option.overnight).toBe('4 · back via BCN, night at the destination');
    expect(row.option.backRoute).toEqual(['TNG', 'BCN', 'LHR']);
    expect(row.option.backFlights).toBe('Vueling 8515 + Vueling 7642');
    expect(row.notes).toContain('connection protected');
    expect(cityCount(row.option.cities)).toBe(2);
  });

  it('gives every option its own id, so two rows never overwrite each other', () => {
    const { rows } = parseFinderCsv(`${HEAD}\n${FARO}\n${MILAN}\n${TANGIER}`);
    expect(new Set(rows.map((r) => r.option.id)).size).toBe(3);
  });

  // Guessing at unlabelled columns is how a fare lands in the daylight column.
  it('refuses a table with no header rather than guessing which column is which', () => {
    expect(() => parseFinderCsv(FARO)).toThrow(OptionParseError);
    expect(() => parseFinderCsv(HEAD)).toThrow(/No trips found/);
  });

  // The search writes several tables and they share their first four columns,
  // so "has a City and an Out date" reads the price map as a hundred trips
  // with no flights and no fares.
  it('refuses the price map and the calendar, which are not trips', () => {
    const priceMap =
      'City,Country,Out date,Back date,Trip,From £pp,Trip £pp,Fits,Details\nTirane,Albania,2026-12-04,2026-12-05,Fri→Sat · 1 night,51.0,51.0,True,found';
    expect(() => parseFinderCsv(priceMap)).toThrow(/price map/);
    const calendar =
      'City,Country,Out date,Back date,Trip,Calendar £pp,Price,Details,Fits,Real £pp\nHeraklion,Greece,2026-11-27,2026-11-27,Fri same day,,no flights,skipped,,';
    expect(() => parseFinderCsv(calendar)).toThrow(/price map/);
  });

  it('leaves out a results row the search found no flights for', () => {
    const empty = FARO.replace('LTN→FAO 09:25→12:15', '').replace('FAO→LTN 19:30→22:20', '');
    const read = parseFinderCsv(`${HEAD}\n${FARO}\n${empty}`);
    expect(read.rows).toHaveLength(1);
    expect(read.skipped).toBe(1);
    expect(() => parseFinderCsv(`${HEAD}\n${empty}`)).toThrow(/no flights for any of them/);
  });

  it('takes a run’s own cost assumptions from its config, and ignores anything else', () => {
    expect(
      parseFinderConfig('{"travellers":3,"dest_transfer_pp":14,"hotel_per_night":72,"pace_s":2}'),
    ).toEqual({ travellers: 3, destTransferPP: 14, hotelPerNight: 72 });
    expect(parseFinderConfig('not json')).toBeNull();
    expect(parseFinderConfig('{"label":"custom"}')).toBeNull();
  });

  // A CSV is a file: it can say anything, and these end up behind a tap.
  it('keeps only ordinary web links', () => {
    expect(safeLink('https://www.google.com/travel/flights?q=x')).toContain('google.com');
    expect(safeLink('javascript:alert(1)')).toBeUndefined();
    expect(safeLink('  ')).toBeUndefined();
    expect(safeLink('not a url')).toBeUndefined();
  });

  it('reads ground hours as hours and minutes', () => {
    expect(parseGroundHours('32h40')).toBe(32.67);
    expect(parseGroundHours('17h')).toBe(17);
    expect(parseGroundHours(undefined)).toBeUndefined();
  });
});

describe('what it really costs you', () => {
  const option = (over: Partial<TripOption> = {}): TripOption => ({
    id: 'o1',
    outDate: '2026-12-11',
    backDate: '2026-12-12',
    outRoute: ['STN', 'FAO'],
    backRoute: ['FAO', 'STN'],
    outDep: '06:00',
    outArr: '09:00',
    backDep: '19:30',
    backArr: '22:20',
    finderPP: 100,
    outFarePP: 20,
    backFarePP: 15,
    usableH: 20,
    paidNights: 1,
    cities: 'FAO 19h',
    ...over,
  });

  it('leaves the finder’s figure alone when the ledger has nothing to say', () => {
    const r = priceOption(option(), facts(), 'Faro');
    expect(r.totalPP).toBe(100);
    expect(r.adjustments).toEqual([]);
    expect(r.farePP).toBe(35);
  });

  // The whole point: a £9.50 assumption against £12 actually paid, twice.
  it('swaps in what the London airport has really cost, both ways', () => {
    const r = priceOption(
      option(),
      facts({ ukTransfer: { STN: { perPerson: 12, samples: 9, low: 5.95, high: 16.5 } } }),
      'Faro',
    );
    expect(r.adjustments.map((a) => a.label)).toEqual(['STN transfer out', 'STN transfer back']);
    expect(r.totalPP).toBe(105);
    expect(r.adjustments[0].basis).toBe('£12 each, the middle of 9 past journeys (£5.95–£16.50)');
  });

  it('re-prices the hotel per person per night, which a flat £60 gets most wrong', () => {
    const r = priceOption(
      option(),
      facts({ hotelNight: { perPerson: 30, samples: 4, low: 27.4, high: 43.2 } }),
      'Faro',
    );
    // £30 for the party is £15 each; the finder assumed £60, i.e. £30 each.
    expect(r.totalPP).toBe(100 + (15 - FINDER_HOTEL_PER_NIGHT / 2));
  });

  it('uses a measured transfer in a city already visited', () => {
    const r = priceOption(
      option(),
      facts({ destTransfer: { faro: { perPerson: 4, samples: 2, low: 4, high: 4 } } }),
      'Faro',
    );
    expect(r.totalPP).toBe(100 + (4 - FINDER_DEST_TRANSFER_PP));
  });

  // Missing information stays visibly missing: it is never read as zero, and
  // never quietly treated as if the assumption were a measurement.
  it('names every assumption it could not improve on', () => {
    const r = priceOption(option(), facts(), 'Faro');
    expect(r.assumed.join(' ')).toContain('STN transfer at the finder');
    expect(r.assumed.join(' ')).toContain('transfer in Faro');
    expect(r.assumed.join(' ')).toContain('hotel at the finder');
    expect(r.totalPP).toBe(100);
  });

  it('cannot invent a total when the finder gave none', () => {
    const r = priceOption(option({ finderPP: undefined }), facts(), 'Faro');
    expect(r.totalPP).toBeNull();
    expect(r.perHour).toBeNull();
  });

  // A trip typed from a Google Flights search has no finder figure to adjust,
  // and an option with no figure sinks to the bottom of every order — which is
  // no way to treat the way most research actually happens.
  it('adds up a hand-written option from its own parts', () => {
    const r = priceOption(
      option({ source: 'manual', finderPP: undefined, cities: undefined }),
      facts({ ukTransfer: { STN: { perPerson: 12, samples: 9, low: 5.95, high: 16.5 } } }),
      'Faro',
    );
    expect(r.basis).toBe('parts');
    // £35 of fares + £12 each way to Stansted + £12 in Faro + £30 of hotel,
    // plus the party allowances the finder also carries, halved for two: one
    // eSIM, and the 06:00 departure nothing runs for. Without them a typed
    // option always undercut an imported one and the ranking was a lie.
    expect(r.totalPP).toBe(
      35 +
        12 +
        12 +
        FINDER_DEST_TRANSFER_PP +
        FINDER_HOTEL_PER_NIGHT / 2 +
        FINDER_ESIM_PER_TRIP / 2 +
        FINDER_EARLY_DEP_PENALTY / 2,
    );
    expect(r.adjustments.every((a) => a.deltaPP > 0)).toBe(true);
    // A paid night means a room to leave a bag in.
    expect(r.adjustments.map((a) => a.label)).not.toContain('somewhere for a bag');
  });

  // The two figures have to be the same arithmetic, or the list cannot be
  // ranked: both now carry the finder's party allowances.
  it('allows for a bag and an early start without calling either required', () => {
    const r = priceOption(
      option({
        source: 'manual',
        finderPP: undefined,
        cities: undefined,
        paidNights: 0,
        overnight: undefined,
        outDep: '06:05',
      }),
      facts(),
      'Faro',
    );
    const labels = r.adjustments.map((a) => a.label);
    expect(labels).toContain('somewhere for a bag');
    expect(labels).toContain('early start');
    for (const a of r.adjustments.filter((x) => x.kind === 'allowances')) {
      expect(a.source).toBe('allowance');
      expect(a.basis).toContain('allowed for');
      expect(a.basis).not.toMatch(/taxi|nothing runs/i);
    }
    expect(labels).toContain('eSIM');
    expect(r.adjustments.find((a) => a.label === 'early start')?.deltaPP).toBe(
      FINDER_EARLY_DEP_PENALTY / 2,
    );
  });

  // A search that priced its own allowances differently is measured against
  // the run it came from, not against constants mirrored here.
  it('uses the search’s own allowances when it stated them', () => {
    const r = priceOption(
      option({
        source: 'manual',
        finderPP: undefined,
        cities: undefined,
        finderAssumptions: { travellers: 1, esimPerTrip: 9, bagStoragePerDay: 0 },
      }),
      facts(),
      'Faro',
    );
    expect(r.adjustments.find((a) => a.label === 'eSIM')?.deltaPP).toBe(9);
    expect(r.adjustments.map((a) => a.label)).not.toContain('somewhere for a bag');
  });

  it('still cannot price a hand-written option with no fares', () => {
    expect(
      priceOption(
        option({
          source: 'manual',
          finderPP: undefined,
          outFarePP: undefined,
          backFarePP: undefined,
        }),
        facts(),
        'Faro',
      ).totalPP,
    ).toBeNull();
  });

  // One fare is not a trip: the return might be most of it.
  it('keeps a hand-written option unpriced until both fares are in', () => {
    const r = priceOption(
      option({ source: 'manual', finderPP: undefined, outFarePP: 20, backFarePP: undefined }),
      facts(),
      'Faro',
    );
    expect(r.farePP).toBeNull();
    expect(r.partFarePP).toBe(20);
    expect(r.totalPP).toBeNull();
  });

  // The search's own run, not constants mirrored from its source.
  it('measures against the assumptions the search actually ran with', () => {
    const r = priceOption(
      option({ finderAssumptions: { travellers: 2, destTransferPP: 20, hotelPerNight: 100 } }),
      facts({ destTransfer: { faro: { perPerson: 4, samples: 2, low: 3, high: 5 } } }),
      'Faro',
    );
    expect(r.totalPP).toBe(100 + (4 - 20));
    expect(r.assumed.join(' ')).toContain('£100 a night');
  });

  it('says when you would leave home, the night before where that is true', () => {
    const r = priceOption(option({ outDep: '06:00' }), facts(), 'Faro');
    // 90 min at the airport + 45 min to get there + 15 min spare.
    expect(r.leaveHome).toEqual({ time: '03:30', dayBefore: false });
    const early = priceOption(option({ outDep: '01:00' }), facts(), 'Faro');
    expect(early.leaveHome).toEqual({ time: '22:30', dayBefore: true });
  });

  it('says when you would be home', () => {
    const r = priceOption(option({ backArr: '23:50' }), facts(), 'Faro');
    expect(r.homeBy).toEqual({ time: '00:35', dayAfter: true });
  });

  it('ages a fare in whole days', () => {
    const now = Date.parse('2026-11-01T12:00:00');
    expect(fareAgeDays('2026-10-18 00:46', now)).toBe(14);
    expect(fareAgeDays(undefined, now)).toBeNull();
    expect(fareAgeDays('not a date', now)).toBeNull();
  });

  it('refuses an option that cannot happen, and lets an expensive one through', () => {
    expect(blockers(option({ backDate: '2026-12-01' }))).toHaveLength(1);
    expect(blockers(option({ groundH: 0 }))).toHaveLength(1);
    expect(
      blockers(option({ backDate: '2026-12-11', outArr: '19:00', backDep: '09:00' })),
    ).toHaveLength(1);
    expect(blockers(option())).toEqual([]);
  });
});

describe('how a figure is explained', () => {
  // One reading is not a pattern, and a range of one is noise.
  it('never calls a single reading "the middle", and drops an empty range', () => {
    const r = priceOption(
      {
        id: 'o',
        outDate: '2027-02-12',
        backDate: '2027-02-13',
        outRoute: ['LTN', 'FAO'],
        backRoute: ['FAO', 'LTN'],
        finderPP: 96,
      },
      facts({ ukTransfer: { LTN: { perPerson: 10, samples: 1, low: 10, high: 10 } } }),
      'Faro',
    );
    expect(r.adjustments[0].basis).toBe('£10 each, from 1 past journey');
  });
});

describe('ordering and plain words', () => {
  const o = (id: string, over: Partial<TripOption> = {}): TripOption => ({
    id,
    outDate: '2026-12-11',
    backDate: '2026-12-12',
    outRoute: ['STN', 'FAO'],
    backRoute: ['FAO', 'STN'],
    outDep: '06:00',
    finderPP: 100,
    usableH: 20,
    ...over,
  });

  it('puts an unknown figure and a blocked option last, never first', () => {
    const rows = [
      priceOption(o('a', { finderPP: 120 }), facts(), 'Faro'),
      priceOption(o('b', { finderPP: undefined }), facts(), 'Faro'),
      priceOption(o('c', { finderPP: 90 }), facts(), 'Faro'),
      priceOption(o('d', { finderPP: 10, groundH: 0 }), facts(), 'Faro'),
    ];
    expect(sortPriced(rows, 'cost').map((r) => r.option.id)).toEqual(['c', 'a', 'b', 'd']);
    expect(sortPriced(rows, 'daylight').map((r) => r.option.id)[3]).toBe('d');
  });

  it('explains the difference in money, daylight and the hour you get up', () => {
    const best = priceOption(o('best', { finderPP: 96, usableH: 19 }), facts(), 'Faro');
    const other = priceOption(
      o('other', { finderPP: 104, usableH: 22, outDep: '09:25' }),
      facts(),
      'Faro',
    );
    const line = describeDifference(other, best);
    expect(line).toBe(
      'Estimate £8 more, 3 h more daytime and you leave home at 06:55 rather than 03:30.',
    );
    expect(describeDifference(best, best)).toBe('');
  });

  it('says so plainly when the cost is not known', () => {
    const best = priceOption(o('best'), facts(), 'Faro');
    const other = priceOption(o('other', { finderPP: undefined, usableH: 20 }), facts(), 'Faro');
    expect(describeDifference(other, best)).toContain('Cost not worked out yet');
  });

  // Built from the calendar parts, not from Intl: WebKit on Linux words the
  // same request as 'Sat, 12 Dec', and two of those joined by a dash read badly.
  it('labels dates and routes the way a ticket reads, on every engine', () => {
    expect(optionDates(o('a', { backDate: '' }))).toBe('Fri 11 Dec, return not set');
    expect(optionDates(o('a'))).toBe('Fri 11 – Sat 12 Dec');
    expect(optionDates(o('a', { backDate: '2026-12-11' }))).toBe('Fri 11 Dec');
    expect(optionDates(o('a', { outDate: '2027-01-30', backDate: '2027-02-01' }))).toBe(
      'Sat 30 Jan – Mon 1 Feb',
    );
    expect(optionRoute(o('a'))).toBe('STN → FAO');
    expect(optionRoute(o('a', { backRoute: ['FAO', 'LGW'] }))).toBe('STN → FAO · back FAO → LGW');
  });
});

describe('an opportunity that has quietly become history', () => {
  const opp = (dates: string[]): Opportunity => ({
    id: 'opp',
    city: 'Faro',
    options: dates.map((d, i) => ({
      id: `o${i}`,
      outDate: d,
      backDate: d,
      outRoute: ['STN', 'FAO'],
      backRoute: ['FAO', 'STN'],
      finderPP: 100,
    })),
    createdAt: 1,
  });
  const now = Date.parse('2026-11-02T09:00:00Z');

  it('keeps the dates that have gone out of the running but still readable', () => {
    const view = viewOpportunity(opp(['2026-10-01', '2026-12-11']), facts(), 'cost', now);
    expect(view.rows).toHaveLength(1);
    expect(view.pastCount).toBe(1);
    expect(view.past.map((r) => r.option.outDate)).toEqual(['2026-10-01']);
  });

  // No shelving chore: with nothing ahead and no trip, it simply stops asking.
  it('reads as past with nothing ahead, and never while a trip was chosen', () => {
    expect(isPast(opp(['2026-10-01']), false, now)).toBe(true);
    expect(isPast(opp(['2026-10-01']), true, now)).toBe(false);
    expect(isPast(opp(['2026-12-11']), false, now)).toBe(false);
  });
});

// Two tickets bought separately are often sold in two currencies, and a figure
// that only ever shows sterling cannot be checked against either receipt.
describe('the fare as it was really quoted', () => {
  it('shows each currency as sold, with the sterling beside it', () => {
    expect(
      fareWords({
        id: 'o',
        outDate: '2026-12-11',
        backDate: '2026-12-13',
        outRoute: ['STN', 'AMM'],
        backRoute: ['AMM', 'STN'],
        outFarePP: 54,
        outFareLocal: 62,
        outFareCcy: 'EUR',
        backFarePP: 42,
        backFareLocal: 38,
        backFareCcy: 'JOD',
      }),
    ).toBe('62 EUR + 38 JOD each (£54 + £42)');
  });

  it('says nothing extra when both fares were in pounds', () => {
    expect(
      fareWords({
        id: 'o',
        outDate: '2026-12-11',
        backDate: '2026-12-13',
        outRoute: ['STN', 'FAO'],
        backRoute: ['FAO', 'STN'],
        outFarePP: 19,
        backFarePP: 15.5,
      }),
    ).toBe('£19 + £15.50 each');
  });
});

describe('honest comparison estimates', () => {
  const original: TripOption = {
    id: 'estimate',
    outDate: '2027-02-12',
    backDate: '2027-02-13',
    outRoute: ['LTN', 'FAO'],
    backRoute: ['FAO', 'LTN'],
    outFarePP: 20,
    backFarePP: 30,
    finderPP: 100,
    paidNights: 1,
    overnight: 'Hotel ×1',
    usableH: 20,
    groundH: 30,
  };
  it('does not give an undecided overnight stay a zero-cost ranking', () => {
    const row = priceOption(
      {
        ...original,
        source: 'manual',
        finderPP: undefined,
        paidNights: undefined,
        overnight: undefined,
      },
      facts(),
      'Faro',
    );
    expect(row.totalPP).toBeNull();
    expect(row.perHour).toBeNull();
    expect(row.unknown).toContain('Overnight accommodation has not been decided.');
  });

  // An older overnight row says what it is in words even when the night count
  // is blank: it was priced on that before and still is.
  it('still prices an overnight option that names its arrangement', () => {
    const row = priceOption(
      {
        ...original,
        source: 'manual',
        finderPP: undefined,
        paidNights: undefined,
        overnight: 'Airport sleep',
      },
      facts(),
      'Faro',
    );
    expect(row.unknown).toEqual([]);
    expect(row.totalPP).not.toBeNull();
  });

  it('includes both destination transfers after a two-city option is edited', () => {
    const row = priceOption(
      { ...original, source: 'manual', finderPP: undefined, cities: 'TNG 10h + BCN* 8h' },
      facts(),
      'Tangier',
    );
    expect(row.adjustments.find((a) => a.label === "second city's transfer")?.deltaPP).toBe(
      FINDER_DEST_TRANSFER_PP,
    );
  });

  it('never names an unpriced option as the best cost', () => {
    const view = viewOpportunity(
      {
        id: 'opp',
        city: 'Faro',
        options: [{ ...original, source: 'manual', finderPP: undefined, outFarePP: undefined }],
        createdAt: 1,
      },
      facts(),
      'cost',
      Date.parse('2027-01-01'),
    );
    expect(view.best).toBeNull();
  });
});

describe('editing imported estimates', () => {
  const original: TripOption = {
    id: 'estimate',
    outDate: '2027-02-12',
    backDate: '2027-02-13',
    outRoute: ['LTN', 'FAO'],
    backRoute: ['FAO', 'LTN'],
    outFarePP: 20,
    backFarePP: 30,
    finderPP: 100,
    paidNights: 1,
    overnight: 'Hotel ×1',
    usableH: 20,
    groundH: 30,
  };
  it.each([
    { paidNights: 3, overnight: 'Hotel ×3' },
    { outRoute: ['STN', 'FAO'] },
    { backRoute: ['FAO', 'LHR'] },
    { outDep: '05:30' },
    { outFarePP: 60 },
  ])('invalidates a search total whose inputs moved: %j', (patch) => {
    const next = invalidateOptionEstimates({ ...original, ...patch }, original);
    expect(next.finderPP).toBeUndefined();
    expect(next.source).toBe('manual');
    expect(priceOption(next, facts(), 'Faro').totalPP).not.toBe(100);
  });
  it('keeps history for a note edit and clears daylight estimates only when timing changes', () => {
    expect(invalidateOptionEstimates({ ...original, note: 'Cabin bag' }, original).finderPP).toBe(
      100,
    );
    expect(invalidateOptionEstimates({ ...original, paidNights: 3 }, original).usableH).toBe(20);
    expect(
      invalidateOptionEstimates({ ...original, outDep: '11:00' }, original).usableH,
    ).toBeUndefined();
  });
});

it('does not call one party size the cheapest for another', () => {
  const base: TripOption = {
    id: 'one',
    outDate: '2027-02-12',
    backDate: '2027-02-12',
    outRoute: ['LTN', 'FAO'],
    backRoute: ['FAO', 'LTN'],
    finderPP: 100,
    finderAssumptions: { travellers: 1 },
  };
  const view = viewOpportunity(
    {
      id: 'opp',
      city: 'Faro',
      createdAt: 1,
      options: [base, { ...base, id: 'two', finderPP: 90, finderAssumptions: { travellers: 2 } }],
    },
    facts(),
    'cost',
    Date.parse('2027-01-01'),
  );
  expect(view.best).toBeNull();
  expect(view.rows.map((r) => r.party)).toEqual([2, 1]);
});

it('reads quoted decimal-comma fares without multiplying them by one hundred', () => {
  const { rows } = parseFinderCsv(`${HEAD}\n${FARO.replace(',19.0,', ',"12,50",')}`);
  expect(rows[0].option.outFarePP).toBe(12.5);
  expect(() => parseFinderCsv(`${HEAD}\n${FARO.replace(',19.0,', ',"1,234",')}`)).toThrow(
    /Out £pp is invalid or ambiguous/,
  );
});

// ---- The same search, as a file and as a copied table ----

it('reads equivalent Finder file and clipboard rows without shifting columns', () => {
  const file = readFileSync('tests/fixtures/reliability/finder-results.csv', 'utf8');
  const g = (a: string, b: string, d: string) =>
    `https://www.google.com/travel/flights?q=Flights%20from%20${a}%20to%20${b}%20on%20${d}%20one%20way&hl=en-GB&gl=GB&curr=GBP`;
  // Written out by hand from the fixture, column by column.
  const cells = [
    [
      'Testhaven',
      'Portugal',
      '2027-03-12',
      '2027-03-13',
      'Fri→Sat · 1 night',
      '4.99',
      '96.0',
      '34.0',
      'OK',
      '19.2',
      '31h15',
      'FAO 19h',
      'Hotel ×1',
      '1',
      'LTN→FAO 09:25→12:15',
      'Example Air 5767',
      '15.5',
      'FAO→LTN 19:30→22:20',
      'Sample Jet 2412',
      '18.5',
      g('LTN', 'FAO', '2027-03-12'),
      g('FAO', 'LTN', '2027-03-13'),
      '2026-11-18 00:46',
      '',
    ],
    [
      'Examplia',
      'Italy',
      '2027-03-12',
      '2027-03-13',
      'Fri→Sat · 1 night',
      '6.96',
      '69.0',
      '35.01',
      'OVER +£3',
      '9.9',
      '17h45',
      'MXP 10h',
      'Airport sleep (~5h50)',
      '0',
      'LGW→MXP 21:15→00:10+1',
      'Sample Jet 8305',
      '22.0',
      'MXP→STN 17:55→19:00',
      'Example Air 8317',
      '13.0',
      g('LGW', 'MXP', '2027-03-12'),
      g('MXP', 'STN', '2027-03-13'),
      '2026-11-18 00:46',
      'lands MXP, returns from MXP',
    ],
    [
      'Port Sample',
      'Morocco',
      '2027-03-12',
      '2027-03-13',
      'Fri→Sat · 2 cities',
      '8.7',
      '1164.5',
      '78.0',
      'OK',
      '18.9',
      '22h00',
      'TNG 10h + BCN* 8h',
      '4 · back via BCN, night at the destination',
      '1',
      'STN→TNG 06:25→09:30',
      'Sample Region 1377',
      '26.0',
      'TNG→BCN→LHR 07:30→20:05 (via BCN 8h25)',
      'Vueling 8515 + Vueling 7642',
      '52.0',
      g('STN', 'TNG', '2027-03-12'),
      g('TNG', 'LHR', '2027-03-13'),
      '2026-11-17 04:54',
      '* = stopover city on a "long" layover,\none ticket, connection protected',
    ],
  ];
  const head = file.split('\n')[0].split(',');
  expect(head).toHaveLength(24);
  const expected = [
    {
      city: 'Testhaven',
      country: 'Portugal',
      status: 'OK',
      notes: undefined,
      outDate: '2027-03-12',
      backDate: '2027-03-13',
      outRoute: ['LTN', 'FAO'],
      backRoute: ['FAO', 'LTN'],
      outDep: '09:25',
      outArr: '12:15',
      backDep: '19:30',
      backArr: '22:20',
      outArrDay: undefined,
      outFlights: 'Example Air 5767',
      backFlights: 'Sample Jet 2412',
      outFarePP: 15.5,
      backFarePP: 18.5,
      finderFarePP: 34,
      finderPP: 96,
      usableH: 19.2,
      groundH: 31.25,
      cities: 'FAO 19h',
      overnight: 'Hotel ×1',
      paidNights: 1,
      scenario: undefined,
      checked: '2026-11-18 00:46',
      outLink: cells[0][20],
      backLink: cells[0][21],
    },
    {
      city: 'Examplia',
      country: 'Italy',
      status: 'OVER +£3',
      notes: 'lands MXP, returns from MXP',
      outDate: '2027-03-12',
      backDate: '2027-03-13',
      outRoute: ['LGW', 'MXP'],
      backRoute: ['MXP', 'STN'],
      outDep: '21:15',
      outArr: '00:10',
      backDep: '17:55',
      backArr: '19:00',
      outArrDay: 1,
      outFlights: 'Sample Jet 8305',
      backFlights: 'Example Air 8317',
      outFarePP: 22,
      backFarePP: 13,
      finderFarePP: 35.01,
      finderPP: 69,
      usableH: 9.9,
      groundH: 17.75,
      cities: 'MXP 10h',
      overnight: 'Airport sleep (~5h50)',
      paidNights: 0,
      scenario: undefined,
      checked: '2026-11-18 00:46',
      outLink: cells[1][20],
      backLink: cells[1][21],
    },
    {
      city: 'Port Sample',
      country: 'Morocco',
      status: 'OK',
      notes: cells[2][23],
      outDate: '2027-03-12',
      backDate: '2027-03-13',
      outRoute: ['STN', 'TNG'],
      backRoute: ['TNG', 'BCN', 'LHR'],
      outDep: '06:25',
      outArr: '09:30',
      backDep: '07:30',
      backArr: '20:05',
      outArrDay: undefined,
      outFlights: 'Sample Region 1377',
      backFlights: 'Vueling 8515 + Vueling 7642',
      outFarePP: 26,
      backFarePP: 52,
      finderFarePP: 78,
      finderPP: 1164.5,
      usableH: 18.9,
      groundH: 22,
      cities: 'TNG 10h + BCN* 8h',
      overnight: '4 · back via BCN, night at the destination',
      paidNights: 1,
      scenario: 4,
      checked: '2026-11-17 04:54',
      outLink: cells[2][20],
      backLink: cells[2][21],
    },
  ];
  const fields = (text: string) =>
    parseFinderCsv(text).rows.map(
      ({ city, country, status, notes, option: { id: _id, ...o } }) => ({
        scenario: undefined,
        outArrDay: undefined,
        ...o,
        city,
        country,
        status,
        notes,
      }),
    );

  // The saved file, as it is and as Windows and Excel re-save it.
  expect(fields(file)).toEqual(expected);
  expect(fields(`\ufeff${file.replace(/\n/g, '\r\n')}`)).toEqual(
    // A line break inside a cell is the one thing a CRLF save can't keep apart.
    expected,
  );

  // A spreadsheet can explicitly frame multiline cells with quotes in an unnumbered table.
  const q = (c: string) => (/["\t\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  const tsv = (rows: string[][]) => rows.map((r) => r.map(q).join('\t')).join('\n');
  const numbered = cells.map((r, i) => [String(i + 1), ...r]);
  expect(fields(tsv([head, ...cells]))).toEqual(expected);
  expect(() => fields(tsv([['', ...head], ...numbered]))).toThrow(/no row number.*Tab view/);
  // Selected and copied on screen: the browser drops the blank heading and
  // quotes nothing, so every row is one cell wider than the header, a note may
  // start with or contain a quotation mark, and nothing shows as NaN.
  const onScreen = cells.map((r, i) => [
    String(i + 1),
    ...r.map((c) => c.replace('\n', '\\n') || 'NaN'),
  ]);
  const copied = `\n${[head, ...onScreen].map((r) => r.join('\t')).join('\n')}\n3 rows × 24 columns`;
  expect(fields(copied)).toEqual(
    expected.map((e) => ({ ...e, notes: e.notes?.replace('\n', '\\n') })),
  );
  // …or keeps it: the caption under a numbered header is still neither a row
  // nor the end of the last one.
  expect(fields(`\t${copied.slice(1)}`)).toEqual(
    expected.map((e) => ({ ...e, notes: e.notes?.replace('\n', '\\n') })),
  );
  // Copied from a spreadsheet: no row number, trailing blank cells trimmed.
  expect(fields(tsv([head, ...cells.map((r) => (r[23] ? r : r.slice(0, 23)))]))).toEqual(expected);

  // ---- Refused rather than guessed at ----
  const refuse = (text: string, why: RegExp) => {
    expect(() => parseFinderCsv(text)).toThrow(OptionParseError);
    expect(() => parseFinderCsv(text)).toThrow(why);
  };
  // No header; the finder's on-screen summary; columns the notebook hid.
  refuse(tsv(cells), /does not look like/);
  refuse(
    '#\tDestination\tWhen\t£/h\tTrue £pp\tFare £pp\n1\tTesthaven\tFri\t5\t96\t34',
    /does not look like/,
  );
  const hidden = (r: string[], gap: string) => [...r.slice(0, 10), gap, ...r.slice(14)];
  refuse(tsv([hidden(head, '...'), ...cells.map((r) => hidden(r, '...'))]), /left columns out/);
  // Two columns of one name; rows that do not line up; a quote left open.
  refuse(
    tsv([head.map((h) => (h === 'Back £pp' ? 'Out £pp' : h)), ...cells]),
    /two columns called “Out £pp”/,
  );
  refuse(tsv([head, cells[0], [...cells[1], 'extra']]), /not all as wide/);
  refuse(tsv([head, numbered[0], cells[1]]), /no row number/);
  refuse(tsv([head, [...cells[0], 'x', 'y']]), /not line up|not all as wide/);
  // A numbered clipboard row with its optional final blank cell removed.
  expect(fields(tsv([head, numbered[0].slice(0, 24)]))).toEqual(expected.slice(0, 1));
  refuse(`${head.join(',')}\n"${cells[0][0]},${cells[0].slice(1).join(',')}`, /never closed/);
  // The other tables a search saves, pasted the same way.
  refuse(
    'City\tCountry\tOut date\tBack date\tTrip\tFrom £pp\tTrip £pp\tFits\tDetails\nTesthaven\tPortugal\t2027-03-12\t2027-03-13\tFri\t50.0\t50.0\tTrue\tfound',
    /price map/,
  );
  refuse(
    tsv([head.filter((h) => h !== 'Back'), ...cells.map((r) => r.filter((_, i) => i !== 17))]),
    /no “Back” column/,
  );
  // A date a spreadsheet rewrote, and money that could be two amounts.
  const edit = (i: number, v: string) => tsv([head, cells[0].map((c, n) => (n === i ? v : c))]);
  refuse(edit(2, '12/03/2027'), /not a date this can read/);
  refuse(edit(16, '1,234'), /Out £pp is invalid or ambiguous/);
  refuse(edit(7, '3 4'), /Fare £pp is invalid or ambiguous/);
  refuse(edit(19, '-18.5'), /Back £pp is invalid or ambiguous/);
  // …and money a spreadsheet only dressed up.
  expect(parseFinderCsv(edit(16, '£15,50')).rows[0].option.outFarePP).toBe(15.5);
  expect(parseFinderCsv(edit(6, '1,164.50')).rows[0].option.finderPP).toBe(1164.5);
  // Hours with a decimal comma are never read by throwing the comma away.
  expect(parseFinderCsv(edit(9, '19,2')).rows[0].option.usableH).toBe(19.2);
  // Blank is unknown, and nothing is nothing.
  expect(parseFinderCsv(edit(16, '')).rows[0].option.outFarePP).toBeUndefined();
  expect(parseFinderCsv(edit(16, '0')).rows[0].option.outFarePP).toBe(0);
});

// JupyterLab's CSV viewer, where the owner opens a search's results, copies
// two ways. Its Tab view shows each line of the file whole, so a copy is
// "<row number>TAB<comma line>" under a TAB-led header — every line numbered,
// the second line of a note that runs over two included. Its Comma view shows
// cells, so a copy is TAB-separated cells with row numbers, and a note's line
// break comes through bare. Family: both copies read as the saved file, field
// for field, and anything that is not a whole row of it is refused by name.
it('reads a finder copy with a row number and tab before each comma line', () => {
  const file = readFileSync('tests/fixtures/reliability/finder-results.csv', 'utf8');
  const copy = readFileSync('tests/fixtures/reliability/finder-copy.txt', 'utf8');
  // Every line of the saved file, the third row's two lines included.
  const [header, first, second, third, fourth] = file.split('\n');
  expect(copy).toBe(`\t${header}\n1\t${first}\n2\t${second}\n3\t${third}\n4\t${fourth}\n`);
  const fields = (text: string) =>
    parseFinderCsv(text).rows.map(({ option: { id: _id, ...option }, ...row }) => ({
      ...row,
      option,
    }));
  const saved = fields(file);
  expect(saved.map((r) => [r.city, r.notes])).toEqual([
    ['Testhaven', undefined],
    ['Examplia', 'lands MXP, returns from MXP'],
    ['Port Sample', '* = stopover city on a "long" layover,\none ticket, connection protected'],
  ]);
  expect(fields(copy)).toEqual(saved);
  const cells = (line: string) =>
    [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map((m) =>
      m[1].replace(/^"([\s\S]*)"$/, '$1').replace(/""/g, '"'),
    );
  const commaView = [
    ['', ...cells(header)],
    ['1', ...cells(first)],
    ['2', ...cells(second)],
    ['3', ...cells(`${third}\n${fourth}`)],
  ]
    .map((r) => r.join('\t'))
    .join('\n');
  expect(commaView).toContain('layover,\none ticket');
  expect(() => fields(commaView)).toThrow(/Line 5.*no row number.*Tab view/);
  const singleLineCommaView = commaView.split('\n').slice(0, 3).join('\n');
  expect(fields(singleLineCommaView)).toEqual(saved.slice(0, 2));
  // Part of a copy is the same rows.
  expect(fields(`\t${header}\n2\t${second}\n`)).toEqual(saved.slice(1, 2));

  // A TAB left inside a comma-split cell, a line without its number and a row
  // cut short are refused, never stored or dropped unseen.
  const refuse = (text: string, why = /Pick the \.csv file the search saved/) =>
    expect(() => parseFinderCsv(text)).toThrow(why);
  refuse(copy.replace('Testhaven,Portugal', 'Testhaven\tTown,Portugal'), /tab inside a cell/);
  refuse(copy.replace(',OK,', ',O\tK,'), /tab inside a cell/);
  refuse(
    `${copy}5\tTruncated city\n`,
    /Row 4 of that table \(Truncated city\) has no outbound date/,
  );
  refuse(`${singleLineCommaView}\n4\tTruncated city`, /\(Truncated city\) has no outbound date/);
  refuse(`${file}\tMadrid\n`, /tab inside a cell/);
  refuse(`${header}\n${first}\n,Portugal,2027-03-12\n`, /Row 2 of that table has no city/);
  refuse(`${header}\nTesthaven,Portugal\t1,${first.split(',').slice(2).join(',')}`, /tab inside/);

  // The row number is the line's, read before any cell: a quoted first cell,
  // a city with a comma in it and a quoted note read alike from the file, the
  // Tab view and the Comma view.
  const quotedFirst = first.replace(/^Testhaven,/, '"Testhaven",');
  const commaCity = second
    .replace(/^Examplia,/, '"Examplia, Lombardy",')
    .replace('"lands MXP, returns from MXP"', '"""Check"""');
  const quotedFile = [header, quotedFirst, commaCity].join('\n');
  const quotedTabView = `\t${header}\n1\t${quotedFirst}\n2\t${commaCity}\n`;
  const quotedCommaView = [
    ['', ...cells(header)],
    ['1', ...cells(quotedFirst)],
    ['2', ...cells(commaCity)],
  ]
    .map((r) => r.join('\t'))
    .join('\n');
  expect(parseFinderCsv(quotedFile).rows.map((r) => r.city)).toEqual([
    'Testhaven',
    'Examplia, Lombardy',
  ]);
  expect(fields(quotedTabView)).toEqual(fields(quotedFile));
  expect(fields(quotedCommaView)).toEqual(fields(quotedFile));
  expect(fields(quotedCommaView)[1].notes).toBe('"Check"');
  refuse(`${quotedCommaView}\nTruncated city`, /Line 4.*no row number.*Tab view/);
  refuse(`${quotedCommaView}\n3 rows × 24 columns`, /Line 4.*no row number/);
  // A TAB is refused before a cell is trimmed, quoted or not, and a row number
  // only counts under the Tab view's TAB-led header, on every row.
  refuse(`${header}\n${first.replace(/^Testhaven,/, '"31\tTesthaven",')}`);
  refuse(`${header}\n${second.replace('"lands MXP', '"\tlands MXP')}`);
  refuse(`${header}\n31\t${first}`);
  refuse(`\t${header}\n1\t${first}\n${second}\n`, /Line 3 of that copy has no row number/);
});

// The Finder tidy (issue #33). Family: a tidy keeps every distinct research
// entry, compared whole, and every option — an option whose id it already
// holds with other content beside it, never dropped — relinks a trip only to
// the place and option it was chosen from, and replaying it (again, or after
// a sync or a restore brings a record back, edited or not) adds nothing. The
// journey over two devices, with a real rollback and restore, is the
// Playwright test "tidying numbered duplicates keeps research, options and
// the chosen trip in one destination".
it('a tidy keeps every research entry and option id, and a replay adds nothing', () => {
  const head = readFileSync('tests/fixtures/reliability/finder-results.csv', 'utf8')
    .split('\n')
    .slice(0, 2)
    .join('\n');
  const base = parseFinderCsv(head).rows[0].option;
  const opp = (id: string, city: string, at: number, extra: Partial<Opportunity>) =>
    ({ id, city, country: 'France', createdAt: at, options: [], ...extra }) as Opportunity;
  // As chooseOption leaves a trip: a leg named after the destination, and the
  // option's outbound.
  const trip = (id: string, opportunityId: string, o: TripOption) =>
    ({
      id,
      opportunityId,
      optionId: o.id,
      outbound: { at: `${o.outDate}T${o.outDep}`, hub: o.outRoute[0], number: o.outFlights },
    }) as Trip;
  const apply = (opps: Opportunity[], trips: Trip[], plan: TidyPlan) => ({
    opps: [
      ...opps.filter((o) => !plan.remove.includes(o.id) && !plan.put.some((p) => p.id === o.id)),
      ...plan.put,
    ].sort((a, b) => a.id.localeCompare(b.id)),
    trips: trips.map((t) => ({ ...t, ...plan.trips.find((x) => x.id === t.id) })),
  });
  const stable = (o: Opportunity[]) => o.map(({ updatedAt: _u, ...rest }) => rest);
  const nothing = { put: [], remove: [], trips: [], receipts: [] };
  const a = { ...base, id: 'X', note: 'A' };
  const b = { ...a, outFarePP: 99, note: 'B' }; // the same id, other content
  // Nantes's own research holds "Bus 16" only as a part of a longer entry.
  const n31 = opp('n31', '31\tNantes', 1, {
    research: 'Getting there\n\nBus 16 from the station\n\nBus 16\n\nTaxi after ten',
    options: [a],
  });
  const n33 = opp('n33', '33\tNantes', 2, {
    research: 'Bus 16',
    options: [b, { ...a, id: 'copy' }], // and an exact copy under its own id
  });
  const trips = [trip('t1', 'n31', a), trip('t2', 'n33', b)];
  const first = tidyPlan([n31, n33], trips, [], 5);
  const history = first.receipts;
  const once = apply([n31, n33], trips, first);
  const nantes = () => once.opps.find((o) => o.id === 'n31')!;
  expect(once.opps.map((o) => [o.id, o.city])).toEqual([['n31', 'Nantes']]);
  // Entries compared whole: n33's whole research is not taken to be held.
  expect(nantes().research).toBe(`${n31.research}\n\n⁂\n\nBus 16`);
  expect(nantes().options.map((o) => [o.id, o.note, o.outFarePP])).toEqual([
    ['X', 'A', a.outFarePP],
    ['X~n33', 'B', 99],
    ['copy', 'A', a.outFarePP],
  ]);
  // Each trip keeps the option it chose: t2 chose n33's X, now X~n33.
  expect(once.trips.map((t) => [t.opportunityId, t.optionId])).toEqual([
    ['n31', 'X'],
    ['n31', 'X~n33'],
  ]);
  expect(tidyNeeded(once.opps, once.trips, history)).toBe(false);
  expect(tidyPlan(once.opps, once.trips, history, 6)).toEqual(nothing);

  // A phone that had not seen the tidy chose from n33: the exact copy, and
  // n33's X. Once the tidy reaches it, the repair relinks both, the copy
  // under its own id.
  const late = [...once.trips, trip('t3', 'n33', { ...a, id: 'copy' }), trip('t4', 'n33', b)];
  expect(tidyNeeded(once.opps, late, history)).toBe(true);
  const repaired = apply(once.opps, late, tidyPlan(once.opps, late, history, 7));
  expect(repaired.opps).toEqual(once.opps);
  expect(repaired.trips.slice(2).map((t) => [t.opportunityId, t.optionId])).toEqual([
    ['n31', 'copy'],
    ['n31', 'X~n33'],
  ]);
  expect(tidyPlan(repaired.opps, repaired.trips, history, 8)).toEqual(nothing);

  // An add-only restore brings n33 back as it was: merged again, nothing added.
  const restored = [...repaired.opps, n33];
  expect(tidyNeeded(restored, repaired.trips, history)).toBe(true);
  const replay = tidyPlan(restored, repaired.trips, history, 9);
  expect(replay.trips).toEqual([]);
  expect(stable(apply(restored, repaired.trips, replay).opps)).toEqual(stable(repaired.opps));

  // A sync brings it back edited offline (X's note, and its research): the
  // edit is kept beside what is held, once, and a replay adds nothing more.
  const edited = { ...n33, research: 'Bus 16\n\nMarket on Sunday', options: [{ ...b, note: 'C' }] };
  const second = tidyPlan([...repaired.opps, edited], repaired.trips, history, 10);
  const bothReceipts = [...history, ...second.receipts];
  const kept = apply([...repaired.opps, edited], repaired.trips, second);
  const merged = kept.opps.find((o) => o.id === 'n31')!;
  expect(merged.options.map((o) => [o.id, o.note])).toEqual([
    ['X', 'A'],
    ['X~n33', 'B'],
    ['copy', 'A'],
    ['X~n33~2', 'C'],
  ]);
  expect(merged.research!.split('\n\n⁂\n\n')).toEqual([
    n31.research,
    'Bus 16',
    'Bus 16\n\nMarket on Sunday',
  ]);
  const twice = [...kept.opps, edited];
  expect(
    stable(apply(twice, kept.trips, tidyPlan(twice, kept.trips, bothReceipts, 11)).opps),
  ).toEqual(stable(kept.opps));

  // A trip arriving after both tidies has no way to say which version of X it chose.
  expect(tidyPlan(kept.opps, [trip('ambiguous', 'n33', b)], bothReceipts).trips).toEqual([]);
  expect(tidyNeeded(kept.opps, [trip('ambiguous', 'n33', b)], bothReceipts)).toBe(false);
  // Even a sole same-name holder with the same option and flight proves nothing
  // about a source that never moved there.
  const belgian = opp('n31', 'Nantes', 1, { country: 'Belgium', options: nantes().options });
  expect(tidyPlan([belgian], [trip('other-country', 'n33', b)], history).trips).toEqual([]);
  expect(tidyPlan(once.opps, [trip('no-receipt', 'n33', b)], []).trips).toEqual([]);
  const empty = { ...n33, options: [] };
  const dangling = [trip('removed-option', empty.id, a)];
  expect(tidyPlan([n31, empty], dangling, []).trips).toEqual([]);
  const legacy = { ...dangling[0], optionId: undefined };
  expect(tidyPlan([n31, empty], [legacy], []).trips).toEqual([
    { id: legacy.id, opportunityId: 'n31' },
  ]);

  // A literal separator is part of the source's own entry, including on replay.
  const marker = { ...n33, research: `A\n\n⁂\n\nA` };
  const plain = { ...n31, research: 'A' };
  const marked = tidyPlan([plain, marker], [], []);
  expect(marked.put[0].research).toBe(`A\n\n⁂\n\n${marker.research}`);
  expect(tidyPlan([...marked.put, marker], [], marked.receipts).put[0].research).toBe(
    marked.put[0].research,
  );
});

// ---- A fare is a quote; an estimate is arithmetic on top of one ----

it('ranks complete quoted fares independently of accommodation and transfers', () => {
  const NOW = Date.parse('2027-01-20T12:00:00Z');
  const opt = (id: string, over: Partial<TripOption> = {}): TripOption => ({
    id,
    outDate: '2027-03-12',
    backDate: '2027-03-13',
    outRoute: ['STN', 'FAO'],
    backRoute: ['FAO', 'STN'],
    outDep: '09:00',
    ...over,
  });
  const price = (o: TripOption, f = facts()) => priceOption(o, f, 'Faro', NOW);
  const manual = (id: string, over: Partial<TripOption> = {}) =>
    opt(id, { source: 'manual', ...over });

  // Where you sleep is undecided, so there is no estimate. The fare is £34.
  const undecided = price(manual('u', { outFarePP: 15.5, backFarePP: 18.5 }));
  expect([undecided.farePP, undecided.partFarePP, undecided.totalPP]).toEqual([34, null, null]);
  expect(undecided.unknown).toHaveLength(1);

  // A leg nobody has priced is unknown; a leg priced at £0 is free.
  const lone = price(manual('l', { outFarePP: 15.5, paidNights: 0, overnight: 'Airport sleep' }));
  expect([lone.farePP, lone.partFarePP, lone.totalPP]).toEqual([null, 15.5, null]);
  const free = price(
    manual('f', { outFarePP: 0, backFarePP: 18.5, paidNights: 0, overnight: 'Airport sleep' }),
  );
  expect([free.farePP, free.partFarePP]).toEqual([18.5, null]);
  // 18.50 + STN £9.50 twice + £12 in Faro + £3 eSIM and £6 for a bag between two.
  expect(free.totalPP).toBe(54);
  expect(price(manual('n')).farePP).toBeNull();

  // The search totalled its fare before rounding its legs: its figure stands,
  // until the flights or the prices are no longer the ones it found.
  const found = opt('r', { outFarePP: 22, backFarePP: 13, finderFarePP: 35.01, finderPP: 69 });
  expect(price(found).farePP).toBe(35.01);
  for (const change of [{ backFarePP: 14 }, { outDep: '10:00' }, { outDate: '2027-03-11' }])
    expect(invalidateOptionEstimates({ ...found, ...change }, found).finderFarePP).toBeUndefined();
  expect(invalidateOptionEstimates({ ...found, note: 'aisle' }, found).finderFarePP).toBe(35.01);
  expect(price({ ...found, outFarePP: undefined }).farePP).toBe(35.01);

  // Hand-worked, for two people: A is £34 of fares, and £19 of Stansted, £12 in
  // Faro, £30 of hotel and £1.50 of eSIM on top: £96.50. B is £52 of fares in a
  // search total of £78. The cheaper fare is the dearer trip.
  const a = manual('a', { outFarePP: 15.5, backFarePP: 18.5, paidNights: 1 });
  const b = opt('b', {
    outDate: '2027-03-13',
    backDate: '2027-03-13',
    outFarePP: 22,
    backFarePP: 30,
    finderFarePP: 52,
    finderPP: 78,
    usableH: 10,
  });
  const pair = [price(b), price(a)];
  expect(pair.map((r) => [r.option.id, r.farePP, r.totalPP, r.basis])).toEqual([
    ['b', 52, 78, 'finder'],
    ['a', 34, 96.5, 'parts'],
  ]);
  expect(sortPriced(pair, 'fare').map((r) => r.option.id)).toEqual(['a', 'b']);
  expect(sortPriced(pair, 'cost').map((r) => r.option.id)).toEqual(['b', 'a']);
  expect(explainReversal(pair)).toBe(
    "Fri 12 – Sat 13 Mar has the lower fare (£34 against £52) and Sat 13 Mar the lower estimate (£78 against £96.50). Beyond the fare, the first adds £62.50 each (transfers £31, nights £30, allowances £1.50) and the second £26 (the search's own allowances £26).",
  );
  expect(explainReversal([price(a)])).toBe('');
  // A second pair the other way about: cheaper on both counts needs no words.
  expect(
    explainReversal([price({ ...b, outFarePP: 10, backFarePP: 10, finderFarePP: 20 }), price(a)]),
  ).toBe('');
  // Your own history moves the estimate and never the fare.
  const history = facts({
    ukTransfer: { STN: { perPerson: 20, samples: 3, low: 18, high: 22, latest: '2026-10-04' } },
    hotelNight: { perPerson: 90, samples: 2, low: 80, high: 100 },
  });
  const dear = price(a, history);
  expect([dear.farePP, dear.totalPP]).toEqual([34, 132.5]); // 34 + 40 + 12 + 45 + 1.50
  expect(dear.adjustments.find((x) => x.label === 'STN transfer out')).toMatchObject({
    source: 'history',
    basis: '£20 each, the middle of 3 past journeys (£18–£22), latest Oct 2026',
  });

  // In the list: incomplete and blocked never lead, ties are ties, old quotes
  // keep their figure and their age, and dates that have gone are set aside.
  const view = (options: TripOption[], by: 'fare' | 'cost' | 'daylight', f = facts()) =>
    viewOpportunity({ id: 'o', city: 'Faro', options, createdAt: 1 }, f, by, NOW);
  const list = view(
    [
      a,
      b,
      manual('lone', { outFarePP: 1 }),
      manual('blocked', { outFarePP: 1, backFarePP: 1, groundH: 0, paidNights: 0 }),
      manual('tie', {
        outDate: '2027-03-19',
        backDate: '2027-03-20',
        outFarePP: 16,
        backFarePP: 18,
        checked: '2027-01-01 09:00',
      }),
      manual('undated', { outDate: '', backDate: '', outFarePP: 20, backFarePP: 20 }),
      manual('gone', {
        outDate: '2027-01-08',
        backDate: '2027-01-09',
        outFarePP: 2,
        backFarePP: 3,
      }),
    ],
    'fare',
  );
  expect(list.rows.map((r) => r.option.id)).toEqual([
    'a',
    'tie',
    'undated',
    'b',
    'lone',
    'blocked',
  ]);
  expect([list.best?.option.id, list.leaders]).toEqual(['a', ['a', 'tie']]);
  expect(list.rows[1].fareAgeDays).toBe(19);
  expect(list.past.map((r) => [r.option.id, r.farePP])).toEqual([['gone', 5]]);
  expect(view([manual('undated', { outDate: '', backDate: '' })], 'fare').rows).toHaveLength(1);

  // Figures for different parties are not ranked against each other at all…
  const three = { ...b, finderAssumptions: { travellers: 3 } };
  for (const by of ['fare', 'cost'] as const) {
    const mixed = view([a, three], by);
    expect([mixed.best, mixed.leaders, mixed.reversal]).toEqual([null, [], '']);
    expect(mixed.rows.map((r) => r.party).sort()).toEqual([2, 3]);
  }
  expect(view([a, three], 'daylight').best?.option.id).toBe('b');
  // …and what two paid for a room is not what three would.
  const threeNights = manual('t', {
    outFarePP: 10,
    backFarePP: 10,
    paidNights: 1,
    finderAssumptions: { travellers: 3 },
  });
  expect(price(threeNights, history).adjustments.find((x) => x.kind === 'nights')).toMatchObject({
    source: 'allowance',
    deltaPP: 20,
  });

  // ---- What the history is made of: like with like, and only what was priced ----
  const trip = (id: string, over: Partial<Trip> = {}): Trip => ({
    id,
    name: '',
    type: 'weekend',
    startDate: '',
    endDate: '',
    partySize: 2,
    returnFlightAt: '',
    accommodation: true,
    status: 'done',
    planText: '',
    order: 0,
    createdAt: 1,
    updatedAt: 1,
    outbound: { hub: 'STN' },
    homeward: { hub: 'LGW' },
    ...over,
  });
  const city = (tripId: string, over: Partial<City> = {}): City => ({
    id: `${tripId}-c`,
    tripId,
    name: 'Valencia',
    currency: 'EUR',
    order: 0,
    arrival: '2026-05-01T10:00',
    departure: '2026-05-02T18:00',
    sleep: 'hotel',
    ...over,
  });
  let n = 0;
  const paid = (tripId: string, over: Partial<Expense> = {}): Expense => ({
    id: `x${(n += 1)}`,
    tripId,
    cityId: `${tripId}-c`,
    date: '2026-05-01',
    destination: 'Valencia',
    category: 'Transportation',
    subcategory: 'Airport Transfer (Abroad)',
    description: 'Airport bus',
    paymentMethod: 'Card Payment',
    amountGBP: 10,
    amountLocal: 0,
    notes: '',
    currency: 'GBP',
    fxRate: null,
    skeleton: false,
    order: n,
    createdAt: n,
    ...over,
  });
  const uk = (tripId: string, over: Partial<Expense> = {}) =>
    paid(tripId, {
      cityId: null,
      subcategory: 'Airport Transfer (UK)',
      description: 'Airport transfer (UK) — outbound',
      need: 'transfer-uk:out',
      amountGBP: 20,
      ...over,
    });
  const pending = { fxPending: true, amountGBP: 0, amountLocal: 30, currency: 'EUR' };
  const ukFacts = ukTransferByAirport(
    [trip('t1'), trip('t2', { partySize: 1, homeward: { hub: 'STN' } })],
    [
      uk('t1'), // £10 each to Stansted
      uk('t2', {
        description: 'Airport transfer (UK) (Return)',
        amountGBP: 24,
        date: '2026-09-09',
      }), // £12 each way
      uk('t1', {
        description: 'Airport transfer (UK) — return',
        need: 'transfer-uk:back',
        amountGBP: 30,
      }), // home, from Gatwick
      uk('t2', { amountGBP: 14 }), // one person: £14
      uk('t1', pending),
      uk('t1', { skeleton: true, amountGBP: 500 }),
    ],
  );
  expect(ukFacts.STN).toEqual({
    perPerson: 12,
    samples: 3,
    low: 10,
    high: 14,
    latest: '2026-09-09',
  });
  expect(ukFacts.LGW).toEqual({
    perPerson: 15,
    samples: 1,
    low: 15,
    high: 15,
    latest: '2026-05-01',
  });

  const hotel = (tripId: string, over: Partial<Expense> = {}) =>
    paid(tripId, { category: 'Accommodation', subcategory: 'Hotel', amountGBP: 60, ...over });
  const nightTrips = [trip('h1'), trip('h2'), trip('h3', { partySize: 1 }), trip('h4')];
  const nightLegs = [
    city('h1'),
    city('h2', { departure: '2026-05-03T18:00' }),
    city('h3'),
    city('h4', { departure: '2026-05-03T18:00' }),
  ];
  const nightRows = [
    hotel('h1'), // £60 for the one night
    hotel('h2', { amountGBP: 100 }), // two nights: £50
    hotel('h3', { amountGBP: 35 }), // one person's room
    hotel('h4', { amountGBP: 40 }),
    hotel('h4', pending), // its other night has no price yet
    hotel('h1', { skeleton: true, amountGBP: 999 }),
  ];
  expect(hotelNightCost(nightTrips, nightLegs, nightRows, 2)).toMatchObject({
    perPerson: 55,
    samples: 2,
    low: 50,
    high: 60,
  });
  expect(hotelNightCost(nightTrips, nightLegs, nightRows, 1)).toMatchObject({
    perPerson: 35,
    samples: 1,
  });

  // Both directions of a visit, or not a sample; a stamped single is one way.
  const visit = (id: string, rows: Expense[], leg: Partial<City> = {}) =>
    destTransferByCity([trip(id)], [city(id, leg)], rows, [])['valencia|EUR'];
  expect(visit('v1', [paid('v1'), paid('v1', { amountGBP: 6 })])).toMatchObject({
    perPerson: 8,
    samples: 1,
  });
  expect(visit('v2', [paid('v2'), paid('v2', pending)])).toBeUndefined();
  expect(visit('v3', [paid('v3', { need: 'transfer-in:v3-c' })])).toBeUndefined();
  expect(
    visit('v3', [paid('v3', { need: 'transfer-in:v3-c' })], {
      exit: { coveredBy: 'transfer-in:v3-c' },
    }),
  ).toMatchObject({ perPerson: 5 });
  expect(visit('v4', [paid('v4', { skeleton: true })])).toBeUndefined();
  expect(
    transitRows([trip('v2')], [city('v2')], [paid('v2'), paid('v2', pending)])[0].costPP,
  ).toBeNull();

  // One name, two places: which was meant takes the country, and without it
  // neither is used.
  const both = destTransferByCity(
    [trip('s1'), trip('s2')],
    [city('s1'), city('s2', { currency: 'USD' })],
    [paid('s1'), paid('s2', { amountGBP: 40 })],
    [],
  );
  expect(Object.keys(both).sort()).toEqual(['valencia|EUR', 'valencia|USD']);
  const valencia = (country?: string): PricedOption =>
    priceOption(
      manual('v', {
        outRoute: [],
        backRoute: [],
        outFarePP: 1,
        backFarePP: 1,
        paidNights: 0,
        overnight: 'Airport sleep',
      }),
      facts({ destTransfer: both }),
      'Valencia',
      NOW,
      country,
    );
  const inCity = (r: PricedOption) =>
    r.adjustments.find((x) => x.label === 'transfer in Valencia')!;
  expect(inCity(valencia('Spain'))).toMatchObject({ source: 'history', deltaPP: 5 });
  expect(inCity(valencia()).source).toBe('allowance');
});

describe('which leg a link or a row describes, and which days it knows', () => {
  const g = (q: string) => `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}`;
  it('reads a flight into a London airport as the way home', () => {
    expect(flightLinkFacts(g('Flights from VRN to STN on 2027-03-14'))).toEqual({
      from: 'VRN',
      to: 'STN',
      date: '2027-03-14',
      home: true,
    });
    expect(flightLinkFacts(g('Flights from STN to VRN on 2027-03-12'))).toEqual({
      from: 'STN',
      to: 'VRN',
      date: '2027-03-12',
    });
    // Between two places abroad it is neither end's.
    expect(flightLinkFacts(g('Flights from VRN to TIA'))).toEqual({ from: 'VRN', to: 'TIA' });
  });

  it('leaves a return day the table does not give unknown', () => {
    const row = FARO.split(',');
    row[3] = '';
    const { rows } = parseFinderCsv(`${HEAD}\n${row.join(',')}`);
    expect(rows[0].option).toMatchObject({ outDate: '2026-12-11', backDate: '' });
  });
});

it('compares the actual days a flight lands and the return leaves', () => {
  const opt = (over: Partial<TripOption>): TripOption => ({
    id: 'x',
    outDate: '2027-03-01',
    backDate: '2027-03-02',
    outRoute: ['STN', 'TIA'],
    backRoute: ['TIA', 'STN'],
    ...over,
  });
  // Out on the 1st, landing 08:00 on the 2nd; back from there at 07:00 on the 2nd.
  expect(blockers(opt({ outArr: '08:00', outArrDay: 1, backDep: '07:00' }))).toContain(
    'You would leave before you land.',
  );
  expect(blockers(opt({ outArr: '08:00', outArrDay: 1, backDep: '19:00' }))).toEqual([]);
  // Same day, still caught; a later day, never.
  expect(blockers(opt({ backDate: '2027-03-01', outArr: '12:00', backDep: '11:00' }))).toContain(
    'You would leave before you land.',
  );
  expect(blockers(opt({ outArr: '12:00', backDep: '11:00' }))).toEqual([]);
  // An unknown time or day says nothing either way.
  expect(blockers(opt({ outArr: '08:00', outArrDay: 1 }))).toEqual([]);
  expect(blockers(opt({ backDate: '', outArr: '08:00', backDep: '07:00' }))).toEqual([]);
});

describe('Finder inputs that cannot be read two ways', () => {
  it('reads a heading however it is cased or spaced, and refuses two for one column', () => {
    const [head, row] = [HEAD, FARO];
    const relaxed = head.replace('Out date', 'out  Date').replace('Back date', 'BACK DATE');
    expect(parseFinderCsv(`${relaxed}\n${row}`).rows[0].option).toMatchObject({
      outDate: '2026-12-11',
      backDate: '2026-12-12',
    });
    const twice = `${head},Out Date\n${row},2027-01-01`;
    expect(() => parseFinderCsv(twice)).toThrow(
      'two columns called “Out date” (written “Out date” and “Out Date”)',
    );
  });

  it('refuses a flight time no clock shows', () => {
    const bad = FARO.replace('LTN→FAO 09:25→12:15', 'LTN→FAO 29:90→12:15');
    expect(() => parseFinderCsv(`${HEAD}\n${bad}`)).toThrow('29:90 is not a time of day');
    const late = FARO.replace('FAO→LTN 19:30→22:20', 'FAO→LTN 19:30→24:00');
    expect(() => parseFinderCsv(`${HEAD}\n${late}`)).toThrow('24:00 is not a time of day');
  });

  it('takes settings only for a party of whole people, and knows which table they wrote', () => {
    for (const travellers of [0, -1, 2.5, '2'])
      expect(parseFinderConfig(JSON.stringify({ travellers, hotel_per_night: 72 }))).toBeNull();
    expect(parseFinderConfig(JSON.stringify({ travellers: 3 }))).toEqual({ travellers: 3 });
    expect(finderConfigTable(JSON.stringify({ csv_path: 'outputs/Trips_Nov.csv' }))).toBe(
      'trips_nov.csv',
    );
    expect(finderConfigTable(JSON.stringify({ csv_path: 'C:\\out\\a.csv' }))).toBe('a.csv');
    for (const csv_path of [902, null, [], {}, ' ', 'outputs/'])
      expect(parseFinderConfig(JSON.stringify({ csv_path, travellers: 3 }))).toBeNull();
    expect(finderConfigTable('{}')).toBeUndefined();
    expect(finderConfigTable('not json')).toBeUndefined();
  });

  it('prices a stored option for a party it can, whatever an older import kept', () => {
    const o = (travellers: number): TripOption => ({
      id: 'x',
      outDate: '2026-12-11',
      backDate: '2026-12-12',
      outRoute: ['STN', 'FAO'],
      backRoute: ['FAO', 'STN'],
      finderPP: 100,
      finderAssumptions: { travellers },
    });
    expect(priceOption(o(0), facts(), 'Faro').party).toBe(facts().partySize);
    expect(priceOption(o(3), facts(), 'Faro').party).toBe(3);
  });
});

describe('a partial option keeps each day it knows, and which way it goes', () => {
  const back = (over: Partial<TripOption> = {}): TripOption => ({
    id: 'r',
    source: 'manual',
    outDate: '',
    backDate: '2027-03-14',
    outRoute: [],
    backRoute: ['VRN', 'STN'],
    backDep: '19:00',
    ...over,
  });
  const opp = (o: TripOption): Opportunity => ({
    id: 'o',
    city: 'Verona',
    options: [o],
    createdAt: 0,
  });

  it('shows a return-only option by its day, and lets it go past once that day has', () => {
    expect(optionDates(back())).toBe('Back Sun 14 Mar, way out not set');
    expect(optionDates(back({ backDate: '' }))).toBe('No date yet');
    const before = Date.UTC(2027, 2, 13, 12);
    const after = Date.UTC(2027, 2, 15, 12);
    expect(isPast(opp(back()), false, before)).toBe(false);
    expect(isPast(opp(back()), false, after)).toBe(true);
    expect(viewOpportunity(opp(back()), facts(), 'fare', after).pastCount).toBe(1);
    // Undated still waits for its dates.
    expect(isPast(opp(back({ backDate: '' })), false, after)).toBe(false);
  });

  it('never reads a lone day as a stay that spans a night', () => {
    expect(accommodationUndecided(back())).toBe(false);
    expect(accommodationUndecided(back({ outDate: '2027-03-12' }))).toBe(true);
    expect(accommodationUndecided(back({ outDate: '2027-03-14' }))).toBe(false);
  });
});

describe('connected journeys are compared on one clock, and dates are dates', () => {
  const jaw = (over: Partial<TripOption> = {}): TripOption => ({
    id: 'j',
    outDate: '2027-03-03',
    backDate: '2027-03-03',
    outRoute: ['STN', 'CDG'],
    backRoute: ['ATH', 'STN'],
    outArr: '10:00',
    backDep: '10:30',
    ...over,
  });

  it('never calls a landing and a departure from two airports in order by their local clocks', () => {
    // 10:00 in Paris is 09:00 UTC; 10:30 in Athens is 08:30 UTC: it leaves first.
    expect(blockers(jaw()).join(' ')).toContain('You land at CDG and leave from ATH');
    // Far enough apart that no difference of zones can reverse them.
    expect(blockers(jaw({ backDep: '19:00' }))).toEqual([]);
    expect(blockers(jaw({ backDate: '2027-03-04' }))).toEqual([]);
    // One airport is one clock: compared as it stands.
    const same = jaw({ backRoute: ['CDG', 'STN'] });
    expect(blockers(same)).toEqual([]);
    expect(blockers({ ...same, backDep: '09:30' })).toEqual(['You would leave before you land.']);
  });

  it('takes a date that is no day as unknown, and says so, instead of failing', () => {
    const odd = jaw({ outDate: '2027-13-01', backDate: '2027-02-30', backRoute: ['CDG', 'STN'] });
    expect(blockers(odd)).toEqual(['A date here is not a real day. Check it in Edit.']);
    expect(() => priceOption(odd, facts(), 'Paris')).not.toThrow();
    expect(() =>
      viewOpportunity({ id: 'o', city: 'Paris', options: [odd], createdAt: 0 }, facts()),
    ).not.toThrow();
    expect(optionDates(odd)).toBe('2027-13-01');
    expect(optionDates({ ...odd, backDate: '2027-03-12' })).toBe(
      'Back Fri 12 Mar, way out not set',
    );
    for (const route of [{ outRoute: [] }, { backRoute: [] }])
      expect(blockers({ ...jaw(), ...route })).toEqual([
        'Check the airports and local times before choosing this connection.',
      ]);
  });
});

describe('a search’s settings belong to one table, and are read whole or not at all', () => {
  const cfg = (name: string, body: object) => ({ name, text: JSON.stringify(body) });

  it('matches by the table a file says it wrote, else by name, and never two', () => {
    const own = cfg('trips.config.json', { csv_path: 'out/trips.csv', travellers: 2 });
    expect(finderConfigFor('trips.csv', [own])).toEqual({ text: own.text });
    // Named for this table, saying it wrote another: that other one's.
    const contradicts = cfg('trips.config.json', { csv_path: 'out/different.csv' });
    expect(finderConfigFor('trips.csv', [contradicts])).toBeNull();
    // Saying nothing of its table: the name decides.
    const plain = cfg('Trips.config.json', { travellers: 2 });
    expect(finderConfigFor('trips.csv', [plain])).toEqual({ text: plain.text });
    expect(finderConfigFor('other.csv', [plain])).toBeNull();
    for (const csv_path of [902, null, '', 'dir/']) {
      const bad = { name: plain.name, text: JSON.stringify({ csv_path, travellers: 3 }) };
      expect(finderConfigFor('trips.csv', [bad])).toBeNull();
      expect(finderConfigFor('trips.csv', [bad, own])).toEqual({ text: own.text });
    }
    // Two that claim it: which run priced it is not known.
    const second = cfg('copy.config.json', { csv_path: 'trips.csv' });
    expect(finderConfigFor('trips.csv', [own, second])).toBe('ambiguous');
    expect(finderConfigFor('trips.csv', [plain, second])).toBe('ambiguous');
  });

  it('refuses a file with a figure that cannot be a price, and leaves out what it does not say', () => {
    expect(parseFinderConfig(JSON.stringify({ travellers: 2, hotel_per_night: -60 }))).toBeNull();
    expect(parseFinderConfig(JSON.stringify({ travellers: 2, esim_per_trip: '3' }))).toBeNull();
    expect(parseFinderConfig(JSON.stringify([1, 2]))).toBeNull();
    expect(parseFinderConfig(JSON.stringify({ travellers: 2, hotel_per_night: 0 }))).toEqual({
      travellers: 2,
      hotelPerNight: 0,
    });
  });
});
