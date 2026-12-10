import { db, type City, type Opportunity, type Trip, type TripOption } from './db';
import { newId } from './ids';
import {
  DEFAULT_PARTY_SIZE,
  createTrip,
  rebaseEdit,
  addCity,
  applyStopoverScenario,
  recomputeTripDerived,
  updateTrip,
} from './trips';
import { destTransferByCity, hotelNightCost, ukTransferByAirport } from './insights';
import { currencyForCountry } from './currencies';
import { scenarioPattern, type StopoverScenario } from './trip-shape';
import { same } from './sync';
import { isIsoDay, suggestTz, HOME_TZ } from './tz';
import {
  accommodationUndecided,
  blockers,
  invalidateOptionEstimates,
  partyOf,
  safeLink,
  type Facts,
  type ParsedRow,
} from './options';

/**
 * Opportunities: the destinations under consideration, and turning the winner
 * into an ordinary trip.
 *
 * Choosing deliberately writes only what the finder's row actually states —
 * the times either end, the airports, the flight numbers, the hotel night, the
 * stopover pattern — and reports what it could not know, rather than filling
 * the gaps with plausible guesses. Nothing is priced: a quoted fare is not a
 * payment, and the ledger only ever records what was paid (see needs.ts).
 */

export async function createOpportunity(city: string, country?: string): Promise<string> {
  const id = newId();
  await db.opportunities.add({
    id,
    city: city.trim(),
    ...(country?.trim() ? { country: country.trim() } : {}),
    options: [],
    createdAt: Date.now(),
  });
  return id;
}

export async function updateOpportunity(id: string, patch: Partial<Opportunity>): Promise<void> {
  await db.opportunities.update(id, patch);
}

/**
 * Write one option into its opportunity, replacing the one with that id. The
 * options live in a list on the record, so adding, editing and removing are
 * all the same write — and a manual option is the same shape as an imported
 * one, so nothing downstream has to know which it was.
 */
export async function putOption(
  oppId: string,
  option: TripOption,
  opened?: TripOption,
): Promise<void> {
  await db.transaction('rw', db.opportunities, async () => {
    const opp = await db.opportunities.get(oppId);
    if (!opp) throw new Error('This opportunity no longer exists.');
    const options = [...opp.options];
    const i = options.findIndex((o) => o.id === option.id);
    if (opened && i < 0) throw new Error('This option was removed since you opened it.');
    const next =
      i < 0
        ? option
        : invalidateOptionEstimates(
            opened
              ? rebaseEdit(opened, option, options[i], [
                  ['outFarePP', 'outFareCcy', 'outFareLocal'],
                  ['backFarePP', 'backFareCcy', 'backFareLocal'],
                  ['overnight', 'paidNights'],
                ])
              : option,
            options[i],
          );
    const problems = blockers(next);
    if (problems.length) throw new Error(problems.join(' '));
    if (i < 0) options.push(next);
    else options[i] = next;
    await db.opportunities.update(opp.id, { options });
  });
}

/**
 * Drop one option. A trip already chosen from it keeps its own copy of every
 * fact that mattered (legs, times, airports), so nothing is lost there — but
 * the record of the decision is, which is why the screen asks first.
 */
export async function removeOption(oppId: string, optionId: string): Promise<void> {
  await db.transaction('rw', db.opportunities, async () => {
    const opp = await db.opportunities.get(oppId);
    if (!opp) return;
    await db.opportunities.update(opp.id, {
      options: opp.options.filter((o) => o.id !== optionId),
    });
  });
}

/** An opportunity goes with its options; a trip chosen from it is untouched. */
export async function deleteOpportunity(id: string): Promise<void> {
  await db.opportunities.delete(id);
}

const destinationName = (value?: string) => value?.trim().toLowerCase() ?? '';

function destinationFor(
  opps: Opportunity[],
  row: ParsedRow,
  context: ParsedRow[],
): Opportunity | undefined {
  const city = destinationName(row.city);
  const candidates = opps.filter((o) => destinationName(o.city) === city);
  const country = destinationName(row.country);
  const exact = candidates.find((o) => destinationName(o.country) === country);
  if (exact) return exact;
  const countries = new Set(
    [...candidates, ...context.filter((r) => destinationName(r.city) === city)]
      .map((r) => destinationName(r.country))
      .filter(Boolean),
  );
  if (countries.size !== 1) return undefined;
  return country ? candidates.find((o) => !destinationName(o.country)) : candidates[0];
}

