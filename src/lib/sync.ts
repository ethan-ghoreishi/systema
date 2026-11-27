import { legOrderProblem } from './trip-shape';
import type { City, Expense, KeyValue, Moment, Opportunity, Photo, Stop, Trip } from './db';

/**
 * Pure three-way merge for NAS sync between devices (iPhone + Mac).
 *
 * Each device keeps a *base*: the last snapshot it agreed with the NAS. A
 * change is then attributable to a side, so edits on two devices combine
 * field by field instead of "last device wins":
 *  - only one side changed a field → that change is taken;
 *  - both changed it differently → the newer record's value is kept and the
 *    other one is returned as a conflict, so nothing is lost silently;
 *  - a record deleted on one side and untouched on the other is deleted;
 *    edited on the other side, the edit wins (it comes back).
 *
 * Remote deletions are only inferred when the remote snapshot descends from
 * this device's base (lineage). With no base or unknown lineage the merge is
 * a union and never deletes, and a field that differs is a conflict rather
 * than a quiet overwrite — the base can't be trusted to tell the two sides
 * apart (see mergeFields). Photos are union-only: a photo leaves only via an
 * explicit tombstone (`deleted-photo:<id>` kv row), never because a snapshot
 * lacks it — it may be the only copy.
 *
 * A table missing from a snapshot altogether (a device on an older version,
 * which doesn't know `moments` or `opportunities`) is unknown, not empty:
 * nothing is deleted because of it.
 */

export type PhotoMeta = Omit<Photo, 'blob'>;

/** One immutable original cannot have two owners, lengths or digests. Older manifests can omit both checks. */
export function originalIdentity(meta: PhotoMeta, known?: PhotoMeta): PhotoMeta {
  if (!known) return meta;
  if (
    meta.tripId !== known.tripId ||
    (meta.sha256 && known.sha256 && meta.sha256 !== known.sha256) ||
    (meta.bytes != null && known.bytes != null && meta.bytes !== known.bytes)
  )
    throw new Error(
      'Backup IDs belong to different trips on this device or describe conflicting original bytes. No data imported.',
    );
  return { ...meta, bytes: meta.bytes ?? known.bytes, sha256: meta.sha256 ?? known.sha256 };
}

/** The record sets that sync between devices (photo blobs travel separately). */
export interface SyncRecords {
  trips: Trip[];
  cities: City[];
  stops: Stop[];
  expenses: Expense[];
  /** Absent in snapshots from versions before moments existed. */
  moments?: Moment[];
  /** Absent in snapshots from versions before opportunities existed. */
  opportunities?: Opportunity[];
  /** Synced key/value rows: conflicts and photo tombstones. Never device settings. */
  kv: KeyValue[];
  photosMeta: PhotoMeta[];
}

export type SyncTable =
  | 'trips'
  | 'cities'
  | 'stops'
  | 'expenses'
  | 'moments'
  | 'opportunities'
  | 'kv';
export const SYNC_TABLES: SyncTable[] = [
  'trips',
  'cities',
  'stops',
  'expenses',
  'moments',
  'opportunities',
  'kv',
];

type Row = Record<string, unknown>;
const keyOf = (table: SyncTable | 'photosMeta') => (table === 'kv' ? 'key' : 'id');

/** Device-only kv rows: settings, sync state. Everything else in kv syncs. */
export function isLocalKey(key: string): boolean {
  return key === 'settings' || key === 'nasLastDataAt' || key.startsWith('local:');
}

export const TOMBSTONE = 'deleted-photo:';
export const CONFLICT = 'conflict:';
export const RESOLVED_CONFLICT = 'resolved-conflict:';
/**
 * One document serving one booking or one payment (see attachments.ts). A kv
 * row per link, so links made and undone on two devices are separate records
 * that merge on their own, and an older version carries them without knowing
 * what they are.
 */
export const DOC_LINK = 'doc-link:';

export interface DocLink {
  docId: string;
  tripId: string;
  kind: 'need' | 'expense';
  /** The need key or expense id this document is for. */
  ref: string;
  at: number;
  /**
   * Taken off. Only needed where something else still says it is for that:
   * an older receipt names its expense on its own (write-once) row, so taking
   * it off is a statement of its own, the way linking one is.
   */
  off?: true;
}

