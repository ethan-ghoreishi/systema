import type { City, Expense, Moment, Stop, Trip } from './db';
import { realExpenses, tripTotalGBP, categorySummary, type CategoryTotal } from './expenses';
import { knownStayNights, tripDays, tripDisplayName, tripLegs, tripStartIso } from './trip-shape';
import { expenseCityId, isShared } from './expense-defaults';
import { tripDepartures } from './readiness';

/**
 * Pure, offline aggregation for Insights — built around travel decisions,
 * not generic charts: what a day in a city costs, how airport transfers
 * went, how a trip's rhythm compared with its plan. Every figure carries its
 * sample size; spend shared by several cities is shown apart, never split
 * evenly behind the scenes; nothing is called "best" from thin data.
 */

export interface TripSummary {
  trip: Trip;
  total: number;
  byCategory: CategoryTotal[];
  count: number;
}

export interface Overview {
  tripCount: number;
  total: number;
  average: number;
  byCategory: CategoryTotal[];
  trips: TripSummary[];
  maxTripTotal: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Summarise every trip plus the whole ledger. Trips ordered newest first. */
export function buildOverview(trips: Trip[], expenses: Expense[]): Overview {
  const byTrip = new Map<string, Expense[]>();
  for (const e of expenses) {
    const list = byTrip.get(e.tripId) ?? [];
    list.push(e);
    byTrip.set(e.tripId, list);
  }

  const summaries: TripSummary[] = trips
    .map((trip) => {
      const rows = realExpenses(byTrip.get(trip.id) ?? []);
      return {
        trip,
        total: tripTotalGBP(rows),
        byCategory: categorySummary(rows),
        count: rows.length,
      };
    })
    .filter((s) => s.count > 0 || s.trip.status !== 'planning')
    .sort((a, b) => (b.trip.startDate || '9999').localeCompare(a.trip.startDate || '9999'));

  const all = realExpenses(expenses);
  const total = tripTotalGBP(all);
  const withSpend = summaries.filter((s) => s.total > 0);

  return {
    tripCount: summaries.length,
    total,
    average: withSpend.length ? round2(total / withSpend.length) : 0,
    byCategory: categorySummary(all),
    trips: summaries,
    maxTripTotal: Math.max(0, ...summaries.map((s) => s.total)),
  };
}

// ---- What the numbers rest on ----

export interface DataQuality {
  trips: number;
  tripsWithSpend: number;
  expenses: number;
  unpriced: number;
  shared: { count: number; total: number };
  unlinked: { count: number; total: number };
  legs: number;
  legsTimed: number;
}

export function dataQuality(trips: Trip[], cities: City[], expenses: Expense[]): DataQuality {
  const real = realExpenses(expenses);
  const citiesOf = byTrip(cities);
  const shared = real.filter((e) => isShared(e));
  const unlinked = real.filter(
    (e) => !isShared(e) && !expenseCityId(e, citiesOf.get(e.tripId) ?? []),
  );
  const legs = tripLegs(cities);
  return {
    trips: trips.length,
    tripsWithSpend: new Set(real.map((e) => e.tripId)).size,
    expenses: real.length,
    unpriced: real.filter((e) => e.fxPending).length,
    shared: { count: shared.length, total: round2(tripTotalGBP(shared)) },
    unlinked: { count: unlinked.length, total: round2(tripTotalGBP(unlinked)) },
    legs: legs.length,
    legsTimed: legs.filter((l) => l.arrivalMs != null && l.departureMs != null).length,
  };
}

function byTrip<T extends { tripId: string }>(rows: T[]): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) (m.get(r.tripId) ?? m.set(r.tripId, []).get(r.tripId)!).push(r);
  return m;
}

// ---- One visit = one leg of one trip ----

