import Dexie from 'dexie';
import { db, requireTrip, requireTripTarget, type Photo, type PhotoKind } from './db';
import { newId } from './ids';
import { DOC_LINK, TOMBSTONE, docLink, originalIdentity, same, type PhotoMeta } from './sync';
import { exifTime } from './exif';
import { wallToInstant } from './tz';
import { photoFormat, type PhotoFormat } from './photo-format';

/**
 * Photo blobs live in IndexedDB (no cloud cost). Deleting one also drops its
 * trip link from later backups; there is no reversible offload.
 */

export interface PhotoTarget {
  tripId: string;
  stopId?: string | null;
  expenseId?: string | null;
  momentId?: string | null;
  kind: PhotoKind;
  /** Zone of the place the photos were taken: reads an EXIF time without an offset. */
  tz?: string;
}

/** Hex SHA-256 of some bytes (undefined where the platform has no WebCrypto). */
export async function sha256Hex(buf: ArrayBuffer): Promise<string | undefined> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return undefined;
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export type OriginalCheck = 'ok' | 'unverified' | 'empty' | 'size' | 'digest';

/**
 * Whether these bytes are the original a record describes. Every way a copy
 * comes back — a backup file, an older JSON one, the NAS — is put to it before
 * it is stored: a checksum over the container says the copy arrived, not that
 * it was the right one. 'unverified' is a record too old to say (or a platform
 * without WebCrypto) whose size, where known, still matches: kept, never
 * claimed as proven.
 */
export async function checkOriginal(
  buf: ArrayBuffer,
  meta: Pick<Photo, 'bytes' | 'sha256'>,
): Promise<OriginalCheck> {
  if (!buf.byteLength) return 'empty';
  if (meta.bytes != null && meta.bytes !== buf.byteLength) return 'size';
  const sha256 = meta.sha256 ? await sha256Hex(buf) : undefined;
  if (!sha256) return 'unverified';
  return sha256 === meta.sha256 ? 'ok' : 'digest';
}

/** The copy is not the original it is meant to be. */
export const damagedCopy = (c: OriginalCheck) => c !== 'ok' && c !== 'unverified';

/** When a picked image was taken: EXIF first, else the file's own date if it isn't "now". */
export async function captureTime(file: Blob, tz?: string): Promise<number | undefined> {
  // EXIF sits at the start of a JPEG: read a header slice (read only — a
  // slice is never stored, which WebKit gets wrong).
  const head = await file.slice(0, 256 * 1024).arrayBuffer();
  const exif = exifTime(head);
  if (exif) {
    const t = exif.offset
      ? Date.parse(`${exif.wall}${exif.offset}`)
      : wallToInstant(exif.wall.slice(0, 16), tz);
    if (t != null && !Number.isNaN(t)) return t;
  }
  const modified = (file as File).lastModified;
  // A camera capture (or a picker that stamps the pick time) says "now": not a capture time.
  return modified && Math.abs(Date.now() - modified) > 60_000 ? modified : undefined;
}

/** Files in the order they were taken (reads only each file's header). */
async function inCaptureOrder(files: Blob[], tz?: string) {
  // A header that can't be read means an unknown time, not a lost batch.
  const timed = await Promise.all(
    files.map(async (file, i) => ({
      file,
      i,
      takenAt: await captureTime(file, tz).catch(() => undefined),
    })),
  );
  return timed.sort((a, b) => (a.takenAt ?? Infinity) - (b.takenAt ?? Infinity) || a.i - b.i);
}

/**
 * One picked or captured image as a photo record: copied to its own bytes
 * (never a reference into the picked file), with its size and SHA-256
 * recorded so its NAS copy can be verified, and its capture time.
 */
async function photoRecord(
  file: Blob,
  takenAt: number | undefined,
  target: PhotoTarget,
  createdAt: number,
): Promise<Photo> {
  const buf = await file.arrayBuffer();
  const sha256 = await sha256Hex(buf);
  return {
    id: newId(),
    tripId: target.tripId,
    stopId: target.stopId ?? null,
    expenseId: target.expenseId ?? null,
    ...(target.momentId ? { momentId: target.momentId } : {}),
    kind: target.kind,
    // The type the bytes show: a picker can give HEIC no type, or the wrong one.
    blob: new Blob([buf], {
      type: photoFormat(new Uint8Array(buf).subarray(0, 32), file.type).mime,
    }),
    bytes: buf.byteLength,
    ...(sha256 ? { sha256 } : {}),
    ...(takenAt != null ? { takenAt } : {}),
    ...(target.kind === 'receipt' && (file as File).name
      ? { name: (file as File).name, ...(file.type ? { mime: file.type } : {}) }
      : {}),
    createdAt,
  };
}

