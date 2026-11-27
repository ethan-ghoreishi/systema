import type { Table } from 'dexie';
import { validateBackup, validateTripOwnership } from './backup-validation';
import {
  RECOVERY_COPY,
  checkOriginal,
  damagedCopy,
  outstandingPhotos,
  photoRef,
  photoRefs,
  photoTime,
  rememberOriginals,
  originalIdentityPatch,
  placeMomentPhotos,
  retainOriginalIdentity,
  settleOriginals,
  setOutstanding,
  storeRecoveredPhoto,
} from './photos';
import { blobFormat, photoFormat } from './photo-format';
import { GONE, visitedPlaces, zoneOf, compareMoments, momentWhen } from './moments';
import { instantToWall, wallLabel } from './tz';
import { isZip, unzip, verifyZip, zip } from './zip';
import {
  db,
  type City,
  type Expense,
  type FxRate,
  type Moment,
  type Opportunity,
  type Photo,
  type Stop,
  type Trip,
} from './db';
import { formatDateRange } from './format';
import { formatSheetDate } from './sheet';
import { realExpenses, tripTotalGBP, categorySummary } from './expenses';
import {
  derivedTripFields,
  legOrderProblem,
  tripDateSources,
  tripDisplayName,
  tripShape,
} from './trip-shape';
import { formatGBP } from './money';
import {
  CONFLICT,
  RESOLVED_CONFLICT,
  DOC_LINK,
  TOMBSTONE,
  coupledGroups,
  originalIdentity,
  docLink,
  isLocalKey,
  same,
  splitNotes,
  type DocLink,
  type PhotoMeta,
  type SyncRecords,
  type SyncTable,
} from './sync';

/**
 * Trip pack (Markdown) + the prefilled journaling prompt, and a full JSON
 * backup/import for device portability. The pack is plain text out; the JSON is
 * for your own backup, not an AI contract.
 */

/** Minimal photo info the pack needs (no blobs). */
export interface PackPhoto {
  id: string;
  stopId: string | null;
  momentId?: string | null;
  kind: Photo['kind'];
  takenAt?: number;
  createdAt: number;
}

export interface ManifestEntry {
  n: number;
  id: string;
  ref: string;
  city: string;
  place: string;
  when: string;
}

/** 'Fri 16 Oct, 14:32' in the zone of the city it happened in. */
function localStamp(t: number, tz?: string): string {
  return wallLabel(instantToWall(t, tz));
}

/**
 * The photographs to attach to Claude, numbered in the order they were
 * taken, each with its stable reference (P-xxxxxx, longer where six hex
 * digits would be shared by two of them), city and place. Receipts
 * stay out.
 */
export function photoManifest(
  photos: PackPhoto[],
  stops: Stop[],
  moments: Moment[],
  cities: City[],
): ManifestEntry[] {
  const stopById = new Map(stops.map((s) => [s.id, s]));
  const momentById = new Map(moments.map((m) => [m.id, m]));
  const cityById = new Map(cities.map((c) => [c.id, c]));
  // References are chosen over the whole set, so no two in one pack collide.
  const refs = photoRefs(photos.map((p) => p.id));
  return photos
    .filter((p) => p.kind !== 'receipt')
    .sort((a, b) => photoTime(a) - photoTime(b) || a.id.localeCompare(b.id))
    .map((p, i) => {
      const m = p.momentId ? momentById.get(p.momentId) : undefined;
      const s = p.stopId ? stopById.get(p.stopId) : undefined;
      const place = m ?? s;
      const city = cityById.get((m?.cityId ?? s?.cityId) || '');
      return {
        n: i + 1,
        id: p.id,
        ref: refs.get(p.id)!,
        city: city?.name ?? '',
        place: m?.title ?? s?.name ?? (p.kind === 'cover' ? 'Trip' : 'Unassigned'),
        when: localStamp(photoTime(p), place ? zoneOf(place, cities) : undefined),
      };
    });
}

export interface PackInput {
  trip: Trip;
  cities: City[];
  stops: Stop[];
  expenses: Expense[];
  photos: PackPhoto[];
  moments?: Moment[];
}

/** Shared with both journal prompts: the same place-only history as Visited. */
function visitedPlaceLines(stops: Stop[], cities: City[]): string[] {
  const history = visitedPlaces(stops, cities);
  if (!history.timed.length && !history.untimed.length) return [];
  const leg = (s: Stop) => cities.find((c) => c.id === s.cityId)?.name ?? s.legName ?? 'Unassigned';
  const lines = ['## Places visited', ''];
  if (history.timed.length) {
    lines.push(
      '### Recorded visit times',
      '',
      'In recorded time order.' +
        (history.untimed.length
          ? ' Numbering covers these places only; untimed visits may fall anywhere.'
          : '') +
        ' A tap records the marking time unless corrected.',
      '',
    );
    history.timed.forEach((s, i) =>
      lines.push(`${i + 1}. ${localStamp(s.visitedAt!, zoneOf(s, cities))}, ${s.name} (${leg(s)})`),
    );
    lines.push('');
  }
  if (history.untimed.length) {
    lines.push(
      '### Visit time unknown',
      '',
      'Grouped by leg, listed in planned order for reference. Actual visit order is unknown.',
      '',
    );
    for (const group of history.untimed) {
      const label = group.key?.startsWith(GONE)
        ? `${group.key.slice(GONE.length)} (leg deleted)`
        : (cities.find((c) => c.id === group.key)?.name ?? 'Unassigned');
      lines.push(`#### ${label}`, '');
      for (const s of group.stops) lines.push(`- ${s.name}`);
      lines.push('');
    }
  }
  return lines;
}

/**
 * Build the trip pack Markdown. Pure given the trip's data.
 *
 * Photos are listed in a numbered manifest (reference, place, time), not
 * embedded: base64 images would bloat the file far past what can be pasted
 * into a chat. The photos themselves are attached in Claude in the same order.
 */