interface Visit {
  tripId: string;
  cityId: string;
  name: string;
  /** Days on the ground: leg hours / 24, or a single-city trip's calendar days. */
  days: number | null;
  daysFromDates: boolean;
  partySize: number;
  spend: number;
  food: number;
  experiences: number;
  transfer: number;
  /** A transfer payment awaits its rate, or is known to be one direction of two. */
  transferPartial: boolean;
  transferDate: string;
  currency: string;
  visitedStops: number;
}

const TRANSFER = 'Airport Transfer (Abroad)';

/**
 * Every ride paid for here is stamped as the same single direction, and
 * nothing says its ticket covered the other. Unstamped rows (the spending
 * sheet's) never said which they were, and are taken as the visit's.
 */
function oneWayOnly(rides: Expense[], leg: City | undefined): boolean {
  if (!rides.length || !leg) return false;
  const way = (e: Expense) =>
    e.need?.startsWith('transfer-in:')
      ? 'in'
      : e.need?.startsWith('transfer-out:') || e.need?.startsWith('transfer:')
        ? 'out'
        : '';
  const ways = new Set(rides.map(way));
  if (ways.size !== 1 || ways.has('') || rides.some((e) => /\(return\)/i.test(e.description)))
    return false;
  const key = `transfer-${[...ways][0]}:${leg.id}`;
  return leg.entry?.coveredBy !== key && leg.exit?.coveredBy !== key;
}

function visits(trips: Trip[], cities: City[], expenses: Expense[], stops: Stop[]): Visit[] {
  const citiesOf = byTrip(cities);
  const all = realExpenses(expenses);
  const real = all.filter((e) => !e.fxPending);
  const out: Visit[] = [];
  for (const trip of trips) {
    const legs = citiesOf.get(trip.id) ?? [];
    const timed = tripLegs(legs);
    const single = new Set(legs.map((c) => c.name.trim().toLowerCase())).size === 1;
    for (const leg of timed) {
      if (!leg.name) continue;
      let days: number | null = null;
      let daysFromDates = false;
      if (leg.arrivalMs != null && leg.departureMs != null && leg.departureMs > leg.arrivalMs)
        days = (leg.departureMs - leg.arrivalMs) / 86_400_000;
      else if (single && timed.length === 1 && tripDays(trip, legs) > 0) {
        days = tripDays(trip, legs);
        daysFromDates = true;
      }
      const here = (e: Expense) => e.tripId === trip.id && expenseCityId(e, legs) === leg.id;
      const mine = real.filter(here);
      const rides = all.filter((e) => e.subcategory === TRANSFER && here(e));
      const city = legs.find((c) => c.id === leg.id);
      const sum = (pred: (e: Expense) => boolean) =>
        mine.filter(pred).reduce((a, e) => a + (e.amountGBP || 0), 0);
      out.push({
        tripId: trip.id,
        cityId: leg.id,
        name: leg.name,
        days,
        daysFromDates,
        partySize: Math.max(1, trip.partySize || 1),
        spend: sum(() => true),
        food: sum((e) => e.category === 'Food'),
        experiences: sum((e) => e.category === 'Experiences'),
        transfer: sum((e) => e.subcategory === TRANSFER),
        transferPartial: rides.some((e) => e.fxPending) || oneWayOnly(rides, city),
        transferDate:
          rides
            .map((e) => e.date)
            .sort()
            .at(-1) ?? '',
        currency: (city?.currency ?? '').trim().toUpperCase(),
        visitedStops: stops.filter((s) => s.tripId === trip.id && s.cityId === leg.id && s.visited)
          .length,
      });
    }
  }
  return out;
}

// ---- Compare cities, one question at a time ----

export type CompareMetric = 'perDay' | 'foodPerDay' | 'transferPP' | 'perVisitedStop';