export function bookingTarget(ref?: string): { table: 'cities' | 'stops'; id: string } | undefined {
  const match = /^(flight|hotel|transfer|transfer-in|transfer-out|book|plan|checkin):(.+)$/.exec(
    ref ?? '',
  );
  if (
    !match ||
    (['inbound', 'outbound'].includes(match[2]) &&
      (match[1] === 'flight' || match[1] === 'checkin'))
  )
    return undefined;
  return { table: match[1] === 'book' ? 'stops' : 'cities', id: match[2] };
}

export const docLinkKey = (l: Pick<DocLink, 'docId' | 'kind' | 'ref'>) =>
  `${DOC_LINK}${l.docId}:${l.kind}:${l.ref}`;

/** A synced row's link, or null when it is something else or not well formed. */
export function docLink(row: { key: string; value: unknown }): DocLink | null {
  if (!row.key.startsWith(DOC_LINK)) return null;
  const v = row.value as Partial<DocLink> | null;
  return v &&
    typeof v === 'object' &&
    typeof v.docId === 'string' &&
    typeof v.tripId === 'string' &&
    typeof v.ref === 'string' &&
    (v.kind === 'need' || v.kind === 'expense') &&
    typeof v.at === 'number' &&
    Number.isFinite(v.at) &&
    (v.off === undefined || v.off === true) &&
    docLinkKey(v as DocLink) === row.key
    ? (v as DocLink)
    : null;
}

// Bookkeeping and derived fields: never reported as conflicts (the newer
// side's value is taken; derived trip dates are recomputed after a merge).
const QUIET = new Set([
  'updatedAt',
  'order',
  'startDate',
  'endDate',
  'returnFlightAt',
  'accommodation',
]);
/** The rate's line in an expense's notes, kept apart from them during a merge. */
const FX_NOTE = ' fxNote';
/** `FX: 1 EUR = £0.86` — the one line expenses.ts writes there by itself. */
export const FX_LINE = /^FX: 1 [A-Z]{3} = £\S+$/;
// Never part of content equality: a bumped timestamp or upload flag alone is not a change.
const IGNORED = new Set(['updatedAt', 'backedUp']);

/** Key-order-independent JSON, ignoring bookkeeping fields and undefined values. */
export function canonical(v: unknown): string {
  return JSON.stringify(v, (k, x) => {
    if (IGNORED.has(k)) return undefined;
    return x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : x;
  });
}

export function same(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b);
}

function byKey(rows: Row[] | undefined, key: string): Map<string, Row> {
  return new Map((rows ?? []).map((r) => [r[key] as string, r]));
}

export interface FieldConflict {
  table: SyncTable;
  recordId: string;
  /** Per field: the value now in place, and the other device's value. */
  fields: Record<string, { kept: unknown; other: unknown }>;
  /** True when this device's version was kept (it was newer). */
  keptLocal: boolean;
}

/**
 * Fields that only mean something together. Merging them one by one can build
 * a value neither device ever held — one's euros at the other's rate, half of
 * each one's map pin — so a group is taken whole from one side, and where both
 * changed it the other side's whole group is kept for review.
 */
const COUPLED: Partial<Record<SyncTable, string[][]>> = {
  trips: [
    ['coverMode', 'coverPhotoId'],
    ['opportunityId', 'optionId'],
  ],
  // A leg's times are wall clocks read in its zone, and its departure follows
  // its arrival: one device's arrival beside the other's departure can be a
  // leg that leaves before it arrives.
  cities: [['arrival', 'departure', 'tz']],
  stops: [
    ['lat', 'lng'],
    ['visited', 'visitedAt'],
    ['cityId', 'tz', 'legName'],
  ],
  // A moment linked to a stop takes the stop's leg and carries no pin of its own.
  moments: [
    ['at', 'timePrecision'],
    ['stopId', 'cityId', 'lat', 'lng', 'tz', 'legName'],
  ],
  expenses: [
    ['cityId', 'shared', 'destination'],
    ['category', 'subcategory'],
    ['need', 'needLeg'],
  ],
};
/** What was paid: the amounts, the currency, and where the £ came from. */
const MONEY = [
  'amountGBP',
  'amountLocal',
  'currency',
  'fxRate',
  'fxDate',
  'fxPending',
  'gbpManual',
  'skeleton',
  FX_NOTE,
];

