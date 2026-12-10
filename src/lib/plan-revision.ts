import { db, type ChecklistItem, type City, type Stop, type Trip } from './db';
import { cityIds, extractStopsFromPlan, planItem, stopChoices, type StopCandidate } from './stops';
import { same } from './sync';
import { newId } from './ids';
import { updateTrip } from './trips';
import { citiesNamed, replaceCityBlock, splitPlanByCity } from './headings';
import { researchCities } from './prompt';

const key = (name: string) => name.trim().toLocaleLowerCase();

/**
 * The cities a revision speaks for, as the trip names them; `null` is the
 * whole trip. Stops of every other city are never matched, revised, retired
 * or moved: each keeps every field, its route state and its place relative to
 * the others; only its order number may change.
 */
export type RevisionScope = string[] | null;

/** The trip's cities by name, once each, in itinerary order. */
const cityNames = (cities: City[]) => researchCities(cities).map((c) => c.name.trim());

/**
 * Whether a scoped revision speaks for a Stop. A Stop belongs to its leg's
 * city or, with no leg, to the city its plan source names. A place added by
 * hand with neither is 'free': any city's revision may match it, none retires
 * it.
 */
function stopScope(s: Stop, cities: City[], scope: Set<string>): 'in' | 'free' | 'out' {
  if (s.cityId) {
    const leg = cities.find((c) => c.id === s.cityId);
    return leg && scope.has(key(leg.name)) ? 'in' : 'out';
  }
  if (!s.planSource) return 'free';
  return scope.has(key(s.planSource.city ?? '')) ? 'in' : 'out';
}

/** The places a revision may match: all of them, or those of its cities and the free ones. */
export function scopePool(stops: Stop[], cities: City[], scope: RevisionScope): Stop[] {
  if (!scope) return stops;
  const keys = new Set(scope.map(key));
  return stops.filter((s) => stopScope(s, cities, keys) !== 'out');
}

/** The plan's places a revision speaks for: those under its cities' headings. */
export function scopedCandidates(
  candidates: StopCandidate[],
  scope: RevisionScope,
): StopCandidate[] {
  if (!scope) return candidates;
  const keys = new Set(scope.map(key));
  return candidates.filter((c) => keys.has(key(c.city ?? '')));
}

/**
 * The cities a pasted answer names: one per `#` heading that names exactly
 * one trip city. `null` — the traveller must choose — when there is no such
 * heading, or any `#` heading names no trip city or several.
 */
export function pastedScope(text: string, cities: City[]): string[] | null {
  const names = cityNames(cities);
  const headings = splitPlanByCity(text).map((s) => s.city);
  if (!headings.length) return null;
  const named = headings.map((h) => citiesNamed(h, names));
  if (named.some((n) => n.length !== 1)) return null;
  const keys = new Set(named.map((n) => key(n[0])));
  return names.filter((n) => keys.has(key(n)));
}

/** Each city's text in a plan with one city per `#` heading; null when a heading is not one city's. */
function blocksByCity(text: string, names: string[]): Map<string, string> | null {
  const segments = splitPlanByCity(text);
  if (!segments.length) return null;
  const out = new Map<string, string>();
  for (const s of segments) {
    const named = citiesNamed(s.city, names);
    if (named.length !== 1) return null;
    const k = key(named[0]);
    out.set(k, [out.get(k), s.text.trim()].filter(Boolean).join('\n\n'));
  }
  return out;
}

/**
 * The cities an edit of the whole plan text changed. Plans without city
 * headings, or with a heading that is not one city's, are the whole trip.
 */
export function editedScope(before: string, after: string, cities: City[]): RevisionScope {
  const names = cityNames(cities);
  const was = blocksByCity(before, names);
  const now = blocksByCity(after, names);
  if (!was || !now) return null;
  return names.filter((n) => was.get(key(n)) !== now.get(key(n)));
}

/**
 * A pasted answer put into the plan for the cities it is for: each city's
 * part through replaceCityBlock, as the prompt screen's city action does, so
 * both ways of pasting one city store the same plan. Other cities' blocks and
 * anything above them are kept.
 */
