import { db, type City } from './db';
import type { ConflictRecord } from './nas.svelte';
import { CONFLICT, RESOLVED_CONFLICT, coupledGroups, same } from './sync';
import { recomputeTripDerived, storedTripDateSources } from './trips';
import { legOrderProblem } from './trip-shape';
import { buildDataBackup } from './export';
import { updateMoment } from './moments';
import { validateBackup } from './backup-validation';

/**
 * Edits made to the same field on two devices. Sync keeps the newer value and
 * stores the other here (as synced kv rows, so every device shows the same
 * list). Resolving one is an ordinary edit, and it syncs like any other.
 */

export interface Conflict extends ConflictRecord {
  key: string;
}

export const conflictsQuery = () =>
  db.kv
    .where('key')
    .startsWith(CONFLICT)
    .toArray()
    .then((rows) =>
      rows
        .filter((r) => r.value)
        .map((r) => ({ ...(r.value as ConflictRecord), key: r.key }))
        .sort((a, b) => b.at - a.at),
    );

const FIELD_LABELS: Record<string, string> = {
  planText: 'Plan',
  journalText: 'Journal',
  notes: 'Notes',
  name: 'Name',
  nameManual: 'Custom name',
  visited: 'Visited',
  checklist: 'Checklist',
  status: 'Status',
  partySize: 'Party size',
  arrival: 'Arrival',
  departure: 'Departure',
  sleep: 'Overnight',
  currency: 'Currency',
  amountGBP: 'Amount (£)',
  amountLocal: 'Amount (local)',
  fxRate: 'Exchange rate',
  fxDate: 'Rate date',
  fxPending: 'Awaiting a rate',
  gbpManual: '£ typed by hand',
  cityId: 'City',
  lat: 'Latitude',
  lng: 'Longitude',
  visitedAt: 'Visit time',
  description: 'Description',
  category: 'Category',
  subcategory: 'Subcategory',
  paymentMethod: 'Payment',
  destination: 'Destination',
  date: 'Date',
  promptPrefs: 'Prompt answers',
  coverMode: 'Cover',
  tz: 'Time zone',
  base: 'Hotel / base',
  exit: 'Departure plan',
  outbound: 'Leaving home',
  guide: 'Visit anchor',
  shared: 'Trip-wide',
  title: 'Title',
  note: 'Note',
  at: 'Time',
  city: 'Destination',
  country: 'Country',
  research: 'What you know',
  options: 'Options',
};

export const fieldLabel = (field: string) => FIELD_LABELS[field] ?? field;

/** A conflict value as readable text. */
export function showValue(v: unknown): string {
  if (v === undefined || v === null || v === '') return '(empty)';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v))
    return v
      .map((x) =>
        x && typeof x === 'object' && 'text' in x ? `${x.done ? '☑' : '☐'} ${x.text}` : String(x),
      )
      .join('\n');
  if (typeof v === 'object') return JSON.stringify(v, null, 2);
  return String(v);
}

/** The record moved on after this was recorded, so neither version can simply be put in place. */
export class StaleConflictError extends Error {}

/**
 * Put the other device's values back in place, then drop the conflict.
 *
 * Only over the values this conflict says are there. A list like this can sit
 * unread for a week: an edit made since is newer than either version, and a
 * record deleted since is not one to bring half of back. Both are refused with
 * the conflict kept, so nothing is lost by tapping twice or too late.
 */
export async function useOtherVersion(c: Conflict): Promise<void> {
  const datesAffected = c.table === 'trips' || c.table === 'cities';
  const references = [
    'tripId',
    'cityId',
    'stopId',
    'expenseId',
    'momentId',
    'coverPhotoId',
    'need',
    'needLeg',
    'outbound',
    'homeward',
    'entry',
    'exit',
  ].some((key) => key in c.fields);
  await db.transaction(
    'rw',
    references || datesAffected || c.table === 'moments' ? db.tables : [db.table(c.table), db.kv],
    async () => {
      // Already resolved here, or by another device's sync.
      if (!(await db.kv.get(c.key))) return;
      if (c.table !== 'kv') {
        const row = (await db.table(c.table).get(c.recordId)) as
          | Record<string, unknown>
          | undefined;
        if (!row)
          throw new StaleConflictError(
            'This was deleted after the two versions were recorded, so there is nothing to put the other one into. Copy what you want from it, then keep things as they are.',
          );
        // Recorded before conflicts carried whole groups: a part of one it does
        // not list may have changed unseen, so any edit since makes it stale.
        const coupled = new Set(coupledGroups(c.table, [row]).flat());
        if (
          !c.whole &&
          Object.keys(c.fields).some((f) => coupled.has(f)) &&
          Number(row.updatedAt ?? 0) > c.at &&
          !Object.entries(c.fields).every(([f, v]) => same(row[f], v.other))
        )
          throw new StaleConflictError(
            'This changed again after the two versions were recorded. What is there now is newer than either, so it stays: copy what you want from the other version, then keep the one in place.',
          );
        const moved = Object.entries(c.fields).filter(([f, v]) => !same(row[f], v.kept));
        // Put back already, by a tap whose answer never arrived: nothing to do but close it.
        if (moved.length && !Object.entries(c.fields).every(([f, v]) => same(row[f], v.other)))
          throw new StaleConflictError(
            `${moved.map(([f]) => fieldLabel(f)).join(', ')} changed again after the two versions were recorded. What is there now is newer than either, so it stays: copy what you want from the other version, then keep the one in place.`,
          );
        const patch = Object.fromEntries(Object.entries(c.fields).map(([f, v]) => [f, v.other]));
        // Part of a leg's times beside the rest as they are now: never a leg
        // that leaves before it arrives, whichever way the record came.
        if (c.table === 'cities' && legOrderProblem({ ...(row as unknown as City), ...patch }))
          throw new StaleConflictError(
            'With the times in place now, the other version would leave this leg before it arrives. Copy what you want from it, then keep the one in place.',
          );
        if ('tripId' in patch && patch.tripId !== row.tripId)
          throw new StaleConflictError('This record belongs to a different trip.');
        const tripId = c.table === 'trips' ? c.recordId : String(row.tripId ?? '');
        const dates = datesAffected ? await storedTripDateSources(tripId) : [];
        if (c.table === 'moments' && 'stopId' in patch) {
          await updateMoment(c.recordId, patch);
        } else await db.table(c.table).update(c.recordId, patch);
        if (datesAffected) await recomputeTripDerived(tripId, dates);
        if (references) validateBackup(await buildDataBackup());
      }
      await keepCurrent(c);
    },
  );
}

/** Keep what's in place; drop the conflict. */
export async function keepCurrent(c: Conflict): Promise<void> {
  await db.transaction('rw', db.kv, async () => {
    if (!(await db.kv.get(c.key))) return;
    await db.kv.put({ key: RESOLVED_CONFLICT + c.key.slice(CONFLICT.length), value: Date.now() });
    await db.kv.delete(c.key);
  });
}