/**
 * The line in an expense's notes that states the rate used (see withFxNote).
 * It belongs to the money, not to what the traveller wrote beside it.
 */
export function splitNotes(notes: unknown): { text: string; fx: string | undefined } {
  const parts = String(notes ?? '').split(' · ');
  return {
    text: parts.filter((p) => !FX_LINE.test(p.trim())).join(' · '),
    fx: parts.map((p) => p.trim()).find((p) => FX_LINE.test(p)),
  };
}

const splitExpense = (row: Row | undefined): Row | undefined => {
  if (!row || typeof row.notes !== 'string') return row;
  const { text, fx } = splitNotes(row.notes);
  return { ...row, notes: text, [FX_NOTE]: fx };
};
const joinNotes = (text: unknown, fx: unknown) =>
  [String(text ?? ''), fx === undefined ? '' : String(fx)].filter(Boolean).join(' · ');

export function coupledGroups(table: SyncTable, rows: (Row | undefined)[]): string[][] {
  const groups = COUPLED[table] ?? [];
  if (table !== 'expenses') return groups;
  // The date picks the rate, so it belongs with the money — but not for an
  // amount in pounds, where correcting a date says nothing about the figure.
  const foreign = rows.some((r) => r && r.currency && r.currency !== 'GBP');
  return [...groups, foreign ? [...MONEY, 'date'] : MONEY];
}

/**
 * Field-level three-way merge of one record changed on both sides.
 *
 * `descends` says whether the remote side is known to include the base. When
 * it isn't (two devices pushed from the same snapshot, so neither push is an
 * ancestor of the other), the base may already hold *this* device's edits,
 * which the remote never saw: "unchanged here since the base, so take the
 * remote value" would then revert them silently. That rule is dropped, and
 * such a field becomes a reviewable conflict instead — including when one
 * side cleared it, since a clear is an edit like any other.
 */
