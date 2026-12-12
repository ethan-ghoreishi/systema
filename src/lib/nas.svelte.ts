import type { Transaction } from 'dexie';
import { db, type Photo, type Trip } from './db';
import { newId } from './ids';
import { settingsStore } from './settings.svelte';
import {
  OUTSTANDING_KEY,
  checkOriginal,
  damagedCopy,
  deletePreviousOriginals,
  giveUpOriginal,
  outstandingPhotos,
  setOutstanding,
  originalIdentityPatch,
  originalAtCurrentMoment,
  retainOriginalIdentity,
  ownStoredPhoto,
  storeRecoveredPhoto,
  settleOriginals,
  sha256Hex,
} from './photos';
import { nasExt, photoFormat } from './photo-format';
import { buildDataBackup, descendsFrom, mergeClocks, toRecords, type Backup } from './export';
import { validateBackup, validateTripOwnership } from './backup-validation';
import {
  CONFLICT,
  DOC_LINK,
  SYNC_TABLES,
  TOMBSTONE,
  countDifferences,
  mergeRecords,
  originalIdentity,
  same,
  type FieldConflict,
  type PhotoMeta,
  type SyncRecords,
  type SyncTable,
} from './sync';
import { derivedTripFields, tripDateSources, tripDisplayName } from './trip-shape';
import {
  NasError,
  backoffMs,
  classifyReply,
  classifyThrown,
  explain,
  fatal,
  probeVerdict,
  receiverUrl,
  redact,
  transient,
  type Check,
  type FailureKind,
} from './nas-diagnostics';

/**
 * NAS sync — backup and device-to-device continuity through a NAS you host.
 *
 * Each sync (debounced after any change, on reconnect, on app open, or on
 * demand):
 *  1. reads and validates the newest NAS snapshot;
 *  2. merges records, conflicts and outstanding originals in one transaction;
 *  3. stores each available original with its owner, then uploads pending photos;
 *  4. pushes the merged snapshot only if the NAS copy lacks something.
 * Snapshots carry their lineage, so the NAS copy is always a superset of what
 * every device has synced: a fresh or reset device can't replace it. An idle
 * sync writes nothing and pushes nothing (the receiver keeps 60 snapshots).
 *
 * Each photo is its own upload, verified (size, and SHA-256 where the receiver
 * reports it) before it counts as backed up. One photo that keeps failing —
 * too large for the receiver, say — no longer holds everything else back:
 * the others upload, the snapshot is pushed, and the sync reports a partial
 * backup naming the photos left, which retry with a growing wait (or at once,
 * with "Retry failed only"). A failure of the receiver itself (wrong token,
 * nothing at the URL, unreachable) stops the sync: nothing is pushed or
 * changed, and it retries on the next trigger. The receiver is a small PHP
 * file (see docs/nas-backup-setup.md) that only ever writes into its own folder.
 */

const LAST_PUSH_KEY = 'nasLastDataAt'; // ms of the last successful push (name kept from v1)
const BASE_KEY = 'local:syncBase'; // the last snapshot this device agreed with the NAS
// The snapshots agreed with before that one. Two devices that push from the
// same snapshot produce siblings: neither push is an ancestor of the other, so
// the newest base is no longer a common ancestor. The older bases still are —
// merging against one of those keeps both devices' edits (see baseFor).
const PREV_BASES_KEY = 'local:syncBasesPrev';
const PREV_BASES = 3;
// How much of every device's work this device holds: raised by its own pushes
// and by every snapshot it merges in. It is what tells a device returning
// after a long absence that the NAS copy already includes everything it had,
// so deletions made while it was away still apply (see descendsFrom).
const CLOCK_KEY = 'local:syncClock';
/** `parent` for a push that expects the NAS to hold no snapshot at all. */
const NO_SNAPSHOT = 'none';
const SYNCED_AT_KEY = 'local:lastSyncAt';
const FILE_BACKUP_KEY = 'local:lastFileBackupAt';
const FILE_GAPS_KEY = 'local:lastFileBackupLeftOut'; // originals that backup listed without holding
const DEVICE_KEY = 'local:device';
const ATTEMPT_KEY = 'local:nasAttempt';
const FAILURES_KEY = 'local:nasFailures';
const MISSING_KEY = 'local:nasMissing';
const TEST_KEY = 'local:nasTest';
const AUTH_KEY = 'local:nasAuth'; // whether this receiver takes the token in a header
// Which photos are on the NAS, kept apart from the photo rows: those stay
// write-once (rewriting a multi-MB row just to flip a flag copies the image
// again, and WebKit has lost Blobs from rewritten rows). 'redo' overrides an
// older row's own `backedUp` when its NAS copy turns out missing or damaged.
const PHOTO_STATE_KEY = 'local:nasPhotoState';
type PhotoState = Record<string, 'up' | 'redo'>;
/**
 * A downloaded photo as its own bytes, typed by what they are. A receiver's
 * Content-Type only echoes the extension it was uploaded under — every HEIC,
 * and anything unrecognised, went up as .jpg — so it is not evidence.
 */
async function ownBytes(
  res: Response,
  meta: PhotoMeta,
): Promise<{ blob: Blob; proven: boolean } | null> {
  const buf = await res.arrayBuffer();
  // What came back has to be the original that was recorded: a reply that is
  // the right length can still be the wrong bytes. One recorded before
  // digests can only be the right size: kept, and never called proven.
  const copy = await checkOriginal(buf, meta);
  if (damagedCopy(copy)) return null;
  return {
    blob: new Blob([buf], {
      type: photoFormat(new Uint8Array(buf).subarray(0, 32), meta.mime).mime,
    }),
    proven: copy === 'ok',
  };
}

const isBacked = (p: { id: string; backedUp?: boolean }, state: PhotoState) =>
  state[p.id] === 'up' || (!!p.backedUp && state[p.id] !== 'redo');
const HISTORY_CAP = 200;
const DEBOUNCE_MS = 15_000;
/** Coming back to the app syncs only when the last attempt is older than this. */
const FOREGROUND_GAP_MS = 60_000;

/** A field edited differently on two devices, kept as a synced kv row. */
export interface ConflictRecord {
  table: SyncTable;
  recordId: string;
  tripId: string | null;
  label: string;
  fields: Record<string, { kept: unknown; other: unknown }>;
  keptDevice: string;
  otherDevice: string;
  at: number;
  /** Every part of each group of fields that only mean something together is in `fields`. */
  whole?: boolean;
}

export interface SyncOutcome {
  ok: boolean;
  /** Synced, but some photos are still not on the NAS. */
  partial?: boolean;
  message: string;
}

/** The last sync attempt, whatever its outcome (device-local). */
export interface SyncAttempt {
  at: number;
  ok: boolean;
  partial: boolean;
  kind?: FailureKind;
  /** A push went out and no answer came back: the NAS may hold it. */
  unconfirmed?: boolean;
  /** It failed after the NAS had taken something from it (said in the message). */
  accepted?: boolean;
  savedHere?: boolean;
  message: string;
}

/** What fetching a restore's outstanding originals from the NAS came to. */
export interface RestoredPhotos {
  /** Stored, and proven to be the original. */
  fetched: number;
  /** Stored at the right size, recorded before digests: not provable. */
  unproven: number;
  /** The NAS has no file for them, or not the original's. */
  missing: PhotoMeta[];
  /** Why it stopped before asking for the rest, which stay outstanding. */
  stopped?: string;
}

/** A photo that hasn't uploaded, and why (device-local). */
export interface PhotoFailure {
  tripId: string;
  attempts: number;
  lastAt: number;
  kind: FailureKind;
  error: string;
  bytes: number;
}

/** Photos a snapshot lists that the NAS doesn't hold (from a check, sync or restore). */
export interface MissingPhotos {
  at: number;
  /** `damaged`: the NAS has a file for it, but not the original's bytes. */
  items: { id: string; tripId: string; damaged?: boolean; unchecked?: boolean }[];
}

export interface ConnectionTest {
  at: number;
  ok: boolean;
  checks: Check[];
}

/** Where the receiver at `url` takes the token (device-local). */
interface Auth {
  url: string;
  header: boolean;
  /** When that was last established. Only a "in the URL" answer ages. */
  at: number;
}

/**
 * How long the app goes on putting the token in the URL for a receiver that
 * refused the header, before trying the header again. Without this, updating
 * the receiver would never take effect on a device that had already met the
 * old one, and the token would stay in that NAS's access log for good.
 */
const URL_TOKEN_RECHECK_MS = 24 * 3_600_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const online = () => typeof navigator === 'undefined' || navigator.onLine;

interface Device {
  id: string;
  name: string;
}

function deviceName(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Macintosh/.test(ua)) return 'Mac';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'Windows PC';
  return 'Browser';
}