export function composePlan(
  planText: string,
  pasted: string,
  scope: string[],
  cities: City[],
): string {
  const names = cityNames(cities);
  if (scope.length === 1) return replaceCityBlock(planText, scope[0], pasted, names);
  const parts = new Map<string, string>();
  for (const s of splitPlanByCity(pasted)) {
    const [city] = citiesNamed(s.city, names);
    if (!city) continue;
    parts.set(key(city), [parts.get(key(city)), s.text.trim()].filter(Boolean).join('\n\n'));
  }
  return scope.reduce(
    (plan, city) => replaceCityBlock(plan, city, parts.get(key(city)) ?? '', names),
    planText,
  );
}

/** What a scoped revision replaces, and what it leaves, in words. */
export function scopeSummary(scope: string[], cities: City[]): string {
  const list = (xs: string[]) =>
    xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
  const keys = new Set(scope.map(key));
  const others = cityNames(cities).filter((n) => !keys.has(key(n)));
  if (!scope.length) return "No city's plan changes; every city's Stops stay as they are.";
  const rest = others.length
    ? `; ${list(others)} ${others.length > 1 ? 'stay as they are' : 'stays as it is'}`
    : '';
  return `Replaces ${list(scope.map((n) => `${n}'s`))} plan${scope.length > 1 ? 's' : ''}${rest}.`;
}

/** Unlabelled single-city plans are safe to assign; repeated city names need an explicit leg. */
export function planCityId(candidate: StopCandidate, cities: City[]): string | null {
  const named = cities.filter((city) => key(city.name) === key(candidate.city ?? ''));
  const legs = named.length ? named : !candidate.city && cities.length === 1 ? cities : [];
  return legs.length === 1 ? legs[0].id : null;
}

/**
 * The existing places each candidate could be, by the same rule legacy import
 * uses (stopChoices). An existing place keeps its own leg, even in a city the
 * trip returns to. A place that is the only choice for an earlier candidate is
 * no one else's.
 */
export function planChoices(
  candidates: StopCandidate[],
  stops: Stop[],
  cities: City[],
  scope: RevisionScope = null,
): string[][] {
  const used = new Set<string>();
  const legs = cityIds(cities);
  const pool = scopePool(stops, cities, scope);
  return candidates.map((c) => {
    // In a scoped revision, a place with no leg is only its own city's to match.
    const own = scope
      ? pool.filter(
          (s) => s.cityId || !s.planSource || key(s.planSource.city ?? '') === key(c.city ?? ''),
        )
      : pool;
    const ids = stopChoices(c, own, legs, used).map((s) => s.id);
    if (ids.length === 1) used.add(ids[0]);
    return ids;
  });
}

/** Match only one unambiguous place of that name (see planChoices); '' adds a new place. */
export function planMatches(
  candidates: StopCandidate[],
  stops: Stop[],
  cities: City[],
  scope: RevisionScope = null,
): string[] {
  return planChoices(candidates, stops, cities, scope).map((ids) =>
    ids.length === 1 ? ids[0] : '',
  );
}

/**
 * A row the traveller has yet to decide: two or more existing places could
 * be it. Never applied — guessing would move one place's history to another.
 */
export const UNDECIDED = '?';

/** Matches for review: ambiguous rows wait for a decision instead of becoming new places. */
export function reviewMatches(
  candidates: StopCandidate[],
  stops: Stop[],
  cities: City[],
  scope: RevisionScope = null,
): string[] {
  return planChoices(candidates, stops, cities, scope).map((ids) =>
    ids.length === 1 ? ids[0] : ids.length ? UNDECIDED : '',
  );
}