function mergeFields(
  table: SyncTable,
  baseRow: Row | undefined,
  localRow: Row,
  remoteRow: Row,
  descends: boolean,
): { row: Row; conflict: FieldConflict | null } {
  // A document link carries when it was made or taken off: the later
  // decision is the newer one.
  const stamp = (row: Row) =>
    Number(
      table === 'kv' && String(row.key).startsWith(TOMBSTONE)
        ? row.value
        : (row.updatedAt ?? (table === 'kv' && docLink(row as unknown as KeyValue)?.at) ?? 0),
    );
  const lt = stamp(localRow);
  const rt = stamp(remoteRow);
  // Edits stamped the same instant are settled by their content, so both
  // devices choose the same one whichever of them merges first.
  const localWins = lt === rt ? canonical(localRow) >= canonical(remoteRow) : lt > rt;
  const money = table === 'expenses';
  const [b, l, r] = money
    ? [splitExpense(baseRow), splitExpense(localRow)!, splitExpense(remoteRow)!]
    : [baseRow, localRow, remoteRow];
  // A difference is only attributable to a side with a base the remote is
  // known to descend from.
  const attributable = !!b && descends;
  const row: Row = {};
  const fields: FieldConflict['fields'] = {};
  const groups = coupledGroups(table, [b, l, r]);
  const groupOf = new Map(groups.flatMap((g) => g.map((k) => [k, g] as const)));
  const pick = (g: string[], from: Row | undefined) => g.map((k) => from?.[k]);
  // Value by value: inside one array, JSON reads a missing field and a null as equal.
  const eq = (x: unknown[], y: unknown[]) => x.every((v, i) => same(v, y[i]));
  // `x` carries every value `y` carries.
  const holds = (x: unknown[], y: unknown[]) => y.every((v, i) => v === undefined || same(v, x[i]));

  const merged = new Set<string>();
  for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
    if (k === 'updatedAt' || merged.has(k)) continue;
    const g = groupOf.get(k) ?? [k];
    for (const m of g) merged.add(m);
    const [lv, rv, bv] = [pick(g, l), pick(g, r), pick(g, b)];
    let v: unknown[];
    if (eq(lv, rv)) v = lv;
    else if (attributable && eq(lv, bv)) v = rv;
    else if (b && eq(rv, bv)) v = lv;
    // Unattributable, and one side holds everything the other does and more —
    // what an older version never carried: take that side's. Nothing is
    // displaced, so there is nothing to review. Only a missing field counts —
    // an empty string, null or empty list is a value someone chose, and
    // replacing it needs asking. A group is taken whole from one side or
    // reviewed: two partial versions are never stitched into one neither held.
    else if (!attributable && (holds(rv, lv) || holds(lv, rv))) v = holds(rv, lv) ? rv : lv;
    else {
      v = localWins ? lv : rv;
      const other = localWins ? rv : lv;
      // The whole group goes on record, so a later choice can check every
      // part of it is still what it was.
      if (g.some((m, i) => !QUIET.has(m) && !same(v[i], other[i])))
        g.forEach((m, i) => {
          if (!QUIET.has(m)) fields[m] = { kept: v[i], other: other[i] };
        });
    }
    g.forEach((m, i) => {
      if (v[i] !== undefined) row[m] = v[i];
    });
  }
  if (money && typeof localRow.notes === 'string') {
    // Put the rate's line back with the money it belongs to, on both versions.
    const fx = fields[FX_NOTE];
    const text = fields.notes;
    if (fx || text)
      fields.notes = {
        kept: joinNotes(text ? text.kept : row.notes, fx ? fx.kept : row[FX_NOTE]),
        other: joinNotes(text ? text.other : row.notes, fx ? fx.other : row[FX_NOTE]),
      };
    delete fields[FX_NOTE];
    row.notes = joinNotes(row.notes, row[FX_NOTE]);
    delete row[FX_NOTE];
  }
  const t = Math.max(Number(localRow.updatedAt ?? 0), Number(remoteRow.updatedAt ?? 0));
  if (t) row.updatedAt = t;
  const conflict =
    Object.keys(fields).length && table !== 'kv'
      ? { table, recordId: String(l[keyOf(table)]), fields, keptLocal: localWins }
      : null;
  return { row, conflict };
}

export interface MergeResult {
  merged: SyncRecords;
  conflicts: FieldConflict[];
}

/**
 * Merge `local` with `remote` against their common `base`. `descends` says
 * whether `remote` is known to include everything in `base` (lineage); only
 * then may an absence on the remote side delete a local record.
 */