/** A newer quote refreshes the same services, leaving alternatives side by side. */
function sameConfiguration(a: TripOption, b: TripOption): boolean {
  return (
    a.outDate === b.outDate &&
    a.backDate === b.backDate &&
    a.outRoute.join() === b.outRoute.join() &&
    a.backRoute.join() === b.backRoute.join() &&
    (a.outDep ?? '') === (b.outDep ?? '') &&
    (a.backDep ?? '') === (b.backDep ?? '') &&
    (a.outArr ?? '') === (b.outArr ?? '') &&
    (a.backArr ?? '') === (b.backArr ?? '') &&
    (a.outArrDay ?? 0) === (b.outArrDay ?? 0) &&
    (a.backArrDay ?? 0) === (b.backArrDay ?? 0) &&
    (a.outFlights ?? '').trim().toUpperCase() === (b.outFlights ?? '').trim().toUpperCase() &&
    (a.backFlights ?? '').trim().toUpperCase() === (b.backFlights ?? '').trim().toUpperCase()
  );
}

/** The option already here that a search's row is a newer look at, if there is one. */
export function listedOption(
  opps: Opportunity[],
  row: ParsedRow,
  context = [row],
): TripOption | undefined {
  return destinationFor(opps, row, context)?.options.find((o) => sameConfiguration(o, row.option));
}

export interface AddResult {
  /** Opportunities created, and options added or refreshed. */
  opportunities: number;
  added: number;
  refreshed: number;
}

/**
 * File the chosen finder rows under their destinations: one opportunity per
 * city, reusing the one already here. A row for a trip already listed replaces
 * it rather than stacking up — the same flights at a newer price is the same
 * option, freshly checked.
 */
export async function addFinderRows(rows: ParsedRow[]): Promise<AddResult> {
  const result: AddResult = { opportunities: 0, added: 0, refreshed: 0 };
  const byCity = new Map<string, ParsedRow[]>();
  for (const r of rows) {
    const key = `${r.city.trim().toLowerCase()}|${r.country?.trim().toLowerCase() ?? ''}`;
    (byCity.get(key) ?? byCity.set(key, []).get(key)!).push(r);
  }
  await db.transaction('rw', db.opportunities, async () => {
    const existing = await db.opportunities.toArray();
    for (const group of byCity.values()) {
      let opp = destinationFor(existing, group[0], rows);
      if (!opp) {
        opp = {
          id: newId(),
          city: group[0].city.trim(),
          ...(group[0].country?.trim() ? { country: group[0].country.trim() } : {}),
          options: [],
          createdAt: Date.now(),
        };
        existing.push(opp);
        result.opportunities += 1;
      }
      const options = [...opp.options];
      for (const { option } of group) {
        const i = options.findIndex((o) => sameConfiguration(o, option));
        if (i < 0) {
          options.push(option);
          result.added += 1;
        } else {
          // Keep the id: the trip chosen from it still points here.
          options[i] = { ...option, id: options[i].id, note: options[i].note };
          result.refreshed += 1;
        }
      }
      opp.options = options;
      if (!opp.country && group[0].country?.trim()) opp.country = group[0].country.trim();
      await db.opportunities.put({ ...opp, updatedAt: Date.now() });
    }
  });
  return result;
}

// ---- Tidying numbered duplicates ----

/**
 * Digits then a TAB at the start of a destination: the row number a copy from
 * JupyterLab's Tab view left in front of the city before the importer read it
 * (see finderTable). Every import of such a copy filed each row as a new place.
 */
export const NUMBERED = /^\d+\t/;
const cleanCity = (city: string) => city.replace(NUMBERED, '').trim();

/**
 * An option that came from a numbered record holding the same id as one here
 * with different content keeps both: this one under the first id derived from
 * its record that is free or already holds it — `X~record`, `X~record~2`… — so
 * a record that comes back (a sync, a restore) finds each of its options again.
 */