/**
 * A few images (receipts) as records, without writing them, so a caller can
 * add them inside its own transaction — reading and hashing can't run inside
 * one. Holds them all in memory: for many photos, use addPhotos.
 */
export async function preparePhotos(files: Blob[], target: PhotoTarget): Promise<Photo[]> {
  const now = Date.now();
  const out: Photo[] = [];
  for (const [n, { file, takenAt }] of (await inCaptureOrder(files, target.tz)).entries())
    out.push(await photoRecord(file, takenAt, target, now + n));
  return out;
}

/** A batch that stopped part-way: the photos already saved, and the files still to save. */
export class PhotoBatchError extends Error {
  constructor(
    readonly saved: string[],
    readonly remaining: Blob[],
    cause: unknown,
  ) {
    super(cause instanceof Error ? cause.message : String(cause));
  }
}

/**
 * Store picked or captured images in the order they were taken, one at a
 * time — a big multi-select from the library never sits in memory at once.
 * Distinct, ordered stamps keep a batch in capture order everywhere. Each
 * photo is saved as it is read, so a failure part-way (storage full, a file
 * that can't be read) keeps what was saved and throws a PhotoBatchError
 * naming the files left: retrying those never duplicates the saved ones.
 */
export async function addPhotos(files: Blob[], target: PhotoTarget): Promise<string[]> {
  const now = Date.now();
  const ids: string[] = [];
  const ordered = await inCaptureOrder(files, target.tz);
  for (const [n, { file, takenAt }] of ordered.entries()) {
    try {
      const row = await photoRecord(file, takenAt, target, now + n);
      await db.transaction(
        'rw',
        db.trips,
        db.photos,
        db.stops,
        db.expenses,
        db.moments,
        async () => {
          await requireTrip(row.tripId);
          await requireTripTarget(row.tripId, 'stops', row.stopId);
          await requireTripTarget(row.tripId, 'expenses', row.expenseId);
          await requireTripTarget(row.tripId, 'moments', row.momentId);
          await db.photos.add(row.momentId ? await originalAtCurrentMoment(row) : row);
        },
      );
      ids.push(row.id);
    } catch (err) {
      throw new PhotoBatchError(
        ids,
        ordered.slice(n).map((o) => o.file),
        err,
      );
    }
  }
  return ids;
}

export async function addPhoto(file: Blob, target: PhotoTarget): Promise<string> {
  return (await addPhotos([file], target))[0];
}

/** The hex digits of a photo id, which its reference is a prefix of. */
const hex = (id: string) => id.replace(/-/g, '').toLowerCase();

/**
 * A short, stable name for a photo — the same on every device and in every
 * prompt, whatever it's attached to: 'P-3f9a1c'.
 */
export function photoRef(id: string): string {
  return `P-${hex(id).slice(0, 6)}`;
}

/**
 * References for a set of photos: six hex digits as always, lengthened only
 * for ids that would otherwise share one. Six digits is 16 million values, so
 * two of a few hundred photos collide now and then — and a repeated reference
 * would put one photo where the other belongs in a journal. A longer
 * reference is still a prefix of the id, so every reference already written
 * keeps resolving (see journal.ts).
 *
 * ponytail: twelve digits for a clash, not "until unique" — two ids sharing
 * 48 bits needs millions of photos. Loop the prefix length if that day comes.
 */
export function photoRefs(ids: string[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const id of ids) {
    const short = hex(id).slice(0, 6);
    counts.set(short, (counts.get(short) ?? 0) + 1);
  }
  return new Map(
    ids.map((id) => {
      const h = hex(id);
      return [id, `P-${counts.get(h.slice(0, 6))! > 1 ? h.slice(0, 12) : h.slice(0, 6)}`];
    }),
  );
}

/** Capture order: when taken where known, else when added. */
export function photoTime(p: Pick<Photo, 'takenAt' | 'createdAt'>): number {
  return p.takenAt ?? p.createdAt;
}

/**
 * Originals another copy of this data lists and this device does not hold yet:
 * the NAS had no file for them, a restore was interrupted, or it ran offline.
 * Kept (device-local) until they arrive or are deliberately given up, so a
 * push for something else can never quietly drop them from the NAS's list.
 */