export function mergeRecords(
  base: SyncRecords | null,
  local: SyncRecords,
  remote: SyncRecords | null,
  descends: boolean,
): MergeResult {
  const merged = { photosMeta: [] } as unknown as SyncRecords;
  const conflicts: FieldConflict[] = [];

  for (const table of SYNC_TABLES) {
    const key = keyOf(table);
    const B = byKey(base?.[table] as Row[] | undefined, key);
    const L = byKey(local[table] as unknown as Row[] | undefined, key);
    const R = byKey(remote?.[table] as Row[] | undefined, key);
    // A snapshot without this table knows nothing about it: it deletes nothing.
    const remoteKnows = descends && remote?.[table] !== undefined;
    const out: Row[] = [];
    for (const id of new Set([...L.keys(), ...R.keys()])) {
      const [b, l, r] = [B.get(id), L.get(id), R.get(id)];
      if (!r) {
        // Remote lacks it: deleted there (only provable via lineage), or new here.
        if (l && !(b && remoteKnows && same(l, b))) out.push(l);
      } else if (!l) {
        // Local lacks it: deleted here (remote untouched since), or new/edited there.
        if (!(b && same(r, b))) out.push(r);
      } else if (same(l, r)) {
        out.push(Number(r.updatedAt ?? 0) > Number(l.updatedAt ?? 0) ? r : l);
      } else {
        const { row, conflict } = mergeFields(table, b, l, r, descends);
        out.push(row);
        if (conflict) conflicts.push(conflict);
      }
    }
    if (table === 'cities') {
      for (const c of out) {
        const previous = [L.get(String(c.id)), R.get(String(c.id))];
        if (
          previous.some(
            (p) => p && (p.arrival !== c.arrival || p.departure !== c.departure || p.tz !== c.tz),
          )
        ) {
          const problem = legOrderProblem(c as unknown as City);
          if (problem) throw new Error(problem);
        }
      }
    }
    (merged as unknown as Record<string, Row[]>)[table] = out;
  }

  // Photos: union, minus explicit tombstones.
  const dead = new Map(
    merged.kv
      .filter((r) => r.key.startsWith(TOMBSTONE))
      .map((r) => [r.key.slice(TOMBSTONE.length), Number(r.value)]),
  );
  for (const row of merged.kv) {
    const l = docLink(row);
    if (!l || l.off || !dead.has(l.docId)) continue;
    const newUse = base && descends && !base.kv.some((r) => r.key === row.key && same(r, row));
    if (
      (newUse || l.at > dead.get(l.docId)!) &&
      merged.trips.some((t) => t.id === l.tripId) &&
      (l.kind === 'need' || merged.expenses.some((e) => e.id === l.ref && e.tripId === l.tripId))
    )
      dead.delete(l.docId);
  }
  const resolutions = new Set(
    merged.kv
      .filter((r) => r.key.startsWith(RESOLVED_CONFLICT))
      .map((r) => r.key.slice(RESOLVED_CONFLICT.length)),
  );
  merged.kv = merged.kv.filter((r) => {
    if (r.key.startsWith(CONFLICT) && resolutions.has(r.key.slice(CONFLICT.length))) return false;
    const link = docLink(r);
    return link
      ? link.off || !dead.has(link.docId)
      : !r.key.startsWith(TOMBSTONE) || dead.has(r.key.slice(TOMBSTONE.length));
  });
  const photos = new Map((remote?.photosMeta ?? []).map((p) => [p.id, p]));
  for (const p of local.photosMeta) photos.set(p.id, originalIdentity(p, photos.get(p.id)));
  merged.photosMeta = [...photos.values()].filter((p) => !dead.has(p.id));
  alignMomentPhotos(merged);

  // A record may outlive its trip (added on one device while the trip was
  // deleted on another). Keep the trip rather than orphan the new data.
  const tripIds = new Set(merged.trips.map((t) => t.id));
  const allTrips = [...(remote?.trips ?? []), ...(base?.trips ?? []), ...local.trips];
  for (const row of [
    ...merged.cities,
    ...merged.stops,
    ...merged.expenses,
    ...(merged.moments ?? []),
    ...merged.photosMeta,
  ]) {
    if (tripIds.has(row.tripId)) continue;
    const trip = allTrips.find((t) => t.id === row.tripId);
    if (trip) {
      merged.trips.push(trip);
      tripIds.add(trip.id);
    }
  }

  return { merged, conflicts };
}

/**
 * How many records differ between two record sets. With `toSend`, photos `b`
 * has and `a` lacks don't count: photos are union-only, so lacking one is
 * never something to push (it may just be unfetchable from the NAS).
 */
export function alignMomentPhotos(records: Pick<SyncRecords, 'moments' | 'photosMeta'>): void {
  const moments = new Map(records.moments?.map((m) => [m.id, m]));
  records.photosMeta = records.photosMeta.map((photo) => {
    const moment = photo.momentId ? moments.get(photo.momentId) : undefined;
    return moment && moment.tripId === photo.tripId ? { ...photo, stopId: moment.stopId } : photo;
  });
}

export function countDifferences(a: SyncRecords, b: SyncRecords | null, toSend = false): number {
  let n = 0;
  for (const table of [...SYNC_TABLES, 'photosMeta'] as const) {
    const key = keyOf(table);
    const A = byKey(a[table] as unknown as Row[] | undefined, key);
    const B = byKey(b?.[table] as Row[] | undefined, key);
    const ids = toSend && table === 'photosMeta' ? A.keys() : new Set([...A.keys(), ...B.keys()]);
    for (const id of ids) {
      if (!same(A.get(id), B.get(id))) n += 1;
    }
  }
  return n;
}