const movedId = (optionId: string, recordId: string, n = 1) =>
  `${optionId}~${recordId}${n > 1 ? `~${n}` : ''}`;

/** Whether a trip still records the outbound it was chosen with from this option (see chooseOption). */
const chosenFrom = (t: Trip, o: TripOption) =>
  (t.outbound?.at ?? t.outbound?.day ?? '').slice(0, 10) === o.outDate &&
  (t.outbound?.hub ?? '') === (o.outRoute[0] ?? '') &&
  (t.outbound?.number ?? '') === (firstFlight(o.outFlights) ?? '');

/**
 * Where a trip whose destination is gone now finds its option, where that can
 * be told: one destination holds it (its record's copy first), that
 * destination is the city the trip was chosen for — a leg of the trip carries
 * its name — and the trip still records that option's outbound. A trip keeps
 * no country, so a city of the same name elsewhere holding the same option,
 * unchanged, can't be told apart; anything less certain is left as it is.
 */
function homeOf(
  trip: Trip,
  opps: Opportunity[],
  cities: City[],
): { opportunityId: string; optionId: string } | undefined {
  if (!trip.optionId || !trip.opportunityId) return undefined;
  if (opps.some((o) => o.id === trip.opportunityId)) return undefined;
  const legs = cities
    .filter((c) => c.tripId === trip.id)
    .map((c) => destinationName(cleanCity(c.name)));
  for (const optionId of [movedId(trip.optionId, trip.opportunityId), trip.optionId]) {
    const holders = opps.filter((o) => o.options.some((x) => x.id === optionId));
    if (!holders.length) continue;
    const [home] = holders;
    const option = home.options.find((x) => x.id === optionId)!;
    return holders.length === 1 &&
      legs.includes(destinationName(cleanCity(home.city))) &&
      chosenFrom(trip, option)
      ? { opportunityId: home.id, optionId }
      : undefined;
  }
  return undefined;
}

/** The tidy's signature: a numbered destination, or a trip whose destination is gone but whose option is still held. */
export function tidyNeeded(opps: Opportunity[], trips: Trip[], cities: City[]): boolean {
  return opps.some((o) => NUMBERED.test(o.city)) || trips.some((t) => homeOf(t, opps, cities));
}

export interface TidyPlan {
  put: Opportunity[];
  remove: string[];
  trips: { id: string; opportunityId: string; optionId?: string }[];
}

/**
 * The line a tidy sets between the research of the records it joins, so each
 * record's research — an entry — can be told whole again: one that comes back
 * is found exactly, and one that is only a part of another ("Bus 16" in a
 * longer note) is never taken to be held.
 */
const ENTRY_BREAK = '\n\n⁂\n\n';
const entries = (research = '') =>
  research
    .split(/\n[ \t]*⁂[ \t]*\n/)
    .map((e) => e.trim())
    .filter(Boolean);

/**
 * What tidying changes, worked out without writing. Each numbered record
 * joins the destinations with its clean city and the same country; a blank
 * country is only renamed, never merged. The oldest of a group survives under
 * the clean name, holding every option with its own id and note — even an
 * exact copy, which a device that has not yet seen the tidy may have chosen,
 * and an option whose id it holds with other content (see movedId) — and each
 * distinct research entry once, compared whole (see ENTRY_BREAK). Trips follow
 * their option and keep its id where it kept its own. Running it again, or on
 * a record a sync or restore brings back, adds nothing it already holds.
 */