export const METRICS: Record<CompareMetric, { label: string; explain: string }> = {
  perDay: {
    label: 'A day on the ground',
    explain: "The city's own spend (not shared flights or hotels) per day there.",
  },
  foodPerDay: { label: 'Food per day', explain: 'Food spend per day there.' },
  transferPP: {
    label: 'Airport transfer, per person',
    explain: 'Airport transfers abroad per person, per visit that logged one.',
  },
  perVisitedStop: {
    label: 'Per place visited',
    explain: 'Experiences spend (tickets, entries) per stop ticked visited.',
  },
};

export interface CompareRow {
  name: string;
  value: number;
  visits: number;
  days: number;
  /** One visit only: a reading, not a pattern. */
  thin: boolean;
  /** Some days came from trip dates rather than leg times. */
  approximate: boolean;
}

/**
 * Cities ranked on one measure, each with its sample. Cities without the
 * data for that measure are named, not silently dropped.
 */
export function compareCities(
  trips: Trip[],
  cities: City[],
  expenses: Expense[],
  stops: Stop[],
  metric: CompareMetric,
): { rows: CompareRow[]; missing: string[] } {
  const groups = new Map<string, Visit[]>();
  for (const v of visits(trips, cities, expenses, stops)) {
    const k = v.name.toLowerCase();
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(v);
  }
  const rows: CompareRow[] = [];
  const missing: string[] = [];
  for (const vs of groups.values()) {
    const name = vs[vs.length - 1].name;
    let used: Visit[];
    let value: number | null;
    if (metric === 'perDay' || metric === 'foodPerDay') {
      used = vs.filter((v) => v.days && (metric === 'perDay' ? v.spend : v.food) > 0);
      const days = used.reduce((a, v) => a + v.days!, 0);
      const amount = used.reduce((a, v) => a + (metric === 'perDay' ? v.spend : v.food), 0);
      value = days > 0 ? amount / days : null;
    } else if (metric === 'transferPP') {
      used = vs.filter((v) => v.transfer > 0 && !v.transferPartial);
      value = used.length
        ? used.reduce((a, v) => a + v.transfer / v.partySize, 0) / used.length
        : null;
    } else {
      used = vs.filter((v) => v.visitedStops > 0 && v.experiences > 0);
      const n = used.reduce((a, v) => a + v.visitedStops, 0);
      value = n ? used.reduce((a, v) => a + v.experiences, 0) / n : null;
    }
    if (value == null) {
      missing.push(name);
      continue;
    }
    rows.push({
      name,
      value: round2(value),
      visits: used.length,
      days: Math.round(used.reduce((a, v) => a + (v.days ?? 0), 0) * 10) / 10,
      thin: used.length < 2,
      approximate: used.some((v) => v.daysFromDates),
    });
  }
  rows.sort((a, b) => a.value - b.value || a.name.localeCompare(b.name));
  return { rows, missing: missing.sort() };
}

// ---- Getting to and from airports ----

export interface TransitRow {
  key: string;
  city: string;
  trip: string;
  date: string;
  mode: string;
  costPP: number | null;
  journeyMin: number | null;
  notes: string;
}

