import { db, requireTrip, requireTripTarget, type Photo } from './db';
import {
  PhotoBatchError,
  deletePhotosWhere,
  outstandingPhotos,
  preparePhotos,
  type PhotoTarget,
} from './photos';
import { photoFormat } from './photo-format';
import { DOC_LINK, bookingTarget, docLink, docLinkKey, type DocLink } from './sync';

/**
 * Tickets, receipts and screenshots: kept with the trip first, matched to what
 * they are for later.
 *
 * An original is stored once, as a private row of its trip (kind 'receipt',
 * owned by nothing else). Each booking or payment it serves is a separate link
 * row, so one PDF can be the ticket on Before you go and the receipt on its
 * expense without a second copy, and unlinking or deleting either leaves the
 * original with the trip. Only deleting the original itself, or its whole
 * trip, removes it.
 *
 * Both halves travel with every version of the app: the row is the same kind
 * older ones already accept, store and sync (and keep out of the journal,
 * covers and export packs), and the links are synced key/value rows they carry
 * without reading. A receipt saved before links existed names its expense on
 * its own row; it is read as linked to it.
 */

export type DocTarget = { kind: DocLink['kind']; ref: string };
type DocumentSelection = { tripId: string; targets: DocTarget[] };

/** Private documents, as opposed to photographs of the trip. */
export const isDocument = (p: Pick<Photo, 'kind'>) => p.kind === 'receipt';

export const tripDocuments = (tripId: string): Promise<Photo[]> =>
  db.photos
    .where('tripId')
    .equals(tripId)
    .filter(isDocument)
    .toArray()
    .then((rows) => rows.sort((a, b) => a.createdAt - b.createdAt));

export const tripDocLinks = (tripId: string): Promise<DocLink[]> =>
  db.kv
    .where('key')
    .startsWith(DOC_LINK)
    .toArray()
    .then((rows) => rows.map(docLink).filter((l): l is DocLink => l?.tripId === tripId));

/**
 * Whether a document is for one booking or payment: a link says so, or — for
 * a receipt saved before links — its own expense, unless it was taken off.
 */
function isFor(doc: Pick<Photo, 'id' | 'expenseId'>, links: DocLink[], t: DocTarget): boolean {
  const said = links.find((l) => l.docId === doc.id && l.kind === t.kind && l.ref === t.ref);
  if (said) return !said.off;
  return t.kind === 'expense' && doc.expenseId === t.ref;
}

/** The documents serving one booking or payment. */
export function documentsFor(docs: Photo[], links: DocLink[], target: DocTarget): Photo[] {
  return docs.filter((d) => isFor(d, links, target));
}

/** Everything one document is for, with an older receipt's own expense counted. */
export function targetsOf(doc: Pick<Photo, 'id' | 'expenseId'>, links: DocLink[]): DocTarget[] {
  const out: DocTarget[] = links
    .filter((l) => l.docId === doc.id && !l.off)
    .map(({ kind, ref }) => ({ kind, ref }));
  // Bookings first: what it is, then what was paid for it.
  out.sort((a, b) => Number(a.kind === 'expense') - Number(b.kind === 'expense'));
  const own: DocTarget | null = doc.expenseId ? { kind: 'expense', ref: doc.expenseId } : null;
  if (own && isFor(doc, links, own) && !out.some((t) => t.kind === 'expense' && t.ref === own.ref))
    out.push(own);
  return out;
}

/** The bytes are something this app can keep and show: a picture or a PDF. */
async function problemWith(file: Blob): Promise<string | null> {
  if (!file.size) return 'is empty';
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const { ext, mime } = photoFormat(head, file.type);
  // An SVG is a document that can run code, whatever its type says it is.
  return ext === 'pdf' || (mime.startsWith('image/') && !mime.includes('svg'))
    ? null
    : 'is not a picture or a PDF';
}

const documentTarget = (tripId: string): PhotoTarget => ({ tripId, kind: 'receipt' });

/** Records for a few documents, unwritten, for a caller's own transaction. */
export async function prepareDocuments(tripId: string, files: Blob[]): Promise<Photo[]> {
  for (const f of files) {
    const problem = await problemWith(f);
    if (problem) throw new Error(`${(f as File).name || 'That file'} ${problem}`);
  }
  return preparePhotos(files, documentTarget(tripId));
}

/** Write prepared documents and their links inside the caller's transaction. */
export async function putDocuments(docs: Photo[], targets: DocTarget[] = []): Promise<void> {
  if (!docs.length) return;
  for (const tripId of new Set(docs.map((d) => d.tripId))) await requireTrip(tripId);
  await db.photos.bulkAdd(docs);
  for (const d of docs) for (const t of targets) await putLink(d, t);
}

const putLink = async (doc: Pick<Photo, 'id' | 'tripId'>, t: DocTarget) => {
  const target = t.kind === 'need' ? bookingTarget(t.ref) : undefined;
  if (t.kind === 'expense') await requireTripTarget(doc.tripId, 'expenses', t.ref);
  else if (target) await requireTripTarget(doc.tripId, target.table, target.id);
  const value: DocLink = { docId: doc.id, tripId: doc.tripId, ...t, at: Date.now() };
  return db.kv.put({ key: docLinkKey(value), value });
};

/**
 * Save picked files one at a time, so a big batch is never all in memory and a
 * failure part-way keeps what was saved (PhotoBatchError names the rest). A
 * file that is neither a picture nor a PDF is refused without stopping the
 * others.
 */