export function buildTripPack({
  trip,
  cities,
  stops,
  expenses,
  photos,
  moments = [],
}: PackInput): string {
  const lines: string[] = [];
  lines.push(`# Trip pack: ${tripDisplayName(trip, cities)}`, '');
  lines.push(`**Shape:** ${tripShape(trip, cities).label}  `);
  lines.push(`**Dates:** ${formatDateRange(trip.startDate, trip.endDate)}  `);
  lines.push(`**Party:** ${trip.partySize}`, '');

  if (trip.planText.trim()) {
    lines.push('## Plan', '', trip.planText.trim(), '');
  }

  const cityById = new Map(cities.map((c) => [c.id, c]));
  const orderedStops = [...stops].sort((a, b) => a.order - b.order);
  const manifest = photoManifest(photos, stops, moments, cities);
  const refsFor = (pred: (p: PackPhoto) => boolean) =>
    manifest.filter((e) => pred(photos.find((p) => p.id === e.id)!)).map((e) => e.ref);

  for (const offPlan of [false, true]) {
    const group = orderedStops.filter((s) => !!s.offPlan === offPlan);
    if (!group.length) continue;
    lines.push(
      offPlan ? '## Retained places (off the current route)' : '## Stops (planned order)',
      '',
    );
    for (const s of group) {
      lines.push(`### ${s.name}${s.visited ? ' (visited)' : ''}`);
      if (s.guide?.anchor) lines.push(`Anchor: ${s.guide.anchor}`);
      for (const item of s.checklist) lines.push(`- [${item.done ? 'x' : ' '}] ${item.text}`);
      if (s.notes.trim()) lines.push('', s.notes.trim());
      const refs = refsFor((p) => p.stopId === s.id && !p.momentId);
      if (refs.length)
        lines.push('', `_${refs.length} photo${refs.length > 1 ? 's' : ''}: ${refs.join(', ')}_`);
      lines.push('');
    }
  }

  const stopName = new Map(stops.map((s) => [s.id, s.name]));
  lines.push(...visitedPlaceLines(stops, cities));

  if (moments.length) {
    lines.push(
      '## Moments (recorded time order)',
      '',
      'Moments are observations, experiences or discovered sites. A link to a place is context, not proof of its visit time. Approximate dates are estimates; unknown event times are listed last and imply no chronology.',
      '',
    );
    for (const m of [...moments].sort(compareMoments)) {
      const c = cityById.get(m.cityId ?? '');
      const refs = refsFor((p) => p.momentId === m.id);
      const bits = [
        `- ${momentWhen(m, cities)}${c ? `, ${c.name}` : ''}: **${m.title}**`,
        m.note ? `. ${m.note}` : '',
        m.stopId && stopName.get(m.stopId) ? ` (at ${stopName.get(m.stopId)})` : '',
        refs.length ? ` [photos: ${refs.join(', ')}]` : '',
      ];
      lines.push(bits.join(''));
    }
    lines.push('');
  }

  if (manifest.length) {
    lines.push('## Photos (attached in this order)', '');
    for (const e of manifest) {
      const where = [e.city, e.place].filter(Boolean).join(', ');
      lines.push(`${e.n}. [photo: ${e.ref}] ${where}, ${e.when}`);
    }
    lines.push('');
  }

  const real = realExpenses(expenses);
  if (real.length) {
    lines.push('## Expenses', '');
    lines.push(`**Total:** ${formatGBP(tripTotalGBP(expenses))}`, '');
    for (const c of categorySummary(expenses)) {
      lines.push(`- ${c.category}: ${formatGBP(c.total)}`);
    }
    lines.push('');
  }

  return `${lines.join('\n').trim()}\n`;
}

// The journaling prompt from the brief's appendix. Plain UK English, no em-dashes.
// The [photo: P-xxxxxx] placeholder contract matches src/lib/journal.ts, which
// swaps the placeholders for the real stored photographs when the journal is
// rendered — by stable reference, so duplicates and off-plan places are safe.
export const JOURNAL_PROMPT =
  'You are helping me write a post-trip journal in my City Systems Playbook style. ' +
  'Using the trip pack below (plan, places visited, recorded visit times, Moments, photos list, expense summary), ' +
  'write a debrief that states my city thesis, tests it against what I actually saw, gives a ' +
  'short reading of the main places I visited, draws the London and Esfahan contrasts, and ends with a ' +
  'brief counterfactual on what I would do differently. Plain UK English, no em-dashes. ' +
  'Treat unvisited stops as plans, not experiences. Use recorded visit times where available. Untimed places are grouped by leg and listed in planned order for reference, not actual chronology. ' +
  'Never infer a visit time from a linked Moment, a ticket, an expense or the plan. Ask me if missing chronology matters. ' +
  'Never infer event times for untimed Moments or treat approximate dates as exact. Moments may be observations at a stop, standalone experiences or discovered sites. Weave them naturally into the story without treating each as a separate place visit. ' +
  'I have attached my photographs in the order of the Photos section, which gives each one a reference ' +
  'such as P-3f9a1c, with where and when it was taken. Where a photograph would naturally illustrate ' +
  'the narrative, insert a placeholder on its own line exactly as listed, for example [photo: P-3f9a1c]. ' +
  'Use each reference at most once and only references from the list. My app replaces them with the ' +
  'real photographs. Trip pack:';

export function buildJournalingPrompt(pack: string): string {
  return `${JOURNAL_PROMPT}\n\n${pack}`;
}

/**
 * Journal-reconstruction prompt for trips that predate the app (imported from
 * the expense ledger, no plan/notes/photos). The expense trail is the memory
 * scaffold: Claude interviews first, then writes the journal in house style.
 */