/** Each visit's airport transfer: how, what it cost per person, how long, and what to remember. */
export function transitRows(trips: Trip[], cities: City[], expenses: Expense[]): TransitRow[] {
  const citiesOf = byTrip(cities);
  const real = realExpenses(expenses);
  const out: TransitRow[] = [];
  for (const trip of trips) {
    const legs = citiesOf.get(trip.id) ?? [];
    for (const c of legs) {
      const paid = real.filter(
        (e) =>
          e.tripId === trip.id && e.subcategory === TRANSFER && expenseCityId(e, legs) === c.id,
      );
      const exit = c.exit ?? {};
      if (!paid.length && !exit.transport && exit.journeyMin == null && !c.entry?.transport)
        continue;
      const described = [...new Set(paid.map((e) => e.description.trim()).filter(Boolean))];
      const total = paid.reduce((a, e) => a + (e.amountGBP || 0), 0);
      // Both directions where both are known: the way in from the airport is a
      // different journey from the way out to it, and often a different mode.
      const ways = [...new Set([c.entry?.transport, exit.transport].filter(Boolean))].join(' / ');
      out.push({
        key: `${trip.id}:${c.id}`,
        city: c.name,
        trip: tripDisplayName(trip, legs),
        date: tripStartIso(trip, legs),
        mode: ways || described.join(', ') || 'not noted',
        // One payment still waiting for its rate, and the rest is not the cost.
        costPP:
          paid.length && !paid.some((e) => e.fxPending)
            ? round2(total / Math.max(1, trip.partySize || 1))
            : null,
        journeyMin: exit.journeyMin ?? null,
        notes: exit.notes ?? '',
      });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.city.localeCompare(b.city));
}

// ---- What London airports and hotels actually cost ----

/**
 * London airports as they appear in a transfer's description. The question
 * "what does getting to Stansted cost?" is answered by the ledger, which has
 * paid it dozens of times — the airport is named in the row, since no trip
 * imported from the spending sheet carries a structured departure.
 */
const LONDON_HUBS: Record<string, string> = {
  stansted: 'STN',
  luton: 'LTN',
  gatwick: 'LGW',
  heathrow: 'LHR',
  southend: 'SEN',
  'london city': 'LCY',
};

const UK_TRANSFER = 'Airport Transfer (UK)';

export interface MeasuredCost {
  /** Middle of what was actually paid, per person, for one journey. */
  perPerson: number;
  /** How many real payments that rests on. */
  samples: number;
  low: number;
  high: number;
  /** The date of the newest payment in it ('YYYY-MM-DD'), where one is recorded. */
  latest?: string;
}

function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b);
  const i = v.length >> 1;
  return v.length % 2 ? v[i] : round2((v[i - 1] + v[i]) / 2);
}

interface Sample {
  value: number;
  date: string;
}

function measured(samples: Sample[]): MeasuredCost | null {
  if (!samples.length) return null;
  const values = samples.map((s) => s.value);
  const latest = samples
    .map((s) => s.date)
    .sort()
    .at(-1);
  return {
    ...(latest ? { latest } : {}),
    perPerson: round2(median(values)),
    samples: values.length,
    low: round2(Math.min(...values)),
    high: round2(Math.max(...values)),
  };
}

/**
 * What one journey to or from each London airport has cost, per person —
 * keyed by IATA code. The median keeps a voucher or a taxi from standing in
 * for the usual fare.
 *
 * Use the directions the purchase covers. Older ledger rows may give the
 * direction in their description, or only name the airport.
 */
export function ukTransferByAirport(
  trips: Trip[],
  expenses: Expense[],
): Record<string, MeasuredCost> {
  const byTrip = new Map(trips.map((t) => [t.id, t]));
  const byHub: Record<string, Sample[]> = {};
  for (const e of realExpenses(expenses)) {
    if (e.subcategory !== UK_TRANSFER || e.fxPending || !(e.amountGBP > 0)) continue;
    const trip = byTrip.get(e.tripId);
    const party = trip?.partySize;
    if (!party || party < 1 || !Number.isInteger(party)) continue;
    const out = trip?.outbound?.hub?.trim().toUpperCase();
    const back = trip?.homeward?.hub?.trim().toUpperCase();
    const backKey = 'transfer-uk:back';
    const outKey = 'transfer-uk:out';
    const direction =
      e.need === backKey || (!e.need && /[—–-]\s*return\s*$/i.test(e.description))
        ? backKey
        : e.need === outKey || (!e.need && /[—–-]\s*outbound\s*$/i.test(e.description))
          ? outKey
          : undefined;
    const covered =
      direction === outKey
        ? trip?.homeward?.coveredBy === outKey
        : direction === backKey && trip?.outbound?.coveredBy === backKey;
    const both = covered || /\(return\)/i.test(e.description);
    const text = e.description.toLowerCase();
    const named = Object.entries(LONDON_HUBS).filter(([name]) => text.includes(name));
    const airport = named.length === 1 ? named[0][1] : undefined;
    // For a combined purchase, both known endpoints must be the same airport.
    // An older receipt with no structured journey can itself name a return route.
    let hub: string | undefined;
    if (both) hub = out || back ? (out === back ? out : undefined) : airport;
    else if (direction === backKey) hub = back || airport;
    else if (direction === outKey) hub = out || airport;
    else if (named.length < 2)
      hub = airport || (out && back && out !== back ? undefined : out || back);
    if (!hub) continue;
    const perPerson = e.amountGBP / party / (both ? 2 : 1);
    (byHub[hub] ??= []).push({ value: perPerson, date: e.date });
  }
  const out: Record<string, MeasuredCost> = {};
  for (const [hub, values] of Object.entries(byHub)) {
    const m = measured(values);
    if (m) out[hub] = m;
  }
  return out;
}