export function tidyPlan(
  opps: Opportunity[],
  trips: Trip[],
  cities: City[],
  now = Date.now(),
): TidyPlan {
  const place = (o: Opportunity) =>
    destinationName(o.country)
      ? `${destinationName(cleanCity(o.city))}|${destinationName(o.country)}`
      : `#${o.id}`;
  const plan: TidyPlan = { put: [], remove: [], trips: [] };
  const moved = new Map<string, { opportunityId: string; options: Map<string, string> }>();
  const done = new Set<string>();
  for (const numbered of opps.filter((o) => NUMBERED.test(o.city))) {
    const k = place(numbered);
    if (done.has(k)) continue;
    done.add(k);
    const [survivor, ...rest] = opps
      .filter((o) => place(o) === k)
      .sort((a, b) => a.createdAt - b.createdAt);
    const options = [...survivor.options];
    let research = survivor.research;
    for (const other of rest) {
      const ids = new Map<string, string>();
      for (const option of other.options) {
        // Its own id, else the next derived one: the first that is free (the
        // option goes there) or already holds it exactly (nothing to add).
        let id = option.id;
        for (let n = 1; ; n += 1) {
          const held = options.find((o) => o.id === id);
          if (!held) options.push({ ...option, id });
          if (!held || same(held, { ...option, id })) break;
          id = movedId(option.id, other.id, n);
        }
        if (id !== option.id) ids.set(option.id, id);
      }
      for (const entry of entries(other.research))
        if (!entries(research).includes(entry))
          research = research?.trim() ? `${research.trimEnd()}${ENTRY_BREAK}${entry}` : entry;
      moved.set(other.id, { opportunityId: survivor.id, options: ids });
      plan.remove.push(other.id);
    }
    plan.put.push({
      ...survivor,
      city: cleanCity(survivor.city),
      ...(research !== undefined ? { research } : {}),
      options,
      updatedAt: now,
    });
  }
  const after = [
    ...opps.filter((o) => !plan.remove.includes(o.id) && !plan.put.some((p) => p.id === o.id)),
    ...plan.put,
  ];
  for (const t of trips) {
    const to = t.opportunityId ? moved.get(t.opportunityId) : undefined;
    if (to) {
      const optionId = t.optionId && to.options.get(t.optionId);
      plan.trips.push({
        id: t.id,
        opportunityId: to.opportunityId,
        ...(optionId ? { optionId } : {}),
      });
    } else {
      // Chosen on a device that had not seen the tidy: relink to where the
      // option now is, keeping its id.
      const home = homeOf(t, after, cities);
      if (home)
        plan.trips.push({
          id: t.id,
          opportunityId: home.opportunityId,
          ...(home.optionId !== t.optionId ? { optionId: home.optionId } : {}),
        });
    }
  }
  return plan;
}

/** Tidy numbered duplicates in one write over destinations and trips. */
export async function tidyDestinations(): Promise<{
  merged: number;
  renamed: number;
  relinked: number;
}> {
  return db.transaction('rw', db.opportunities, db.trips, db.cities, async () => {
    const plan = tidyPlan(
      await db.opportunities.toArray(),
      await db.trips.toArray(),
      await db.cities.toArray(),
    );
    await db.opportunities.bulkPut(plan.put);
    await db.opportunities.bulkDelete(plan.remove);
    for (const { id, ...patch } of plan.trips) await db.trips.update(id, patch);
    return { merged: plan.remove.length, renamed: plan.put.length, relinked: plan.trips.length };
  });
}

// ---- Choosing one ----

/** 'YYYY-MM-DDTHH:mm' from a date, a clock time and any day the time rolls over. */
function wall(date: string, time: string | undefined, dayOffset = 0): string | undefined {
  if (!isIsoDay(date) || !time) return undefined;
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dayOffset);
  return `${d.toISOString().slice(0, 10)}T${time}`;
}

/** The first flight number of a leg: 'Vueling 8515 + Vueling 7642' → 'Vueling 8515'. */
function firstFlight(v: string | undefined): string | undefined {
  return v?.split('+')[0].trim() || undefined;
}

/** The last one, which is the service that actually lands. */
function lastFlight(v: string | undefined): string | undefined {
  return v?.split('+').pop()?.trim() || undefined;
}

/**
 * The whole service, where the row describes more than one flight: the numbers
 * as given and where the planes change. Only the first number goes in the
 * departure's own field, so without this the second flight — and the airport
 * you change at — would be dropped on the way into the trip.
 */
function connectionNote(o: TripOption, which: 'out' | 'back'): string | undefined {
  const route = which === 'out' ? o.outRoute : o.backRoute;
  const flights = (which === 'out' ? o.outFlights : o.backFlights)?.trim();
  const via = route.length > 2 ? route.slice(1, -1).join(', ') : '';
  if (!via && (!flights || !flights.includes('+'))) return undefined;
  return [flights, via ? `change at ${via}` : ''].filter(Boolean).join(' · ') || undefined;
}