export const OUTSTANDING_KEY = 'local:outstandingPhotos';

export async function outstandingPhotos(): Promise<Record<string, PhotoMeta>> {
  return ((await db.kv.get(OUTSTANDING_KEY))?.value as Record<string, PhotoMeta> | undefined) ?? {};
}

/** Replace the outstanding list, writing only when it changed. Call inside a transaction on db.kv. */
export async function setOutstanding(next: Record<string, PhotoMeta>): Promise<void> {
  const had = await db.kv.get(OUTSTANDING_KEY);
  if (!Object.keys(next).length) {
    if (had) await db.kv.delete(OUTSTANDING_KEY);
  } else if (!same((had?.value as object) ?? {}, next))
    await db.kv.put({ key: OUTSTANDING_KEY, value: next });
}

export async function originalAtCurrentMoment<T extends PhotoMeta>(photo: T): Promise<T> {
  if (!photo.momentId) return photo;
  const moment = await db.moments.get(photo.momentId);
  return moment?.tripId === photo.tripId ? { ...photo, stopId: moment.stopId } : photo;
}

/** Compare reconciled identities synchronously so unchanged rows never yield the transaction. */
export function originalIdentityPatch(held: PhotoMeta, { bytes, sha256 }: PhotoMeta) {
  if (held.bytes !== bytes || held.sha256 !== sha256) return { bytes, sha256 };
}

export const RECOVERY_COPY = 'local:previous-original:';

/** Keep metadata writes from making an IndexedDB-backed Blob unreadable in WebKit. */
export async function ownStoredPhoto(photo: Photo): Promise<Blob> {
  const buf = await Dexie.waitFor(photo.blob.arrayBuffer());
  if (buf.byteLength !== photo.blob.size)
    throw new Error('The stored original could not be read in full.');
  return new Blob([buf], { type: photo.blob.type });
}

/** Check the held bytes inside the write transaction, irrespective of matching metadata. */
export async function retainOriginalIdentity(
  id: string,
  expected: PhotoMeta,
  dryRun = false,
): Promise<boolean> {
  const photo = await db.photos.get(id);
  if (!photo) return false;
  const patch = originalIdentityPatch(photo, expected);
  const buf = await Dexie.waitFor(photo.blob.arrayBuffer()).catch(() => null);
  if (!buf || buf.byteLength !== photo.blob.size) return false;
  const checked = await Dexie.waitFor(checkOriginal(buf, expected));
  if (damagedCopy(checked) || (checked === 'unverified' && patch?.sha256)) return false;
  if (patch && !dryRun)
    await db.photos.put({ ...photo, ...patch, blob: new Blob([buf], { type: photo.blob.type }) });
  return true;
}

/** A verified recovery can take the active slot after the previous bytes are saved separately. */
export async function storeRecoveredPhoto(photo: Photo, existing?: Photo): Promise<void> {
  if (!existing) {
    await db.photos.add(photo.momentId ? await originalAtCurrentMoment(photo) : photo);
    return;
  }
  const key = RECOVERY_COPY + existing.id;
  const blob = await ownStoredPhoto(existing).catch(() => null);
  if (blob)
    await db.kv.add({
      key: (await db.kv.where('key').equals(key).count()) ? `${key}:${newId()}` : key,
      value: blob,
    });
  await db.photos.put({
    ...(existing.momentId ? await originalAtCurrentMoment(existing) : existing),
    bytes: photo.bytes,
    sha256: photo.sha256,
    blob: photo.blob,
    backedUp: photo.backedUp,
  });
}

export async function deletePreviousOriginals(ids: string[]): Promise<void> {
  const keys = ids.map((id) => RECOVERY_COPY + id);
  await db.kv.bulkDelete(keys);
  await db.kv
    .where('key')
    .startsWithAnyOf(keys.map((key) => key + ':'))
    .delete();
}

/** Active links go with the original. Explicit unlinks still govern older restores. */
async function deleteActiveDocumentLinks(id: string): Promise<void> {
  await db.kv
    .where('key')
    .startsWith(`${DOC_LINK}${id}:`)
    .filter((r) => !docLink(r)?.off)
    .delete();
}