/**
 * What a hotel night has actually cost a party of this size — the figure a
 * flat per-night assumption gets most wrong. One sample per stay: what was
 * paid for that stay over the nights that stay is known to have lasted, so a
 * two-night stay divides properly and a stay nobody priced divides nothing.
 *
 * Only like with like: another party's room is another price; a stay with no
 * dates has no known length; money that cannot be told apart between two
 * stays belongs to neither; and a trip with an accommodation payment still
 * waiting for its rate has a night in it that nobody has priced.
 */
export function hotelNightCost(
  trips: Trip[],
  cities: City[],
  expenses: Expense[],
  party?: number,
): MeasuredCost | null {
  const citiesOf = byTrip(cities);
  const real = realExpenses(expenses);
  const nightly: Sample[] = [];
  const sample = (rows: Expense[], nights: number | undefined) => {
    const paid = rows.reduce((a, e) => a + (e.amountGBP || 0), 0);
    if (nights && paid > 0)
      nightly.push({
        value: paid / nights,
        date:
          rows
            .map((e) => e.date)
            .sort()
            .at(-1) ?? '',
      });
  };
  for (const trip of trips) {
    if (party != null && Math.max(1, trip.partySize || 1) !== party) continue;
    const legs = citiesOf.get(trip.id) ?? [];
    const rows = real.filter((e) => e.tripId === trip.id && e.category === 'Accommodation');
    if (!rows.length || rows.some((e) => e.fxPending)) continue;
    const stays = legs.filter((c) => c.sleep === 'hotel');
    if (!stays.length) {
      // A trip from before legs (imported from the sheet): one stay, as long
      // as its own dates say, where it has them.
      const days = tripDays(trip, legs);
      if (!legs.length && trip.accommodation && days > 1) sample(rows, days - 1);
      continue;
    }
    // Which stay each payment was for: its leg, its booking, or the one stay —
    // but only for a payment that names no other place: money paid for
    // Tirana is not a night in Verona because Verona is where the hotel was.
    const names = (e: Expense) => !!(e.cityId || e.need || e.destination.trim());
    const stayOf = (e: Expense) => {
      const candidates = stays.filter(
        (c) =>
          (!e.cityId || e.cityId === c.id) &&
          (!e.need || e.need === `hotel:${c.id}`) &&
          (e.cityId ||
            e.need ||
            !e.destination.trim() ||
            c.name.trim().toLowerCase() === e.destination.trim().toLowerCase()),
      );
      return candidates.length === 1 ? candidates[0] : undefined;
    };
    // Money that cannot be told apart between stays belongs to none of them;
    // money for a leg that was no stay is simply not a night's.
    if (rows.some((e) => !stayOf(e) && !names(e))) continue;
    for (const c of stays)
      sample(
        rows.filter((e) => stayOf(e) === c),
        knownStayNights(c),
      );
  }
  return measured(nightly);
}

