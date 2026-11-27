import {
  db,
  requireTrip,
  requireTripTarget,
  type City,
  type DepartPlan,
  type OutboundPlan,
  type Trip,
} from './db';
import { presetByKey } from './presets';
import { newId } from './ids';
import { seedSkeleton } from './expenses';
import { deletePhotosWhere, outstandingPhotos } from './photos';
import { tripDocLinks } from './attachments';
import { anchorHomeTicket } from './needs';
import { legExit } from './readiness';
import { safeLink, type LinkFacts } from './options';
import { bookingTarget, docLinkKey, same } from './sync';
import {
  derivedTripFields,
  tripDateSources,
  legOrderProblem,
  scenarioPattern,
  type StopoverScenario,
} from './trip-shape';

/**
 * Trip + City mutations. Kept as plain async functions over Dexie so the UI
 * stays thin and these are easy to reason about.
 */

export const DEFAULT_PARTY_SIZE = 2;

/** Create a trip from a preset (by key: 'same-day', 'two-city', …) and return its id. */
export async function createTrip(key: string): Promise<string> {
  const preset = presetByKey(key);
  const now = Date.now();
  const order = await db.trips.count();
  const id = newId();

  const trip: Trip = {
    id,
    name: '', // display name derives from the legs (see tripDisplayName)
    type: preset.type,
    ...(preset.key !== preset.type ? { preset: preset.key } : {}),
    startDate: '',
    endDate: '',
    partySize: DEFAULT_PARTY_SIZE,
    returnFlightAt: '',
    accommodation: preset.accommodation,
    status: 'planning',
    planText: '',
    order,
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction('rw', db.trips, db.expenses, async () => {
    await db.trips.add(trip);
    await seedSkeleton(trip);
  });
  return id;
}

export interface TripStart {
  /** Where, if that is known. */
  city?: string;
  /** A flight found for it: the link, and what the traveller confirmed it says. */
  link?: string;
  facts?: LinkFacts;
}

/**
 * Start a trip from as little as is known: a place, or a flight's link. What
 * isn't known — dates, times, money, a booking — stays blank, and the trip is
 * an ordinary one from the first moment, so leaving and coming back to add to
 * it is the same as any other edit.
 */
export async function startTrip(key: string, start: TripStart): Promise<string> {
  const link = safeLink(start.link);
  const f = start.facts;
  // A link for the flight home describes the way back: the place is where it
  // leaves from, and the link, airport and day are that departure's.
  const home = !!f?.home;
  const city = start.city?.trim() || (f ? (home ? f.from : f.to) : '');
  return db.transaction('rw', db.trips, db.cities, db.expenses, async () => {
    const id = await createTrip(key);
    // A day is known, not a time: it goes with its departure, and no clock
    // time is made up for it (see DepartPlan.day).
    const flight = (hub: string) => ({ mode: 'flight', hub, ...(f?.date ? { day: f.date } : {}) });
    if (city)
      await addCity(
        id,
        city,
        '',
        !f
          ? {}
          : home
            ? { exit: { ...(link ? { link } : {}), ...flight(f.from) } }
            : { entry: { hub: f.to } },
      );
    if (!home && (link || f))
      await updateTrip(id, {
        outbound: { ...(link ? { link } : {}), ...(f ? flight(f.from) : {}) },
      });
    // The known day dates the trip, as a time would.
    await recomputeTripDerived(id);
    return id;
  });
}

async function checkCoverage(
  tripId: string,
  next?: DepartPlan,
  before?: DepartPlan,
): Promise<void> {
  for (const field of ['ticketBy', 'coveredBy'] as const) {
    if (next?.[field] === before?.[field]) continue;
    const target = bookingTarget(next?.[field]);
    if (target?.table === 'stops') throw new Error('A stop booking cannot cover this journey.');
    if (target) await requireTripTarget(tripId, 'cities', target.id);
  }
}

export async function updateTrip(id: string, patch: Partial<Trip>): Promise<void> {
  const cover = patch.coverPhotoId;
  const tables = cover ? [db.trips, db.cities, db.photos, db.kv] : [db.trips, db.cities];
  await db.transaction('rw', tables, async () => {
    const before = await requireTrip(id);
    if (cover && before.coverPhotoId !== cover) {
      const photo = (await db.photos.get(cover)) ?? (await outstandingPhotos())[cover];
      if (!photo) throw new Error('That cover no longer exists.');
      if (photo.tripId !== id) throw new Error('That cover belongs to another trip.');
    }
    await checkCoverage(id, patch.outbound, before.outbound);
    await checkCoverage(id, patch.homeward, before.homeward);
    const dates =
      'outbound' in patch || 'homeward' in patch ? await storedTripDateSources(before.id) : [];
    await db.trips.update(id, { ...patch, updatedAt: Date.now() });
    if (dates.length) await recomputeTripDerived(id, dates);
  });
}

/** Delete a trip and everything that belongs to it. */
export async function deleteTrip(id: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.trips, db.cities, db.stops, db.expenses, db.photos, db.kv, db.moments],
    async () => {
      await db.cities.where('tripId').equals(id).delete();
      await db.moments.where('tripId').equals(id).delete();
      await db.stops.where('tripId').equals(id).delete();
      await db.expenses.where('tripId').equals(id).delete();
      await deletePhotosWhere('tripId', id);
      // A link whose document never arrived here has no row above to go with.
      const links = await tripDocLinks(id);
      if (links.length) await db.kv.bulkDelete(links.map(docLinkKey));
      await db.trips.delete(id);
    },
  );
}