/** Keep a Moment's resolved placement in step for both held and waiting originals. */
export async function placeMomentPhotos(
  moment: Pick<import('./db').Moment, 'id' | 'tripId' | 'stopId'>,
): Promise<void> {
  const photos = await db.photos.where('momentId').equals(moment.id).toArray();
  const waiting = await outstandingPhotos();
  for (const photo of photos) {
    if (photo.tripId !== moment.tripId || photo.stopId === moment.stopId) continue;
    const blob = await ownStoredPhoto(photo).catch(() => null);
    if (blob) await db.photos.put({ ...photo, stopId: moment.stopId, blob });
    else {
      const { blob: _bytes, ...meta } = photo;
      waiting[photo.id] = originalIdentity(meta, waiting[photo.id]);
    }
  }
  for (const photo of Object.values(waiting))
    if (photo.tripId === moment.tripId && photo.momentId === moment.id)
      photo.stopId = moment.stopId;
  await setOutstanding(waiting);
}

/** Off the list: stored here now. Call inside a transaction on db.kv. */
export async function settleOriginals(ids: string[]): Promise<void> {
  const waiting = await outstandingPhotos();
  const had = ids.filter((id) => waiting[id]);
  for (const id of had) delete waiting[id];
  if (had.length) await setOutstanding(waiting);
}

/**
 * Stop looking for an original this device does not hold: recorded as deleted
 * everywhere, with its links, whether or not anything had listed it here yet.
 * The latest state decides, not the list that offered the choice: if its
 * bytes arrived meanwhile, they are kept ('held').
 */
export async function giveUpOriginal(id: string): Promise<'given-up' | 'held'> {
  return db.transaction('rw', db.photos, db.kv, async () => {
    if (await db.photos.get(id)) {
      return 'held' as const;
    }
    await db.kv.put({ key: `${TOMBSTONE}${id}`, value: Date.now() });
    await deleteActiveDocumentLinks(id);
    await deletePreviousOriginals([id]);
    await settleOriginals([id]);
    return 'given-up' as const;
  });
}

/**
 * Delete originals and record a tombstone for each, so the deletion reaches
 * other devices (sync never infers a photo deletion from absence: it may be
 * the only copy). Their document links go with them, and one still outstanding
 * is given up too — left behind, it would bring its trip back with it. `only`
 * narrows which of the matches go — a moment's photos are indexed under the
 * stop it was linked to as well, and must not go with that stop. Call inside a
 * transaction that includes db.photos and db.kv.
 */
export async function deletePhotosWhere(
  index: 'id' | 'tripId' | 'stopId' | 'momentId',
  value: string,
  only?: (photo: Pick<Photo, 'momentId'>) => boolean,
): Promise<void> {
  const match = db.photos.where(index).equals(value);
  const ids = (await (only ? match.filter(only) : match).primaryKeys()) as string[];
  const waiting = await outstandingPhotos();
  const given = Object.values(waiting).filter((m) => m[index] === value && (!only || only(m)));
  const all = [...new Set([...ids, ...given.map((m) => m.id)])];
  if (!all.length) return;
  const at = Date.now();
  await db.kv.bulkPut(all.map((id) => ({ key: `${TOMBSTONE}${id}`, value: at })));
  await db.photos.bulkDelete(ids);
  await deletePreviousOriginals(all);
  for (const id of all) await deleteActiveDocumentLinks(id);
  if (given.length) {
    for (const m of given) delete waiting[m.id];
    await setOutstanding(waiting);
  }
}

export async function deletePhoto(id: string): Promise<void> {
  await db.transaction('rw', db.photos, db.kv, () => deletePhotosWhere('id', id));
}

/**
 * The name to save an original under: the one it came with, where it had one,
 * without anything a file system would read as a path — and always the
 * extension its bytes earn, since a name is only what somebody called it.
 */
export function originalName(
  photo: Pick<Photo, 'name' | 'kind' | 'createdAt'>,
  format: PhotoFormat,
): string {
  const name = photo.name?.replace(/[\p{Cc}\p{Cf}/\\:*?"<>|]+/gu, ' ').trim();
  const stem = name
    ?.replace(/\.[A-Za-z0-9]{1,5}$/, '')
    .replace(/^[.\s]+/, '')
    .slice(0, 120);
  return `${stem || `systema-${photo.kind}-${photo.createdAt}`}.${format.ext}`;
}

/**
 * Trigger a download of the original bytes, named for what they are. The
 * format is read beforehand (see photoFormats): the tap must stay synchronous.
 */
export function downloadPhoto(
  photo: Photo,
  format: PhotoFormat = photoFormat(new Uint8Array(), photo.blob.type),
): void {
  const url = URL.createObjectURL(photo.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = originalName(photo, format);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