/** The stopover city named in '4 · back via BCN, night at the destination'. */
function viaCode(o: TripOption): string | undefined {
  return o.overnight?.match(/via\s+([A-Z]{3})/)?.[1];
}

/** The starting point that matches the option's shape. */
export function presetForOption(o: TripOption): string {
  // Nothing is known about the days yet, so no pattern is assumed for them.
  if (!o.outDate) return 'custom';
  if (o.scenario) return 'two-city';
  if (/airport sleep/i.test(o.overnight ?? '')) return 'airport-sleep';
  if ((o.paidNights ?? 0) > 0 || /hotel/i.test(o.overnight ?? '')) return 'weekend';
  if (o.outDate && o.outDate === o.backDate) return 'same-day';
  // With the way home not dated, how long it is is not known either.
  if (!o.backDate) return 'custom';
  return 'weekend';
}

/**
 * What this city is priced in: what it was last visited with, or what its
 * country spends. Left blank, Expenses offers only pounds for a trip to Amman,
 * which is how a dinar gets typed into a £ box.
 */
function currencySeen(city: string, cities: City[], country?: string): string {
  if (country?.trim()) return currencyForCountry(country);
  const key = city.trim().toLowerCase();
  const codes = new Set(
    cities
      .filter((c) => c.name.trim().toLowerCase() === key)
      .map((c) => c.currency.trim().toUpperCase())
      .filter(Boolean),
  );
  return codes.size === 1 ? [...codes][0] : '';
}

export interface ChosenTrip {
  tripId: string;
  /** What the row could not say, in plain words, for the screen to pass on. */
  toFill: string[];
}

/**
 * Carry the fares forward as quotes, not as spending.
 *
 * The fares are the one number the research definitely knows, and typing them
 * into Expenses by hand after choosing is exactly the duplicate entry this app
 * exists to remove. But a quoted fare is not a payment: putting it in
 * `amountGBP` would have the running total, the per-category summary, the
 * insights and the exported sheet all reporting money that has not left the
 * account. So it rides beside the figure, on the row that is already waiting
 * for this booking, and "Book it" offers it when the ticket is really bought.
 */
async function carryQuotes(tripId: string, option: TripOption, party: number): Promise<void> {
  const rows = await db.expenses.where('tripId').equals(tripId).toArray();
  const legs = await db.cities.where('tripId').equals(tripId).sortBy('order');
  const each = (pp: number | undefined, ccy: string | undefined, local: number | undefined) =>
    pp == null
      ? null
      : {
          amountGBP: Math.round(pp * party * 100) / 100,
          note:
            local != null && ccy
              ? `${local} ${ccy} each × ${party}, as quoted`
              : `£${pp} each × ${party}, as quoted`,
        };
  for (const [key, quote] of [
    ['flight:outbound', each(option.outFarePP, option.outFareCcy, option.outFareLocal)],
    ['flight:inbound', each(option.backFarePP, option.backFareCcy, option.backFareLocal)],
  ] as const) {
    const row = rows.find((e) => e.need === key);
    // No row waiting (a Custom trip seeds none): the quote is not worth
    // inventing a ledger row for, and Before-you-go still asks for the ticket.
    if (row && (quote || key === 'flight:inbound'))
      await db.expenses.update(row.id, {
        ...(key === 'flight:inbound' ? { needLeg: legs.at(-1)?.id } : {}),
        ...(quote ? { quote } : {}),
      });
  }
}

/**
 * Turn an option into an ordinary trip: legs in order with the times the row
 * states, leaving home, the flight home, the hotel night where it falls and —
 * for a two-city row — the stopover pattern the app already knows.
 */