export async function addCity(
  tripId: string,
  name: string,
  currency: string,
  extra: Partial<City> = {},
): Promise<string> {
  const id = newId();
  await db.transaction('rw', db.cities, db.expenses, db.trips, async () => {
    await requireTrip(tripId);
    const dates = await storedTripDateSources(tripId);
    const legs = await db.cities.where('tripId').equals(tripId).toArray();
    // A leg after the last one changes which flight is the flight home.
    await anchorHomeTicket(tripId, legs);
    const city: City = {
      name,
      currency,
      order: legs.length,
      sleep: 'none',
      ...extra,
      id,
      tripId,
    };
    const problem = legOrderProblem(city);
    if (problem) throw new LegError(problem);
    await checkCoverage(tripId, city.entry);
    await checkCoverage(tripId, city.exit);
    await db.cities.add(city);
    await recomputeTripDerived(tripId, dates);
  });
  return id;
}

/** A save refused because the result wouldn't make sense; `message` says how to repair it. */
export class LegError extends Error {}

/**
 * Update a leg. A departure before its own arrival is never saved — checked
 * here, against the stored row, so no screen (or sync-free script) can store
 * one. Cross-leg chronology is reported, not refused (see legIssues): the
 * traveller may be halfway through moving several legs.
 */
export async function updateCity(id: string, patch: Partial<City>): Promise<void> {
  // Check and write in one transaction: two edits in flight (an arrival and a
  // departure changed in quick succession) are serialised, so the second is
  // checked against the first instead of both passing on the old leg.
  await db.transaction('rw', db.trips, db.cities, async () => {
    const city = await db.cities.get(id);
    if (!city) throw new Error('This leg no longer exists.');
    const problem = legOrderProblem({ ...city, ...patch });
    if (problem) throw new LegError(problem);
    await checkCoverage(city.tripId, patch.entry, city.entry);
    await checkCoverage(city.tripId, patch.exit, city.exit);
    const dates = await storedTripDateSources(city.tripId);
    await db.cities.update(id, { ...patch, tripId: city.tripId });
    await recomputeTripDerived(city.tripId, dates);
  });
}

/**
 * An edit to a record, laid on the record as it is now: each field the edit
 * changed (cleared ones included) is the edit's, and every other stays as it
 * is now — another screen or device may have changed it since the editor
 * opened. A field changed both here and there is refused, naming it.
 */
