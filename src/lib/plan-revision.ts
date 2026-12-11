import { db, type ChecklistItem, type City, type Stop, type Trip } from './db';
import { cityIds, extractStopsFromPlan, planItem, stopChoices, type StopCandidate } from './stops';
import { same } from './sync';
import { newId } from './ids';
import { updateTrip } from './trips';
import { replaceCityBlock } from './headings';
import { researchCities } from './prompt';

const key = (name: string) => name.trim().toLocaleLowerCase();

/**
 * The city a revision speaks for, as the trip names it; `null` is the
 * whole trip. Stops of every other city are never matched, revised, retired
 * or moved: each keeps every field, its route state and its place relative to
 * the others; only its order number may change.
 */
export type RevisionScope = string | null;

/** The trip's cities by name, once each, in itinerary order. */
const cityNames = (cities: City[]) => researchCities(cities).map((c) => c.name.trim());

/**
 * Whether a scoped revision speaks for a Stop. A Stop belongs to its leg's
 * city or, with no leg, to the city its plan source names. One with neither —
 * added by hand, or read from a plan with no city headings before the trip
 * had legs — is 'free': any city's revision may match it, none retires it.
 */
function stopScope(s: Stop, cities: City[], cityKey: string): 'in' | 'free' | 'out' {
  if (s.cityId) {
    const leg = cities.find((c) => c.id === s.cityId);
    return leg && key(leg.name) === cityKey ? 'in' : 'out';
  }
  const city = s.planSource?.city;
  if (!city) return 'free';
  return key(city) === cityKey ? 'in' : 'out';
}

/** The places a revision may match: all of them, or those of its cities and the free ones. */
export function scopePool(stops: Stop[], cities: City[], scope: RevisionScope): Stop[] {
  if (!scope) return stops;
  return stops.filter((s) => stopScope(s, cities, key(scope)) !== 'out');
}

/** The plan's places a revision speaks for: those under its cities' headings. */
export function scopedCandidates(
  candidates: StopCandidate[],
  scope: RevisionScope,
): StopCandidate[] {
  if (!scope) return candidates;
  return candidates.filter((c) => key(c.city ?? '') === key(scope));
}

export function samePlanPlaces(before: string, after: string, cities: City[]): boolean {
  const names = cities.map((c) => c.name);
  return same(extractStopsFromPlan(before, names), extractStopsFromPlan(after, names));
}

/** What a city revision replaces and what it leaves. */
export function scopeSummary(scope: string, cities: City[]): string {
  const others = cityNames(cities).filter((n) => key(n) !== key(scope));
  return `Replaces ${scope}'s plan${others.length ? `; ${others.join(', ')} stays as it is` : ''}.`;
}

/** Unlabelled single-city plans are safe to assign; repeated city names need an explicit leg. */
export function planCityId(candidate: StopCandidate, cities: City[]): string | null {
  const named = cities.filter((city) => key(city.name) === key(candidate.city ?? ''));
  const legs = named.length ? named : !candidate.city && cities.length === 1 ? cities : [];
  return legs.length === 1 ? legs[0].id : null;
}

/**
 * Whether a revision may take an existing place as this candidate. In a
 * scoped revision a place with no leg belongs to the city its plan source
 * names, and only that city's candidates may take it; one whose source names
 * no city (see stopScope) may be taken by any.
 */
export function mayMatch(c: StopCandidate, s: Stop, scope: RevisionScope): boolean {
  const city = s.planSource?.city;
  return !scope || !!s.cityId || !city || key(city) === key(c.city ?? '');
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
    const own = pool.filter((s) => mayMatch(c, s, scope));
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
  const unmatched = stops.filter(
    (s) => !matches.includes(s.id) && (!scope || stopScope(s, cities, key(scope)) === 'in'),
  );
  return {
    personal: unmatched.filter((s) => !fromPlan(s)),
    offRoute: unmatched.filter(fromPlan),
  };
}

export async function savePlanRevision(
  trip: Trip,
  draft: string,
  candidates: StopCandidate[],
  matches: string[],
  stops: Stop[],
  cities: City[],
  previousText = trip.planText,
  scope: RevisionScope = null,
  textOnly = false,
): Promise<void> {
  const names = cities.map((c) => c.name);
  const text = scope ? replaceCityBlock(previousText, scope, draft, names) : draft;
  if (textOnly && (scope || !samePlanPlaces(previousText, text, cities)))
    throw new Error('This edit changes the route. Review Stops before applying');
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
  // The same draft and saved base produce the reviewed candidates at Apply.
  const listed = textOnly ? [] : scopedCandidates(extractStopsFromPlan(text, names), scope);
  if (!same(listed, candidates))
    throw new Error('The places reviewed are not the ones this plan lists. Review again');
  if (matches.some((id) => id && !pool.some((s) => s.id === id)))
    throw new Error(
      'A matched place belongs to a city this plan leaves as it is. Review the matches',
    );
  const stray = candidates.findIndex((c, i) => {
    const s = stops.find((x) => x.id === matches[i]);
    return s && !mayMatch(c, s, scope);
  });
  if (stray >= 0)
    throw new Error(
      `“${candidates[stray].name}” can't keep a place from ${stops.find((s) => s.id === matches[stray])?.planSource?.city}'s plan. Review the matches`,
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
    if (currentTrip.planText !== previousText)
      throw new Error(
        'The saved plan changed after this text was started from it. Copy your text, then start again from the saved plan',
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
          scopedRoute(rows, offRoute, stops, cities, scope).filter((s) => !same(was.get(s.id), s)),
        );
      } else {
        rows.push(...offRoute.map((s) => ({ ...s, offPlan: true })));
        await db.stops.bulkPut(rows.map((s, order) => ({ ...s, order })));
      }
    }
    if (currentTrip.planText !== text) await updateTrip(trip.id, { planText: text });
  });
}

/** Fit a single city's revised places between the existing route positions. */
function scopedRoute(
  revised: Stop[],
  retired: Stop[],
  stops: Stop[],
  cities: City[],
  scope: string,
): Stop[] {
  const leg = cities.find((city) => key(city.name) === key(scope))!;
  const touched = new Set([...revised, ...retired].map((s) => s.id));
  const onRoute = stops.filter((s) => !s.offPlan);
  const first = onRoute.find((s) => s.cityId === leg.id || stopScope(s, cities, key(scope)) === 'in');
  const kept = onRoute.filter((s) => !touched.has(s.id));
  const next = kept.findIndex((s) =>
    first ? s.order >= first.order : cities.some((c) => c.id === s.cityId && c.order > leg.order),
  );
  let at = next < 0 ? kept.length : next;
  // Independent devices can give adjacent places the same order.
  while (at > 0 && kept[at - 1].order === kept[at]?.order) at -= 1;
  const from = kept[at - 1]?.order ?? (kept[at]?.order ?? 0) - revised.length - 1;
  const to = kept[at]?.order ?? from + revised.length + 1;
  const ordered = [...revised.filter((s) => s.cityId), ...revised.filter((s) => !s.cityId)];
  const last = stops.at(-1)?.order ?? 0;
  return [
    ...ordered.map((stop, i) => ({
      ...stop,
      order: from + ((to - from) * (i + 1)) / (ordered.length + 1),
    })),
    ...retired.map((stop, i) =>
      stop.offPlan ? stop : { ...stop, offPlan: true, order: last + i + 1 },
    ),
  ];
}