export async function addDocuments(
  tripId: string,
  files: Blob[],
  targets: DocTarget[] = [],
): Promise<{ ids: string[]; refused: string[] }> {
  const ids: string[] = [];
  const refused: string[] = [];
  // Kept in the order they were picked, however fast they are saved.
  const now = Date.now();
  for (const [n, file] of files.entries()) {
    try {
      const problem = await problemWith(file);
      if (problem) {
        refused.push(`${(file as File).name || 'A file'} ${problem}`);
        continue;
      }
      const docs = (await preparePhotos([file], documentTarget(tripId))).map((d) => ({
        ...d,
        createdAt: now + n,
      }));
      await db.transaction(
        'rw',
        [db.photos, db.kv, db.trips, db.expenses, db.cities, db.stops],
        async () => {
          await requireTrip(tripId);
          await putDocuments(docs, targets);
        },
      );
      ids.push(docs[0].id);
    } catch (err) {
      throw new PhotoBatchError(ids, files.slice(n), err);
    }
  }
  return { ids, refused };
}

/** Say what a stored document is for. The bytes are not copied. */
export async function linkDocument(docId: string, target: DocTarget): Promise<void> {
  await db.transaction('rw', [db.photos, db.kv, db.expenses, db.cities, db.stops], async () => {
    const doc = await db.photos.get(docId);
    if (!doc || !isDocument(doc)) throw new Error('This document is no longer available.');
    await putLink(doc, target);
  });
}

/**
 * Take a document off one booking or payment; the original stays with the
 * trip. Said with a row of its own ('taken off'), never by deleting the link:
 * a restore only adds what is missing, so a link that was simply gone would
 * come back from any older backup, and an older receipt names its expense on
 * its own (never rewritten) row anyway.
 */
export async function unlinkDocument(docId: string, target: DocTarget): Promise<void> {
  await db.transaction('rw', db.photos, db.kv, async () => {
    const doc = await db.photos.get(docId);
    const key = docLinkKey({ docId, ...target });
    const tripId = doc?.tripId ?? docLink((await db.kv.get(key)) ?? { key, value: null })?.tripId;
    if (!tripId) return; // nothing to take it off
    const value: DocLink = { docId, tripId, ...target, at: Date.now(), off: true };
    await db.kv.put({ key, value });
  });
}

/** From one owner to another, with no moment in between when it has neither. */
export async function moveDocument(docId: string, from: DocTarget, to: DocTarget): Promise<void> {
  await db.transaction('rw', [db.photos, db.kv, db.expenses, db.cities, db.stops], async () => {
    await linkDocument(docId, to);
    if (from.kind !== to.kind || from.ref !== to.ref) await unlinkDocument(docId, from);
  });
}

/** A payment is going: its links go, every original stays with the trip. */
export async function dropExpenseLinks(expenseId: string): Promise<void> {
  const rows = await db.kv.where('key').startsWith(DOC_LINK).toArray();
  const target: DocTarget = { kind: 'expense', ref: expenseId };
  const docs = new Map<string, string>();
  for (const row of rows) {
    const link = docLink(row);
    if (link?.kind === 'expense' && link.ref === expenseId && !link.off)
      docs.set(link.docId, link.tripId);
  }
  await db.photos
    .where('expenseId')
    .equals(expenseId)
    .each((p) => {
      docs.set(p.id, p.tripId);
    });
  for (const p of Object.values(await outstandingPhotos()))
    if (p.expenseId === expenseId) docs.set(p.id, p.tripId);
  for (const [docId, tripId] of docs) {
    const value: DocLink = { docId, tripId, ...target, at: Date.now(), off: true };
    await db.kv.put({ key: docLinkKey(value), value });
  }
}

/** Re-read the displayed original and its effective links inside the write. */
async function selectedDocument(docId: string, selected: DocumentSelection) {
  await requireTrip(selected.tripId);
  const doc = await db.photos.get(docId);
  if (!doc || !isDocument(doc) || doc.tripId !== selected.tripId)
    throw new Error('This document is no longer available in this trip.');
  const targets = targetsOf(doc, await tripDocLinks(doc.tripId));
  const expected = new Set(selected.targets.map((t) => docLinkKey({ docId, ...t })));
  if (
    expected.size !== targets.length ||
    targets.some((t) => !expected.has(docLinkKey({ docId, ...t })))
  )
    throw new Error('The matches changed. Review where this document is used and try again.');
  return { doc, targets };
}

/** Keep the old bytes with the trip while moving the checked matches. */
export async function replaceDocument(
  docId: string,
  selected: DocumentSelection,
  file: Blob,
): Promise<void> {
  const replacement = await prepareDocuments(selected.tripId, [file]);
  await db.transaction(
    'rw',
    [db.trips, db.photos, db.kv, db.expenses, db.cities, db.stops],
    async () => {
      const { targets } = await selectedDocument(docId, selected);
      await putDocuments(replacement, targets);
      for (const target of targets) await unlinkDocument(docId, target);
    },
  );
}

/** Delete an original, everywhere it was used (tombstoned, so the deletion syncs). */
export async function deleteDocument(docId: string, selected?: DocumentSelection): Promise<void> {
  await db.transaction('rw', db.trips, db.photos, db.kv, async () => {
    if (selected) await selectedDocument(docId, selected);
    else {
      const doc = (await db.photos.get(docId)) ?? (await outstandingPhotos())[docId];
      if (!doc || !isDocument(doc)) return;
      await requireTrip(doc.tripId);
    }
    await deletePhotosWhere('id', docId);
  });
}