export function rebaseEdit<T extends object>(
  opened: T,
  edited: T,
  now: T,
  groups: (keyof T)[][] = [],
): T {
  const [o, e, n] = [opened, edited, now] as Record<string, unknown>[];
  const out: Record<string, unknown> = { ...n };
  const clash = new Set<string>();
  for (const keys of groups) {
    const matches = (a: T, b: T) => keys.every((k) => same(a[k], b[k]));
    if (!matches(opened, edited) && !matches(opened, now) && !matches(edited, now))
      for (const key of keys) clash.add(String(key));
  }
  for (const k of new Set([...Object.keys(o), ...Object.keys(e)])) {
    if (same(o[k], e[k])) continue;
    if (!same(n[k], o[k]) && !same(n[k], e[k])) clash.add(k);
    if (e[k] === undefined) delete out[k];
    else out[k] = e[k];
  }
  if (clash.size)
    throw new Error(
      `This changed elsewhere since you opened it (${[...clash].join(', ')}). Close it and open it again to see what is there now.`,
    );
  return out as T;
}

/**
 * Save a departure from its editor: leaving home ('outbound'), getting home
 * ('homeward') or leaving a leg (its id), with the time it goes. Only what the
 * editor changed is written (see rebaseEdit): a check-in, a booking reference
 * or a covering ticket saved since it opened stays.
 */
export async function saveDeparture(
  tripId: string,
  key: string,
  opened: { wall: string; plan: DepartPlan },
  edited: { wall: string; plan: DepartPlan },
): Promise<void> {
  await db.transaction('rw', db.trips, db.cities, db.expenses, async () => {
    if (key === 'outbound' || key === 'homeward') {
      const trip = await db.trips.get(tripId);
      if (!trip) throw new Error('This trip no longer exists.');
      const plan = rebaseEdit<OutboundPlan>(
        { ...opened.plan, at: opened.wall || undefined },
        { ...edited.plan, at: edited.wall || undefined },
        { ...trip[key] },
      );
      await updateTrip(tripId, {
        ...(key === 'outbound' ? { outbound: plan } : { homeward: plan }),
        updatedAt: Date.now(),
      });
      return;
    }
    const city = await db.cities.get(key);
    if (!city || city.tripId !== tripId) throw new Error('This leg no longer exists.');
    type Leaving = DepartPlan & { departure?: string };
    const { departure, ...exit } = rebaseEdit<Leaving>(
      { ...opened.plan, departure: opened.wall || undefined },
      { ...edited.plan, departure: edited.wall || undefined },
      {
        ...legExit(city, await db.expenses.where('tripId').equals(tripId).toArray()),
        departure: city.departure,
      },
    );
    await updateCity(key, { departure, exit });
  });
}

/**
 * Lay out a two-city stopover: the stopover and destination cities as two
 * legs in the scenario's order, the hotel night where it falls, and the hop
 * marked as part of the outbound or return ticket. Existing legs with the same
 * names are reused (keeping their times); nothing else is touched.
 */
export async function applyStopoverScenario(
  tripId: string,
  scenario: StopoverScenario,
  stopover: { name: string; currency: string },
  destination: { name: string; currency: string },
): Promise<void> {
  const pattern = scenarioPattern(scenario);
  const [first, second] =
    pattern.order === 'stopover-first' ? [stopover, destination] : [destination, stopover];
  await db.transaction('rw', db.cities, db.trips, db.expenses, async () => {
    await requireTrip(tripId);
    const dates = await storedTripDateSources(tripId);
    const legs = await db.cities.where('tripId').equals(tripId).sortBy('order');
    await anchorHomeTicket(tripId, legs);
    const find = (name: string) =>
      legs.find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase());
    const rows = [first, second].map((spec, i) => {
      const existing = find(spec.name);
      const sleep = (pattern.nightIn === 'first') === (i === 0) ? 'hotel' : 'none';
      const exit =
        i === 0
          ? { ...existing?.exit, throughTicket: pattern.ticket }
          : existing?.exit && { ...existing.exit, throughTicket: undefined };
      return {
        ...(existing ?? { id: newId(), tripId, currency: spec.currency, name: spec.name.trim() }),
        order: i,
        sleep,
        ...(exit ? { exit } : {}),
      } as City;
    });
    const keep = new Set(rows.map((r) => r.id));
    const others = legs.filter((c) => !keep.has(c.id));
    await db.cities.bulkPut(rows);
    await Promise.all(others.map((c, i) => db.cities.update(c.id, { order: 2 + i })));
    await db.trips.update(tripId, { preset: 'two-city' });
    await recomputeTripDerived(tripId, dates);
  });
}