async function thisDevice(): Promise<Device> {
  const row = await db.kv.get(DEVICE_KEY);
  if (row?.value) return row.value as Device;
  const device = { id: newId(), name: deviceName() };
  await db.kv.put({ key: DEVICE_KEY, value: device });
  return device;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Write only the records that differ, so an idle sync makes no writes. */
async function applyMerge(local: SyncRecords, merged: SyncRecords): Promise<number> {
  let changes = 0;
  for (const table of SYNC_TABLES) {
    const key = table === 'kv' ? 'key' : 'id';
    const rows = (r: SyncRecords) => r[table] as unknown as Record<string, string>[];
    const before = new Map(rows(local).map((r) => [r[key], r]));
    const after = new Set(rows(merged).map((r) => r[key]));
    const puts = rows(merged).filter((r) => !same(before.get(r[key]), r));
    const dels = rows(local)
      .map((r) => r[key])
      .filter((k) => !after.has(k));
    const t = db.table(table);
    if (puts.length) await t.bulkPut(puts);
    if (dels.length) await t.bulkDelete(dels);
    changes += puts.length + dels.length;
  }
  // Photos only ever leave through tombstones (see sync.ts).
  const keep = new Set(merged.photosMeta.map((p) => p.id));
  const gone = local.photosMeta.map((p) => p.id).filter((id) => !keep.has(id));
  if (gone.length) {
    await db.photos.bulkDelete(gone);
    await deletePreviousOriginals(gone);
  }
  return changes + gone.length;
}

/**
 * The trips whose dates rest on something that differs between two record
 * sets: a leg, or leaving and getting home. Not the stored dates themselves —
 * a version that derives them another way rewrites those on every sync, and
 * answering each rewrite with one of our own would never settle.
 */
function datesMoved(a: SyncRecords, b: SyncRecords): Set<string> {
  const A = new Map(a.cities.map((c) => [c.id, c]));
  const B = new Map(b.cities.map((c) => [c.id, c]));
  const before = new Map(a.trips.map((t) => [t.id, t]));
  return new Set([
    ...[...new Set([...A.keys(), ...B.keys()])]
      .filter((id) => !same(A.get(id), B.get(id)))
      .map((id) => (A.get(id) ?? B.get(id))!.tripId),
    ...b.trips
      .filter((t) => {
        const o = before.get(t.id);
        return !o || !same(o.outbound, t.outbound) || !same(o.homeward, t.homeward);
      })
      .map((t) => t.id),
  ]);
}

/** Re-derive those trips' dates from the merged legs (deterministic on every device). */
async function fixDerivedDates(tripIds: Set<string>, ...sources: SyncRecords[]): Promise<void> {
  if (!tripIds.size) return;
  const [trips, cities] = await Promise.all([db.trips.bulkGet([...tripIds]), db.cities.toArray()]);
  for (const trip of trips) {
    if (!trip) continue;
    const before = sources.flatMap((records) => {
      const previous = records.trips.find((t) => t.id === trip.id);
      return previous
        ? [
            tripDateSources(
              previous,
              records.cities.filter((c) => c.tripId === trip.id),
            ),
          ]
        : [];
    });
    const patch = derivedTripFields(
      trip,
      cities.filter((c) => c.tripId === trip.id),
      before,
    );
    if (Object.keys(patch).length) await db.trips.update(trip.id, patch);
  }
}

function conflictLabel(c: FieldConflict, m: SyncRecords): { tripId: string | null; label: string } {
  const row = (m[c.table] as unknown as Record<string, unknown>[]).find(
    (r) => (r.id ?? r.key) === c.recordId,
  );
  const tripId = c.table === 'trips' ? c.recordId : ((row?.tripId as string) ?? null);
  const trip = m.trips.find((t) => t.id === tripId) as Trip | undefined;
  const name = trip
    ? tripDisplayName(
        trip,
        m.cities.filter((x) => x.tripId === trip.id),
      )
    : 'A trip';
  const what =
    c.table === 'stops'
      ? `stop “${row?.name}”`
      : c.table === 'cities'
        ? `leg “${row?.name}”`
        : c.table === 'expenses'
          ? `expense “${row?.description || row?.subcategory}”`
          : c.table === 'moments'
            ? `moment “${row?.title}”`
            : c.table === 'opportunities'
              ? `the options for ${row?.city}`
              : c.table === 'kv'
                ? 'sync data'
                : '';
  // An opportunity belongs to no trip: it is named by its destination.
  if (c.table === 'opportunities') return { tripId: null, label: what };
  return { tripId, label: what ? `${name}: ${what}` : name };
}

class NasBackup {
  running = $state(false);
  /** Last successful push of a snapshot. */
  lastDataAt = $state<number | null>(null);
  /** Last sync that completed (pushed or already up to date). */
  lastSyncAt = $state<number | null>(null);
  /** Last full backup file this device prepared for download. */
  lastFileBackupAt = $state<number | null>(null);
  /** Originals that file listed without holding them (outstanding, or no longer intact here). */
  fileBackupLeftOut = $state(0);
  /** Originals listed (by the NAS, or a restore) that this device does not hold yet. */
  waitingIds = $state<string[]>([]);
  private heldIds = $state.raw<Record<string, true>>({});
  /** The timestamps above have been read from storage. */
  healthLoaded = $state(false);
  /** Why the last sync failed ('' after a success). */
  lastError = $state('');
  lastAttempt = $state<SyncAttempt | null>(null);
  photosTotal = $state(0);
  photosBacked = $state(0);
  /** Photos that failed to upload, by id, with the reason. */
  failures = $state<Record<string, PhotoFailure>>({});
  /** Photos listed in the NAS copy but not on the NAS. */
  missing = $state<MissingPhotos | null>(null);
  lastTest = $state<ConnectionTest | null>(null);
  /** Upload progress while photos are going up. */
  progress = $state<{ done: number; total: number } | null>(null);
  /** Pauses between quick retries of one photo (tests set these to 0). */
  retryDelays = [1_000, 3_000];

  private timer: ReturnType<typeof setTimeout> | null = null;
  private initialised = false;
  /** The last push was refused because another device pushed first. */
  private pushedStale = false;

  /** Originals listed elsewhere whose files are absent on this device. */
  get notHere(): number {
    const listed = new Set([...this.waitingIds, ...(this.missing?.items ?? []).map((m) => m.id)]);
    return [...listed].filter((id) => !this.heldIds[id]).length;
  }

  get heldForRecovery(): number {
    return this.waitingIds.filter((id) => this.heldIds[id]).length;
  }

  get configured(): boolean {
    return settingsStore.current.nasUrl.trim() !== '';
  }

  /** Register write hooks + connectivity triggers. Call once at app start. */
  init(): void {
    if (this.initialised || typeof window === 'undefined') return;
    this.initialised = true;

    void db.kv
      .bulkGet([
        LAST_PUSH_KEY,
        SYNCED_AT_KEY,
        FILE_BACKUP_KEY,
        ATTEMPT_KEY,
        FAILURES_KEY,
        MISSING_KEY,
        TEST_KEY,
        FILE_GAPS_KEY,
      ])
      .then(([push, synced, file, attempt, failures, missing, test, gaps]) => {
        if (typeof push?.value === 'number') this.lastDataAt = push.value;
        if (typeof synced?.value === 'number') this.lastSyncAt = synced.value;
        if (typeof file?.value === 'number') this.lastFileBackupAt = file.value;
        if (typeof gaps?.value === 'number') this.fileBackupLeftOut = gaps.value;
        if (attempt?.value) this.lastAttempt = attempt.value as SyncAttempt;
        if (failures?.value) this.failures = failures.value as Record<string, PhotoFailure>;
        if (missing?.value) this.missing = missing.value as MissingPhotos;
        if (test?.value) this.lastTest = test.value as ConnectionTest;
        this.healthLoaded = true;
        return this.refreshCounts();
      });

    window.addEventListener('online', () => this.schedule(2_000));
    // Back in the foreground: another device may have changed the trip meanwhile.
    // Best effort, at most about once a minute; the usual debounce still applies.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - (this.lastAttempt?.at ?? 0) < FOREGROUND_GAP_MS) return;
      this.schedule(1_000);
    });

    // Any write to user data schedules a sync — no call-site sprinkling.
    const bump = () => this.schedule();
    for (const table of [
      db.trips,
      db.cities,
      db.stops,
      db.expenses,
      db.moments,
      db.opportunities,
    ]) {
      table.hook('creating', bump);
      table.hook('deleting', bump);
      table.hook('updating', bump);
    }
    const photoChanged = (_key: unknown, _obj: unknown, transaction: Transaction) => {
      transaction.on('complete', () => {
        void this.refreshCounts();
        this.schedule();
      });
    };
    db.photos.hook('creating', photoChanged);
    db.photos.hook('deleting', photoChanged);
    // What a document is for is an edit like any other.
    const linkChanged = (key: string) => {
      if (String(key).startsWith(DOC_LINK)) this.schedule();
    };
    db.kv.hook('creating', linkChanged);
    db.kv.hook('deleting', linkChanged);
    // The list of originals still to come changes in restores as well as syncs.
    const listChanged = (key: unknown, _o: unknown, transaction: Transaction) => {
      if (key === OUTSTANDING_KEY) transaction.on('complete', () => void this.refreshCounts());
    };
    db.kv.hook('creating', (key, obj, tx) => listChanged(key, obj, tx));
    db.kv.hook('updating', (_mods, key, obj, tx) => {
      listChanged(key, obj, tx);
      // Linked again over a "taken off" (see attachments.ts): an edit too.
      linkChanged(String(key));
    });
    db.kv.hook('deleting', (key, obj, tx) => listChanged(key, obj, tx));

    // Catch anything that changed while the app was closed.
    this.schedule(4_000);
  }

  /** Debounced trigger; safe to call constantly. */
  schedule(delay = DEBOUNCE_MS): void {
    if (!this.configured) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.sync(false), delay);
  }

  private async photoState(): Promise<PhotoState> {
    return ((await db.kv.get(PHOTO_STATE_KEY))?.value as PhotoState | undefined) ?? {};
  }

  private async setPhotoState(ids: string[], value: 'up' | 'redo'): Promise<void> {
    if (!ids.length) return;
    await db.transaction('rw', db.kv, async () => {
      const state = await this.photoState();
      for (const id of ids) state[id] = value;
      await db.kv.put({ key: PHOTO_STATE_KEY, value: state });
    });
  }

  /** Photos not on the NAS yet, oldest first. */
  private async pendingPhotoIds(): Promise<string[]> {
    const state = await this.photoState();
    const waiting = await outstandingPhotos();
    const rows: { id: string; createdAt: number }[] = [];
    await db.photos.each((p) => {
      if (!waiting[p.id] && !isBacked(p, state)) rows.push({ id: p.id, createdAt: p.createdAt });
    });
    return rows.sort((a, b) => a.createdAt - b.createdAt).map((r) => r.id);
  }

  async refreshCounts(): Promise<void> {
    const state = await this.photoState();
    const waiting = await outstandingPhotos();
    const seen: Record<string, true> = Object.create(null);
    const pending: string[] = [];
    let total = 0;
    let backed = 0;
    await db.photos.each((p) => {
      seen[p.id] = true;
      total += 1;
      if (waiting[p.id]) return;
      if (isBacked(p, state)) backed += 1;
      else pending.push(p.id);
    });
    this.heldIds = seen;
    this.photosTotal = total;
    this.photosBacked = backed;
    this.waitingIds = Object.keys(waiting);
    const pendingIds = new Set(pending);
    const obsolete = Object.keys(this.failures).filter((id) => !pendingIds.has(id));
    if (obsolete.length) {
      for (const id of obsolete) delete this.failures[id];
      await this.saveFailures();
    }
    // Forget photos deleted since.
    const stale = Object.keys(state).filter((id) => !seen[id]);
    if (stale.length)
      await db.transaction('rw', db.kv, async () => {
        const cur = await this.photoState();
        for (const id of stale) if (!seen[id]) delete cur[id];
        await db.kv.put({ key: PHOTO_STATE_KEY, value: cur });
      });
  }

  private get token(): string {
    return settingsStore.current.nasToken.trim();
  }

  /**
   * Where this receiver takes the token. A receiver from version 3 on reads
   * the X-Systema-Token header, which keeps the token out of the URL and so
   * out of the NAS's access log; an older one only reads `?token=`. Assumed
   * to be the header until one refuses it (see `fetchSigned`), and remembered
   * per address from then on.
   */
  private auth: Auth | null = null;

  private async tokenInHeader(): Promise<boolean> {
    const url = receiverUrl(settingsStore.current.nasUrl);
    const cached =
      this.auth?.url === url ? this.auth : ((await db.kv.get(AUTH_KEY))?.value as Auth | undefined);
    if (cached?.url !== url) return true; // nothing known: the header first
    this.auth = cached;
    return cached.header || Date.now() - (cached.at ?? 0) > URL_TOKEN_RECHECK_MS;
  }

  private async setTokenInHeader(header: boolean): Promise<void> {
    const url = receiverUrl(settingsStore.current.nasUrl);
    const cur = this.auth?.url === url ? this.auth : undefined;
    const unchanged =
      cur?.header === header && (header || Date.now() - (cur.at ?? 0) < URL_TOKEN_RECHECK_MS);
    if (unchanged) return;
    this.auth = { url, header, at: Date.now() };
    await db.kv.put({ key: AUTH_KEY, value: this.auth }).catch(() => {});
  }

  private endpoint(
    kind: string,
    extra = '',
    base = receiverUrl(settingsStore.current.nasUrl),
    inHeader = false,
  ): string {
    const token = inHeader ? '' : `&token=${encodeURIComponent(this.token)}`;
    return `${base}?kind=${kind}${token}${extra}`;
  }

  /**
   * An authenticated request, with the token wherever this receiver takes it.
   *
   * An older receiver refuses the header (403) or, more often, doesn't list it
   * among the headers it allows — the browser then blocks the request before
   * sending it, which looks exactly like no connection. Either way the request
   * is sent once more with the token in the URL; only when *that* works is the
   * receiver known to be an older one, so a NAS that is merely asleep never
   * puts the token back in URLs — and that answer is re-tested once a day, so
   * updating the receiver takes effect without touching the device.
   */
  private async fetchSigned(
    kind: string,
    extra = '',
    init: RequestInit = {},
    base = receiverUrl(settingsStore.current.nasUrl),
  ): Promise<Response> {
    const send = (header: boolean) =>
      fetch(this.endpoint(kind, extra, base, header), {
        ...init,
        headers: {
          ...(header ? { 'X-Systema-Token': this.token } : {}),
          ...((init.headers as Record<string, string>) ?? {}),
        },
      });
    if (!(await this.tokenInHeader())) return send(false);
    try {
      const res = await send(true);
      if (res.status !== 403) {
        await this.setTokenInHeader(true);
        return res;
      }
    } catch {
      // Blocked, or no connection: tell them apart by trying the URL.
    }
    const res = await send(false);
    if (res.status !== 403) await this.setTokenInHeader(false);
    return res;
  }

  /** Never let the token reach a message, a log or storage. */
  private safe(text: string): string {
    return redact(text, this.token);
  }

  private async request(
    method: 'GET' | 'POST',
    kind: string,
    extra = '',
    body?: string | ArrayBuffer,
  ): Promise<Response> {
    try {
      return await this.fetchSigned(kind, extra, {
        method,
        // A CORS-simple body type: the only header beyond it is the token, so
        // one cached preflight covers every upload. The receiver reads the raw
        // body either way.
        ...(body !== undefined
          ? { headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }
          : {}),
      });
    } catch (err) {
      const kindOf = classifyThrown(err, online());
      throw new NasError(explain(kindOf), kindOf);
    }
  }

  private async post(kind: string, extra: string, body: string | ArrayBuffer): Promise<any> {
    const res = await this.request('POST', kind, extra, body);
    const json = (await res.json().catch(() => null)) as any;
    const sent = typeof body === 'string' ? body.length : body.byteLength;
    // Not a failure: the receiver refused a push because another device had
    // already pushed. Nothing was written; the caller merges again. The
    // receiver says so with an ordinary 200 — a proxy in front of it may
    // swallow an error body, and its CORS headers with it.
    if (json?.stale) return json;
    const failure = classifyReply(res.status, json, sent);
    if (failure)
      throw new NasError(
        explain(failure, json?.error ?? `HTTP ${res.status}`, sent),
        failure,
        res.status,
        // The receiver's own refusal: it checks before it writes. A page from
        // a proxy in front of it says nothing about what reached it.
        json?.ok === false,
      );
    return json;
  }

  /**
   * Whether the NAS already holds this exact photo (size and SHA-256), asked
   * of the current receiver without sending the photo. False when it can't
   * say (the original receiver answers with the image itself).
   */
  private async nasHasCopy(id: string, bytes: number, sha256?: string): Promise<boolean> {
    if (!sha256) return false;
    const res = await this.request('GET', 'photo', `&id=${id}&meta=1`);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return false;
    const json = (await res.json().catch(() => null)) as { bytes?: number; sha256?: string } | null;
    return json?.bytes === bytes && json?.sha256 === sha256;
  }

  /**
   * What the NAS says its copy hashes to, against the digest recorded: the
   * same, something else, or no answer it can give ('unknown' — a failed
   * request is not a match).
   */
  private async nasDigest(meta: PhotoMeta): Promise<'same' | 'other' | 'unknown'> {
    const res = await this.request('GET', 'photo', `&id=${meta.id}&meta=1`).catch(() => null);
    if (!res?.ok || !(res.headers.get('content-type') ?? '').includes('json')) return 'unknown';
    const json = (await res.json().catch(() => null)) as { sha256?: string } | null;
    if (typeof json?.sha256 !== 'string') return 'unknown';
    return json.sha256 === meta.sha256 ? 'same' : 'other';
  }

  /**
   * A stored photo's bytes. WebKit has failed to read an IndexedDB Blob
   * ("The object can not be found here") and then read it fine moments later,
   * so a failed read is retried on a fresh copy of the record.
   */
  private async readBytes(id: string): Promise<{ p: Photo; buf: ArrayBuffer } | null> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const p = await db.photos.get(id);
      if (!p) return null;
      try {
        return { p, buf: await p.blob.arrayBuffer() };
      } catch {
        await sleep(this.retryDelays[0] ? 300 * (attempt + 1) : 0);
      }
    }
    throw new NasError(explain('unreadable'), 'unreadable');
  }

  /**
   * Upload one photo and verify what landed; retries a blip twice. A photo
   * that failed before is first looked up on the NAS: its upload may have
   * landed with only the reply lost.
   *
   * The bytes sent are hashed as they are now and checked against the hash
   * recorded when the photo was taken: a copy damaged on this device is never
   * sent, and a damaged NAS copy is replaced only by one proven intact (older
   * photos without a recorded hash never replace anything).
   */
  private async uploadOne(id: string, failedBefore = false): Promise<void> {
    // Bytes, not the stored Blob: IndexedDB-backed Blobs have uploaded empty
    // in WebKit. One photo in memory at a time.
    if ((await outstandingPhotos())[id]) throw new NasError(explain('unreadable'), 'unreadable');
    const read = await this.readBytes(id);
    if (!read) return;
    const { p, buf } = read;
    const ext = nasExt(photoFormat(new Uint8Array(buf).subarray(0, 32), p.blob.type));
    // Hashed here only — older photos don't gain the fields: the previous
    // version never updates a photo's metadata from a snapshot, so changing
    // it would make two devices on different versions push forever.
    const sha256 = await sha256Hex(buf);
    const copy = await checkOriginal(buf, p);
    // Only a digest recorded when it was taken proves these are its bytes: a
    // matching size says nothing about which four bytes they are.
    const intact = copy === 'ok';
    if (damagedCopy(copy)) throw new NasError(explain('unreadable'), 'unreadable');
    if (failedBefore && (await this.nasHasCopy(id, buf.byteLength, sha256))) {
      await this.setPhotoState([id], 'up');
      return;
    }
    let replace = false;
    for (let attempt = 0; ; attempt += 1) {
      try {
        const json = await this.post(
          'photo',
          `&id=${p.id}&ext=${ext}${replace ? '&replace=1' : ''}`,
          buf,
        );
        // Receivers that report what they stored let a short or damaged write be caught.
        const sizeOk = json.bytes === undefined || json.bytes === buf.byteLength;
        const hashOk = !json.sha256 || !sha256 || json.sha256 === sha256;
        if (!sizeOk || !hashOk) {
          const what = !sizeOk ? `${json.bytes} of ${buf.byteLength} bytes` : 'SHA-256 differs';
          if (json.existed && !replace && intact) {
            // A damaged copy already on the NAS, and this one is the photo as taken.
            replace = true;
            attempt = -1;
            continue;
          }
          throw new NasError(
            explain('verify', json.existed ? `${what}; the NAS copy is left as it is` : what),
            'verify',
          );
        }
        await this.setPhotoState([id], 'up');
        return;
      } catch (err) {
        const kind = err instanceof NasError ? err.kind : 'other';
        if (!transient(kind) || attempt >= this.retryDelays.length) throw err;
        await sleep(this.retryDelays[attempt]);
      }
    }
  }

  /** Whether the receiver answers at all (no token, nothing written). */
  private async receiverAnswers(): Promise<boolean> {
    return fetch(receiverUrl(settingsStore.current.nasUrl)).then(
      (r) => r.ok,
      () => false,
    );
  }

  private async saveFailures(): Promise<void> {
    await db.kv.put({ key: FAILURES_KEY, value: $state.snapshot(this.failures) });
  }

  /**
   * Upload the photos the NAS doesn't have yet, one at a time (resumable). A
   * photo that fails is recorded and skipped until its backoff has passed —
   * the rest carry on. The receiver failing as a whole (or every attempt
   * unreachable) stops here and throws.
   */
  private async uploadPhotos(
    only?: Set<string>,
    /** Told of each one as it lands, so a failure later on cannot hide it. */
    onUploaded?: () => void,
  ): Promise<{ uploaded: number; failed: number; waiting: number }> {
    const ids = await this.pendingPhotoIds();
    const queue = only ? ids.filter((id) => only.has(id)) : ids;
    let uploaded = 0;
    let failed = 0;
    let waiting = 0;
    // Photos that got no answer at all: a size limit if the NAS answers otherwise.
    const cutOff: { id: string; prev?: PhotoFailure }[] = [];
    let answers: boolean | undefined;
    const record = async (
      id: string,
      prev: PhotoFailure | undefined,
      kind: FailureKind,
      error: string,
    ) => {
      const p = await db.photos.get(id);
      this.failures[id] = {
        tripId: p?.tripId ?? '',
        attempts: (prev?.attempts ?? 0) + 1,
        lastAt: Date.now(),
        kind,
        error: this.safe(error),
        bytes: p?.blob.size ?? 0,
      };
      await this.saveFailures();
      failed += 1;
    };
    this.progress = queue.length ? { done: 0, total: queue.length } : null;
    try {
      for (const id of queue) {
        const prev = this.failures[id];
        if (!only && prev && Date.now() < prev.lastAt + backoffMs(prev.attempts)) {
          waiting += 1;
          continue;
        }
        try {
          await this.uploadOne(id, !!prev);
          uploaded += 1;
          onUploaded?.();
          if (prev) {
            delete this.failures[id];
            await this.saveFailures();
          }
          this.photosBacked += 1;
        } catch (err) {
          const e = err instanceof NasError ? err : new NasError(String(err), 'other');
          if (fatal(e.kind)) throw e;
          if (e.kind === 'unreachable') {
            // Nothing through yet: is it the network (stop, blame no photo) or
            // this photo being cut off (carry on with the others)? Ask once.
            if (uploaded === 0 && answers === undefined) answers = await this.receiverAnswers();
            if (uploaded === 0 && !answers) throw e;
            cutOff.push({ id, prev });
          } else {
            await record(id, prev, e.kind, e.message);
          }
        }
        if (this.progress) this.progress = { ...this.progress, done: this.progress.done + 1 };
      }
      // ponytail: heuristic. An upload that got no answer while the NAS answers
      // otherwise is almost always over a size limit: nginx (a 413 without CORS
      // headers) and PHP printing a warning before its headers both look like
      // a dropped connection to the browser. Test connection confirms it.
      for (const c of cutOff)
        await record(
          c.id,
          c.prev,
          'too-large',
          explain(
            'too-large',
            'The connection was cut off while sending it, though the NAS answers.',
            (await db.photos.get(c.id))?.blob.size,
          ),
        );
    } finally {
      this.progress = null;
    }
    return { uploaded, failed, waiting };
  }

  private async setMissing(items: MissingPhotos['items']): Promise<void> {
    if (same(this.missing?.items ?? [], items)) return;
    this.missing = items.length ? { at: Date.now(), items } : null;
    await db.kv.put({ key: MISSING_KEY, value: $state.snapshot(this.missing) });
  }

  /**
   * One original from the NAS, stored only if it is the one recorded. Adds the
   * row and nothing else, so it can be repeated after any interruption and
   * never touches an edit made since. It never un-deletes: a restore decides
   * that when it is chosen, so a deletion made while this ran is the newer
   * decision and stands ('gone').
   */
  private async fetchOriginal(
    meta: PhotoMeta,
  ): Promise<'added' | 'unproven' | 'gone' | 'absent' | 'damaged' | 'unchecked'> {
    meta = originalIdentity(meta, (await outstandingPhotos())[meta.id]);
    const res = await this.request('GET', 'photo', `&id=${meta.id}`);
    if (res.status === 404) return 'absent';
    if (!res.ok)
      throw new NasError(
        explain('server', `photo download: HTTP ${res.status}`),
        'server',
        res.status,
      );
    // Own bytes, not a network-backed Blob: WebKit can store those unreadably.
    const got = await ownBytes(res, meta);
    if (!got) return 'damaged';
    return db.transaction('rw', db.photos, db.moments, db.kv, async () => {
      const held = await db.photos.get(meta.id);
      if (await db.kv.get(`${TOMBSTONE}${meta.id}`)) return 'gone' as const;
      const current = (await outstandingPhotos())[meta.id];
      if (!current) return 'gone' as const;
      const strongest = originalIdentity(current, meta);
      if (strongest.sha256 !== meta.sha256 || strongest.bytes !== meta.bytes)
        throw new Error('The recorded original changed during download. Retry to verify it.');
      if (held && !got.proven) return 'unchecked' as const;
      await storeRecoveredPhoto({ ...strongest, blob: got.blob, backedUp: true }, held);
      await this.setPhotoState([meta.id], 'up');
      await settleOriginals([meta.id]);
      return got.proven ? ('added' as const) : ('unproven' as const);
    });
  }

  /**
   * Download the originals this device lacks (and hasn't deleted) — the ones
   * the NAS lists, and any an interrupted restore is still waiting for —
   * saving each as it arrives so memory stays flat and an interrupted sync
   * resumes with its owners and outstanding list already committed.
   */
  private async downloadPhotos(progress: {
    fetched: number;
    unproven: number;
  }): Promise<{ unavailable: number; damaged: number; unchecked: number }> {
    const waiting = Object.values(await outstandingPhotos());
    await this.restorePhotos(waiting, progress);
    const missing = this.missing?.items ?? [];
    return {
      unavailable: missing.filter((m) => !m.damaged && !m.unchecked).length,
      damaged: missing.filter((m) => m.damaged).length,
      unchecked: missing.filter((m) => m.unchecked).length,
    };
  }

  /**
   * The base for a device's first sync after updating from the add-only
   * version: if the NAS's newest (lineage-less) snapshot is this device's own
   * last push, it is exactly what both sides agreed on.
   */
  private async legacyBase(remote: Backup | null): Promise<Backup | null> {
    if (!remote || remote.sync) return null;
    const last = (await db.kv.get(LAST_PUSH_KEY))?.value;
    const at = Date.parse(remote.exportedAt);
    return typeof last === 'number' && Math.abs(at - last) < 60_000 ? remote : null;
  }

  /** How much of every device's work this device holds (see CLOCK_KEY). */
  private async clock(): Promise<Record<string, number>> {
    return ((await db.kv.get(CLOCK_KEY))?.value as Record<string, number> | undefined) ?? {};
  }

  private async setClock(clock: Record<string, number>): Promise<void> {
    if (same(await this.clock(), clock)) return;
    await db.kv.put({ key: CLOCK_KEY, value: clock });
  }

  /** The snapshots this device has agreed with the NAS, newest first. */
  private async baseChain(): Promise<Backup[]> {
    const [cur, prev] = await db.kv.bulkGet([BASE_KEY, PREV_BASES_KEY]);
    const rows = [cur?.value, ...((prev?.value as Backup[] | undefined) ?? [])];
    return rows.filter((b): b is Backup => !!b);
  }

  /**
   * The newest base the NAS copy descends from, so the merge has a true common
   * ancestor even after two devices pushed siblings. Falls back to the newest
   * base (lineage unknown: the merge then unions and conflicts rather than
   * overwriting), and for a device updating from the add-only version to its
   * own last push.
   */
  private async baseFor(
    remote: Backup | null,
  ): Promise<{ base: Backup | null; descends: boolean }> {
    const chain = await this.baseChain();
    const legacy = chain.length ? null : await this.legacyBase(remote);
    const candidates = legacy ? [legacy] : chain;
    const base = candidates.find((b) => descendsFrom(b, remote)) ?? candidates[0] ?? null;
    return { base, descends: !!base && descendsFrom(base, remote) };
  }

  /**
   * Record a snapshot as agreed with the NAS, keeping the previous few as
   * fallback ancestors. Call inside the caller's transaction.
   *
   * ponytail: a fixed few, so a device unsynced for many of the other's
   * pushes still ends up without the ancestor they share — the merge then
   * lists the difference instead of losing it. Keep more only if that happens.
   */
  private async rememberBase(snapshot: Backup): Promise<void> {
    const chain = await this.baseChain();
    // Already the base (an idle sync): nothing moves, and these rows are big.
    if (chain[0]?.sync && snapshot.sync && chain[0].sync.id === snapshot.sync.id) return;
    await db.kv.bulkPut([
      { key: BASE_KEY, value: snapshot },
      {
        key: PREV_BASES_KEY,
        value: chain
          .filter((b) => !b.sync || !snapshot.sync || b.sync.id !== snapshot.sync.id)
          .slice(0, PREV_BASES),
      },
    ]);
  }

  private async readLatest(): Promise<Backup | null> {
    // `empty=ok`: answer "nothing here yet" with a 200, which a proxy in
    // front of the receiver won't replace (see the receiver). An older
    // receiver ignores it and answers 404, as before.
    const res = await this.request('GET', 'latest', '&empty=ok');
    if (res.status === 404) {
      const json = await res.json().catch(() => null);
      // The receiver answers "no snapshots yet" in JSON; a web server's own
      // 404 page means there is no receiver at that address.
      if (json) return null;
      throw new NasError(explain('not-found'), 'not-found', 404);
    }
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      const kind = classifyReply(res.status, json) ?? 'other';
      throw new NasError(
        explain(kind, `reading the NAS copy: HTTP ${res.status}`),
        kind,
        res.status,
      );
    }
    const remote = (await res.json().catch(() => {
      throw new NasError(explain('bad-response'), 'bad-response');
    })) as Backup & { empty?: boolean };
    if (remote?.empty) return null; // the receiver holds no snapshot yet
    validateBackup(remote);
    return remote;
  }

  private async recordAttempt(a: SyncAttempt): Promise<void> {
    this.lastAttempt = a;
    await db.kv.put({ key: ATTEMPT_KEY, value: a }).catch(() => {});
  }

  private async mergeForSync(local: SyncRecords, remote: Backup | null) {
    const { base, descends } = await this.baseFor(remote);
    const incoming = remote ? toRecords(remote) : null;
    const result = mergeRecords(base ? toRecords(base) : null, local, incoming, descends);
    validateTripOwnership([result.merged], incoming ? [local, incoming] : [local]);
    return { ...result, incoming };
  }

  /** Sync now. Never throws; the outcome says what happened. */
  async sync(verifyHeld = true): Promise<SyncOutcome> {
    if (!this.configured) return { ok: false, message: 'Set the receiver URL and token first.' };
    if (!online()) return { ok: false, message: explain('offline') };
    const busy = { ok: false, message: 'A sync is already running.' };
    // A push refused because another device pushed first costs one more pass:
    // read what landed, merge it in, push that. Bounded to one, so two devices
    // saving constantly still finish.
    const run = async (): Promise<SyncOutcome> => {
      const progress = { uploaded: 0, fetched: 0, unproven: 0, changes: 0, conflicts: 0 };
      const first = await this.syncOnce(progress, verifyHeld);
      // A refusal retries the snapshot. Any originals already transferred still count.
      const outcome = this.pushedStale ? await this.syncOnce(progress, false) : first;
      if (this.pushedStale) this.schedule();
      return outcome;
    };
    // One sync at a time, across tabs too (a Mac may have several open).
    if (typeof navigator !== 'undefined' && navigator.locks)
      return navigator.locks.request('systema-nas-sync', { ifAvailable: true }, (lock) =>
        lock ? run() : busy,
      );
    return run();
  }

  private async syncOnce(
    progress: {
      uploaded: number;
      fetched: number;
      unproven: number;
      changes: number;
      conflicts: number;
    },
    verifyHeld: boolean,
  ): Promise<SyncOutcome> {
    if (this.running) return { ok: false, message: 'A sync is already running.' };
    this.running = true;
    this.lastError = '';
    this.pushedStale = false;
    let outcome: SyncOutcome;
    let kind: FailureKind | undefined;
    // A push has been sent and not answered yet.
    let sending = false;
    let unconfirmed = false;
    // What the NAS has taken in this pass: said if something later fails here.
    let accepted = false;

    try {
      const device = await thisDevice();
      const remote = await this.readLatest();
      const otherDevice = remote?.sync?.deviceName ?? 'another device';
      const { changes, conflicts } = await db.transaction(
        'rw',
        [
          db.trips,
          db.cities,
          db.stops,
          db.expenses,
          db.moments,
          db.opportunities,
          db.photos,
          db.kv,
          db.fxRates,
        ],
        async () => {
          const local = toRecords(await buildDataBackup());
          const result = await this.mergeForSync(local, remote);
          const { incoming } = result;
          const moved = datesMoved(local, result.merged);
          const changes = await applyMerge(local, result.merged);
          // What the merged data lists and this device hasn't got stays listed
          // until it arrives or is given up, whoever pushes next.
          const held = new Set(await db.photos.toCollection().primaryKeys());
          const before = new Map(local.photosMeta.map((m) => [m.id, m]));
          const waiting = await outstandingPhotos();
          const nextWaiting: Record<string, PhotoMeta> = {};
          const remoteIds = verifyHeld ? new Set(incoming?.photosMeta.map((m) => m.id)) : undefined;
          for (const m of result.merged.photosMeta) {
            const old = before.get(m.id);
            if (!held.has(m.id) || waiting[m.id]) nextWaiting[m.id] = m;
            else if (old) {
              const patch = originalIdentityPatch(old, m);
              if ((patch || remoteIds?.has(m.id)) && !(await retainOriginalIdentity(m.id, m)))
                nextWaiting[m.id] = m;
            }
            if (old && held.has(m.id) && old.stopId !== m.stopId) {
              const photo = (await db.photos.get(m.id))!;
              const blob = await ownStoredPhoto(photo).catch(() => null);
              if (blob) await db.photos.put({ ...photo, stopId: m.stopId, blob });
              else nextWaiting[m.id] = m;
            }
          }
          await setOutstanding(nextWaiting);
          const now = Date.now();
          await db.kv.bulkPut(
            result.conflicts.map((c) => ({
              key: `${CONFLICT}${newId()}`,
              value: {
                table: c.table,
                recordId: c.recordId,
                ...conflictLabel(c, result.merged),
                fields: c.fields,
                keptDevice: c.keptLocal ? device.name : otherDevice,
                otherDevice: c.keptLocal ? otherDevice : device.name,
                at: now,
                whole: true,
              } satisfies ConflictRecord,
            })),
          );
          await fixDerivedDates(moved, local, ...(incoming ? [incoming] : []));
          // This device now holds everything the NAS copy did.
          if (remote?.sync?.clock)
            await this.setClock(mergeClocks(await this.clock(), remote.sync.clock));
          if (remote) await this.rememberBase(remote);
          return { changes, conflicts: result.conflicts.length };
        },
      );

      progress.changes += changes;
      progress.conflicts += conflicts;
      const photos = await this.downloadPhotos(progress);
      await this.uploadPhotos(undefined, () => (progress.uploaded += 1));
      // Push only when the NAS copy lacks something this device has — even if
      // some photos failed: the data must not wait on one stubborn photo.
      const snapshot = await buildDataBackup();
      const records = toRecords(snapshot);
      validateTripOwnership([records]);
      const ahead = remote
        ? countDifferences(records, toRecords(remote), true) > 0 ||
          (snapshot.version === 2 && remote.version === 1)
        : countDifferences(records, null) > 0;
      if (ahead) {
        const clock = mergeClocks(await this.clock(), remote?.sync?.clock);
        clock[device.id] = (clock[device.id] ?? 0) + 1;
        snapshot.sync = {
          id: newId(),
          device: device.id,
          deviceName: device.name,
          at: Date.now(),
          history: remote?.sync ? [...remote.sync.history, remote.sync.id].slice(-HISTORY_CAP) : [],
          clock,
        };
        // Say which snapshot this was merged from. A receiver from version 3
        // on refuses the push if the NAS has moved on since — otherwise this
        // snapshot would become the newest while missing what the other
        // device just pushed, and nothing would ever go looking for it.
        const parent = `&parent=${encodeURIComponent(remote?.sync?.id ?? NO_SNAPSHOT)}`;
        sending = true;
        const reply = await this.post('data', parent, JSON.stringify(snapshot));
        sending = false;
        if (reply?.stale) {
          // Another device pushed first. Nothing was written; merge again.
          this.pushedStale = true;
        } else {
          accepted = true;
          this.lastDataAt = Date.now();
          await this.setClock(clock);
          await this.rememberBase(snapshot);
          await db.kv.put({ key: LAST_PUSH_KEY, value: this.lastDataAt });
        }
      }
      if (!this.pushedStale) {
        this.lastSyncAt = Date.now();
        await db.kv.put({ key: SYNCED_AT_KEY, value: this.lastSyncAt });
      }
      await this.refreshCounts();

      const outstanding = Object.keys(this.failures).length;
      const parts = [
        progress.changes && `${plural(progress.changes, 'change')} from the NAS`,
        progress.fetched &&
          `${plural(progress.fetched, 'photo')} downloaded${progress.unproven ? ` (${progress.unproven} could not be verified against a digest)` : ''}`,
        progress.uploaded && `${plural(progress.uploaded, 'photo')} uploaded`,
        ahead && !this.pushedStale && 'your changes sent',
        progress.conflicts && `${plural(progress.conflicts, 'edit')} made on two devices to review`,
        photos.unavailable && `${plural(photos.unavailable, 'photo')} not on the NAS yet`,
        photos.damaged &&
          `${plural(photos.damaged, 'photo')} on the NAS not the original saved, so not downloaded`,
        photos.unchecked &&
          `${plural(photos.unchecked, 'original')} could not be verified and is still awaiting recovery`,
      ].filter(Boolean);
      const done = parts.length
        ? `Synced: ${parts.join(', ')}.`
        : verifyHeld
          ? 'Up to date.'
          : 'Data up to date.';
      if (this.pushedStale) {
        // The refusal was honest and nothing was written: not a sync.
        kind = 'stale';
        this.lastError =
          'Another device saved to the NAS while this one was sending. Your changes are still here and go up on the next sync.';
        outcome = {
          ok: false,
          message: `Not finished. ${this.lastError}${parts.length ? ' ' + parts.join(', ') + '.' : ''}`,
        };
      } else
        outcome =
          outstanding || photos.unavailable || photos.damaged || photos.unchecked
            ? {
                ok: true,
                partial: true,
                message: [
                  done,
                  outstanding &&
                    `${plural(outstanding, 'photo')} from this device not on the NAS yet — see Backup in Settings.`,
                  !outstanding &&
                    'Some listed originals are still awaiting a verified copy. See Backup in Settings.',
                ]
                  .filter(Boolean)
                  .join(' '),
              }
            : { ok: true, message: done };
    } catch (err) {
      kind = classifyThrown(err, online());
      const msg = this.safe(err instanceof Error ? err.message : String(err));
      // The request went out and no answer came back that this can trust: the
      // NAS may hold the snapshot. The next sync reads what is there and
      // carries on from it, so say what is known rather than either guess.
      unconfirmed =
        sending &&
        !(err instanceof NasError && err.refused) &&
        ['unreachable', 'offline', 'server', 'bad-response', 'other'].includes(kind);
      this.lastError = msg;
      // Only what is known: what the NAS took before this, and that the
      // failure came after it.
      const took = [
        accepted && 'your changes',
        progress.uploaded && plural(progress.uploaded, 'photo'),
      ].filter(Boolean);
      outcome = {
        ok: false,
        message: unconfirmed
          ? `Not confirmed (${msg}). The NAS may or may not have stored your changes; they are still here, and the next sync checks.`
          : took.length
            ? `Not finished (${msg}). The NAS took ${took.join(' and ')}; everything is still here too, and the next sync carries on.`
            : `Not synced (${msg}). Nothing on the NAS was replaced.`,
      };
      if (unconfirmed && progress.uploaded)
        outcome.message += ` ${plural(progress.uploaded, 'photo')} uploaded.`;
      if (progress.changes)
        outcome.message += ` ${plural(progress.changes, 'change')} from the NAS saved here.`;
      if (progress.fetched)
        outcome.message += ` ${plural(progress.fetched, 'photo')} downloaded${progress.unproven ? ` (${progress.unproven} unverified)` : ''}.`;
      await this.refreshCounts().catch(() => {});
    } finally {
      this.running = false;
    }
    await this.recordAttempt({
      at: Date.now(),
      ok: outcome.ok,
      partial: !!outcome.partial,
      kind,
      ...(unconfirmed ? { unconfirmed } : {}),
      ...(!outcome.ok && !unconfirmed && (accepted || progress.uploaded) ? { accepted: true } : {}),
      ...(!outcome.ok && (progress.fetched || progress.changes) ? { savedHere: true } : {}),
      message: outcome.message,
    });
    return outcome;
  }

  /** Upload just the photos that failed, now, ignoring their wait. */
  async retryFailed(): Promise<SyncOutcome> {
    if (!this.configured) return { ok: false, message: 'Set the receiver URL and token first.' };
    if (this.running) return { ok: false, message: 'A sync is already running.' };
    this.running = true;
    let uploaded = 0;
    try {
      await this.refreshCounts();
      const failures = new Set(Object.keys(this.failures));
      if (!failures.size) return { ok: true, message: 'No failed photos to retry.' };
      await this.uploadPhotos(failures, () => (uploaded += 1));
      await this.refreshCounts();
      if (uploaded) this.schedule(1_000); // the snapshot can now list them as stored
      const left = Object.keys(this.failures).length;
      // Only the failed ones were tried: others may still be waiting their turn.
      const queued = (await this.pendingPhotoIds()).filter((id) => !this.failures[id]).length;
      return {
        ok: left === 0 && queued === 0,
        partial: left > 0 || queued > 0,
        message: [
          `${plural(uploaded, 'photo')} uploaded.`,
          left ? `${plural(left, 'photo')} still failing.` : '',
          queued
            ? `${plural(queued, 'other photo')} not on the NAS yet go up on the next sync.`
            : '',
          !left && !queued && !this.waitingIds.length
            ? 'Every photo on this device is on the NAS.'
            : '',
          this.waitingIds.length
            ? `${plural(this.waitingIds.length, 'original')} still awaiting recovery.`
            : '',
        ]
          .filter(Boolean)
          .join(' '),
      };
    } catch (err) {
      if (uploaded) this.schedule(1_000);
      return {
        ok: false,
        message: `Retry failed (${this.safe(err instanceof Error ? err.message : String(err))})${uploaded ? `, after ${plural(uploaded, 'photo')} uploaded` : ''}.`,
      };
    } finally {
      this.running = false;
    }
  }

  /**
   * Fetch originals a restore left outstanding (see importBackup, which
   * remembered them and decided what it un-deletes). One given up or deleted
   * since is not fetched. Reports the ones the NAS doesn't have — or has a
   * damaged copy of — instead of skipping them; those stay outstanding.
   */
  async restorePhotos(
    metas: PhotoMeta[],
    progress?: { fetched: number; unproven: number },
  ): Promise<RestoredPhotos> {
    const out: RestoredPhotos = { fetched: 0, unproven: 0, missing: [] };
    const items: MissingPhotos['items'] = [];
    // Reached, so what the NAS said of it before is replaced by what it says now.
    const asked: string[] = [];
    let checking: PhotoMeta | undefined;
    let interrupted: unknown;
    try {
      for (const meta of metas) {
        checking = meta;
        asked.push(meta.id);
        if ((await outstandingPhotos())[meta.id]) {
          const got = await this.fetchOriginal(meta);
          if (progress && (got === 'added' || got === 'unproven')) progress.fetched += 1;
          if (progress && got === 'unproven') progress.unproven += 1;
          if (got === 'added') out.fetched += 1;
          else if (got === 'unproven') out.unproven += 1;
          else if (got === 'absent' || got === 'damaged' || got === 'unchecked') {
            out.missing.push(meta);
            items.push({
              id: meta.id,
              tripId: meta.tripId,
              ...(got === 'damaged' ? { damaged: true } : {}),
              ...(got === 'unchecked' ? { unchecked: true } : {}),
            });
          }
        }
      }
    } catch (err) {
      // What arrived before it stopped is kept and said; the rest stay outstanding.
      interrupted = err;
      if (checking) items.push({ id: checking.id, tripId: checking.tripId, unchecked: true });
      out.stopped = this.safe(err instanceof Error ? err.message : String(err));
    }
    const waiting = await outstandingPhotos();
    const checked = new Set(asked);
    await this.setMissing([
      ...(this.missing?.items ?? []).filter((m) => waiting[m.id] && !checked.has(m.id)),
      ...items,
    ]);
    await this.refreshCounts();
    if (progress && interrupted) throw interrupted;
    return out;
  }

  /**
   * Stop looking for an original this device does not hold: a deliberate
   * deletion, everywhere. If it arrived since the list was shown, it is kept.
   */
  async giveUpPhoto(id: string): Promise<'given-up' | 'held'> {
    const outcome = await giveUpOriginal(id);
    await this.setMissing((this.missing?.items ?? []).filter((m) => m.id !== id));
    await this.refreshCounts();
    this.schedule();
    return outcome;
  }

  /**
   * Note that a full backup file was prepared (for the backup-health status),
   * and how many originals it lists without holding them.
   */
  async recordFileBackup(leftOut = 0): Promise<void> {
    this.lastFileBackupAt = Date.now();
    this.fileBackupLeftOut = leftOut;
    await db.kv.bulkPut([
      { key: FILE_BACKUP_KEY, value: this.lastFileBackupAt },
      { key: FILE_GAPS_KEY, value: leftOut },
    ]);
  }

  /** The receiver's photo listing (current receiver), or null on the original one. */
  private async photoListing(): Promise<Map<string, number> | null> {
    const res = await this.request('GET', 'photos');
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      photos?: { id: string; bytes: number }[];
    } | null;
    if (!res.ok || !json?.ok || !Array.isArray(json.photos)) return null;
    return new Map(json.photos.map((p) => [p.id, p.bytes]));
  }

  /**
   * Verify the NAS copy: it must be readable and valid, and every photo it
   * lists must be on the NAS at the right size. It reports what a sync would
   * bring here and send from here, and names the photos that are missing.
   * The only thing it changes is local: photos this device holds that the NAS
   * lacks (or holds damaged) are queued to upload again.
   */
  async check(onProgress?: (done: number, total: number) => void): Promise<SyncOutcome> {
    if (!this.configured) return { ok: false, message: 'Set the receiver URL and token first.' };
    if (!online()) return { ok: false, message: explain('offline') };
    try {
      const remote = await this.readLatest();
      if (!remote) return { ok: false, message: 'The NAS has no backup yet.' };

      const localRecs = toRecords(await buildDataBackup());
      const {
        merged,
        conflicts,
        incoming: remoteRecs,
      } = await this.mergeForSync(localRecs, remote);
      const known = new Map(localRecs.photosMeta.map((m) => [m.id, m]));
      const metas = (remote.photosMeta ?? []).map((m) => originalIdentity(m, known.get(m.id)));
      const listing = await this.photoListing();
      const absent: PhotoMeta[] = [];
      const damaged: PhotoMeta[] = [];
      // On the NAS, but only as far as can be told: no digest recorded to
      // compare with, or a receiver that cannot say.
      let unproven = 0;
      // A digest recorded, and none to be had from the NAS just now.
      const unchecked: PhotoMeta[] = [];
      if (listing) {
        // The size is in the listing; whether it is the same file takes the NAS
        // hashing it, one photo at a time. Only ever done when asked to check.
        let done = 0;
        const queue = [...metas];
        const worker = async () => {
          for (let m = queue.shift(); m; m = queue.shift()) {
            if (!listing.has(m.id)) absent.push(m);
            else if (listing.get(m.id) === 0 || (m.bytes != null && listing.get(m.id) !== m.bytes))
              damaged.push(m);
            else if (!m.sha256) unproven += 1;
            else {
              const digest = await this.nasDigest(m);
              if (digest === 'other') damaged.push(m);
              else if (digest === 'unknown') unchecked.push(m);
            }
            onProgress?.((done += 1), metas.length);
          }
        };
        await Promise.all(Array.from({ length: 6 }, worker));
      } else {
        // The original receiver can't list: ask for each photo (status only).
        let done = 0;
        const queue = [...metas];
        const worker = async () => {
          for (let meta = queue.shift(); meta; meta = queue.shift()) {
            const ctrl = new AbortController();
            try {
              const r = await this.fetchSigned('photo', `&id=${meta.id}`, { signal: ctrl.signal });
              if (r.status === 404) absent.push(meta);
              else if (!r.ok) unchecked.push(meta);
              else if (
                r.headers.get('Content-Length') === '0' ||
                (meta.bytes != null &&
                  r.headers.has('Content-Length') &&
                  Number(r.headers.get('Content-Length')) !== meta.bytes)
              )
                damaged.push(meta);
              else unproven += 1;
            } catch {
              unchecked.push(meta);
            } finally {
              ctrl.abort();
            }
            onProgress?.((done += 1), metas.length);
          }
        };
        await Promise.all(Array.from({ length: 6 }, worker));
      }

      // A held copy awaiting verification cannot be offered as a source.
      const problem = [...absent, ...damaged];
      const local = await db.photos.bulkGet(problem.map((m) => m.id));
      const held = new Set(await db.photos.toCollection().primaryKeys());
      let suspect = 0;
      for (const meta of metas) {
        if (!held.has(meta.id)) continue;
        await db.transaction('rw', db.photos, db.moments, db.kv, async () => {
          if (await db.kv.get(TOMBSTONE + meta.id)) return;
          const now = await db.photos.get(meta.id);
          if (!now) return;
          const waiting = await outstandingPhotos();
          const expected = originalIdentity(waiting[meta.id] ?? meta, originalIdentity(meta, now));
          if (await retainOriginalIdentity(meta.id, expected, true)) return;
          waiting[meta.id] = await originalAtCurrentMoment(expected);
          await setOutstanding(waiting);
          suspect++;
        });
      }
      const waiting = await outstandingPhotos();
      const requeue = local.filter((p): p is NonNullable<typeof p> => !!p && !waiting[p.id]);
      await this.setPhotoState(
        requeue.map((p) => p.id),
        'redo',
      );
      if (requeue.length || suspect) await this.refreshCounts();
      await this.setMissing(
        [...problem, ...unchecked]
          .filter((m) => !requeue.some((p) => p.id === m.id))
          .map((m) => ({
            id: m.id,
            tripId: m.tripId,
            ...(damaged.includes(m) ? { damaged: true } : {}),
            ...(unchecked.includes(m) ? { unchecked: true } : {}),
          })),
      );

      const incoming = countDifferences(merged, localRecs);
      const outgoing = countDifferences(merged, remoteRecs, true);
      const when = new Date(remote.sync?.at ?? Date.parse(remote.exportedAt)).toLocaleString(
        'en-GB',
        { dateStyle: 'medium', timeStyle: 'short' },
      );
      const by = remote.sync ? ` by ${remote.sync.deviceName}` : '';
      const lines = [
        `NAS copy saved ${when}${by}: ${plural(remote.trips.length, 'trip')}, ${plural(remote.expenses.length, 'expense')}, ${plural(metas.length, 'photo')}.`,
        absent.length
          ? `${plural(absent.length, 'photo')} listed but not on the NAS yet.`
          : metas.length && !unchecked.length && !damaged.length
            ? 'Every photo it lists is on the NAS.'
            : '',
        unproven
          ? listing
            ? `${plural(unproven, 'photo')} without a recorded digest. The NAS files could not be verified against the originals.`
            : 'This receiver cannot say what size or digest a file has, only that it is there: update it to check the files themselves.'
          : '',
        damaged.length
          ? `${plural(damaged.length, 'photo')} on the NAS not the original that was saved.`
          : '',
        unchecked.length
          ? `${plural(unchecked.length, 'photo')} could not be checked: the NAS did not say what ${unchecked.length === 1 ? 'its file holds' : 'their files hold'}. Check again later.`
          : '',
        requeue.length
          ? `${plural(requeue.length, 'photo')} of those ${requeue.length === 1 ? 'is' : 'are'} on this device and will upload again on the next sync.`
          : '',
        suspect
          ? `${plural(suspect, 'held original')} could not be verified. The local copies are kept and Sync now looks for verified replacements.`
          : '',
        incoming || outgoing || conflicts.length
          ? `A sync would bring ${plural(incoming, 'change')} here and send ${plural(outgoing, 'change')}${conflicts.length ? `, with ${plural(conflicts.length, 'edit')} made on two devices` : ''}.`
          : 'The data snapshots match.',
      ];
      return {
        ok: problem.length === 0 && unchecked.length === 0 && suspect === 0,
        message: lines.filter(Boolean).join(' '),
      };
    } catch (err) {
      return {
        ok: false,
        message: `Check failed: ${this.safe(err instanceof Error ? err.message : String(err))}`,
      };
    }
  }

  /**
   * Test connection: each step that can fail, in order, with what to do —
   * the address, reaching the receiver (and telling CORS apart from no
   * connection), the token, and whether an upload the size of the largest
   * photo arrives intact. Writes nothing on the NAS.
   */
  async testConnection(): Promise<ConnectionTest> {
    const checks: Check[] = [];
    const finish = async () => {
      const result = { at: Date.now(), ok: checks.every((c) => c.ok), checks };
      this.lastTest = result;
      await db.kv.put({ key: TEST_KEY, value: result }).catch(() => {});
      return result;
    };
    const url = settingsStore.current.nasUrl.trim();
    const parsed = (() => {
      try {
        return new URL(url);
      } catch {
        return null;
      }
    })();
    if (!parsed || !/^https?:$/.test(parsed.protocol)) {
      checks.push({ label: 'Address', ok: false, detail: 'Not a web address (https://…).' });
      return finish();
    }
    if (location.protocol === 'https:' && parsed.protocol === 'http:') {
      checks.push({
        label: 'Address',
        ok: false,
        detail:
          'This app runs over HTTPS, so the browser blocks an http:// receiver (mixed content). Use https:// with a valid certificate — see the setup guide.',
      });
      return finish();
    }
    let base = receiverUrl(url);
    const shown = (u: string) => u.replace(/^https?:\/\//, '');
    checks.push({ label: 'Address', ok: true, detail: shown(base) });
    if (!online()) {
      checks.push({ label: 'Network', ok: false, detail: explain('offline') });
      return finish();
    }

    // 1. Reach the receiver (no token needed).
    type Info = {
      version?: number;
      maxBody?: number;
      displayErrors?: boolean;
      writable?: boolean;
      tokenSet?: boolean;
    };
    const probe = async (u: string) => {
      try {
        const res = await fetch(u);
        const json = await res.json().catch(() => null);
        return { res, json, isReceiver: res.ok && json?.service === 'systema-backup' };
      } catch {
        return null; // no answer this page may read
      }
    };
    let found = await probe(base);
    // Not the receiver at the saved address: look where it should be, at the
    // host's /systema-backup.php, and switch only once the token works there.
    let moved = '';
    if (!found?.isReceiver) {
      const usual = `${new URL(base).origin}/systema-backup.php`;
      const there = usual !== base ? await probe(usual) : null;
      if (there?.isReceiver) {
        const res = await this.fetchSigned('latest', '', {}, usual).catch(() => null);
        if (res && (res.ok || res.status === 404)) {
          moved = base;
          base = usual;
          found = there;
          settingsStore.current.nasUrl = usual;
          await settingsStore.save();
          checks[0] = { label: 'Address', ok: true, detail: shown(base) };
        }
      }
    }
    let info: Info | null;
    if (found?.isReceiver) {
      const json = found.json as Info;
      info = json;
      checks.push({
        label: 'Receiver',
        ok: json.writable !== false,
        detail:
          json.writable === false
            ? "Found, but it can't write to its systema-backups folder: give Web Station write access."
            : `Found${
                json.version
                  ? ` (version ${json.version}${
                      json.version < 3
                        ? ': update it to keep the token out of the NAS log'
                        : json.version < 4
                          ? ': update it so a token nobody changed is refused'
                          : ''
                    })`
                  : ' (original version: update it for verified uploads and a photo list)'
              }.${moved ? ` The saved address (${shown(moved)}) isn't the receiver; switched to this one.` : ''}`,
      });
    } else if (found) {
      checks.push({
        label: 'Receiver',
        ok: false,
        detail:
          found.res.status === 404
            ? explain('not-found')
            : found.json
              ? `HTTP ${found.res.status}.`
              : explain('bad-response'),
      });
      return finish();
    } else {
      // No answer the page may read. Ask again without CORS: an (opaque) answer
      // means the server is there and only the headers are missing.
      const reached = await fetch(base, { mode: 'no-cors' }).then(
        () => true,
        () => false,
      );
      checks.push({
        label: 'Receiver',
        ok: false,
        detail: reached
          ? `The server answered, but not as the receiver this app may read: ${shown(base)} is a page without the receiver's CORS headers — the address isn't the receiver's (it should end in /systema-backup.php), or something in front of PHP strips them.`
          : "No connection: wrong address, a port closed from this network, the NAS off, a certificate this device doesn't trust, or — for an address on your own network — Chrome's local-network permission refused. Open the address in Safari — a certificate warning there means the certificate. (Browsers don't tell an app which it is.)",
      });
      return finish();
    }

    // 2. The token.
    try {
      const res = await this.request('GET', 'latest', '&empty=ok');
      const json = await res.json().catch(() => null);
      if (res.status === 403) {
        checks.push({
          label: 'Token',
          ok: false,
          detail:
            info?.tokenSet === false
              ? 'The receiver still has the token it shipped with, so it refuses everyone. Set $TOKEN in systema-backup.php to a long random string, and enter the same one here.'
              : explain('auth'),
        });
        return finish();
      }
      const empty = json?.empty || res.status === 404;
      checks.push({
        label: 'Token',
        ok: res.ok || res.status === 404,
        detail: empty
          ? 'Accepted (no snapshot on the NAS yet).'
          : res.ok
            ? `Accepted. Newest snapshot ${new Date(json?.sync?.at ?? Date.parse(json?.exportedAt ?? '')).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.`
            : `HTTP ${res.status}.`,
      });
    } catch (err) {
      checks.push({
        label: 'Token',
        ok: false,
        detail: this.safe(err instanceof Error ? err.message : String(err)),
      });
      return finish();
    }

    // 3. Can the largest photo get through? (Writes nothing.) Always sent for
    // real: the limits PHP reports don't say what actually happens.
    let largest = 0;
    await db.photos.each((p) => {
      largest = Math.max(largest, p.blob.size);
    });
    const size = Math.max(largest, 1_000_000);
    let verdict: Check;
    try {
      const res = await this.fetchSigned('probe', '', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: new Uint8Array(size),
      });
      verdict = probeVerdict(res.status, await res.json().catch(() => null), size);
    } catch {
      verdict = probeVerdict('threw', null, size);
    }
    if (!verdict.ok && info?.maxBody && info.maxBody < size)
      verdict.detail += ` PHP's post_max_size here is ${(info.maxBody / 1e6).toFixed(1)} MB${(info as { displayErrors?: boolean }).displayErrors ? ', and display_errors is on' : ''}.`;
    checks.push(verdict);
    return finish();
  }

  /**
   * Records on this device the NAS hasn't got yet (null: never synced). Counted
   * as the push does (`toSend`): a photo the NAS copy lists and this device
   * can't hold is not a change waiting to go up, and nothing would ever clear
   * it from this number.
   */
  async unsyncedChanges(): Promise<number | null> {
    const base = (await db.kv.get(BASE_KEY))?.value as Backup | undefined;
    if (!base) return null;
    return countDifferences(toRecords(await buildDataBackup()), toRecords(base), true);
  }
}

export const nasBackup = new NasBackup();