/**
 * Per-person airport transfer abroad, by city — what each visit that logged
 * one actually came to, both directions, divided by the party that was there.
 *
 * Read from the visits themselves rather than from the Insights comparison,
 * which answers a different question with a mean: a figure labelled "the
 * middle of 4 past visits (£3–£9)" has to be the middle of four visits, and
 * the spread has to be the real one. A visit known to have priced only one of
 * its two directions, or with a payment still waiting for a rate, is not one
 * of them.
 *
 * Keyed by name, and by name and currency. Two places can share a name, so a
 * name seen under two currencies has no entry of its own: which one was meant
 * cannot be told without the country.
 */
export function destTransferByCity(
  trips: Trip[],
  cities: City[],
  expenses: Expense[],
  stops: Stop[],
): Record<string, MeasuredCost> {
  const samples = new Map<string, Sample[]>();
  const currencies = new Map<string, Set<string>>();
  const put = (key: string, s: Sample) =>
    (samples.get(key) ?? samples.set(key, []).get(key)!).push(s);
  for (const v of visits(trips, cities, expenses, stops)) {
    if (!(v.transfer > 0) || v.transferPartial) continue;
    const key = v.name.trim().toLowerCase();
    const sample = { value: v.transfer / v.partySize, date: v.transferDate };
    put(key, sample);
    if (v.currency) put(`${key}|${v.currency}`, sample);
    (currencies.get(key) ?? currencies.set(key, new Set()).get(key)!).add(v.currency);
  }
  const out: Record<string, MeasuredCost> = {};
  for (const [key, values] of samples) {
    if ((currencies.get(key)?.size ?? 0) > 1) continue;
    const m = measured(values);
    if (m) out[key] = m;
  }
  return out;
}

// ---- Trip rhythm ----

export interface RhythmRow {
  tripId: string;
  name: string;
  date: string;
  days: number;
  planned: number;
  visited: number;
  offPlan: number;
  rides: number;
  departures: number;
  /** Average buffer + contingency planned before each departure (minutes). */
  slackMin: number | null;
  perVisitedStop: number | null;
}

const RIDES = new Set([
  'Local Transport (Abroad)',
  'Regional Train (Abroad)',
  'Regional Bus (Abroad)',
  'Ferry / Boat',
  'Lift / Funicular',
]);

/** How each trip actually went against its plan. */
export function tripRhythm(
  trips: Trip[],
  cities: City[],
  expenses: Expense[],
  stops: Stop[],
  moments: Moment[],
): RhythmRow[] {
  const citiesOf = byTrip(cities);
  const real = realExpenses(expenses);
  return trips
    .map((trip) => {
      const legs = citiesOf.get(trip.id) ?? [];
      const mine = stops.filter((s) => s.tripId === trip.id);
      const visited = mine.filter((s) => s.visited).length;
      const spent = real.filter((e) => e.tripId === trip.id);
      const experiences = spent
        .filter((e) => e.category === 'Experiences' && !e.fxPending)
        .reduce((a, e) => a + (e.amountGBP || 0), 0);
      const deps = tripDepartures(trip, legs);
      return {
        tripId: trip.id,
        name: tripDisplayName(trip, legs),
        date: tripStartIso(trip, legs),
        days: tripDays(trip, legs),
        planned: mine.filter((s) => !s.offPlan).length,
        visited,
        // Only what happened away from a planned stop: a moment that is part
        // of one happened inside the plan, not off it.
        offPlan: moments.filter((m) => m.tripId === trip.id && !m.stopId).length,
        rides: spent.filter((e) => RIDES.has(e.subcategory)).length,
        departures: deps.length,
        slackMin: deps.length
          ? Math.round(deps.reduce((a, d) => a + d.bufferMin + d.contingencyMin, 0) / deps.length)
          : null,
        perVisitedStop: visited && experiences ? round2(experiences / visited) : null,
      };
    })
    .filter((r) => r.planned || r.visited || r.offPlan || r.rides)
    .sort((a, b) => b.date.localeCompare(a.date));
}