/** Update only content still identical to the previous plan; all personal fields stay put. */
export function revisedStop(stop: Stop, next: StopCandidate, previous?: StopCandidate): Stop {
  const source = stop.planSource ?? previous;
  const row = { ...stop, offPlan: false, planSource: next };
  for (const field of ['name', 'notes', 'bookAhead'] as const) {
    if (source && same(stop[field] ?? '', source[field] ?? ''))
      Object.assign(row, { [field]: next[field] ?? (field === 'bookAhead' ? undefined : '') });
  }
  const guide = { ...stop.guide };
  for (const field of ['anchor', 'minimum', 'lookFor', 'stretch', 'exit'] as const) {
    if (source && same(stop.guide?.[field], source.guide?.[field]))
      Object.assign(guide, { [field]: next.guide?.[field] });
  }
  if (Object.values(guide).some(Boolean)) row.guide = guide;
  else delete row.guide;
  // Existing pins may be corrections. Even an unchanged imported pin is kept.
  if (stop.lat == null && stop.lng == null && next.lat != null && next.lng != null) {
    row.lat = next.lat;
    row.lng = next.lng;
  }
  // Retire only the plan's own unticked items, still exactly as the plan in
  // force wrote them, that the new plan no longer lists. Ticked items, items
  // added by hand, and items whose origin is unknown (written before items
  // were marked) always stay. An item that no longer reads as written — its
  // tick or text changed — is the traveller's: once the new plan lists it, it
  // loses its mark, so a coincidental listing can never make it retirable.
  const listed = stop.planSource?.checklist ?? [];
  const asWritten = (item: ChecklistItem, plan: { text: string; done: boolean }[]) =>
    plan.some((p) => p.text === item.text && p.done === item.done);
  const nextKeys = new Set(next.checklist.map((item) => key(item.text)));
  row.checklist = [];
  for (const item of stop.checklist) {
    if (!item.fromPlan) row.checklist.push(item);
    else if (!nextKeys.has(key(item.text))) {
      if (item.done || !asWritten(item, listed)) row.checklist.push(item);
    } else if (asWritten(item, listed) && asWritten(item, next.checklist)) row.checklist.push(item);
    else {
      const own = { ...item };
      delete own.fromPlan;
      row.checklist.push(own);
    }
  }
  // Add new discoveries once. One the last plan already listed and that is
  // gone from the stop was deleted by hand: it stays deleted.
  const listedKeys = new Set(listed.map((item) => key(item.text)));
  for (const item of next.checklist) {
    if (
      !row.checklist.some((have) => key(have.text) === key(item.text)) &&
      !listedKeys.has(key(item.text))
    )
      row.checklist.push(planItem(item));
  }
  return row;
}

/**
 * What becomes of the places the revised route does not list. A revised route
 * only speaks for the places the plan itself put there: one added by hand was
 * never the plan's to drop, so it stays on the route.
 */
export function planRetained(
  stops: Stop[],
  matches: string[],
  previousText: string,
  cities: City[],
  scope: RevisionScope = null,
): { personal: Stop[]; offRoute: Stop[] } {
  const previous = scopedCandidates(
    extractStopsFromPlan(
      previousText,
      cities.map((c) => c.name),
    ),
    scope,
  );
  const prior = planMatches(previous, scopePool(stops, cities, scope), cities, scope);
  // Only what the plan in force actually listed. A place put back on the route
  // by hand is the traveller's again, and the next revision leaves it there.
  const fromPlan = (s: Stop) => !!s.offPlan || prior.includes(s.id);
  // A scoped revision speaks only for its own cities' places: an unmatched
  // free place stays exactly where it is.
  const keys = scope && new Set(scope.map(key));
  const unmatched = stops.filter(
    (s) => !matches.includes(s.id) && (!keys || stopScope(s, cities, keys) === 'in'),
  );
  return {
    personal: unmatched.filter((s) => !fromPlan(s)),
    offRoute: unmatched.filter(fromPlan),
  };
}