export async function chooseOption(opp: Opportunity, selection: TripOption): Promise<ChosenTrip> {
  return db.transaction('rw', db.opportunities, db.trips, db.cities, db.expenses, async () => {
    const current = await db.opportunities.get(opp.id);
    const option = current?.options.find((o) => o.id === selection.id);
    if (!option) throw new Error('This option was removed. Choose an option that is still listed.');
    if (!same(option, selection) || current?.city !== opp.city || current.country !== opp.country)
      throw new Error('This option changed. Review the current details before choosing it again.');
    if (accommodationUndecided(option))
      throw new Error('Choose where you will sleep in Edit first.');
    const arriveAt = option.outRoute.at(-1);
    const leavesFrom = option.backRoute[0];
    const openJaw = arriveAt && leavesFrom && arriveAt !== leavesFrom;
    const scenario = openJaw ? undefined : option.scenario;
    const toFill: string[] = [];
    const allCities = await db.cities.toArray();
    const currency = currencySeen(opp.city, allCities, opp.country);
    if (!currency) toFill.push(`the currency for ${opp.city}`);
    const tripId = await createTrip(presetForOption({ ...option, scenario }));
    // The fares are per person for the party the search priced; starting the
    // trip with a different number would make its own figures disagree with the
    // one that was compared.
    const travellers = partyOf(option.finderAssumptions?.travellers);

    await updateTrip(tripId, {
      opportunityId: opp.id,
      optionId: option.id,
      ...(travellers && travellers !== DEFAULT_PARTY_SIZE ? { partySize: travellers } : {}),
      outbound: {
        at: wall(option.outDate, option.outDep),
        // The day, where it is known and the clock is not: never dropped.
        ...(isIsoDay(option.outDate) && !option.outDep ? { day: option.outDate } : {}),
        tz: HOME_TZ,
        mode: 'flight',
        ...(option.outRoute[0] ? { hub: option.outRoute[0] } : {}),
        ...(firstFlight(option.outFlights) ? { number: firstFlight(option.outFlights) } : {}),
        ...(connectionNote(option, 'out') ? { notes: connectionNote(option, 'out') } : {}),
        ...(safeLink(option.outLink) ? { link: safeLink(option.outLink) } : {}),
      },
    });

    // The city you leave from, and the service that takes you: the first flight
    // of the return route, not its last — with a connection, the last one lands
    // in London, and it is this city's departure the readiness card counts back
    // from.
    const homeExit = {
      mode: 'flight',
      ...(isIsoDay(option.backDate) && !option.backDep ? { day: option.backDate } : {}),
      ...(option.backRoute[0] ? { hub: option.backRoute[0] } : {}),
      ...(firstFlight(option.backFlights) ? { number: firstFlight(option.backFlights) } : {}),
      ...(safeLink(option.backLink) ? { link: safeLink(option.backLink) } : {}),
    };

    // Both ends of the London side, which the row does state: the airport the
    // return route lands at is often not the one it left from, and the ride home
    // from it is a journey of its own.
    const landsAt = option.backRoute[option.backRoute.length - 1];
    if (landsAt && landsAt !== option.outRoute[0]) toFill.push(`how you get home from ${landsAt}`);
    // When the flight home lands, which is the other half of the London end: a
    // 23:40 landing is a different evening from a 14:00 one.
    const homeAt = wall(option.backDate, option.backArr, option.backArrDay ?? 0);
    if (landsAt || homeAt)
      await updateTrip(tripId, {
        homeward: {
          ...(landsAt ? { hub: landsAt } : {}),
          ...(homeAt ? { at: homeAt, tz: HOME_TZ } : {}),
          ...(connectionNote(option, 'back') ? { notes: connectionNote(option, 'back') } : {}),
        },
      });
    const landing = wall(option.outDate, option.outArr, option.outArrDay ?? 0);
    const leaving = wall(option.backDate, option.backDep);
    // Where you land at the far end: the way in from it is its own journey.
    const entry = arriveAt && arriveAt !== option.outRoute[0] ? { hub: arriveAt } : undefined;
    // An open jaw: you fly home from somewhere other than where you landed, so
    // the trip has a second place in it that the row never names. One leg with
    // an arrival in one city and a departure from another would be a lie, so the
    // trip is laid out as the row states and this is said plainly instead.
    if (openJaw) {
      toFill.push(
        `the place and time zone for ${leavesFrom}, and how you get there from ${arriveAt}`,
      );
      if (option.scenario) toFill.push('where the stopover and hotel night fit');
    }

    if (scenario) {
      const pattern = scenarioPattern(scenario as StopoverScenario);
      const stopoverName = viaCode(option) ?? 'Stopover';
      await applyStopoverScenario(
        tripId,
        scenario as StopoverScenario,
        { name: stopoverName, currency: currencySeen(stopoverName, allCities) },
        { name: opp.city, currency },
      );
      const legs = await db.cities.where('tripId').equals(tripId).sortBy('order');
      const [first, second] = legs;
      // Whichever way round the stopover falls, both tickets touch the
      // destination: the outbound ends there and the journey home begins there.
      // So that leg gets both times. The stopover's own clock times are not in
      // the row — only the flight that leaves it — so they stay blank rather
      // than being invented.
      const [destLeg, stopLeg] =
        pattern.order === 'stopover-first' ? [second, first] : [first, second];
      if (destLeg)
        await db.cities.update(destLeg.id, {
          arrival: landing,
          departure: leaving,
          ...(entry && pattern.order !== 'stopover-first' ? { entry } : {}),
          exit: { ...destLeg.exit, ...homeExit },
          ...(suggestTz(opp.city, currency) ? { tz: suggestTz(opp.city, currency) } : {}),
        });
      if (stopLeg)
        await db.cities.update(stopLeg.id, {
          exit: {
            ...stopLeg.exit,
            mode: 'flight',
            hub: stopoverName,
            // Out via the stopover, the flight on is the last of the outbound;
            // back via it, the flight home is the last of the return.
            ...(pattern.order === 'stopover-first'
              ? lastFlight(option.outFlights)
                ? { number: lastFlight(option.outFlights) }
                : {}
              : lastFlight(option.backFlights)
                ? { number: lastFlight(option.backFlights) }
                : {}),
          },
        });
      toFill.push(`the clock times in ${stopoverName}`, `the city behind the code ${stopoverName}`);
      await recomputeTripDerived(tripId);
    } else {
      const night = (option.paidNights ?? 0) > 0 || /hotel/i.test(option.overnight ?? '');
      await addCity(tripId, opp.city, currency, {
        arrival: landing,
        ...(entry ? { entry } : {}),
        ...(!openJaw ? { departure: leaving, exit: homeExit } : {}),
        sleep:
          openJaw && option.scenario
            ? 'none'
            : night
              ? 'hotel'
              : /airport sleep/i.test(option.overnight ?? '')
                ? 'airport'
                : 'none',
        ...(suggestTz(opp.city, currency) ? { tz: suggestTz(opp.city, currency) } : {}),
      });
      if (openJaw) await addCity(tripId, leavesFrom, '', { departure: leaving, exit: homeExit });
      if (night) toFill.push('where you are staying');
    }

    await carryQuotes(tripId, option, travellers ?? DEFAULT_PARTY_SIZE);
    return { tripId, toFill };
  });
}

// ---- What the ledger knows ----

/**
 * The measured costs an option is re-priced against, read from every trip
 * already taken. Nothing is stored: the answer moves as the ledger grows, and
 * there is no second copy to fall out of step. Read through a `liveQuery` so
 * that stays true on screen — a figure quoted from the ledger has to change
 * when the ledger does.
 *
 * The party size is the household default, not a reading taken off whichever
 * trip happens to be most recent: how many people went to Faro in March is no
 * evidence about the trip being planned, and a figure divided by the wrong
 * number is worse than one divided by a stated assumption. A search that said
 * how many travellers it priced for overrides it, per option.
 */
export async function measuredFacts(): Promise<Facts> {
  const [trips, cities, expenses, stops] = await Promise.all([
    db.trips.toArray(),
    db.cities.toArray(),
    db.expenses.toArray(),
    db.stops.toArray(),
  ]);
  return {
    ukTransfer: ukTransferByAirport(trips, expenses),
    destTransfer: destTransferByCity(trips, cities, expenses, stops),
    hotelNight: hotelNightCost(trips, cities, expenses, DEFAULT_PARTY_SIZE),
    partySize: DEFAULT_PARTY_SIZE,
  };
}