/** How many of a trip's records point at one leg (for the delete confirmation). */
export async function cityReferences(
  id: string,
): Promise<{ stops: number; expenses: number; moments: number }> {
  const [stops, expenses, moments] = await Promise.all([
    db.stops.where('cityId').equals(id).count(),
    db.expenses.where('cityId').equals(id).count(),
    db.moments.where('cityId').equals(id).count(),
  ]);
  return { stops, expenses, moments };
}

/**
 * Delete a leg. Stops, expenses and moments that pointed at it are detached
 * rather than left pointing at a leg that no longer exists — they keep their
 * own content and show as unassigned, and the detachment syncs like any edit.
 *
 * A stop's visit time and a moment's time are instants, read in the zone of
 * the leg they happened in. That leg is about to go, so each one that has a
 * time keeps the zone on itself: an afternoon in Rome goes on reading as the
 * afternoon it was, not an hour earlier in London. Its name is kept with it,
 * so the record still reads as Rome's rather than as the remaining leg's.
 * Both replace anything kept earlier — a record moved here since belongs to
 * this leg, not the one it came from.
 */
export async function deleteCity(id: string): Promise<void> {
  await db.transaction('rw', [db.cities, db.stops, db.expenses, db.moments, db.trips], async () => {
    const city = await db.cities.get(id);
    if (!city) return;
    const dates = await storedTripDateSources(city.tripId);
    const tz = city.tz;
    const legName = city.name.trim() || undefined;
    // Deleting the last leg makes another one the leg home: what was said
    // about the ticket out of this one stays with it, and goes with it.
    if (city)
      await anchorHomeTicket(
        city.tripId,
        await db.cities.where('tripId').equals(city.tripId).toArray(),
      );
    await db.stops
      .where('cityId')
      .equals(id)
      .modify((s) => {
        s.cityId = null;
        if (tz && s.visitedAt != null) s.tz = tz;
        if (legName) s.legName = legName;
      });
    await db.expenses.where('cityId').equals(id).modify({ cityId: null });
    await db.moments
      .where('cityId')
      .equals(id)
      .modify((m) => {
        m.cityId = null;
        if (tz) m.tz = tz;
        if (legName) m.legName = legName;
      });
    await db.cities.delete(id);
    await recomputeTripDerived(city.tripId, dates);
  });
}

/** Reorder a trip's legs so `id` moves by `delta` (-1 up, +1 down). */
export async function moveCity(id: string, delta: number): Promise<void> {
  await db.transaction('rw', db.cities, db.expenses, db.trips, async () => {
    const city = await db.cities.get(id);
    if (!city) return;
    const legs = await db.cities.where('tripId').equals(city.tripId).sortBy('order');
    const i = legs.findIndex((c) => c.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= legs.length) return;
    const dates = await storedTripDateSources(city.tripId);
    await anchorHomeTicket(city.tripId, legs);
    [legs[i], legs[j]] = [legs[j], legs[i]];
    await Promise.all(legs.map((c, idx) => db.cities.update(c.id, { order: idx })));
    await recomputeTripDerived(city.tripId, dates);
  });
}

/**
 * Keep the trip's stored startDate / endDate / returnFlightAt / accommodation in
 * step with its legs, so the rest of the app (countdown, exports, backups,
 * sorting) reads consistent values without every screen re-deriving them.
 */
export async function storedTripDateSources(tripId: string) {
  const trip = await db.trips.get(tripId);
  return trip
    ? [tripDateSources(trip, await db.cities.where('tripId').equals(tripId).toArray())]
    : [];
}

export async function recomputeTripDerived(
  tripId: string,
  before: ReturnType<typeof tripDateSources>[] = [],
): Promise<void> {
  const [trip, cities] = await Promise.all([
    db.trips.get(tripId),
    db.cities.where('tripId').equals(tripId).sortBy('order'),
  ]);
  if (!trip) return;
  const patch = derivedTripFields(trip, cities, before);
  if (Object.keys(patch).length) await db.trips.update(tripId, { ...patch, updatedAt: Date.now() });
}