export async function savePlanRevision(
  trip: Trip,
  text: string,
  candidates: StopCandidate[],
  matches: string[],
  stops: Stop[],
  cities: City[],
  previousText = trip.planText,
  scope: RevisionScope = null,
): Promise<void> {
  if (matches.includes(UNDECIDED))
    throw new Error('Choose which existing place each repeated name is, or add it as new');
  if (
    matches.length !== candidates.length ||
    new Set(matches.filter(Boolean)).size !== matches.filter(Boolean).length
  )
    throw new Error('Each existing place can only be used once. Review the matches');
  if (matches.some((id) => id && !stops.some((s) => s.id === id)))
    throw new Error('A matched stop no longer exists');
  const pool = scopePool(stops, cities, scope);
  if (scopedCandidates(candidates, scope).length !== candidates.length)
    throw new Error('A place outside the cities this plan replaces was included. Review again');
  if (matches.some((id) => id && !pool.some((s) => s.id === id)))
    throw new Error(
      'A matched place belongs to a city this plan leaves as it is. Review the matches',
    );
  const previous = scopedCandidates(
    extractStopsFromPlan(
      previousText,
      cities.map((c) => c.name),
    ),
    scope,
  );
  const priorMatches = planMatches(previous, pool, cities, scope);
  await db.transaction('rw', db.trips, db.stops, db.cities, async () => {
    const currentTrip = await db.trips.get(trip.id);
    const currentStops = await db.stops.where('tripId').equals(trip.id).sortBy('order');
    const currentCities = await db.cities.where('tripId').equals(trip.id).sortBy('order');
    if (
      currentTrip?.planText !== trip.planText ||
      !same(stops, currentStops) ||
      !same(cities, currentCities)
    )
      throw new Error(
        'The plan or places changed elsewhere. Close this review and reopen it to see the saved changes',
      );
    const rows = candidates.map((c, order): Stop => {
      const stop = stops.find((s) => s.id === matches[order]);
      if (stop) return { ...revisedStop(stop, c, previous[priorMatches.indexOf(stop.id)]), order };
      return {
        id: newId(),
        tripId: trip.id,
        cityId: planCityId(c, cities),
        name: c.name,
        notes: c.notes,
        checklist: c.checklist.map(planItem),
        lat: c.lat,
        lng: c.lng,
        guide: c.guide,
        bookAhead: c.bookAhead,
        planSource: c,
        offPlan: false,
        visited: false,
        order,
        createdAt: Date.now(),
      };
    });
    // No extraction means an unstructured plan, never an instruction to empty the route.
    if (candidates.length) {
      const { personal, offRoute } = planRetained(stops, matches, previousText, cities, scope);
      // A personal place stays with its own leg, never after a later city's
      // stops, where the list would read it as part of a leg it is not on.
      for (const s of personal) {
        const last = rows.map((r) => r.cityId).lastIndexOf(s.cityId);
        rows.splice(last < 0 ? rows.length : last + 1, 0, { ...s, offPlan: false });
      }
      if (scope) {
        const was = new Map(stops.map((s) => [s.id, s]));
        await db.stops.bulkPut(
          scopedRoute(rows, offRoute, stops, cities).filter((s) => !same(was.get(s.id), s)),
        );
      } else {
        rows.push(...offRoute.map((s) => ({ ...s, offPlan: true })));
        await db.stops.bulkPut(rows.map((s, order) => ({ ...s, order })));
      }
    }
    await updateTrip(trip.id, { planText: text });
  });
}

/**
 * The whole route after a scoped revision, numbered. Places outside the scope
 * keep their relative order. Each revised leg's places go where that leg's
 * places were — or, for a leg with none on the route yet, before the first
 * later leg's — so a city the trip returns to keeps each visit in its place.
 * The scope's places with no leg follow their city's first leg, and places
 * off the route stay after it.
 */
function scopedRoute(revised: Stop[], retired: Stop[], stops: Stop[], cities: City[]): Stop[] {
  const legs = [...cities].sort((a, b) => a.order - b.order);
  const legOrder = (id: string | null) => legs.find((c) => c.id === id)?.order;
  const firstLeg = (s: Stop) =>
    legs.find((c) => key(c.name) === key(s.planSource?.city ?? ''))?.id ?? null;
  const touched = new Set([...revised, ...retired].map((s) => s.id));
  const before = stops.filter((s) => !s.offPlan);
  const route = before.filter((s) => !touched.has(s.id));
  const groups = new Map<string | null, { own: Stop[]; loose: Stop[] }>();
  for (const s of revised) {
    const leg = s.cityId ?? firstLeg(s);
    const g = groups.get(leg) ?? { own: [], loose: [] };
    (s.cityId ? g.own : g.loose).push({ ...s, offPlan: false });
    groups.set(leg, g);
  }
  const anchor = (leg: string | null) => {
    const first = before.findIndex((s) => s.cityId === leg);
    if (leg && first >= 0) return before.slice(0, first).filter((s) => !touched.has(s.id)).length;
    const mine = legOrder(leg);
    const later = mine == null ? -1 : route.findIndex((s) => (legOrder(s.cityId) ?? -1) > mine);
    return later < 0 ? route.length : later;
  };
  const inserts = [...groups]
    .map(([leg, g]) => ({
      at: anchor(leg),
      leg: legOrder(leg) ?? Infinity,
      rows: [...g.own, ...g.loose],
    }))
    .sort((a, b) => a.at - b.at || a.leg - b.leg);
  const out: Stop[] = [];
  for (let i = 0; i <= route.length; i += 1) {
    for (const ins of inserts) if (ins.at === i) out.push(...ins.rows);
    if (i < route.length) out.push(route[i]);
  }
  const off = new Set(retired.map((s) => s.id));
  for (const s of stops)
    if (off.has(s.id)) out.push({ ...s, offPlan: true });
    else if (s.offPlan && !touched.has(s.id)) out.push(s);
  return out.map((s, order) => ({ ...s, order }));
}