export function buildMemoryPrompt(
  trip: Trip,
  cities: City[],
  stops: Stop[],
  expenses: Expense[],
  moments: Moment[] = [],
): string {
  const real = realExpenses(expenses);
  const lines: string[] = [];

  lines.push(
    'You are helping me reconstruct and write a post-trip journal in my City Systems Playbook ' +
      'style for a trip taken before I kept notes. Work in two steps.',
    '',
    '**Step 1 - interview me.** Using the expense trail and visited places below as the memory ' +
      'scaffold, ask me 6-8 sharp, specific questions, then wait for my answers. Cover: my one-line ' +
      'thesis of how the city works; a concrete moment at each main visited place; what the streets ' +
      'and people did that London would not do; where Esfahan or Iranian instincts surfaced; the ' +
      'food situation (coeliac-safe vegetarian, grocery-first); one thing that surprised us; one ' +
      'thing we would do differently.',
    '',
    '**Step 2 - after I answer,** write the debrief: state the city thesis, test it against what I ' +
      'recalled, give a short reading of each main stop, draw the London and Esfahan contrasts, and ' +
      'end with a brief counterfactual. Plain UK English, no em-dashes. We travel as a party of ' +
      `${trip.partySize}.`,
    '',
    `## Trip`,
    '',
    `Destination: ${tripDisplayName(trip, cities)}`,
    `Dates: ${formatDateRange(trip.startDate, trip.endDate)}`,
    '',
  );

  const places = visitedPlaceLines(stops, cities);
  lines.push(...places);
  // This prompt rebuilds a trip from its expense trail, so dates are clues by
  // design: they must stay labelled as inferred, not become recorded visits.
  lines.push(
    (places.length ? 'Visit times may be missing or reflect a late marking. ' : '') +
      'Treat ticket and expense dates as clues to the order, never as recorded visit times: say when an order is your inference, and ask me when it matters.',
    '',
  );

  if (moments.length) {
    lines.push('## Moments (recorded time order)', '');
    for (const m of [...moments].sort(compareMoments)) {
      const place = stops.find((s) => s.id === m.stopId)?.name;
      const leg = cities.find((c) => c.id === m.cityId)?.name ?? m.legName;
      lines.push(
        `- ${momentWhen(m, cities)}${leg ? `, ${leg}` : ''}: ${m.title}${m.note ? `. ${m.note}` : ''}${place ? ` (at ${place})` : ''}`,
      );
    }
    lines.push(
      'Moments provide context, not a visit time for a linked place. Approximate dates are estimates; unknown event times are listed last and imply no chronology.',
      '',
    );
  }

  if (real.length) {
    lines.push(`## Expense trail (total ${formatGBP(tripTotalGBP(real))})`, '');
    for (const e of real) {
      const what = e.description || e.subcategory;
      lines.push(
        `- ${formatSheetDate(e.date)} ${e.category} / ${e.subcategory}: ${what} (${formatGBP(e.amountGBP)})`,
      );
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

// ---- Full JSON backup / import ----

export interface BackupPhoto {
  meta: Omit<Photo, 'blob'>;
  dataUrl: string;
}

export interface Backup {
  app: 'systema';
  version: number;
  exportedAt: string;
  trips: Trip[];
  cities: City[];
  stops: Stop[];
  expenses: Expense[];
  /** Off-plan moments (absent in backups from older versions). */
  moments?: Moment[];
  /** Destinations being compared (absent in backups from older versions). */
  opportunities?: Opportunity[];
  fxRates: FxRate[];
  /** Synced key/value rows (edit conflicts, photo tombstones). Never device settings. */
  settings: { key: string; value: unknown }[];
  photos: BackupPhoto[];
  /** Photo records without blobs (data snapshots) — lets a restoring device
   *  know which photo files to fetch from the NAS and how to re-link them. */
  photosMeta?: Omit<Photo, 'blob'>[];
  /** NAS sync lineage (absent on file backups and older snapshots). */
  sync?: SyncMeta;
}

export interface SyncMeta {
  /** This snapshot's id. */
  id: string;
  device: string;
  deviceName: string;
  at: number;
  /** Ids of the snapshots this one was merged from, newest last (capped). */
  history: string[];
  /**
   * How much of each device's work this snapshot includes: one counter per
   * device, raised only by that device and carried forward by every merge.
   * `history` answers the same question but only for its last 200 snapshots,
   * so a device that has been away longer than that falls off the end of it;
   * this holds for any absence, and costs one small number per device.
   * Absent on snapshots from versions before it existed.
   */
  clock?: Record<string, number>;
}

/** The highest counter each device reaches across the given clocks. */
export function mergeClocks(
  ...clocks: (Record<string, number> | undefined)[]
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const clock of clocks)
    for (const [device, n] of Object.entries(clock ?? {}))
      if (typeof n === 'number' && Number.isFinite(n)) out[device] = Math.max(out[device] ?? 0, n);
  return out;
}

/**
 * Whether `remote` is known to include everything in `base`: the same
 * snapshot, one that lists it among its ancestors, or one whose counters all
 * reach `base`'s. Only then may an absence on the remote side be read as a
 * deletion (see sync.ts), so every test here has to be certain; being unsure
 * costs nothing but a union.
 */
export function descendsFrom(base: Backup, remote: Backup | null): boolean {
  if (!remote) return false;
  if (base === remote) return true;
  if (!base.sync || !remote.sync) return false;
  if (remote.sync.id === base.sync.id || remote.sync.history.includes(base.sync.id)) return true;
  const [mine, theirs] = [base.sync.clock, remote.sync.clock];
  if (!mine || !theirs) return false;
  return Object.entries(mine).every(([device, n]) => (theirs[device] ?? 0) >= n);
}

/** The syncable record sets of a backup or snapshot. */
export function toRecords(b: Backup): SyncRecords {
  return {
    trips: b.trips,
    cities: b.cities,
    stops: b.stops,
    expenses: b.expenses,
    moments: b.moments,
    opportunities: b.opportunities,
    kv: b.settings.filter((r) => !isLocalKey(r.key)),
    photosMeta: b.photosMeta ?? b.photos.map((p) => p.meta),
  };
}

/** Own bytes, typed by what they are rather than what a file name or older copy said. */
function typed(buf: ArrayBuffer, declared: string): Blob {
  return new Blob([buf], { type: photoFormat(new Uint8Array(buf).subarray(0, 32), declared).mime });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const blob = await (await fetch(dataUrl)).blob();
  return typed(await blob.arrayBuffer(), blob.type);
}

export const BACKUP_JSON = 'systema-backup.json';

const README = `systema backup

systema-backup.json  trips, legs, stops, expenses, journals (all text)
photos/              every photo, ticket and receipt, as an ordinary image or
                     PDF file named by its id

Restore: systema -> Settings -> Restore from a backup file, and pick this .zip.
Restoring only adds what the device doesn't already have.
`;

/**
 * One stored original's bytes, read when its turn comes (see ZipEntry.data),
 * with the Blob they were read from. WebKit fails a stored Blob's read now and
 * then, and then allows it, so a failed read is retried on a fresh copy of
 * the record. Null once the record has gone.
 */
async function readOriginal(id: string): Promise<{ blob: Blob; buf: ArrayBuffer } | null> {
  for (let attempt = 0; ; attempt += 1) {
    const photo = await db.photos.get(id);
    if (!photo) return null;
    try {
      return { blob: photo.blob, buf: await photo.blob.arrayBuffer() };
    } catch (err) {
      if (attempt >= 2) throw err;
    }
  }
}

/**
 * Full backup as a ZIP: the data snapshot plus every photo as its own file.
 * The data is read in one transaction (a consistent copy); each photo's bytes
 * are read only when its turn comes, so a library of thousands costs about
 * one photo's worth of memory, and a transient read failure retries instead
 * of losing the whole backup.
 *
 * What goes in for an original is checked against that snapshot's own record
 * of it as it goes in — not against the row as it stood a moment earlier — so
 * the file and the record beside it describe the same bytes. A copy that is
 * not (damaged here, or replaced since the snapshot) is left out and named,
 * and its record still goes in, so a restore says it is missing instead of
 * presenting other bytes as the photo. The data file is written last, once
 * that is known.
 */
export async function buildZipBackup(
  onProgress?: (done: number, total: number) => void,
  /** Told of each original left out because its stored bytes are not the ones recorded. */
  onDamaged?: (meta: PhotoMeta) => void,
  /** Told of each original the backup lists that this device does not hold. */
  onAbsent?: (meta: PhotoMeta) => void,
  onUnverified?: (meta: PhotoMeta) => void,
): Promise<Blob> {
  const names: { id: string; type: string }[] = [];
  const data = await db.transaction(
    'r',
    [
      db.trips,
      db.cities,
      db.stops,
      db.expenses,
      db.moments,
      db.opportunities,
      db.fxRates,
      db.kv,
      db.photos,
    ],
    async () => {
      const data = await buildDataBackup();
      await db.photos.each((p) => names.push({ id: p.id, type: p.blob.type }));
      return data;
    },
  );
  const recorded = new Map((data.photosMeta ?? []).map((m) => [m.id, m]));
  // Listed, and not here to put in: said, never presented as complete.
  const held = new Set(names.map((n) => n.id));
  for (const m of recorded.values()) if (!held.has(m.id)) onAbsent?.(m);
  // Named for what the bytes are, not what an older copy called them (a HEIC
  // synced or restored before this version is typed JPEG). Read after the
  // snapshot: waiting on a Blob inside it could let its transaction commit.
  const files: { id: string; ext: string }[] = [];
  for (const n of names) {
    const p = await db.photos.get(n.id);
    files.push({
      id: n.id,
      ext: (p ? await blobFormat(p.blob) : photoFormat(new Uint8Array(), n.type)).ext,
    });
  }
  let leftOut = 0;
  const original = async (id: string): Promise<Blob | null> => {
    const read = await readOriginal(id);
    // Deleted between the snapshot and reaching this one. Refusing is the only
    // honest answer: an empty file in the archive would look like a photo.
    if (!read)
      throw new Error(
        `Photo ${photoRef(id)} was deleted while the backup was being prepared. Try again.`,
      );
    const meta = recorded.get(id)!;
    const check = await checkOriginal(read.buf, meta);
    if (check === 'unverified') onUnverified?.(meta);
    if (!damagedCopy(check)) return read.blob;
    leftOut += 1;
    onDamaged?.(meta);
    return null;
  };
  return zip(
    [
      { name: 'README.txt', data: new Blob([README]) },
      ...files.map(({ id, ext }) => ({ name: `photos/${id}.${ext}`, data: () => original(id) })),
      {
        name: BACKUP_JSON,
        data: async () => {
          // A version that predates document links would restore the
          // documents and drop what each is for, and one that predates
          // outstanding originals would drop a record whose file is not here.
          // It refuses anything but version 1 before writing a thing.
          if (
            leftOut ||
            data.settings.some((r) =>
              [DOC_LINK, TOMBSTONE, CONFLICT, RESOLVED_CONFLICT].some((prefix) =>
                r.key.startsWith(prefix),
              ),
            )
          )
            data.version = 2;
          return new Blob([JSON.stringify(data)], { type: 'application/json' });
        },
      },
    ],
    { onProgress },
  );
}

/**
 * Read a backup file — a ZIP from this version, or a JSON file from earlier
 * ones — checking every checksum and the data's shape before anything is
 * written. Photos come back as lazy slices of the file.
 */
export async function readBackupFile(
  file: Blob,
  onProgress?: (done: number, total: number) => void,
): Promise<{ backup: Backup; files: Map<string, Blob> }> {
  if (await isZip(file)) {
    const entries = await unzip(file);
    await verifyZip(entries, onProgress);
    const json = entries.find((e) => e.name === BACKUP_JSON);
    if (!json) throw new Error(`Not a systema backup: ${BACKUP_JSON} is missing.`);
    const backup = JSON.parse(await json.data.text());
    validateBackup(backup);
    // Only a first guess: the bytes decide when the photo is copied in (importBackup).
    const types: Record<string, string> = {
      jpg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      heic: 'image/heic',
      heif: 'image/heif',
      pdf: 'application/pdf',
    };
    const files = new Map(
      entries
        .filter((e) => e.name.startsWith('photos/'))
        .map((e) => {
          const [, id, ext] = e.name.match(/^photos\/(.+)\.([^.]+)$/) ?? [];
          return [id ?? e.name, e.data.slice(0, e.data.size, types[ext] ?? '')] as const;
        }),
    );
    return { backup, files };
  }
  let backup: unknown;
  try {
    backup = JSON.parse(await file.text());
  } catch {
    throw new Error('That file is not a systema backup (.zip or .json).');
  }
  validateBackup(backup);
  return { backup, files: new Map() };
}

/**
 * A data-only snapshot (no photo blobs) for the opportunistic NAS push — small
 * enough to send after every change. Photos travel separately, one file each.
 */
export async function buildDataBackup(): Promise<Backup> {
  // Photo rows are streamed, not collected: a device holds gigabytes of them
  // and only the metadata is wanted, so one blob is alive at a time.
  const photosMeta: Omit<Photo, 'blob'>[] = [];
  let unheld = false;
  const [trips, cities, stops, expenses, moments, opportunities, fxRates, settings] =
    await db.transaction(
      'r',
      [
        db.trips,
        db.cities,
        db.stops,
        db.expenses,
        db.moments,
        db.opportunities,
        db.fxRates,
        db.kv,
        db.photos,
      ],
      async () => {
        const rows = await Promise.all([
          db.trips.toArray(),
          db.cities.toArray(),
          db.stops.toArray(),
          db.expenses.toArray(),
          db.moments.toArray(),
          db.opportunities.toArray(),
          db.fxRates.toArray(),
          db.kv
            .where('key')
            .below(RECOVERY_COPY)
            .or('key')
            .above(RECOVERY_COPY + '\uffff')
            .toArray(),
        ]);
        const waiting = await outstandingPhotos();
        const held = new Set<string>();
        await db.photos.each(({ blob: _blob, ...meta }) => {
          held.add(meta.id);
          const expected = waiting[meta.id];
          photosMeta.push(originalIdentity(meta, expected));
          if (expected) unheld = true;
        });
        // Listed elsewhere and not here yet: still listed, never dropped.
        for (const meta of Object.values(waiting))
          if (!held.has(meta.id)) {
            photosMeta.push(meta);
            unheld = true;
          }
        return rows;
      },
    );

  return {
    app: 'systema',
    // A version from before outstanding originals keeps only the ones it can
    // fetch, and its next copy — a file, or a push to any receiver before
    // version 4 — would forget the rest and what each is for. It refuses
    // anything but version 1 before writing a thing, so such a copy says 2.
    version:
      unheld ||
      settings.some((r) => r.key.startsWith(DOC_LINK)) ||
      photosMeta.some((p) => p.kind === 'receipt' && !p.expenseId)
        ? 2
        : 1,
    exportedAt: new Date().toISOString(),
    trips,
    cities,
    stops,
    expenses,
    moments,
    opportunities,
    fxRates,
    settings: settings.filter((r) => !isLocalKey(r.key)),
    photos: [],
    photosMeta,
  };
}

export interface ImportResult {
  trips: number;
  /** Legs (cities) added. A backup whose only missing record is a leg still restores. */
  cities: number;
  stops: number;
  expenses: number;
  moments: number;
  opportunities: number;
  photos: number;
  /** Records already on this device whose content differs from the backup (kept as they are). */
  differing: number;
  /** Existing records whose blank fields were filled in from the backup (fillEmpty only). */
  filled: number;
  /** Photos listed in the backup whose file is missing from it. */
  missingPhotos: number;
  /** Photo files in the backup that are not the original recorded for them: never stored. */
  damagedPhotos: number;
  unverifiedPhotos: number;
  strongerIdentities: number;
  recoveryNeeded: number;
  decisions: number;
  /** What documents are for (a booking, a payment), added. */
  links: number;
  /**
   * Originals this restore means to bring back and has not stored (absent from
   * the file, not the original's bytes, or not reached): still listed, for the
   * NAS or another backup to fill.
   */
  outstanding: PhotoMeta[];
}

/** A restore that stopped part-way: the records and the photos already saved are kept. */
export class PartialRestoreError extends Error {
  constructor(
    readonly result: ImportResult,
    cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : String(cause));
  }
}

/** Status-message tail: flag edits that didn't transfer, stay quiet when identical. */
export function importNote(r: ImportResult): string {
  return (
    (r.recoveryNeeded
      ? ` ${r.recoveryNeeded} held photo(s) could not be verified against the recorded original. The held copy is kept, and recovery requires verified bytes.`
      : '') +
    (r.decisions ? ` ${r.decisions} saved deletion or conflict decision(s).` : '') +
    (r.filled ? ` ${r.filled} existing record(s) had blank fields filled in.` : '') +
    (r.differing
      ? ` ${r.differing} record(s) on this device differ from the backup and stay as they are.`
      : '') +
    (r.strongerIdentities
      ? ` This file supplies a stronger identity for ${r.strongerIdentities} stored original(s).`
      : '') +
    (r.unverifiedPhotos
      ? ` ${r.unverifiedPhotos} photo file(s) could not be verified against a digest.`
      : '') +
    (r.missingPhotos ? ` ${r.missingPhotos} photo file(s) were missing from the backup.` : '') +
    (r.damagedPhotos
      ? ` ${r.damagedPhotos} photo file(s) in the backup are not the original that was saved, and are left out.`
      : '')
  );
}

/**
 * A field counts as blank when there is nothing in it: absent, null, an empty
 * string or an empty list. (A merge is stricter — there, clearing a field is
 * an edit to be weighed, not an absence to fill.)
 */
const blank = (v: unknown): boolean =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * The backup's values for fields this device has left blank. Filling only
 * those can never displace information, which is what makes `fillEmpty` safe
 * to offer alongside the add-only rule. Identity never moves.
 */
export function blankFieldPatch<T extends object>(
  existing: T,
  incoming: T,
  /** Which records these are: fields that only mean something together fill together. */
  table?: SyncTable,
): Partial<T> {
  const have = existing as Record<string, unknown>;
  const from = incoming as Record<string, unknown>;
  // A group (an amount with its currency and rate, a pin's two halves, a
  // leg's arrival, departure and zone) is filled only where every part of it
  // here is blank or already the backup's, and then whole from the backup: the
  // result is the backup's own group, never one part of the backup's beside
  // another part of this one's.
  const groups = table ? coupledGroups(table, [have, from]) : [];
  const groupOf = new Map(groups.flatMap((g) => g.map((k) => [k, g] as const)));
  const patch: Record<string, unknown> = {};
  const seen = new Set<string>();
  for (const key of Object.keys(from)) {
    if (key === 'id' || key === 'tripId' || key === 'createdAt' || key === 'updatedAt') continue;
    if (seen.has(key)) continue;
    const g = groupOf.get(key) ?? [key];
    for (const k of g) seen.add(k);
    if (!g.every((k) => blank(have[k]) || same(have[k], from[k]))) continue;
    // Only what is blank here is written: the rest is already the backup's.
    for (const k of g) if (blank(have[k]) && !blank(from[k])) patch[k] = from[k];
  }
  // The rate line in an expense's notes belongs to the backup's money, which
  // this record does not take: only the words beside it come.
  if (table === 'expenses' && typeof patch.notes === 'string' && !('amountGBP' in patch)) {
    const { text } = splitNotes(patch.notes);
    if (text.trim()) patch.notes = text;
    else delete patch.notes;
  }
  if (table === 'cities' && legOrderProblem({ ...have, ...patch } as unknown as City)) {
    delete patch.arrival;
    delete patch.departure;
    delete patch.tz;
  }
  return patch as Partial<T>;
}

/**
 * Add missing records only: a backup can never overwrite this device's data.
 * `files` holds a ZIP backup's photos by id. With `dryRun`, nothing is
 * written and the result says what an import would do.
 *
 * `fillEmpty` additionally writes the backup's values into fields an existing
 * record has left blank (see `blankFieldPatch`) — never over anything already
 * there. It is how a reconstructed journal reaches a trip that already exists.
 */
export async function importBackup(
  data: Backup,
  files = new Map<string, Blob>(),
  { dryRun = false, fillEmpty = false } = {},
): Promise<ImportResult> {
  validateBackup(data);
  // Blob decoding is asynchronous work outside IndexedDB. Doing it inside the
  // write transaction can let that transaction commit before all photos arrive.
  // Every file is put to its record first, one at a time, so what is damaged is
  // known (and said) before anything is written.
  const waitingBefore = await outstandingPhotos();
  const described = new Map<string, PhotoMeta>();
  for (const meta of [...(data.photosMeta ?? []), ...data.photos.map((p) => p.meta)]) {
    described.set(
      meta.id,
      originalIdentity(meta, described.get(meta.id) ?? waitingBefore[meta.id]),
    );
  }
  for (const meta of described.values()) {
    const held = await db.photos.get(meta.id);
    if (held) described.set(meta.id, originalIdentity(meta, held));
  }
  const verified = new Set<string>();
  const unverified = new Set<string>();
  const damaged = new Set<string>();
  const inspect = async (buf: ArrayBuffer, meta: PhotoMeta) => {
    const check = await checkOriginal(buf, meta);
    if (check === 'ok') verified.add(meta.id);
    if (check === 'unverified') unverified.add(meta.id);
    if (damagedCopy(check)) damaged.add(meta.id);
    return !damagedCopy(check);
  };
  const legacy: Photo[] = [];
  for (const p of data.photos) {
    const meta = described.get(p.meta.id)!;
    const blob = await dataUrlToBlob(p.dataUrl);
    if (await inspect(await blob.arrayBuffer(), meta))
      legacy.push({ ...meta, blob, backedUp: false });
  }
  const metas = data.photosMeta ?? [];
  const embeddedIds = new Set(data.photos.map((p) => p.meta.id));
  const zipPhotos: Photo[] = [];
  for (const { id } of metas) {
    const meta = described.get(id)!;
    const blob = files.get(id);
    if (blob && (!dryRun || (await inspect(await blob.arrayBuffer(), meta))))
      zipPhotos.push({ ...meta, blob, backedUp: false });
  }
  // Originals deleted here on purpose, found when the restore begins: only
  // their own bytes, proven to be the original, undo that (or the trip they
  // belong to being restored around them). Each id keeps the tombstone it had,
  // so a deletion made while the restore runs is told apart and stands.
  const revive = new Map<string, unknown>();
  // What each of those was for, written with it once its bytes are stored.
  const reviveLinks: { key: string; value: DocLink }[] = [];
  let zipToAdd: Photo[] = [];
  const repair = new Set<string>();
  const result: ImportResult = {
    trips: 0,
    cities: 0,
    stops: 0,
    expenses: 0,
    moments: 0,
    opportunities: 0,
    photos: 0,
    differing: 0,
    filled: 0,
    missingPhotos: metas.filter((m) => !files.has(m.id) && !embeddedIds.has(m.id)).length,
    damagedPhotos: damaged.size,
    unverifiedPhotos: unverified.size,
    strongerIdentities: 0,
    recoveryNeeded: 0,
    decisions: 0,
    links: 0,
    outstanding: [],
  };
  const ownedElsewhere = () => {
    throw new Error('Backup IDs belong to different trips on this device. No data imported.');
  };
  await db.transaction(
    dryRun ? 'r' : 'rw',
    [
      db.trips,
      db.cities,
      db.stops,
      db.expenses,
      db.moments,
      db.opportunities,
      db.fxRates,
      db.kv,
      db.photos,
    ],
    async () => {
      // What the backup's records point at must be of their own trip here
      // too: the backup is checked on its own, but an id it names may already
      // be another trip's on this device — held, or still to come — and the
      // result would be a copy of the data that every device refuses.
      const local = toRecords(await buildDataBackup());
      validateTripOwnership([local, { ...toRecords(data), photosMeta: [...described.values()] }]);
      const localMeta = new Map(local.photosMeta.map((m) => [m.id, m]));
      const waiting = await outstandingPhotos();
      const here = new Set(await db.photos.toCollection().primaryKeys());
      for (const m of described.values()) {
        const held = localMeta.get(m.id);
        const current = originalIdentity(m, held ?? waiting[m.id]);
        if (current.sha256 !== m.sha256 || current.bytes !== m.bytes)
          throw new Error('The recorded original changed during restore. Choose the file again.');
        if (!held || !here.has(m.id)) continue;
        const patch = waiting[m.id] ? current : originalIdentityPatch(held, current);
        if (!patch) continue;
        if (await retainOriginalIdentity(m.id, patch, dryRun)) {
          result.strongerIdentities++;
          delete waiting[m.id];
        } else {
          repair.add(m.id);
          here.delete(m.id);
          waiting[m.id] = current;
          result.recoveryNeeded++;
        }
      }

      async function addMissing<T extends object>(
        table: Table<T, string>,
        rows: T[],
        key: (row: T) => string,
        { compare = true, write = !dryRun } = {},
      ): Promise<T[]> {
        const existing = await table.bulkGet(rows.map(key));
        if (
          rows.some(
            (row, i) =>
              existing[i] &&
              'tripId' in row &&
              (!('tripId' in existing[i]!) ||
                row.tripId !== (existing[i] as { tripId: unknown }).tripId),
          )
        )
          ownedElsewhere();
        const fresh = rows.filter((_, i) => existing[i] === undefined);
        // Blank fields on records this device already has: filled only when
        // asked, and only where there is nothing to displace.
        const patches: [string, Partial<T>][] = [];
        if (compare && fillEmpty) {
          for (const [i, row] of rows.entries()) {
            const have = existing[i];
            if (!have) continue;
            const patch = blankFieldPatch(have, row, table.name as SyncTable);
            if (Object.keys(patch).length) patches.push([key(row), patch]);
          }
          result.filled += patches.length;
        }
        if (compare)
          result.differing += rows.filter(
            (row, i) =>
              existing[i] && !same(existing[i], row) && !patches.some(([id]) => id === key(row)),
          ).length;
        if (fresh.length && write) await table.bulkAdd(fresh);
        // `update` leaves `updatedAt` to the table hook, so sync carries the
        // fill to the other device as the newer edit it is.
        if (write) for (const [id, patch] of patches) await table.update(id, patch as object);
        return fresh;
      }
      const newTrips = new Set(
        (await addMissing(db.trips, data.trips, (r) => r.id)).map((t) => t.id),
      );
      result.trips = newTrips.size;
      result.cities = (await addMissing(db.cities, data.cities, (r) => r.id)).length;
      result.stops = (await addMissing(db.stops, data.stops, (r) => r.id)).length;
      result.expenses = (await addMissing(db.expenses, data.expenses, (r) => r.id)).length;
      result.moments = (await addMissing(db.moments, data.moments ?? [], (r) => r.id)).length;
      result.opportunities = (
        await addMissing(db.opportunities, data.opportunities ?? [], (r) => r.id)
      ).length;
      // Rates and photo files are this device's own cache/state; not user edits.
      await addMissing(db.fxRates, data.fxRates, (r) => r.code, { compare: false });

      // The originals this restore brings back, decided now and remembered
      // before any is written: every one it describes that is not here, on a
      // trip that is — unless it was deleted here, when only a trip this
      // restore adds brings it back regardless. Whatever is not stored by the
      // end — absent, damaged, or cut off part-way — stays listed for the NAS
      // or another backup to fill, and is never dropped from what this device
      // sends on.
      const tombs = new Map(
        (await db.kv.where('key').startsWith(TOMBSTONE).toArray()).map((r) => [
          r.key.slice(TOMBSTONE.length),
          r.value,
        ]),
      );
      const tripsHere = new Set([
        ...((await db.trips.toCollection().primaryKeys()) as string[]),
        ...newTrips,
      ]);

      // Restore user decisions and leave device settings alone. Existing local decisions take precedence.
      const present = new Map(local.kv.map((row) => [row.key, row.value]));
      const restoredTombs = new Set<string>();
      const durable = [...data.settings].sort(
        (a, b) =>
          Number(b.key.startsWith(RESOLVED_CONFLICT)) - Number(a.key.startsWith(RESOLVED_CONFLICT)),
      );
      for (const row of durable) {
        if (present.has(row.key)) continue;
        if (row.key.startsWith(TOMBSTONE)) {
          const id = row.key.slice(TOMBSTONE.length);
          if (here.has(id) || repair.has(id)) continue;
          tombs.set(id, row.value);
          restoredTombs.add(id);
          delete waiting[id];
        } else if (row.key.startsWith(CONFLICT)) {
          if (!row.value) continue;
          if (present.has(RESOLVED_CONFLICT + row.key.slice(CONFLICT.length))) continue;
        } else if (row.key.startsWith(RESOLVED_CONFLICT)) {
          if (present.has(CONFLICT + row.key.slice(RESOLVED_CONFLICT.length))) continue;
        } else continue;
        result.decisions++;
        present.set(row.key, row.value);
        if (!dryRun) await db.kv.add(row);
      }
      const missing = [...described.values()].filter(
        (m) => !here.has(m.id) && tripsHere.has(m.tripId) && !restoredTombs.has(m.id),
      );
      const wanted = missing.filter((m) => newTrips.has(m.tripId) || !tombs.has(m.id));
      const restoredEmbedded = legacy.filter(
        (p) =>
          tripsHere.has(p.tripId) &&
          !restoredTombs.has(p.id) &&
          (!repair.has(p.id) || verified.has(p.id)) &&
          (!tombs.has(p.id) || newTrips.has(p.tripId) || verified.has(p.id)),
      );
      const legacyIds = new Set(restoredEmbedded.map((p) => p.id));
      for (const m of missing)
        if (tombs.has(m.id) && (verified.has(m.id) || (!dryRun && files.has(m.id) && !!m.sha256)))
          revive.set(m.id, tombs.get(m.id));
      const known = new Set([...here, ...wanted.map((m) => m.id), ...legacyIds]);
      for (const row of data.settings) {
        const l = docLink(row);
        if (!l || (await db.kv.get(row.key))) continue;
        // An embedded copy is checked already; a ZIP file only as it is written.
        if (revive.has(l.docId) && !legacyIds.has(l.docId)) {
          reviveLinks.push({ key: row.key, value: l });
          continue;
        }
        if (!known.has(l.docId) && !l.off) continue;
        result.links += 1;
        if (!dryRun) await db.kv.add({ key: row.key, value: l });
      }
      if (!dryRun) {
        await db.kv.bulkDelete(
          wanted
            .filter((m) => newTrips.has(m.tripId) && !restoredTombs.has(m.id))
            .map((m) => `${TOMBSTONE}${m.id}`),
        );
        await setOutstanding(waiting);
        await rememberOriginals(wanted);
      }
      // Embedded copies are already proven (or left out, above): each is the
      // original, so storing it un-deletes it, here and (via sync) elsewhere.
      for (const p of restoredEmbedded) {
        if (!p.momentId) continue;
        const moment = await db.moments.get(p.momentId);
        if (moment) p.stopId = moment.stopId;
      }
      const repairingEmbedded = restoredEmbedded.filter((p) => repair.has(p.id));
      if (!dryRun)
        for (const p of repairingEmbedded) await storeRecoveredPhoto(p, await db.photos.get(p.id));
      const added = [
        ...(await addMissing(
          db.photos,
          restoredEmbedded.filter((p) => !repair.has(p.id)),
          (r) => r.id,
          { compare: false },
        )),
        ...repairingEmbedded,
      ];
      if (added.length && !dryRun) {
        await db.kv.bulkDelete(added.map((p) => `${TOMBSTONE}${p.id}`));
        await settleOriginals(added.map((p) => p.id));
      }
      // ZIP photos are checked now and written below, a few at a time. One
      // deleted here that nothing brings back is not written at all.
      zipToAdd = [
        ...(await addMissing(db.photos, zipPhotos, (r) => r.id, { compare: false, write: false })),
        ...zipPhotos.filter((p) => repair.has(p.id) && (!dryRun || verified.has(p.id))),
      ].filter(
        (p) =>
          tripsHere.has(p.tripId) &&
          !restoredTombs.has(p.id) &&
          (!tombs.has(p.id) || revive.has(p.id) || newTrips.has(p.tripId)),
      );
      result.photos = added.length + zipToAdd.length;
      if (dryRun) {
        // A preview has checked every file already: count what comes back with them.
        const coming = new Set(zipToAdd.map((p) => p.id));
        result.links += reviveLinks.filter((r) => coming.has(r.value.docId)).length;
      }
      // A real restore learns which ZIP files are whole as it writes them.
      const stored = new Set([...added, ...(dryRun ? zipToAdd : [])].map((p) => p.id));
      result.outstanding = wanted.filter((m) => !stored.has(m.id));
      if (!dryRun) {
        const changedTrips = new Set([
          ...data.trips.map((t) => t.id),
          ...data.cities.map((c) => c.tripId),
        ]);
        for (const id of changedTrips) {
          const trip = await db.trips.get(id);
          if (!trip) continue;
          const previous = local.trips.find((t) => t.id === id);
          const before = previous
            ? [
                tripDateSources(
                  previous,
                  local.cities.filter((c) => c.tripId === id),
                ),
              ]
            : [];
          const patch = derivedTripFields(
            trip,
            await db.cities.where('tripId').equals(id).toArray(),
            before,
          );
          if (Object.keys(patch).length) await db.trips.update(id, patch);
        }
        const importedMoments = await db.moments.bulkGet((data.moments ?? []).map((m) => m.id));
        for (const m of importedMoments) if (m) await placeMomentPhotos(m);
      }
    },
  );
  if (dryRun) return result;

  // Never store a slice of the picked file: WebKit can store the whole file
  // for each slice. Each photo is copied to its own bytes first, in batches of
  // up to ~16 MB so memory stays bounded however large the backup. Re-running
  // the restore completes any batch an interruption missed.
  result.photos -= zipToAdd.length;
  try {
    for (let i = 0; i < zipToAdd.length; ) {
      const batch: typeof zipToAdd = [];
      for (let bytes = 0; i < zipToAdd.length && (!batch.length || bytes < 16e6); i += 1) {
        const p = zipToAdd[i];
        // Typed by its bytes: an older backup named a HEIC .jpg. Checked again
        // on the copy being stored: the file is read afresh here.
        const buf = await p.blob.arrayBuffer();
        const usable = await inspect(buf, p);
        result.unverifiedPhotos = unverified.size;
        if (!usable || ((revive.has(p.id) || repair.has(p.id)) && !verified.has(p.id))) {
          result.damagedPhotos = damaged.size;
          continue;
        }
        const blob = typed(buf, p.mime ?? p.blob.type);
        bytes += blob.size;
        batch.push({ ...p, blob });
      }
      await db.transaction('rw', db.trips, db.moments, db.photos, db.kv, async () => {
        const existing = await db.photos.bulkGet(batch.map((p) => p.id));
        const dead = await db.kv.bulkGet(batch.map((p) => `${TOMBSTONE}${p.id}`));
        // Deleted since this restore began: that decision is the newer one.
        // The deletion it found, these proven bytes answer.
        const back = (j: number) =>
          !!dead[j] && revive.has(batch[j].id) && same(dead[j]!.value, revive.get(batch[j].id));
        const waiting = await outstandingPhotos();
        const fresh = batch.filter((p, j) => {
          const strongest = originalIdentity(p, waiting[p.id]);
          return (
            (!existing[j] || (repair.has(p.id) && !!waiting[p.id])) &&
            (!dead[j] || back(j)) &&
            strongest.sha256 === p.sha256 &&
            strongest.bytes === p.bytes
          );
        });
        const added: Photo[] = [];
        const repaired: Photo[] = [];
        for (const p of fresh) {
          if (!(await db.trips.get(p.tripId))) continue;
          const moment = p.momentId ? await db.moments.get(p.momentId) : undefined;
          if (moment?.tripId === p.tripId) p.stopId = moment.stopId;
          const held = repair.has(p.id) ? await db.photos.get(p.id) : undefined;
          if (held) {
            await storeRecoveredPhoto(p, held);
            repaired.push(p);
          } else added.push(p);
        }
        if (added.length) await db.photos.bulkAdd(added);
        const stored = [...added, ...repaired];
        const revived = new Set(stored.filter((p) => revive.has(p.id)).map((p) => p.id));
        if (revived.size) {
          await db.kv.bulkDelete([...revived].map((id) => `${TOMBSTONE}${id}`));
          for (const r of reviveLinks)
            if (revived.has(r.value.docId) && !(await db.kv.get(r.key))) {
              await db.kv.add(r);
              result.links += 1;
            }
        }
        await settleOriginals(stored.map((p) => p.id));
        result.photos += stored.length;
      });
    }
  } catch (err) {
    throw new PartialRestoreError(await settled(result, repair), err);
  }
  return settled(result, repair);
}

/** What is still outstanding of what a restore meant to bring back. */
async function settled(r: ImportResult, repair: Set<string>): Promise<ImportResult> {
  const waiting = await outstandingPhotos();
  const outstanding = r.outstanding.filter((m) => waiting[m.id]);
  return { ...r, outstanding, recoveryNeeded: outstanding.filter((m) => repair.has(m.id)).length };
}
