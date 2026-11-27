---
id: 20261125-make-trip-planning-tickets-and-travel-re-5f26
contractId: 20261125-make-trip-planning-tickets-and-travel-re-5f26
patchId: 5f9d9523d9409d11295776283efaed82aee33727
reviewer: claude
state: sealed
verdict: request_changes
findings:
  - family: Recorded and derived travel dates
    summary: Keep trip dates consistent across deliberate itinerary edits, screens,
      exports and sorting while preserving recorded fields during add-only
      restore.
    counterexample: A sheet-imported trip has stored dates of 10-15 March and no
      dated legs. Adding a leg arriving on 12 March and departing on 18 March
      leaves the stored dates unchanged. Setting outbound and homeward days of
      12 and 18 March also leaves the stored dates unchanged. Home and Plan show
      12-18 March while Journal, trip pack exports and Insights use 10-15 March.
createdAt: 2026-11-27T22:11:33.419Z
sealedAt: 2026-11-27T22:26:33.986Z
---

# Review: Make trip planning, tickets and travel records easier to use and recover

> A fresh-eyes review, bound to one exact diff. If the code changes after this,
> the seal breaks and the review must be redone — the maths checks, not the chat.
> A Fresh Reviewer is a NEW session that did not build this diff.
> The same provider is fine — what must not be reused is the session that wrote
> the code, because it already believes the diff is right.

- **Contract:** 20261125-make-trip-planning-tickets-and-travel-re-5f26
- **Issue:** https://github.com/ethan-ghoreishi/systema/issues/29
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Diff patch-id:** `5f9d9523d9409d11295776283efaed82aee33727`
- **Computed by:** prismatica 0.12.0 · build sha256:f6e81d1349bc5133 · installed package, not registry-verified

## The Delta this change was framed from

# Show the arrangements each known journey actually requires, when to leave and land, and the saved original ticket when needed. Let the traveller add details over time, from either booking or expense entry.

_approved · about "prepare-bookings-and-departures" step 1_

## Today

Plan derives outward and home ticket needs, per-city transfers and departure prompts. An independently booked middle service can have a departure but no corresponding ticket need.

## Instead

Show the arrangements each known journey actually requires, when to leave and land, and the saved original ticket when needed. Let the traveller add details over time, from either booking or expense entry.

## Keep

- Derived needs, stable links, separate booked and paid states, one spend per actual purchase.

## New assumptions

_none_

## Show me

Open a London → Verona → Tirana → London example. Reopen the middle ticket offline, find the final London landing and distinguish a separately purchased leg from a connection covered by another ticket.



## Re-review after a rejection — scoped to the rework

The last review of this contract asked for changes. This is NOT the whole plan
restated: it is what changed since the previously reviewed head, the findings
that review recorded, and the paths the rework touched — read any file you need
from the lane. The same Check already bound to this head is not to be rerun
wholesale.

Verify each prior finding's FAMILY across every consumer in the repository, not
only the lines this rework changed: a family is closed when no instance of its
invariant survives anywhere, and a fix that reached one consumer while a sibling
still breaks it is not closed.

**Approved intent:** `.prismatica/intents/20261125-make-trip-planning-tickets-and-travel-re-5f26.md`

**Findings from the previous review:**

- **Original bytes remain recoverable** — Detect and repair a damaged held original even if its stored identity already matches the incoming manifest. Preserve the held copy when possible and keep the verified copy recoverable.
  _counterexample:_ A device holds BAD! under the recorded SHA-256 of GOOD. A verified ZIP and embedded JSON each restore zero originals and queue nothing, sync against the good NAS copy makes no photo request and says Up to date, and the next full ZIP omits the original.
- **Recorded and derived travel dates** — Add-only restore must preserve recorded fields, and clearing a derived endpoint must leave it unknown throughout the app.
  _counterexample:_ An identical add-only restore reports zero fields filled yet rewrites a stored 17 March end to a derived 18 March. Clearing the only homeward date keeps a 12 March start but tripEndIso invents that same date as the end.
- **Moment photographs follow their current stop** — Resolve placement from the current Moment when remembering or committing an original, independently of its byte identity.
  _counterexample:_ Start a NAS download of a missing Moment photo at Stop A, then move the Moment to B before the reply. The queue correctly moves to B but the download stores A. A metadata-only restore omitting the already-local Moment also queues the photo at A.
- **Deletion, unlink and conflict decisions survive backup** — Preserve a newer explicit unlink when the original is deleted and subsequently recovered. Sweep local deletion, sync tombstones and verified restore.
  _counterexample:_ Save a ZIP with a document linked to an expense, unlink it, then delete the document. Recovery from the verified ZIP restores the original and reactivates the older expense link because deletion discarded the off marker.
- **Trip ownership at writes and recovery** — Apply the same ownership rules to local coverage writes and NAS Check as to restore and Sync. Refuse stale new attachments to deleted targets while retaining unresolved historical references.
  _counterexample:_ Local outbound ticket coverage and city transfer coverage can point at another trip, producing a rejected backup. A Stop capture can report success after the Stop disappears. NAS Check previews a sync as viable when a local document's unresolved expense is supplied under another trip, while Sync correctly refuses it.
- **Finder selections and edits preserve coherent options** — Keep distinct selected services, bind promotion to the current option and preserve the two ends of an open-jaw itinerary.
  _counterexample:_ Two selected rows with the same routes and departure clocks but distinct flight numbers and arrival clocks leave one option. Promotion creates a trip from an option removed since it was rendered, and a VRN-in and TIA-out itinerary puts the Tirana departure on a single Verona leg.
- **Historical prices use the recorded journey and denominator** — Use attributable airports and directions for measured per-person transfers, and keep uncertain combined fares out of airport-specific samples.
  _counterexample:_ A Gatwick return stamped transfer-uk:back is measured as 12 pounds at Stansted because a note mentions the outbound airport. A 24-pound two-way purchase for two people gives a 6-pound Stansted sample when the return airport is unknown.
- **Recovery status reflects what was verified** — Reconcile recovery and upload failure records, and report the state of held bytes separately from snapshot agreement and files absent from the device.
  _counterexample:_ An upload failure subsequently becomes an outstanding verification item. Retry reports minus one other photo. A verified NAS recovery stores GOOD and clears the outstanding item, but the failure and negative count persist on further retries.

**What changed since the previously reviewed head:**

```diff
diff --git a/README.md b/README.md
index c48b6c3ad6c1c0bf05bf3abb38fc871bf2d95361..637888c1f5bdf1d3f259e91470342cc897977c65 100644
--- a/README.md
+++ b/README.md
@@ -595,7 +595,8 @@ library. Also parked: strict JSON itinerary import, an accreting lens library, a
 engine, AI-assisted candidate sorting, logistics beyond the countdown, journal
 import, and photo-to-lens tagging. Deliberately not built — kept simple.
 
-
-When a backup describes a photo more precisely than the device can verify, the
-existing copy stays in place while Restore or Sync looks for verified bytes.
-After a verified replacement, Settings offers the previous local copy for download.
+Restore and manual Sync check held originals against their recorded identity,
+even when the manifest agrees. A damaged local copy stays in place until a
+verified replacement arrives. Settings offers any readable previous copies
+for download. Routine background sync transfers changes and retries known
+problems without re-reading the whole photo library.
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index 0ecf568e2946dc4a5a28f6523bd508d92de0fae9..27bacd6c87d9414d4b05cd8aa8d89fc8f9d39a5a 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -295,8 +295,11 @@ If anything fails, note the device, Safari or installed mode, Settings Version,
 step number and exact message. For the clipped navigation fault, take a
 screenshot before closing the app, including whether the keyboard was just open.
 
-
 For independent review, save the results of both production Chromium tests from
 `npm run test:pwa` alongside the full Prismatica Check. Record the commit before
 and after the PWA run so a reviewer can match the two-build update and cold
-offline tests to the reviewed patch.
+offline tests to the reviewed patch. Keep the isolated PHP results against the
+same commit. The previous-writer journey in `tests/e2e/roundtrip.spec.ts`
+exercises a version-1 ZIP, refusal of a version-2 ZIP and snapshot, and
+preservation of unsent edits across an update. This phone walkthrough uses only
+the disposable origin and leaves sync off.
diff --git a/docs/nas-backup-setup.md b/docs/nas-backup-setup.md
index a4054ca268fff58aca881cdcd15e800ab482d711..424952b4abea032d573231ba3068bfa97f4fe134 100644
--- a/docs/nas-backup-setup.md
+++ b/docs/nas-backup-setup.md
@@ -425,8 +425,9 @@ with no type; they are intact, and show wherever that browser can decode HEIC.
 3. **Paste from clipboard:** a `.json` backup copied on the Mac (Universal
    Clipboard) — same check and preview.
 
-Restoring only adds records this device doesn't have — safe over existing data,
-and safe to run twice. To move edits between devices, use NAS sync. A file in the
+Add-only restore keeps existing travel dates and other recorded fields. It adds
+missing records and can recover an original with verified bytes. To move edits
+between devices, use NAS sync. A file in the
 backup that is not the original recorded for it (the wrong bytes, cut short,
 empty) is counted and left out, even when the ZIP's own checksum is right. Every
 original a restore means to bring back and cannot store — absent from the file,
@@ -470,8 +471,16 @@ _Restore from a backup file_ — the trip's photos come back from the NAS too.
   receiver (which would hand over `$TOKEN` as plain text) have no business
   there.
 
-
-An unanswered photo check is shown separately from an absent or damaged file.
-If the device holds bytes that do not match a newly recorded digest, Sync keeps
-them and waits for a verified original. After recovery, the previous copy can be
-downloaded from Backup on that device.
+**Check NAS copy** compares snapshots and checks their files separately. It
+keeps a damaged held copy and queues it for recovery. **Sync now** also checks
+held originals listed on the NAS and tries to fetch verified replacements.
+After recovery, readable previous copies are available in Backup on that device.
+Automatic sync retries known gaps without scanning every held file.
+
+**Recovery around an upgrade.** Before a release that writes version 2, keep a
+verified pre-upgrade ZIP outside the app and retain the matching NAS snapshot
+and originals. Keep sync paused if you need to revert the app. The previous
+release can restore that version-1 ZIP in a separate app origin. If version 2
+has been written, keep newer device edits and the newer backup too. Reopen
+or restore those with a version-2-compatible build before resuming sync.
+Check both devices for unsent edits before choosing a recovery point.
diff --git a/src/components/MomentCapture.svelte b/src/components/MomentCapture.svelte
index a1d1b2a1976b7bf2740a79ba4b2186cd278e060d..a6905a8704daa5b5730c00c9be5c043bbdda8607 100644
--- a/src/components/MomentCapture.svelte
+++ b/src/components/MomentCapture.svelte
@@ -12,7 +12,7 @@
   } from '../lib/moments';
   import { liveQuery } from 'dexie';
   import { db } from '../lib/db';
-  import { preparePhotos, photoTime } from '../lib/photos';
+  import { originalAtCurrentMoment, preparePhotos, photoTime } from '../lib/photos';
   import { hasPin } from '../lib/maps';
   import PhotoGallery from './PhotoGallery.svelte';
   import { activeLegId } from '../lib/trip-shape';
@@ -196,7 +196,11 @@
           else writtenId = await addMoment({ tripId: trip.id, ...fields });
           if (addedPhotos.length)
             await db.photos.bulkAdd(
-              addedPhotos.map((p) => ({ ...p, momentId: savedId ?? writtenId! })),
+              await Promise.all(
+                addedPhotos.map((p) =>
+                  originalAtCurrentMoment({ ...p, momentId: savedId ?? writtenId! }),
+                ),
+              ),
             );
         },
       );
diff --git a/src/lib/attachments.ts b/src/lib/attachments.ts
index 9550ed7560c4b514f84aaccd9aae45ac197cb0ec..09adf83abf305457c87b5ff965792a73c9492f63 100644
--- a/src/lib/attachments.ts
+++ b/src/lib/attachments.ts
@@ -1,4 +1,4 @@
-import { db, requireTrip, requireSameTrip, type Photo } from './db';
+import { db, requireTrip, requireTripTarget, type Photo } from './db';
 import {
   PhotoBatchError,
   deletePhotosWhere,
@@ -107,15 +107,8 @@ export async function putDocuments(docs: Photo[], targets: DocTarget[] = []): Pr
 
 const putLink = async (doc: Pick<Photo, 'id' | 'tripId'>, t: DocTarget) => {
   const target = t.kind === 'need' ? bookingTarget(t.ref) : undefined;
-  const owned =
-    t.kind === 'expense'
-      ? await db.expenses.get(t.ref)
-      : target?.table === 'cities'
-        ? await db.cities.get(target.id)
-        : target
-          ? await db.stops.get(target.id)
-          : undefined;
-  requireSameTrip(doc.tripId, owned);
+  if (t.kind === 'expense') await requireTripTarget(doc.tripId, 'expenses', t.ref);
+  else if (target) await requireTripTarget(doc.tripId, target.table, target.id);
   const value: DocLink = { docId: doc.id, tripId: doc.tripId, ...t, at: Date.now() };
   return db.kv.put({ key: docLinkKey(value), value });
 };
diff --git a/src/lib/db.ts b/src/lib/db.ts
index 9a35d20d9b7cd96da8964daacc229e6f9206d53c..2b8650bf1ba88b134af22a2ddb2be76e750336d7 100644
--- a/src/lib/db.ts
+++ b/src/lib/db.ts
@@ -660,3 +660,15 @@ export async function requireTrip(id: string): Promise<Trip> {
 export function requireSameTrip(tripId: string, target?: { tripId: string }): void {
   if (target && target.tripId !== tripId) throw new Error('That record belongs to another trip.');
 }
+
+/** Assigning a reference now requires a live target. Reading an older row can leave it unresolved. */
+export async function requireTripTarget(
+  tripId: string,
+  table: 'cities' | 'stops' | 'expenses' | 'moments',
+  id?: string | null,
+): Promise<void> {
+  if (!id) return;
+  const target = await db[table].get(id);
+  if (!target) throw new Error('That record no longer exists.');
+  requireSameTrip(tripId, target);
+}
diff --git a/src/lib/expenses.ts b/src/lib/expenses.ts
index c1cae64450474537ee477d0dac115055bd7bb738..17fa977544de45568e0d064024b31e2d226ba994 100644
--- a/src/lib/expenses.ts
+++ b/src/lib/expenses.ts
@@ -1,4 +1,4 @@
-import { db, requireTrip, requireSameTrip, type Expense, type Trip } from './db';
+import { db, requireTrip, requireSameTrip, requireTripTarget, type Expense, type Trip } from './db';
 import { presetFor } from './presets';
 import { isShared } from './expense-defaults';
 import { FX_LINE, bookingTarget, same } from './sync';
@@ -36,11 +36,13 @@ export interface ExpenseInput {
 async function checkExpenseRefs(
   tripId: string,
   input: Pick<Partial<Expense>, 'cityId' | 'need' | 'needLeg'>,
+  current?: Expense,
 ): Promise<void> {
   const target = bookingTarget(input.need);
-  if (input.cityId) requireSameTrip(tripId, await db.cities.get(input.cityId));
-  if (input.needLeg) requireSameTrip(tripId, await db.cities.get(input.needLeg));
-  if (target) requireSameTrip(tripId, await db[target.table].get(target.id));
+  if (input.cityId !== current?.cityId) await requireTripTarget(tripId, 'cities', input.cityId);
+  if (input.needLeg !== current?.needLeg) await requireTripTarget(tripId, 'cities', input.needLeg);
+  if (target && input.need !== current?.need)
+    await requireTripTarget(tripId, target.table, target.id);
 }
 
 export async function addExpense(tripId: string, input: ExpenseInput): Promise<string> {
@@ -95,7 +97,7 @@ export async function updateExpense(
     // An empty key means deliberately detached; an absent key permits legacy matching.
     // Unless this very edit says what it pays for now.
     requireSameTrip(current.tripId, patch.tripId ? { tripId: patch.tripId } : undefined);
-    await checkExpenseRefs(current.tripId, patch);
+    await checkExpenseRefs(current.tripId, patch, current);
     await db.expenses.update(id, {
       ...patch,
       ...(moved && !('need' in patch) ? { need: '', needLeg: undefined } : {}),
diff --git a/src/lib/export.ts b/src/lib/export.ts
index ef4a8cc6bfd3619fda1359ae4ad96d81632fc4c5..b8d29da7558fe35bccf6327042adee6a6f18568c 100644
--- a/src/lib/export.ts
+++ b/src/lib/export.ts
@@ -8,7 +8,7 @@ import {
   photoRef,
   photoRefs,
   photoTime,
-  rememberOriginals,
+  originalAtCurrentMoment,
   originalIdentityPatch,
   placeMomentPhotos,
   retainOriginalIdentity,
@@ -34,13 +34,7 @@ import {
 import { formatDateRange } from './format';
 import { formatSheetDate } from './sheet';
 import { realExpenses, tripTotalGBP, categorySummary } from './expenses';
-import {
-  derivedTripFields,
-  legOrderProblem,
-  tripDateSources,
-  tripDisplayName,
-  tripShape,
-} from './trip-shape';
+import { legOrderProblem, tripDisplayName, tripShape } from './trip-shape';
 import { formatGBP } from './money';
 import {
   CONFLICT,
@@ -969,15 +963,13 @@ export async function importBackup(
         if (current.sha256 !== m.sha256 || current.bytes !== m.bytes)
           throw new Error('The recorded original changed during restore. Choose the file again.');
         if (!held || !here.has(m.id)) continue;
-        const patch = waiting[m.id] ? current : originalIdentityPatch(held, current);
-        if (!patch) continue;
-        if (await retainOriginalIdentity(m.id, patch, dryRun)) {
-          result.strongerIdentities++;
+        if (await retainOriginalIdentity(m.id, current, dryRun)) {
+          if (waiting[m.id] || originalIdentityPatch(held, current)) result.strongerIdentities++;
           delete waiting[m.id];
         } else {
           repair.add(m.id);
           here.delete(m.id);
-          waiting[m.id] = current;
+          waiting[m.id] = await originalAtCurrentMoment(current);
           result.recoveryNeeded++;
         }
       }
@@ -1084,6 +1076,8 @@ export async function importBackup(
         (m) => !here.has(m.id) && tripsHere.has(m.tripId) && !restoredTombs.has(m.id),
       );
       const wanted = missing.filter((m) => newTrips.has(m.tripId) || !tombs.has(m.id));
+      for (const [i, m] of wanted.entries())
+        if (m.momentId) wanted[i] = await originalAtCurrentMoment(m);
       const restoredEmbedded = legacy.filter(
         (p) =>
           tripsHere.has(p.tripId) &&
@@ -1114,23 +1108,21 @@ export async function importBackup(
             .filter((m) => newTrips.has(m.tripId) && !restoredTombs.has(m.id))
             .map((m) => `${TOMBSTONE}${m.id}`),
         );
+        for (const m of wanted) waiting[m.id] = originalIdentity(m, waiting[m.id]);
         await setOutstanding(waiting);
-        await rememberOriginals(wanted);
       }
       // Embedded copies are already proven (or left out, above): each is the
       // original, so storing it un-deletes it, here and (via sync) elsewhere.
-      for (const p of restoredEmbedded) {
-        if (!p.momentId) continue;
-        const moment = await db.moments.get(p.momentId);
-        if (moment) p.stopId = moment.stopId;
-      }
+      const placedEmbedded: Photo[] = [];
+      for (const p of restoredEmbedded)
+        placedEmbedded.push(p.momentId ? await originalAtCurrentMoment(p) : p);
       const repairingEmbedded = restoredEmbedded.filter((p) => repair.has(p.id));
       if (!dryRun)
         for (const p of repairingEmbedded) await storeRecoveredPhoto(p, await db.photos.get(p.id));
       const added = [
         ...(await addMissing(
           db.photos,
-          restoredEmbedded.filter((p) => !repair.has(p.id)),
+          placedEmbedded.filter((p) => !repair.has(p.id)),
           (r) => r.id,
           { compare: false },
         )),
@@ -1161,29 +1153,6 @@ export async function importBackup(
       const stored = new Set([...added, ...(dryRun ? zipToAdd : [])].map((p) => p.id));
       result.outstanding = wanted.filter((m) => !stored.has(m.id));
       if (!dryRun) {
-        const changedTrips = new Set([
-          ...data.trips.map((t) => t.id),
-          ...data.cities.map((c) => c.tripId),
-        ]);
-        for (const id of changedTrips) {
-          const trip = await db.trips.get(id);
-          if (!trip) continue;
-          const previous = local.trips.find((t) => t.id === id);
-          const before = previous
-            ? [
-                tripDateSources(
-                  previous,
-                  local.cities.filter((c) => c.tripId === id),
-                ),
-              ]
-            : [];
-          const patch = derivedTripFields(
-            trip,
-            await db.cities.where('tripId').equals(id).toArray(),
-            before,
-          );
-          if (Object.keys(patch).length) await db.trips.update(id, patch);
-        }
         const importedMoments = await db.moments.bulkGet((data.moments ?? []).map((m) => m.id));
         for (const m of importedMoments) if (m) await placeMomentPhotos(m);
       }
@@ -1235,13 +1204,11 @@ export async function importBackup(
         const repaired: Photo[] = [];
         for (const p of fresh) {
           if (!(await db.trips.get(p.tripId))) continue;
-          const moment = p.momentId ? await db.moments.get(p.momentId) : undefined;
-          if (moment?.tripId === p.tripId) p.stopId = moment.stopId;
           const held = repair.has(p.id) ? await db.photos.get(p.id) : undefined;
           if (held) {
             await storeRecoveredPhoto(p, held);
             repaired.push(p);
-          } else added.push(p);
+          } else added.push(p.momentId ? await originalAtCurrentMoment(p) : p);
         }
         if (added.length) await db.photos.bulkAdd(added);
         const stored = [...added, ...repaired];
diff --git a/src/lib/insights.ts b/src/lib/insights.ts
index 772e6df0e464df7b7b76f6f155aae4d5147dc168..8a857137a227def744e36dd051650a76ca26f932 100644
--- a/src/lib/insights.ts
+++ b/src/lib/insights.ts
@@ -411,9 +411,9 @@ export function ukTransferByAirport(
   const byHub: Record<string, Sample[]> = {};
   for (const e of realExpenses(expenses)) {
     if (e.subcategory !== UK_TRANSFER || e.fxPending || !(e.amountGBP > 0)) continue;
-    const text = `${e.description} ${e.notes}`.toLowerCase();
-    const named = Object.entries(LONDON_HUBS).find(([name]) => text.includes(name))?.[1];
     const trip = byTrip.get(e.tripId);
+    const party = trip?.partySize;
+    if (!party || party < 1 || !Number.isInteger(party)) continue;
     const out = trip?.outbound?.hub?.trim().toUpperCase();
     const back = trip?.homeward?.hub?.trim().toUpperCase();
     const backKey = 'transfer-uk:back';
@@ -429,20 +429,19 @@ export function ukTransferByAirport(
         ? trip?.homeward?.coveredBy === outKey
         : direction === backKey && trip?.outbound?.coveredBy === backKey;
     const both = covered || /\(return\)/i.test(e.description);
-    // A combined price for different airports does not identify either fare.
-    const hub =
-      both && out && back && out !== back
-        ? undefined
-        : (named ??
-          (direction === backKey
-            ? back
-            : direction === outKey
-              ? out
-              : back && out !== back && !both
-                ? undefined
-                : out || back));
+    const text = e.description.toLowerCase();
+    const named = Object.entries(LONDON_HUBS).filter(([name]) => text.includes(name));
+    const airport = named.length === 1 ? named[0][1] : undefined;
+    // For a combined purchase, both known endpoints must be the same airport.
+    // An older receipt with no structured journey can itself name a return route.
+    let hub: string | undefined;
+    if (both) hub = out || back ? (out === back ? out : undefined) : airport;
+    else if (direction === backKey) hub = back || airport;
+    else if (direction === outKey) hub = out || airport;
+    else if (named.length < 2)
+      hub = airport || (out && back && out !== back ? undefined : out || back);
     if (!hub) continue;
-    const perPerson = e.amountGBP / Math.max(1, trip?.partySize || 1) / (both ? 2 : 1);
+    const perPerson = e.amountGBP / party / (both ? 2 : 1);
     (byHub[hub] ??= []).push({ value: perPerson, date: e.date });
   }
   const out: Record<string, MeasuredCost> = {};
diff --git a/src/lib/moments.ts b/src/lib/moments.ts
index daa6c187a21cca888ce4a2e07d1faaa920ec2dcd..2732daf29eaeebeab55f520987cced6c6bf151bb 100644
--- a/src/lib/moments.ts
+++ b/src/lib/moments.ts
@@ -1,4 +1,12 @@
-import { db, requireTrip, requireSameTrip, type City, type Moment, type Stop } from './db';
+import {
+  db,
+  requireTrip,
+  requireSameTrip,
+  requireTripTarget,
+  type City,
+  type Moment,
+  type Stop,
+} from './db';
 import { instantToWall, wallLabel, wallToInstant } from './tz';
 import { activeLegId, tripEndIso } from './trip-shape';
 import type { Trip } from './db';
@@ -70,9 +78,10 @@ export async function addMoment(input: MomentInput): Promise<string> {
   await db.transaction('rw', db.trips, db.cities, db.stops, db.moments, async () => {
     await requireTrip(row.tripId);
     const stop = stopId ? await db.stops.get(stopId) : undefined;
+    if (stopId && !stop) throw new Error('That stop no longer exists.');
     requireSameTrip(row.tripId, stop);
     alignToStop(row, stop);
-    requireSameTrip(row.tripId, row.cityId ? await db.cities.get(row.cityId) : undefined);
+    await requireTripTarget(row.tripId, 'cities', row.cityId);
     await db.moments.add(row);
   });
   return id;
@@ -122,13 +131,16 @@ export async function updateMoment(
     const next = { ...current, ...patch };
     const cities = await db.cities.where('tripId').equals(current.tripId).toArray();
     const stop = next.stopId ? await db.stops.get(next.stopId) : undefined;
+    if (next.stopId && next.stopId !== current.stopId && !stop)
+      throw new Error('That stop no longer exists.');
     if (current.stopId && !next.stopId && patch.lat == null && patch.lng == null) {
       delete next.lat;
       delete next.lng;
     }
     requireSameTrip(current.tripId, next);
     requireSameTrip(current.tripId, stop);
-    requireSameTrip(current.tripId, next.cityId ? await db.cities.get(next.cityId) : undefined);
+    if (next.cityId !== current.cityId)
+      await requireTripTarget(current.tripId, 'cities', next.cityId);
     alignToStop(next, stop);
     if (!('at' in patch)) keepMomentDate(next, zoneOf(current, cities), zoneOf(next, cities));
     validateMoment(next);
diff --git a/src/lib/nas.svelte.ts b/src/lib/nas.svelte.ts
index a1c543efe5d2de11f8b4a6a5cdc5f9e80fcfbc5f..f96a7034674b32f574abf2091534fbef9b9c4df3 100644
--- a/src/lib/nas.svelte.ts
+++ b/src/lib/nas.svelte.ts
@@ -4,13 +4,14 @@ import { newId } from './ids';
 import { settingsStore } from './settings.svelte';
 import {
   OUTSTANDING_KEY,
-  RECOVERY_COPY,
   checkOriginal,
   damagedCopy,
+  deletePreviousOriginals,
   giveUpOriginal,
   outstandingPhotos,
   setOutstanding,
   originalIdentityPatch,
+  originalAtCurrentMoment,
   retainOriginalIdentity,
   ownStoredPhoto,
   storeRecoveredPhoto,
@@ -268,7 +269,7 @@ async function applyMerge(local: SyncRecords, merged: SyncRecords): Promise<numb
   const gone = local.photosMeta.map((p) => p.id).filter((id) => !keep.has(id));
   if (gone.length) {
     await db.photos.bulkDelete(gone);
-    await db.kv.bulkDelete(gone.map((id) => RECOVERY_COPY + id));
+    await deletePreviousOriginals(gone);
   }
   return changes + gone.length;
 }
@@ -365,6 +366,7 @@ class NasBackup {
   fileBackupLeftOut = $state(0);
   /** Originals listed (by the NAS, or a restore) that this device does not hold yet. */
   waitingIds = $state<string[]>([]);
+  private heldIds = $state.raw<Record<string, true>>({});
   /** The timestamps above have been read from storage. */
   healthLoaded = $state(false);
   /** Why the last sync failed ('' after a success). */
@@ -387,9 +389,14 @@ class NasBackup {
   /** The last push was refused because another device pushed first. */
   private pushedStale = false;
 
-  /** Originals something lists that are not on this device: outstanding, or found missing. */
+  /** Originals listed elsewhere whose files are absent on this device. */
   get notHere(): number {
-    return new Set([...this.waitingIds, ...(this.missing?.items ?? []).map((m) => m.id)]).size;
+    const listed = new Set([...this.waitingIds, ...(this.missing?.items ?? []).map((m) => m.id)]);
+    return [...listed].filter((id) => !this.heldIds[id]).length;
+  }
+
+  get heldForRecovery(): number {
+    return this.waitingIds.filter((id) => this.heldIds[id]).length;
   }
 
   get configured(): boolean {
@@ -422,8 +429,8 @@ class NasBackup {
         if (missing?.value) this.missing = missing.value as MissingPhotos;
         if (test?.value) this.lastTest = test.value as ConnectionTest;
         this.healthLoaded = true;
+        return this.refreshCounts();
       });
-    void this.refreshCounts();
 
     window.addEventListener('online', () => this.schedule(2_000));
 
@@ -475,7 +482,7 @@ class NasBackup {
   schedule(delay = DEBOUNCE_MS): void {
     if (!this.configured) return;
     if (this.timer) clearTimeout(this.timer);
-    this.timer = setTimeout(() => void this.sync(), delay);
+    this.timer = setTimeout(() => void this.sync(false), delay);
   }
 
   private async photoState(): Promise<PhotoState> {
@@ -504,17 +511,28 @@ class NasBackup {
 
   async refreshCounts(): Promise<void> {
     const state = await this.photoState();
-    const seen: Record<string, true> = {};
+    const waiting = await outstandingPhotos();
+    const seen: Record<string, true> = Object.create(null);
+    const pending: string[] = [];
     let total = 0;
     let backed = 0;
     await db.photos.each((p) => {
       seen[p.id] = true;
       total += 1;
+      if (waiting[p.id]) return;
       if (isBacked(p, state)) backed += 1;
+      else pending.push(p.id);
     });
+    this.heldIds = seen;
     this.photosTotal = total;
     this.photosBacked = backed;
-    this.waitingIds = Object.keys(await outstandingPhotos());
+    this.waitingIds = Object.keys(waiting);
+    const pendingIds = new Set(pending);
+    const obsolete = Object.keys(this.failures).filter((id) => !pendingIds.has(id));
+    if (obsolete.length) {
+      for (const id of obsolete) delete this.failures[id];
+      await this.saveFailures();
+    }
     // Forget photos deleted since.
     const stale = Object.keys(state).filter((id) => !seen[id]);
     if (stale.length)
@@ -895,12 +913,12 @@ class NasBackup {
     // Own bytes, not a network-backed Blob: WebKit can store those unreadably.
     const got = await ownBytes(res, meta);
     if (!got) return 'damaged';
-    return db.transaction('rw', db.photos, db.kv, async () => {
+    return db.transaction('rw', db.photos, db.moments, db.kv, async () => {
       const held = await db.photos.get(meta.id);
       if (await db.kv.get(`${TOMBSTONE}${meta.id}`)) return 'gone' as const;
       const current = (await outstandingPhotos())[meta.id];
       if (!current) return 'gone' as const;
-      const strongest = originalIdentity(meta, current);
+      const strongest = originalIdentity(current, meta);
       if (strongest.sha256 !== meta.sha256 || strongest.bytes !== meta.bytes)
         throw new Error('The recorded original changed during download. Retry to verify it.');
       if (held && !got.proven) return 'unchecked' as const;
@@ -1034,8 +1052,16 @@ class NasBackup {
     await db.kv.put({ key: ATTEMPT_KEY, value: a }).catch(() => {});
   }
 
+  private async mergeForSync(local: SyncRecords, remote: Backup | null) {
+    const { base, descends } = await this.baseFor(remote);
+    const incoming = remote ? toRecords(remote) : null;
+    const result = mergeRecords(base ? toRecords(base) : null, local, incoming, descends);
+    validateTripOwnership([result.merged], incoming ? [local, incoming] : [local]);
+    return { ...result, incoming };
+  }
+
   /** Sync now. Never throws; the outcome says what happened. */
-  async sync(): Promise<SyncOutcome> {
+  async sync(verifyHeld = true): Promise<SyncOutcome> {
     if (!this.configured) return { ok: false, message: 'Set the receiver URL and token first.' };
     if (!online()) return { ok: false, message: explain('offline') };
     const busy = { ok: false, message: 'A sync is already running.' };
@@ -1044,9 +1070,9 @@ class NasBackup {
     // saving constantly still finish.
     const run = async (): Promise<SyncOutcome> => {
       const progress = { uploaded: 0, fetched: 0, unproven: 0, changes: 0, conflicts: 0 };
-      const first = await this.syncOnce(progress);
+      const first = await this.syncOnce(progress, verifyHeld);
       // A refusal retries the snapshot. Any originals already transferred still count.
-      const outcome = this.pushedStale ? await this.syncOnce(progress) : first;
+      const outcome = this.pushedStale ? await this.syncOnce(progress, false) : first;
       if (this.pushedStale) this.schedule();
       return outcome;
     };
@@ -1058,13 +1084,16 @@ class NasBackup {
     return run();
   }
 
-  private async syncOnce(progress: {
-    uploaded: number;
-    fetched: number;
-    unproven: number;
-    changes: number;
-    conflicts: number;
-  }): Promise<SyncOutcome> {
+  private async syncOnce(
+    progress: {
+      uploaded: number;
+      fetched: number;
+      unproven: number;
+      changes: number;
+      conflicts: number;
+    },
+    verifyHeld: boolean,
+  ): Promise<SyncOutcome> {
     if (this.running) return { ok: false, message: 'A sync is already running.' };
     this.running = true;
     this.lastError = '';
@@ -1096,10 +1125,8 @@ class NasBackup {
         ],
         async () => {
           const local = toRecords(await buildDataBackup());
-          const { base, descends } = await this.baseFor(remote);
-          const incoming = remote ? toRecords(remote) : null;
-          const result = mergeRecords(base ? toRecords(base) : null, local, incoming, descends);
-          validateTripOwnership([result.merged], incoming ? [local, incoming] : [local]);
+          const result = await this.mergeForSync(local, remote);
+          const { incoming } = result;
           const moved = datesMoved(local, result.merged);
           const changes = await applyMerge(local, result.merged);
           // What the merged data lists and this device hasn't got stays listed
@@ -1108,20 +1135,20 @@ class NasBackup {
           const before = new Map(local.photosMeta.map((m) => [m.id, m]));
           const waiting = await outstandingPhotos();
           const nextWaiting: Record<string, PhotoMeta> = {};
+          const remoteIds = verifyHeld ? new Set(incoming?.photosMeta.map((m) => m.id)) : undefined;
           for (const m of result.merged.photosMeta) {
             const old = before.get(m.id);
             if (!held.has(m.id) || waiting[m.id]) nextWaiting[m.id] = m;
             else if (old) {
               const patch = originalIdentityPatch(old, m);
-              if (patch && !(await retainOriginalIdentity(m.id, patch))) nextWaiting[m.id] = m;
+              if ((patch || remoteIds?.has(m.id)) && !(await retainOriginalIdentity(m.id, m)))
+                nextWaiting[m.id] = m;
             }
             if (old && held.has(m.id) && old.stopId !== m.stopId) {
               const photo = (await db.photos.get(m.id))!;
-              await db.photos.put({
-                ...photo,
-                stopId: m.stopId,
-                blob: await ownStoredPhoto(photo),
-              });
+              const blob = await ownStoredPhoto(photo).catch(() => null);
+              if (blob) await db.photos.put({ ...photo, stopId: m.stopId, blob });
+              else nextWaiting[m.id] = m;
             }
           }
           await setOutstanding(nextWaiting);
@@ -1213,7 +1240,11 @@ class NasBackup {
         photos.unchecked &&
           `${plural(photos.unchecked, 'original')} could not be verified and is still awaiting recovery`,
       ].filter(Boolean);
-      const done = parts.length ? `Synced: ${parts.join(', ')}.` : 'Up to date.';
+      const done = parts.length
+        ? `Synced: ${parts.join(', ')}.`
+        : verifyHeld
+          ? 'Up to date.'
+          : 'Data up to date.';
       if (this.pushedStale) {
         // The refusal was honest and nothing was written: not a sync.
         kind = 'stale';
@@ -1292,21 +1323,18 @@ class NasBackup {
   async retryFailed(): Promise<SyncOutcome> {
     if (!this.configured) return { ok: false, message: 'Set the receiver URL and token first.' };
     if (this.running) return { ok: false, message: 'A sync is already running.' };
-    const ids = Object.keys(this.failures);
-    if (!ids.length) return { ok: true, message: 'No failed photos to retry.' };
     this.running = true;
     let uploaded = 0;
     try {
-      // Photos deleted since they failed have nothing left to retry.
-      const present = new Set((await db.photos.bulkGet(ids)).filter(Boolean).map((p) => p!.id));
-      for (const id of ids) if (!present.has(id)) delete this.failures[id];
-      await this.saveFailures();
-      await this.uploadPhotos(present, () => (uploaded += 1));
+      await this.refreshCounts();
+      const failures = new Set(Object.keys(this.failures));
+      if (!failures.size) return { ok: true, message: 'No failed photos to retry.' };
+      await this.uploadPhotos(failures, () => (uploaded += 1));
       await this.refreshCounts();
       if (uploaded) this.schedule(1_000); // the snapshot can now list them as stored
       const left = Object.keys(this.failures).length;
       // Only the failed ones were tried: others may still be waiting their turn.
-      const queued = (await this.pendingPhotoIds()).length - left;
+      const queued = (await this.pendingPhotoIds()).filter((id) => !this.failures[id]).length;
       return {
         ok: left === 0 && queued === 0,
         partial: left > 0 || queued > 0,
@@ -1316,7 +1344,12 @@ class NasBackup {
           queued
             ? `${plural(queued, 'other photo')} not on the NAS yet go up on the next sync.`
             : '',
-          !left && !queued ? 'Every photo on this device is on the NAS.' : '',
+          !left && !queued && !this.waitingIds.length
+            ? 'Every photo on this device is on the NAS.'
+            : '',
+          this.waitingIds.length
+            ? `${plural(this.waitingIds.length, 'original')} still awaiting recovery.`
+            : '',
         ]
           .filter(Boolean)
           .join(' '),
@@ -1437,6 +1470,11 @@ class NasBackup {
       if (!remote) return { ok: false, message: 'The NAS has no backup yet.' };
 
       const localRecs = toRecords(await buildDataBackup());
+      const {
+        merged,
+        conflicts,
+        incoming: remoteRecs,
+      } = await this.mergeForSync(localRecs, remote);
       const known = new Map(localRecs.photosMeta.map((m) => [m.id, m]));
       const metas = (remote.photosMeta ?? []).map((m) => originalIdentity(m, known.get(m.id)));
       const listing = await this.photoListing();
@@ -1500,13 +1538,29 @@ class NasBackup {
       // A held copy awaiting verification cannot be offered as a source.
       const problem = [...absent, ...damaged];
       const local = await db.photos.bulkGet(problem.map((m) => m.id));
+      const held = new Set(await db.photos.toCollection().primaryKeys());
+      let suspect = 0;
+      for (const meta of metas) {
+        if (!held.has(meta.id)) continue;
+        await db.transaction('rw', db.photos, db.moments, db.kv, async () => {
+          if (await db.kv.get(TOMBSTONE + meta.id)) return;
+          const now = await db.photos.get(meta.id);
+          if (!now) return;
+          const waiting = await outstandingPhotos();
+          const expected = originalIdentity(waiting[meta.id] ?? meta, originalIdentity(meta, now));
+          if (await retainOriginalIdentity(meta.id, expected, true)) return;
+          waiting[meta.id] = await originalAtCurrentMoment(expected);
+          await setOutstanding(waiting);
+          suspect++;
+        });
+      }
       const waiting = await outstandingPhotos();
       const requeue = local.filter((p): p is NonNullable<typeof p> => !!p && !waiting[p.id]);
       await this.setPhotoState(
         requeue.map((p) => p.id),
         'redo',
       );
-      if (requeue.length) await this.refreshCounts();
+      if (requeue.length || suspect) await this.refreshCounts();
       await this.setMissing(
         [...problem, ...unchecked]
           .filter((m) => !requeue.some((p) => p.id === m.id))
@@ -1518,14 +1572,6 @@ class NasBackup {
           })),
       );
 
-      const { base, descends } = await this.baseFor(remote);
-      const remoteRecs = toRecords(remote);
-      const { merged, conflicts } = mergeRecords(
-        base ? toRecords(base) : null,
-        localRecs,
-        remoteRecs,
-        descends,
-      );
       const incoming = countDifferences(merged, localRecs);
       const outgoing = countDifferences(merged, remoteRecs, true);
       const when = new Date(remote.sync?.at ?? Date.parse(remote.exportedAt)).toLocaleString(
@@ -1554,12 +1600,15 @@ class NasBackup {
         requeue.length
           ? `${plural(requeue.length, 'photo')} of those ${requeue.length === 1 ? 'is' : 'are'} on this device and will upload again on the next sync.`
           : '',
+        suspect
+          ? `${plural(suspect, 'held original')} could not be verified. The local copies are kept and Sync now looks for verified replacements.`
+          : '',
         incoming || outgoing || conflicts.length
           ? `A sync would bring ${plural(incoming, 'change')} here and send ${plural(outgoing, 'change')}${conflicts.length ? `, with ${plural(conflicts.length, 'edit')} made on two devices` : ''}.`
-          : 'This device and the NAS match.',
+          : 'The data snapshots match.',
       ];
       return {
-        ok: problem.length === 0 && unchecked.length === 0,
+        ok: problem.length === 0 && unchecked.length === 0 && suspect === 0,
         message: lines.filter(Boolean).join(' '),
       };
     } catch (err) {
diff --git a/src/lib/needs.ts b/src/lib/needs.ts
index 37bbfefa68b33a977562e5262516ccee57330ac9..af64629166439c6e583d676c61c4a17a2d2f3cf2 100644
--- a/src/lib/needs.ts
+++ b/src/lib/needs.ts
@@ -6,7 +6,6 @@ import { withFxNote } from './expenses';
 import { researchCities } from './prompt';
 import { legExit, tripDepartures } from './readiness';
 import { safeLink } from './options';
-import { recomputeTripDerived } from './trips';
 import { todayIso } from './sheet';
 import { same } from './sync';
 
@@ -1218,8 +1217,6 @@ export async function bookNeed(
         ...(input.ref !== undefined ? { bookingRef: ref || undefined } : {}),
       });
     }
-    if (need.kind === 'flight' || need.kind === 'transfer') await recomputeTripDerived(trip.id);
-
     // --- The ledger half ---
     // Nothing paid, nothing to record. A charge in a currency with no rate yet
     // still counts: it has an amount, just not a £ one.
diff --git a/src/lib/opportunities.ts b/src/lib/opportunities.ts
index b0d2fa55c16998676724c342e82977bbaecd9ad0..9157b8db0cb940ee7a66adbe9a282444926f50a9 100644
--- a/src/lib/opportunities.ts
+++ b/src/lib/opportunities.ts
@@ -12,6 +12,7 @@ import {
 import { destTransferByCity, hotelNightCost, ukTransferByAirport } from './insights';
 import { currencyForCountry } from './currencies';
 import { scenarioPattern, type StopoverScenario } from './trip-shape';
+import { same } from './sync';
 import { isIsoDay, suggestTz, HOME_TZ } from './tz';
 import {
   accommodationUndecided,
@@ -129,7 +130,7 @@ function destinationFor(
   return country ? candidates.find((o) => !destinationName(o.country)) : candidates[0];
 }
 
-/** Two options describe the same trip when their dates and airports match. */
+/** A newer quote refreshes the same services, leaving alternatives side by side. */
 function sameConfiguration(a: TripOption, b: TripOption): boolean {
   return (
     a.outDate === b.outDate &&
@@ -137,7 +138,13 @@ function sameConfiguration(a: TripOption, b: TripOption): boolean {
     a.outRoute.join() === b.outRoute.join() &&
     a.backRoute.join() === b.backRoute.join() &&
     (a.outDep ?? '') === (b.outDep ?? '') &&
-    (a.backDep ?? '') === (b.backDep ?? '')
+    (a.backDep ?? '') === (b.backDep ?? '') &&
+    (a.outArr ?? '') === (b.outArr ?? '') &&
+    (a.backArr ?? '') === (b.backArr ?? '') &&
+    (a.outArrDay ?? 0) === (b.outArrDay ?? 0) &&
+    (a.backArrDay ?? 0) === (b.backArrDay ?? 0) &&
+    (a.outFlights ?? '').trim().toUpperCase() === (b.outFlights ?? '').trim().toUpperCase() &&
+    (a.backFlights ?? '').trim().toUpperCase() === (b.backFlights ?? '').trim().toUpperCase()
   );
 }
 
@@ -293,6 +300,7 @@ export interface ChosenTrip {
  */
 async function carryQuotes(tripId: string, option: TripOption, party: number): Promise<void> {
   const rows = await db.expenses.where('tripId').equals(tripId).toArray();
+  const legs = await db.cities.where('tripId').equals(tripId).sortBy('order');
   const each = (pp: number | undefined, ccy: string | undefined, local: number | undefined) =>
     pp == null
       ? null
@@ -307,11 +315,14 @@ async function carryQuotes(tripId: string, option: TripOption, party: number): P
     ['flight:outbound', each(option.outFarePP, option.outFareCcy, option.outFareLocal)],
     ['flight:inbound', each(option.backFarePP, option.backFareCcy, option.backFareLocal)],
   ] as const) {
-    if (!quote) continue;
     const row = rows.find((e) => e.need === key);
     // No row waiting (a Custom trip seeds none): the quote is not worth
     // inventing a ledger row for, and Before-you-go still asks for the ticket.
-    if (row) await db.expenses.update(row.id, { quote });
+    if (row && (quote || key === 'flight:inbound'))
+      await db.expenses.update(row.id, {
+        ...(key === 'flight:inbound' ? { needLeg: legs.at(-1)?.id } : {}),
+        ...(quote ? { quote } : {}),
+      });
   }
 }
 
@@ -320,14 +331,24 @@ async function carryQuotes(tripId: string, option: TripOption, party: number): P
  * states, leaving home, the flight home, the hotel night where it falls and —
  * for a two-city row — the stopover pattern the app already knows.
  */
-export async function chooseOption(opp: Opportunity, option: TripOption): Promise<ChosenTrip> {
-  if (accommodationUndecided(option)) throw new Error('Choose where you will sleep in Edit first.');
-  return db.transaction('rw', db.trips, db.cities, db.expenses, async () => {
+export async function chooseOption(opp: Opportunity, selection: TripOption): Promise<ChosenTrip> {
+  return db.transaction('rw', db.opportunities, db.trips, db.cities, db.expenses, async () => {
+    const current = await db.opportunities.get(opp.id);
+    const option = current?.options.find((o) => o.id === selection.id);
+    if (!option) throw new Error('This option was removed. Choose an option that is still listed.');
+    if (!same(option, selection) || current?.city !== opp.city || current.country !== opp.country)
+      throw new Error('This option changed. Review the current details before choosing it again.');
+    if (accommodationUndecided(option))
+      throw new Error('Choose where you will sleep in Edit first.');
+    const arriveAt = option.outRoute.at(-1);
+    const leavesFrom = option.backRoute[0];
+    const openJaw = arriveAt && leavesFrom && arriveAt !== leavesFrom;
+    const scenario = openJaw ? undefined : option.scenario;
     const toFill: string[] = [];
     const allCities = await db.cities.toArray();
     const currency = currencySeen(opp.city, allCities, opp.country);
     if (!currency) toFill.push(`the currency for ${opp.city}`);
-    const tripId = await createTrip(presetForOption(option));
+    const tripId = await createTrip(presetForOption({ ...option, scenario }));
     // The fares are per person for the party the search priced; starting the
     // trip with a different number would make its own figures disagree with the
     // one that was compared.
@@ -381,24 +402,24 @@ export async function chooseOption(opp: Opportunity, option: TripOption): Promis
     const landing = wall(option.outDate, option.outArr, option.outArrDay ?? 0);
     const leaving = wall(option.backDate, option.backDep);
     // Where you land at the far end: the way in from it is its own journey.
-    const arriveAt = option.outRoute[option.outRoute.length - 1];
     const entry = arriveAt && arriveAt !== option.outRoute[0] ? { hub: arriveAt } : undefined;
     // An open jaw: you fly home from somewhere other than where you landed, so
     // the trip has a second place in it that the row never names. One leg with
     // an arrival in one city and a departure from another would be a lie, so the
     // trip is laid out as the row states and this is said plainly instead.
-    const leavesFrom = option.backRoute[0];
-    if (!option.scenario && arriveAt && leavesFrom && leavesFrom !== arriveAt)
+    if (openJaw) {
       toFill.push(
-        `the leg you fly home from (${leavesFrom}) — you land at ${arriveAt}, so this trip has two places in it`,
+        `the place and time zone for ${leavesFrom}, and how you get there from ${arriveAt}`,
       );
+      if (option.scenario) toFill.push('where the stopover and hotel night fit');
+    }
 
-    if (option.scenario) {
-      const pattern = scenarioPattern(option.scenario as StopoverScenario);
+    if (scenario) {
+      const pattern = scenarioPattern(scenario as StopoverScenario);
       const stopoverName = viaCode(option) ?? 'Stopover';
       await applyStopoverScenario(
         tripId,
-        option.scenario as StopoverScenario,
+        scenario as StopoverScenario,
         { name: stopoverName, currency: currencySeen(stopoverName, allCities) },
         { name: opp.city, currency },
       );
@@ -442,12 +463,19 @@ export async function chooseOption(opp: Opportunity, option: TripOption): Promis
       const night = (option.paidNights ?? 0) > 0 || /hotel/i.test(option.overnight ?? '');
       await addCity(tripId, opp.city, currency, {
         arrival: landing,
-        departure: leaving,
         ...(entry ? { entry } : {}),
-        sleep: night ? 'hotel' : /airport sleep/i.test(option.overnight ?? '') ? 'airport' : 'none',
+        ...(!openJaw ? { departure: leaving, exit: homeExit } : {}),
+        sleep:
+          openJaw && option.scenario
+            ? 'none'
+            : night
+              ? 'hotel'
+              : /airport sleep/i.test(option.overnight ?? '')
+                ? 'airport'
+                : 'none',
         ...(suggestTz(opp.city, currency) ? { tz: suggestTz(opp.city, currency) } : {}),
-        exit: homeExit,
       });
+      if (openJaw) await addCity(tripId, leavesFrom, '', { departure: leaving, exit: homeExit });
       if (night) toFill.push('where you are staying');
     }
 
diff --git a/src/lib/photos.ts b/src/lib/photos.ts
index c96fb3af3ece6de1889d0a43bd1ac76a6ecea8f5..a5414df060b5c78011f2d5ac4d847731a948a97c 100644
--- a/src/lib/photos.ts
+++ b/src/lib/photos.ts
@@ -1,7 +1,7 @@
 import Dexie from 'dexie';
-import { db, requireTrip, requireSameTrip, type Photo, type PhotoKind } from './db';
+import { db, requireTrip, requireTripTarget, type Photo, type PhotoKind } from './db';
 import { newId } from './ids';
-import { DOC_LINK, TOMBSTONE, originalIdentity, same, type PhotoMeta } from './sync';
+import { DOC_LINK, TOMBSTONE, docLink, originalIdentity, same, type PhotoMeta } from './sync';
 import { exifTime } from './exif';
 import { wallToInstant } from './tz';
 import { photoFormat, type PhotoFormat } from './photo-format';
@@ -164,16 +164,10 @@ export async function addPhotos(files: Blob[], target: PhotoTarget): Promise<str
         db.moments,
         async () => {
           await requireTrip(row.tripId);
-          requireSameTrip(row.tripId, row.stopId ? await db.stops.get(row.stopId) : undefined);
-          requireSameTrip(
-            row.tripId,
-            row.expenseId ? await db.expenses.get(row.expenseId) : undefined,
-          );
-          requireSameTrip(
-            row.tripId,
-            row.momentId ? await db.moments.get(row.momentId) : undefined,
-          );
-          await db.photos.add(row);
+          await requireTripTarget(row.tripId, 'stops', row.stopId);
+          await requireTripTarget(row.tripId, 'expenses', row.expenseId);
+          await requireTripTarget(row.tripId, 'moments', row.momentId);
+          await db.photos.add(row.momentId ? await originalAtCurrentMoment(row) : row);
         },
       );
       ids.push(row.id);
@@ -254,19 +248,10 @@ export async function setOutstanding(next: Record<string, PhotoMeta>): Promise<v
     await db.kv.put({ key: OUTSTANDING_KEY, value: next });
 }
 
-/**
- * Keep these listed until their bytes are stored here or they are given up.
- * Call inside a transaction on db.photos and db.kv, before any of them is
- * fetched or written, so an interruption leaves the rest remembered.
- */
-export async function rememberOriginals(metas: PhotoMeta[]): Promise<void> {
-  if (!metas.length) return;
-  const waiting = await outstandingPhotos();
-  const held = await db.photos.bulkGet(metas.map((m) => m.id));
-  metas.forEach((m, i) => {
-    if (!held[i]) waiting[m.id] = originalIdentity(m, waiting[m.id]);
-  });
-  await setOutstanding(waiting);
+export async function originalAtCurrentMoment<T extends PhotoMeta>(photo: T): Promise<T> {
+  if (!photo.momentId) return photo;
+  const moment = await db.moments.get(photo.momentId);
+  return moment?.tripId === photo.tripId ? { ...photo, stopId: moment.stopId } : photo;
 }
 
 /** Compare reconciled identities synchronously so unchanged rows never yield the transaction. */
@@ -284,33 +269,39 @@ export async function ownStoredPhoto(photo: Photo): Promise<Blob> {
   return new Blob([buf], { type: photo.blob.type });
 }
 
-/** Check a newly learnt identity against the bytes we already hold, inside the write transaction. */
+/** Check the held bytes inside the write transaction, irrespective of matching metadata. */
 export async function retainOriginalIdentity(
   id: string,
-  patch: Pick<PhotoMeta, 'bytes' | 'sha256'>,
+  expected: PhotoMeta,
   dryRun = false,
 ): Promise<boolean> {
   const photo = await db.photos.get(id);
   if (!photo) return false;
-  const blob = await ownStoredPhoto(photo).catch(() => null);
-  if (!blob) return false;
-  const checked = await Dexie.waitFor(blob.arrayBuffer().then((buf) => checkOriginal(buf, patch)));
-  if (checked !== 'ok' && (checked !== 'unverified' || patch.sha256)) return false;
-  if (!dryRun) await db.photos.put({ ...photo, ...patch, blob });
+  const patch = originalIdentityPatch(photo, expected);
+  const buf = await Dexie.waitFor(photo.blob.arrayBuffer()).catch(() => null);
+  if (!buf || buf.byteLength !== photo.blob.size) return false;
+  const checked = await Dexie.waitFor(checkOriginal(buf, expected));
+  if (damagedCopy(checked) || (checked === 'unverified' && patch?.sha256)) return false;
+  if (patch && !dryRun)
+    await db.photos.put({ ...photo, ...patch, blob: new Blob([buf], { type: photo.blob.type }) });
   return true;
 }
 
 /** A verified recovery can take the active slot after the previous bytes are saved separately. */
 export async function storeRecoveredPhoto(photo: Photo, existing?: Photo): Promise<void> {
   if (!existing) {
-    await db.photos.add(photo);
+    await db.photos.add(photo.momentId ? await originalAtCurrentMoment(photo) : photo);
     return;
   }
   const key = RECOVERY_COPY + existing.id;
-  const blob = await ownStoredPhoto(existing);
-  await db.kv.add({ key, value: blob });
+  const blob = await ownStoredPhoto(existing).catch(() => null);
+  if (blob)
+    await db.kv.add({
+      key: (await db.kv.where('key').equals(key).count()) ? `${key}:${newId()}` : key,
+      value: blob,
+    });
   await db.photos.put({
-    ...existing,
+    ...(existing.momentId ? await originalAtCurrentMoment(existing) : existing),
     bytes: photo.bytes,
     sha256: photo.sha256,
     blob: photo.blob,
@@ -318,15 +309,39 @@ export async function storeRecoveredPhoto(photo: Photo, existing?: Photo): Promi
   });
 }
 
+export async function deletePreviousOriginals(ids: string[]): Promise<void> {
+  const keys = ids.map((id) => RECOVERY_COPY + id);
+  await db.kv.bulkDelete(keys);
+  await db.kv
+    .where('key')
+    .startsWithAnyOf(keys.map((key) => key + ':'))
+    .delete();
+}
+
+/** Active links go with the original. Explicit unlinks still govern older restores. */
+async function deleteActiveDocumentLinks(id: string): Promise<void> {
+  await db.kv
+    .where('key')
+    .startsWith(`${DOC_LINK}${id}:`)
+    .filter((r) => !docLink(r)?.off)
+    .delete();
+}
+
 /** Keep a Moment's resolved placement in step for both held and waiting originals. */
 export async function placeMomentPhotos(
   moment: Pick<import('./db').Moment, 'id' | 'tripId' | 'stopId'>,
 ): Promise<void> {
   const photos = await db.photos.where('momentId').equals(moment.id).toArray();
-  for (const photo of photos)
-    if (photo.tripId === moment.tripId && photo.stopId !== moment.stopId)
-      await db.photos.put({ ...photo, stopId: moment.stopId, blob: await ownStoredPhoto(photo) });
   const waiting = await outstandingPhotos();
+  for (const photo of photos) {
+    if (photo.tripId !== moment.tripId || photo.stopId === moment.stopId) continue;
+    const blob = await ownStoredPhoto(photo).catch(() => null);
+    if (blob) await db.photos.put({ ...photo, stopId: moment.stopId, blob });
+    else {
+      const { blob: _bytes, ...meta } = photo;
+      waiting[photo.id] = originalIdentity(meta, waiting[photo.id]);
+    }
+  }
   for (const photo of Object.values(waiting))
     if (photo.tripId === moment.tripId && photo.momentId === moment.id)
       photo.stopId = moment.stopId;
@@ -353,7 +368,8 @@ export async function giveUpOriginal(id: string): Promise<'given-up' | 'held'> {
       return 'held' as const;
     }
     await db.kv.put({ key: `${TOMBSTONE}${id}`, value: Date.now() });
-    await db.kv.where('key').startsWith(`${DOC_LINK}${id}:`).delete();
+    await deleteActiveDocumentLinks(id);
+    await deletePreviousOriginals([id]);
     await settleOriginals([id]);
     return 'given-up' as const;
   });
@@ -382,8 +398,8 @@ export async function deletePhotosWhere(
   const at = Date.now();
   await db.kv.bulkPut(all.map((id) => ({ key: `${TOMBSTONE}${id}`, value: at })));
   await db.photos.bulkDelete(ids);
-  await db.kv.bulkDelete(all.map((id) => RECOVERY_COPY + id));
-  for (const id of all) await db.kv.where('key').startsWith(`${DOC_LINK}${id}:`).delete();
+  await deletePreviousOriginals(all);
+  for (const id of all) await deleteActiveDocumentLinks(id);
   if (given.length) {
     for (const m of given) delete waiting[m.id];
     await setOutstanding(waiting);
diff --git a/src/lib/stops.ts b/src/lib/stops.ts
index e19ba29dc389ed588a264a3957799bddaa96669e..d9a857e8262435d6536788484f64140231bbaea2 100644
--- a/src/lib/stops.ts
+++ b/src/lib/stops.ts
@@ -2,6 +2,7 @@ import {
   db,
   requireTrip,
   requireSameTrip,
+  requireTripTarget,
   type ChecklistItem,
   type City,
   type Stop,
@@ -47,7 +48,7 @@ export async function addStop(
   const id = newId();
   await db.transaction('rw', db.trips, db.stops, db.cities, async () => {
     await requireTrip(tripId);
-    requireSameTrip(tripId, cityId ? await db.cities.get(cityId) : undefined);
+    await requireTripTarget(tripId, 'cities', cityId);
     const others = await db.stops.where('tripId').equals(tripId).sortBy('order');
     const cities = await db.cities.where('tripId').equals(tripId).toArray();
     const stop: Stop = {
@@ -114,6 +115,8 @@ export async function updateStop(
     const city = patch.cityId ? await db.cities.get(patch.cityId) : undefined;
     const changed = await db.stops.update(id, (s) => {
       checkDraft(s, expected);
+      if (patch.cityId && patch.cityId !== s.cityId && !city)
+        throw new Error('That leg no longer exists.');
       requireSameTrip(s.tripId, city);
       requireSameTrip(s.tripId, patch.tripId ? { tripId: patch.tripId } : undefined);
       Object.assign(s, patch);
diff --git a/src/lib/sync.ts b/src/lib/sync.ts
index f9d9963d04891c2c2e637eeea14b6f511e7ef9e9..7b0086019855efa790667517d56758ab8bfeff70 100644
--- a/src/lib/sync.ts
+++ b/src/lib/sync.ts
@@ -446,7 +446,7 @@ export function mergeRecords(
     if (r.key.startsWith(CONFLICT) && resolutions.has(r.key.slice(CONFLICT.length))) return false;
     const link = docLink(r);
     return link
-      ? !dead.has(link.docId)
+      ? link.off || !dead.has(link.docId)
       : !r.key.startsWith(TOMBSTONE) || dead.has(r.key.slice(TOMBSTONE.length));
   });
   const photos = new Map((remote?.photosMeta ?? []).map((p) => [p.id, p]));
diff --git a/src/lib/trip-shape.ts b/src/lib/trip-shape.ts
index d95f6a42b86d883359f3ce26c084614ac89a9f1b..3fca284da32873c42d17e042fd65059e544e8664 100644
--- a/src/lib/trip-shape.ts
+++ b/src/lib/trip-shape.ts
@@ -115,15 +115,14 @@ export function tripStartIso(trip: Trip, cities: City[]): string {
 }
 
 export function tripEndIso(trip: Trip, cities: City[]): string {
-  const span = knownSpan(trip, cities);
-  return span?.end || trip.endDate || (span ? '' : trip.startDate) || '';
+  return knownSpan(trip, cities)?.end || trip.endDate || '';
 }
 
 export function tripDepartureLocal(trip: Trip, cities: City[]): string {
   return tripDateSources(trip, cities).returnFlightAt || trip.returnFlightAt;
 }
 
-/** Only the source that supplied a cached value can clear it. */
+/** A changed source can update its cached value. Independent dates are kept. */
 export function derivedTripFields(
   trip: Trip,
   cities: City[],
@@ -132,9 +131,9 @@ export function derivedTripFields(
   const sources = tripDateSources(trip, cities);
   const next: Partial<Trip> = {};
   for (const key of ['startDate', 'endDate', 'returnFlightAt'] as const) {
-    if (sources[key]) next[key] = sources[key];
-    else if (before.some((previous) => previous[key] && previous[key] === trip[key]))
-      next[key] = '';
+    const wasDerived = before.some((previous) => previous[key] && previous[key] === trip[key]);
+    if (trip[key] && before.length && !wasDerived) continue;
+    if (sources[key] || wasDerived) next[key] = sources[key];
   }
   if (cities.some((c) => c.arrival || c.departure || (c.sleep && c.sleep !== 'none'))) {
     next.accommodation = cities.some((c) => c.sleep === 'hotel');
diff --git a/src/lib/trips.ts b/src/lib/trips.ts
index ba62c942eb99eef5ac1c25a861317c7e0afc3d9c..95e557d6f0c5435501d55a638d81b6f9d36d1541 100644
--- a/src/lib/trips.ts
+++ b/src/lib/trips.ts
@@ -1,4 +1,12 @@
-import { db, requireTrip, type City, type DepartPlan, type OutboundPlan, type Trip } from './db';
+import {
+  db,
+  requireTrip,
+  requireTripTarget,
+  type City,
+  type DepartPlan,
+  type OutboundPlan,
+  type Trip,
+} from './db';
 import { presetByKey } from './presets';
 import { newId } from './ids';
 import { seedSkeleton } from './expenses';
@@ -7,7 +15,7 @@ import { tripDocLinks } from './attachments';
 import { anchorHomeTicket } from './needs';
 import { legExit } from './readiness';
 import { safeLink, type LinkFacts } from './options';
-import { docLinkKey, same } from './sync';
+import { bookingTarget, docLinkKey, same } from './sync';
 import {
   derivedTripFields,
   tripDateSources,
@@ -101,19 +109,33 @@ export async function startTrip(key: string, start: TripStart): Promise<string>
   });
 }
 
+async function checkCoverage(
+  tripId: string,
+  next?: DepartPlan,
+  before?: DepartPlan,
+): Promise<void> {
+  for (const field of ['ticketBy', 'coveredBy'] as const) {
+    if (next?.[field] === before?.[field]) continue;
+    const target = bookingTarget(next?.[field]);
+    if (target?.table === 'stops') throw new Error('A stop booking cannot cover this journey.');
+    if (target) await requireTripTarget(tripId, 'cities', target.id);
+  }
+}
+
 export async function updateTrip(id: string, patch: Partial<Trip>): Promise<void> {
   const cover = patch.coverPhotoId;
   const tables = cover ? [db.trips, db.cities, db.photos, db.kv] : [db.trips, db.cities];
   await db.transaction('rw', tables, async () => {
-    if (cover) {
+    const before = await requireTrip(id);
+    if (cover && before.coverPhotoId !== cover) {
       const photo = (await db.photos.get(cover)) ?? (await outstandingPhotos())[cover];
-      if (photo && photo.tripId !== id) throw new Error('That cover belongs to another trip.');
+      if (!photo) throw new Error('That cover no longer exists.');
+      if (photo.tripId !== id) throw new Error('That cover belongs to another trip.');
     }
-    const before = await db.trips.get(id);
+    await checkCoverage(id, patch.outbound, before.outbound);
+    await checkCoverage(id, patch.homeward, before.homeward);
     const dates =
-      before && ('outbound' in patch || 'homeward' in patch)
-        ? await storedTripDateSources(before.id)
-        : [];
+      'outbound' in patch || 'homeward' in patch ? await storedTripDateSources(before.id) : [];
     await db.trips.update(id, { ...patch, updatedAt: Date.now() });
     if (dates.length) await recomputeTripDerived(id, dates);
   });
@@ -151,7 +173,7 @@ export async function addCity(
     const legs = await db.cities.where('tripId').equals(tripId).toArray();
     // A leg after the last one changes which flight is the flight home.
     await anchorHomeTicket(tripId, legs);
-    await db.cities.add({
+    const city: City = {
       name,
       currency,
       order: legs.length,
@@ -159,7 +181,12 @@ export async function addCity(
       ...extra,
       id,
       tripId,
-    });
+    };
+    const problem = legOrderProblem(city);
+    if (problem) throw new LegError(problem);
+    await checkCoverage(tripId, city.entry);
+    await checkCoverage(tripId, city.exit);
+    await db.cities.add(city);
     await recomputeTripDerived(tripId, dates);
   });
   return id;
@@ -180,11 +207,11 @@ export async function updateCity(id: string, patch: Partial<City>): Promise<void
   // checked against the first instead of both passing on the old leg.
   await db.transaction('rw', db.trips, db.cities, async () => {
     const city = await db.cities.get(id);
-    if (city) {
-      const problem = legOrderProblem({ ...city, ...patch });
-      if (problem) throw new LegError(problem);
-    }
-    if (!city) return;
+    if (!city) throw new Error('This leg no longer exists.');
+    const problem = legOrderProblem({ ...city, ...patch });
+    if (problem) throw new LegError(problem);
+    await checkCoverage(city.tripId, patch.entry, city.entry);
+    await checkCoverage(city.tripId, patch.exit, city.exit);
     const dates = await storedTripDateSources(city.tripId);
     await db.cities.update(id, { ...patch, tripId: city.tripId });
     await recomputeTripDerived(city.tripId, dates);
diff --git a/src/routes/Home.svelte b/src/routes/Home.svelte
index 7902cb7b474fff8b9bd24031c3b6a23227010166..55a5c8eb608f0056ddfd6c453a6b5e0eef535690 100644
--- a/src/routes/Home.svelte
+++ b/src/routes/Home.svelte
@@ -50,7 +50,8 @@
     if (!trips.length || !nasBackup.healthLoaded) return '';
     const failed = Object.keys(nasBackup.failures).length;
     if (failed) return `${failed} photo${failed > 1 ? 's' : ''} not backed up — review`;
-    // Listed, and on neither this device nor (as far as anything says) the NAS.
+    const held = nasBackup.heldForRecovery;
+    if (held) return `${held} held original${held > 1 ? 's' : ''} awaiting recovery — review`;
     const away = nasBackup.notHere;
     if (away) return `${away} original${away > 1 ? 's' : ''} not on this device — review`;
     const lastFile = nasBackup.lastFileBackupAt ?? 0;
diff --git a/src/routes/Settings.svelte b/src/routes/Settings.svelte
index 64d83b330caafd68c8bbc3554b17ce0e15aefa67..968377b46dc055d9c32e7c5420169369c7e11eea 100644
--- a/src/routes/Settings.svelte
+++ b/src/routes/Settings.svelte
@@ -137,12 +137,15 @@
   const heldPhotos = liveQuery(() => db.photos.toCollection().primaryKeys());
   const notHere = $derived.by(() => {
     const held = new Set($heldPhotos ?? []);
+    const queued = new Set(($outstandingQ ?? []).map((m) => m.id));
     const said = nasBackup.missing?.items ?? [];
     const waiting = ($outstandingQ ?? []).filter((m) => !said.some((x) => x.id === m.id));
     return [
       ...said.map((m) => ({
         id: m.id,
         tripId: m.tripId,
+        held: held.has(m.id),
+        localRecovery: held.has(m.id) && queued.has(m.id),
         canGiveUp: !m.unchecked && !held.has(m.id),
         why: m.unchecked
           ? 'The NAS could not confirm this file. Check again later.'
@@ -153,6 +156,8 @@
       ...waiting.map((m) => ({
         id: m.id,
         tripId: m.tripId,
+        held: held.has(m.id),
+        localRecovery: held.has(m.id),
         canGiveUp: !held.has(m.id),
         why: held.has(m.id)
           ? 'The local copy is kept. A verified original is still needed.'
@@ -162,6 +167,9 @@
       })),
     ];
   });
+  const missingHere = $derived(notHere.filter((m) => !m.held).length);
+  const heldForRecovery = $derived(notHere.filter((m) => m.localRecovery).length);
+  const nasToCheck = $derived(notHere.length - missingHere - heldForRecovery);
   const testConnection = () =>
     run('Testing the connection…', async () => {
       const r = await nasBackup.testConnection();
@@ -191,13 +199,18 @@
         text: `Last sync failed (${where}): ${nasBackup.lastError || a.message}`,
       };
     }
-    const away = notHere.length;
-    if (n || a.partial || away)
+    if (n || a.partial || notHere.length)
       return {
         tone: 'warn',
         text: `Partly backed up: data saved ${when(nasBackup.lastSyncAt)}${[
           n ? `; ${n} photo${n === 1 ? '' : 's'} from this device not on the NAS` : '',
-          away ? `; ${away} original${away === 1 ? '' : 's'} listed but not on this device` : '',
+          missingHere
+            ? `; ${missingHere} original${missingHere === 1 ? '' : 's'} listed but not on this device`
+            : '',
+          heldForRecovery
+            ? `; ${heldForRecovery} held original${heldForRecovery === 1 ? '' : 's'} awaiting recovery`
+            : '',
+          nasToCheck ? `; ${nasToCheck} NAS file${nasToCheck === 1 ? '' : 's'} to check` : '',
         ].join('')}.`,
       };
     return { tone: 'ok', text: `Backed up ${when(a.at)}.` };
@@ -404,10 +417,13 @@
                 const saved = await db.kv.get(key);
                 if (saved?.value instanceof Blob)
                   downloadBlob(
-                    `previous-${photoRef(key.slice(RECOVERY_COPY.length))}.bin`,
+                    `previous-${photoRef(key.slice(RECOVERY_COPY.length).split(':')[0])}.bin`,
                     saved.value,
                   );
-              }}>Save previous copy of {photoRef(key.slice(RECOVERY_COPY.length))}</button
+              }}
+              >Save previous copy of {photoRef(
+                key.slice(RECOVERY_COPY.length).split(':')[0],
+              )}</button
             >
           {/each}
         </details>
@@ -415,8 +431,17 @@
       {#if notHere.length}
         <details class="backup-list">
           <summary>
-            {notHere.length} photo{notHere.length > 1 ? 's' : ''}
-            listed but not here yet
+            {#if missingHere}
+              {missingHere} photo{missingHere === 1 ? '' : 's'} listed but not here yet
+            {/if}
+            {#if heldForRecovery}
+              {missingHere ? ' · ' : ''}{heldForRecovery}
+              held original{heldForRecovery === 1 ? '' : 's'} awaiting recovery
+            {/if}
+            {#if nasToCheck}
+              {missingHere || heldForRecovery ? ' · ' : ''}{nasToCheck}
+              NAS file{nasToCheck === 1 ? '' : 's'} to check
+            {/if}
           </summary>
           <p class="hint">
             {nasBackup.missing ? `Last looked for ${when(nasBackup.missing.at)}. ` : ''}They stay
diff --git a/tests/e2e/backup.spec.ts b/tests/e2e/backup.spec.ts
index ea61f922e2a2281dd08ce32370c11cb0f9f2d368..905bab7d268e3fafda9c841b9d559852370dbd9a 100644
--- a/tests/e2e/backup.spec.ts
+++ b/tests/e2e/backup.spec.ts
@@ -823,10 +823,15 @@ test('a stronger manifest keeps suspect bytes pending until a verified ZIP or em
     const tripId = await m.createTrip('custom');
     const bad = new Blob(['BAD!']);
     const good = new Blob(['GOOD']);
-    const [zip, json] = await m.preparePhotos([bad, bad], { tripId, kind: 'cover' });
-    await m.db.photos.bulkAdd([zip, json].map((photo) => ({ ...photo, sha256: undefined })));
-    const manifest = await m.buildDataBackup();
     const proof = await m.sha256Hex(await good.arrayBuffer());
+    const photos = await m.preparePhotos([bad, bad, bad, bad], { tripId, kind: 'cover' });
+    await m.db.photos.bulkAdd(
+      photos.map((photo: { id: string }, i: number) => ({
+        ...photo,
+        sha256: i < 2 ? undefined : proof,
+      })),
+    );
+    const manifest = await m.buildDataBackup();
     for (const photo of manifest.photosMeta) photo.sha256 = proof;
     const preview = await m.importBackup(manifest, new Map(), { dryRun: true });
     const pending = await m.importBackup(manifest);
@@ -835,29 +840,35 @@ test('a stronger manifest keeps suspect bytes pending until a verified ZIP or em
       preview: preview.recoveryNeeded,
       pending: pending.outstanding.length,
       omitted: snapshot.files.size,
-      before: await (await m.db.photos.get(zip.id)).blob.text(),
+      before: await (await m.db.photos.get(photos[0].id)).blob.text(),
     };
-    const embedded = {
-      meta: manifest.photosMeta.find((p: any) => p.id === json.id),
+    const embedded = [photos[1], photos[3]].map((p) => ({
+      meta: manifest.photosMeta.find((meta: { id: string }) => meta.id === p.id),
       dataUrl: 'data:image/png;base64,' + btoa('GOOD'),
-    };
+    }));
     const recovered = await m.importBackup(
-      { ...manifest, photos: [embedded] },
-      new Map([[zip.id, good]]),
+      { ...manifest, photos: embedded },
+      new Map([
+        [photos[0].id, good],
+        [photos[2].id, good],
+      ]),
     );
+    const full = await m.readBackupFile(await m.buildZipBackup());
     return {
       ...actual,
       recovered: recovered.photos,
       waiting: Object.keys(await m.outstandingPhotos()),
-      ids: [zip.id, json.id],
+      countInNextZIP: full.files.size,
+      ids: photos.map((p: { id: string }) => p.id),
     };
   });
   expect(result).toMatchObject({
-    preview: 2,
-    pending: 2,
+    preview: 4,
+    pending: 4,
     omitted: 0,
     before: 'BAD!',
-    recovered: 2,
+    recovered: 4,
+    countInNextZIP: 4,
     waiting: [],
   });
   await load(page);
@@ -873,6 +884,8 @@ test('a stronger manifest keeps suspect bytes pending until a verified ZIP or em
   expect(copies).toEqual([
     ['GOOD', 'BAD!'],
     ['GOOD', 'BAD!'],
+    ['GOOD', 'BAD!'],
+    ['GOOD', 'BAD!'],
   ]);
 });
 
@@ -935,3 +948,29 @@ test('an off-only backup can be confirmed and an older restore cannot undo decis
   expect(result).toMatchObject({ waiting: [], tomb: fixture.tomb, link: fixture.off });
   expect(result.conflict).toBeUndefined();
 });
+
+test('recovering deleted bytes from an older file leaves a newer unlink in place', async ({
+  page,
+}) => {
+  await load(page);
+  const result = await page.evaluate(async () => {
+    const m = (window as any).m;
+    const { linkDocument, unlinkDocument, tripDocLinks } = await import('/src/lib/attachments.ts');
+    const tripId = await m.createTrip('custom');
+    const id = await m.addPhoto(new Blob(['original']), { tripId, kind: 'receipt' });
+    const booking = { kind: 'need', ref: 'flight:outbound' } as const;
+    await linkDocument(id, booking);
+    const old = await m.readBackupFile(await m.buildZipBackup());
+    await unlinkDocument(id, booking);
+    const [off] = await tripDocLinks(tripId);
+    await m.deletePhoto(id);
+    const result = await m.importBackup(old.backup, old.files);
+    return {
+      restored: result.photos,
+      linked: result.links,
+      bytes: await (await m.db.photos.get(id)).blob.text(),
+      offKept: JSON.stringify(await tripDocLinks(tripId)) === JSON.stringify([off]),
+    };
+  });
+  expect(result).toEqual({ restored: 1, linked: 0, bytes: 'original', offKept: true });
+});
diff --git a/tests/e2e/booking-workflow.spec.ts b/tests/e2e/booking-workflow.spec.ts
index cffe738a8e2091231f62d54678973e8c2bb51ae3..52c77eecbbbc1f462bde14adbc291445b77bd67a 100644
--- a/tests/e2e/booking-workflow.spec.ts
+++ b/tests/e2e/booking-workflow.spec.ts
@@ -2001,3 +2001,37 @@ test('clearing the last outbound date removes the derived span and contradictory
   });
   for (const reason of result.reasons) expect(reason).toContain('before arrival');
 });
+
+test('add-only restore preserves recorded endpoints and a cleared return leaves duration unknown', async ({
+  page,
+}) => {
+  await page.goto('/');
+  const result = await page.evaluate(async () => {
+    const { createTrip, updateTrip } = await import('/src/lib/trips.ts');
+    const { db } = await import('/src/lib/db.ts');
+    const { buildDataBackup, importBackup } = await import('/src/lib/export.ts');
+    const { tripStartIso, tripEndIso, tripDays } = await import('/src/lib/trip-shape.ts');
+    const id = await createTrip('custom');
+    await updateTrip(id, { startDate: '2027-03-12', homeward: { day: '2027-03-18' } });
+    await db.trips.update(id, { endDate: '2027-03-17' });
+    const backup = await buildDataBackup();
+    const preview = await importBackup(backup, new Map(), { dryRun: true });
+    const saved = await importBackup(backup);
+    const unchanged = (await db.trips.get(id))!.endDate;
+    await db.trips.update(id, { endDate: '2027-03-18' }); // This endpoint is derived.
+    await updateTrip(id, { homeward: {} });
+    const afterClear = (await db.trips.get(id))!;
+    return {
+      filled: [preview.filled, saved.filled],
+      unchanged,
+      dates: [afterClear.endDate, tripStartIso(afterClear, []), tripEndIso(afterClear, [])],
+      days: tripDays(afterClear, []),
+    };
+  });
+  expect(result).toEqual({
+    filled: [0, 0],
+    unchanged: '2027-03-17',
+    dates: ['', '2027-03-12', ''],
+    days: 0,
+  });
+});
diff --git a/tests/e2e/nas-health.spec.ts b/tests/e2e/nas-health.spec.ts
index c83a17e6b17444c9f124dc06dcf466fbf26aca78..67f7a05b3609518bf1924bd6056acb802a09a9d7 100644
--- a/tests/e2e/nas-health.spec.ts
+++ b/tests/e2e/nas-health.spec.ts
@@ -231,7 +231,9 @@ test('a damaged copy on this device never overwrites a good copy on the NAS', as
     ids,
   );
   nas.serve.set(ids[1], Buffer.alloc(600, 9));
-  expect((await sync(phone)).message).toContain('not the original saved');
+  const first = await sync(phone);
+  expect(first.message).toContain('not the original saved');
+  expect(first.message).toContain('1 photo downloaded'); // matching metadata, damaged held file
   const checked = await app(phone, (m) => m.nasBackup.check());
   expect(checked.message).toContain('not the original that was saved');
   expect(checked.message).not.toContain('will upload again');
@@ -241,9 +243,16 @@ test('a damaged copy on this device never overwrites a good copy on the NAS', as
   expect(ids.map((id) => nas.photos.get(id))).toEqual(good);
   expect(nas.photoPosts - posts).toBe(1); // only the original without a recorded identity was sent
   const failures = await app(phone, (m) => m.nasBackup.failures);
-  expect(failures[ids[0]].kind).toBe('unreadable'); // not sent at all
+  expect(failures[ids[0]]).toBeUndefined(); // recovered instead of being sent
   expect(failures[ids[1]]).toBeUndefined();
   expect(outcome.message).toContain('1 photo downloaded');
+  expect(
+    await app(
+      phone,
+      async (m, id) => [...new Uint8Array(await (await m.db.photos.get(id)).blob.arrayBuffer())],
+      ids[0],
+    ),
+  ).toEqual([...good[0]]);
   const recovered = await app(
     phone,
     async (m, id) => ({
diff --git a/tests/e2e/opportunities.spec.ts b/tests/e2e/opportunities.spec.ts
index 6c5d7f46665d5d704629f2e85328537fa94f9005..8273d47985bbf96306c69fb659d091b3061faa80 100644
--- a/tests/e2e/opportunities.spec.ts
+++ b/tests/e2e/opportunities.spec.ts
@@ -1332,3 +1332,79 @@ test('ambiguous Finder cities keep each country and a rebased edit cannot revers
   expect(result.error).toContain('return is dated before');
   expect(result.dates).toEqual([['2027-03-15', '2027-03-16']]);
 });
+
+test('Finder preserves distinct services and promotes only the current option with both open-jaw endpoints', async ({
+  page,
+}) => {
+  await page.goto('/');
+  const result = await page.evaluate(async () => {
+    const { db } = await import('/src/lib/db.ts');
+    const { addFinderRows, chooseOption, listedOption, putOption, removeOption } =
+      await import('/src/lib/opportunities.ts');
+    const option = {
+      id: 'synthetic-a',
+      outDate: '2027-03-12',
+      backDate: '2027-03-14',
+      outRoute: ['STN', 'VRN'],
+      backRoute: ['TIA', 'LGW'],
+      outDep: '09:00',
+      outArr: '12:00',
+      outFlights: 'ZZ 101',
+      backDep: '18:00',
+      backArr: '20:00',
+      backFlights: 'ZZ 201',
+      paidNights: 1,
+      outFarePP: 15,
+      backFarePP: 20,
+    };
+    const first = { city: 'Verona', country: 'Italy', option };
+    const second = {
+      ...first,
+      option: { ...option, id: 'synthetic-b', outArr: '13:00', outFlights: 'ZZ 102' },
+    };
+    const added = await addFinderRows([first, second]);
+    const refreshed = await addFinderRows([second, first]);
+    const opp = (await db.opportunities.toCollection().first())!;
+    const shown = [listedOption([opp], first)?.id, listedOption([opp], second)?.id];
+    const refusal = async (candidate: typeof option) =>
+      await chooseOption(opp, candidate).then(
+        () => '',
+        (error: Error) => error.message,
+      );
+    await putOption(opp.id, { ...option, backFarePP: 22 });
+    const stale = await refusal(option);
+    await removeOption(opp.id, second.option.id);
+    const removed = await refusal(second.option);
+    const count = await db.trips.count();
+    const current = (await db.opportunities.get(opp.id))!;
+    const { tripId } = await chooseOption(current, current.options[0]);
+    const legs = await db.cities.where('tripId').equals(tripId).sortBy('order');
+    const expenses = await db.expenses.where('tripId').equals(tripId).toArray();
+    const home = expenses.find((e) => e.need === 'flight:inbound');
+    return {
+      added,
+      refreshed,
+      shown,
+      stale,
+      removed,
+      count,
+      legs: legs.map((l) => [l.name, l.entry?.hub, l.arrival, l.exit?.hub, l.departure]),
+      quote: [home?.needLeg === legs[1]?.id, home?.quote?.amountGBP, home?.skeleton],
+      landing: (await db.trips.get(tripId))?.homeward?.hub,
+    };
+  });
+  expect(result).toEqual({
+    added: { opportunities: 1, added: 2, refreshed: 0 },
+    refreshed: { opportunities: 0, added: 0, refreshed: 2 },
+    shown: ['synthetic-a', 'synthetic-b'],
+    stale: expect.stringContaining('changed'),
+    removed: expect.stringContaining('removed'),
+    count: 0,
+    legs: [
+      ['Verona', 'VRN', '2027-03-12T12:00', undefined, undefined],
+      ['TIA', undefined, undefined, 'TIA', '2027-03-14T18:00'],
+    ],
+    quote: [true, 44, true],
+    landing: 'LGW',
+  });
+});
diff --git a/tests/e2e/production-readiness.spec.ts b/tests/e2e/production-readiness.spec.ts
index a63eef1914492c59081b83d945d6f8211f90df6d..dc94375bf86a1d1529f65615b26008c2adb8de9e 100644
--- a/tests/e2e/production-readiness.spec.ts
+++ b/tests/e2e/production-readiness.spec.ts
@@ -373,10 +373,11 @@ test('changed Finder accommodation and airports recalculate costs, while unknown
     const edited = (await db.opportunities.get(id))!.options[0];
     const facts = { ukTransfer: {}, destTransfer: {}, hotelNight: null, partySize: 2 };
     const price = priceOption(edited, facts, 'Faro');
-    const undecided = { ...edited, paidNights: undefined, overnight: undefined };
+    await putOption(id, { ...edited, paidNights: undefined, overnight: undefined });
+    const current = (await db.opportunities.get(id))!;
     let refused = false;
     try {
-      await chooseOption((await db.opportunities.get(id))!, undecided);
+      await chooseOption(current, current.options[0]);
     } catch {
       refused = true;
     }
@@ -482,36 +483,45 @@ test('an option with no cost is never labelled the best one', async ({ page }) =
 test('choosing a trip rolls back all new rows when a leg cannot be written', async ({ page }) => {
   const result = await page.evaluate(async () => {
     const { db } = await import('/src/lib/db.ts');
-    const { createOpportunity, chooseOption } = await import('/src/lib/opportunities.ts');
+    const { createOpportunity, chooseOption, putOption } =
+      await import('/src/lib/opportunities.ts');
     const id = await createOpportunity('Faro', 'Portugal');
+    await putOption(id, {
+      id: 'synthetic-option',
+      outDate: '2027-02-12',
+      backDate: '2027-02-12',
+      outRoute: ['LTN', 'FAO'],
+      backRoute: ['FAO', 'LTN'],
+      outFarePP: 20,
+      backFarePP: 30,
+      paidNights: 0,
+    });
+    const opp = (await db.opportunities.get(id))!;
     const fail = () => {
       throw new Error('Synthetic disk full');
     };
     db.cities.hook('creating', fail);
-    let refused = false;
+    let refusal = '';
     try {
-      await chooseOption((await db.opportunities.get(id))!, {
-        id: 'synthetic-option',
-        outDate: '2027-02-12',
-        backDate: '2027-02-12',
-        outRoute: ['LTN', 'FAO'],
-        backRoute: ['FAO', 'LTN'],
-        outFarePP: 20,
-        backFarePP: 30,
-      });
-    } catch {
-      refused = true;
+      await chooseOption(opp, opp.options[0]);
+    } catch (err) {
+      refusal = (err as Error).message;
     } finally {
       db.cities.hook('creating').unsubscribe(fail);
     }
     return {
-      refused,
+      refusal,
       trips: await db.trips.count(),
       expenses: await db.expenses.count(),
       opportunities: await db.opportunities.count(),
     };
   });
-  expect(result).toEqual({ refused: true, trips: 0, expenses: 0, opportunities: 1 });
+  expect(result).toEqual({
+    refusal: 'Synthetic disk full',
+    trips: 0,
+    expenses: 0,
+    opportunities: 1,
+  });
 });
 
 test('booking keeps concurrent trip edits and never consumes another need’s placeholder', async ({
diff --git a/tests/e2e/roundtrip.spec.ts b/tests/e2e/roundtrip.spec.ts
index a31d6dab54685b21bf625937d8b8f81193b79adf..eb2bf74498172f5bb92f2a455e39c603ef668940 100644
--- a/tests/e2e/roundtrip.spec.ts
+++ b/tests/e2e/roundtrip.spec.ts
@@ -663,9 +663,32 @@ test('the previous writer retains offline edits until it can restore and sync li
       await m.updateTrip(id, { planText: 'Unsent on the previous release' });
       return id;
     });
+    const legacyPhoto = await old.evaluate(
+      async (tripId) =>
+        (window as any).m.addPhoto(new Blob(['before upgrade'], { type: 'image/jpeg' }), {
+          tripId,
+          kind: 'cover',
+        }),
+      local,
+    );
     const previousFile = await old.evaluate(async () =>
       Array.from(new Uint8Array(await (await (window as any).m.buildZipBackup()).arrayBuffer())),
     );
+    const rollback = await device(makeContext, nas, prior!.url);
+    const reopened = await rollback.evaluate(
+      async ({ previousFile, local, legacyPhoto }) => {
+        const m = (window as any).m;
+        const file = await m.readBackupFile(new Blob([new Uint8Array(previousFile)]));
+        await m.importBackup(file.backup, file.files);
+        return [
+          file.backup.version,
+          (await m.db.trips.get(local)).planText,
+          await (await m.db.photos.get(legacyPhoto)).blob.text(),
+        ];
+      },
+      { previousFile, local, legacyPhoto },
+    );
+    expect(reopened).toEqual([1, 'Unsent on the previous release', 'before upgrade']);
     const restore = (bytes: number[]) =>
       old.evaluate(async (bytes) => {
         const m = (window as any).m;
diff --git a/tests/e2e/sync.spec.ts b/tests/e2e/sync.spec.ts
index 9bd37fd8a7a6222cbee12bbdb31ac8751c818a3d..c9065b2672641345854c3b907a2ff67ce159cf35 100644
--- a/tests/e2e/sync.spec.ts
+++ b/tests/e2e/sync.spec.ts
@@ -405,7 +405,7 @@ test('checking the NAS copy reports accurately and changes nothing', async ({ ma
   await sync(phone);
   const check = () => phone.evaluate(() => (window as any).m.nasBackup.check());
   expect((await check()).message).toContain(
-    '1 trip, 0 expenses, 1 photo. Every photo it lists is on the NAS. This device and the NAS match.',
+    '1 trip, 0 expenses, 1 photo. Every photo it lists is on the NAS. The data snapshots match.',
   );
 
   await app(phone, (m, id) => m.updateTrip(id, { planText: 'Not synced yet' }), trip);
@@ -420,6 +420,79 @@ test('checking the NAS copy reports accurately and changes nothing', async ({ ma
   expect((await state(phone)).trips[0].planText).toBe('Not synced yet');
 });
 
+test('held verification and recovery agree even when the recorded hashes already match', async ({
+  makeContext,
+}) => {
+  const nas = new FakeNas();
+  const phone = await device(makeContext, nas);
+  const { trip } = await seedTrip(phone);
+  const id = await app(
+    phone,
+    (m, tripId) =>
+      m.addPhoto(new Blob(['GOOD']), {
+        tripId,
+        kind: 'cover',
+      }),
+    trip,
+  );
+  nas.failPhotos.set(id, 413);
+  expect((await sync(phone)).message).toContain('1 photo from this device not on the NAS yet');
+  nas.failPhotos.clear();
+  nas.photos.set(id, Buffer.from('GOOD'));
+
+  const damage = (bytes: string) =>
+    app(
+      phone,
+      async (m, { id, bytes }) => {
+        const p = await m.db.photos.get(id);
+        await m.db.photos.put({ ...p, blob: new Blob([bytes]) });
+      },
+      { id, bytes },
+    );
+  await damage('BAD!');
+  const check = await app(phone, (m) => m.nasBackup.check());
+  expect(check.ok).toBe(false);
+  expect(check.message).toContain('1 held original could not be verified');
+  const retry = await app(phone, (m) => m.nasBackup.retryFailed());
+  expect(retry.message).toBe('No failed photos to retry.');
+  await phone.evaluate(() => (location.hash = '/settings'));
+  await expect(phone.getByText('1 held original awaiting recovery', { exact: true })).toBeVisible();
+  expect((await sync(phone)).message).toContain('1 photo downloaded');
+
+  // An automatic idle sync leaves the library alone. Explicit sync verifies again.
+  await damage('NOPE');
+  expect((await app(phone, (m) => m.nasBackup.sync(false))).message).toBe('Data up to date.');
+  expect((await sync(phone)).message).toContain('1 photo downloaded');
+  const saved = await app(
+    phone,
+    async (m, id) => {
+      const copies = await m.db.kv
+        .where('key')
+        .startsWith('local:previous-original:' + id)
+        .toArray();
+      return {
+        original: await (await m.db.photos.get(id)).blob.text(),
+        previous: await Promise.all(copies.map((copy: { value: Blob }) => copy.value.text())),
+        failures: await m.db.kv.get('local:nasFailures'),
+      };
+    },
+    id,
+  );
+  expect(saved.original).toBe('GOOD');
+  expect(saved.previous).toEqual(['BAD!', 'NOPE']);
+  expect(saved.failures?.value).toEqual({});
+
+  nas.metaDown = true;
+  const remoteOnly = await app(phone, (m) => m.nasBackup.check());
+  expect(remoteOnly.ok).toBe(false);
+  expect(remoteOnly.message).toContain('1 photo could not be checked');
+  expect(remoteOnly.message).not.toContain('held original');
+  await expect(phone.getByText('1 NAS file to check', { exact: true })).toBeVisible();
+  await expect(phone.getByText('1 held original awaiting recovery', { exact: true })).toHaveCount(
+    0,
+  );
+});
+
 test('a deleted trip comes back, photos included, from an older NAS snapshot file', async ({
   makeContext,
 }) => {
@@ -1560,7 +1633,12 @@ test('preview, restore and sync refuse a newly resolved cross-trip expense in bo
       linkDevice,
       async (m, { b, id }) => {
         const doc = await m.addPhoto(new Blob(['receipt']), { tripId: b, kind: 'receipt' });
-        await m.linkDocument(doc, { kind: 'expense', ref: id });
+        // A historical unresolved link can survive locally. It may not resolve
+        // to a different trip when a later copy happens to supply its target.
+        await m.db.kv.put({
+          key: `doc-link:${doc}:expense:${id}`,
+          value: { docId: doc, tripId: b, kind: 'expense', ref: id, at: 1 },
+        });
       },
       { b, id },
     );
@@ -1575,6 +1653,7 @@ test('preview, restore and sync refuse a newly resolved cross-trip expense in bo
           dryRun,
         }),
       ).rejects.toThrow('another trip');
+    expect((await app(other, (m) => m.nasBackup.check())).message).toContain('another trip');
     expect((await sync(other)).message).toContain('another trip');
     expect(await state(other)).toEqual(before);
     expect(nas.photoPosts).toBe(uploads);
@@ -1583,6 +1662,108 @@ test('preview, restore and sync refuse a newly resolved cross-trip expense in bo
   }
 });
 
+test('a NAS recovery follows the current Moment before and during the download', async ({
+  makeContext,
+}) => {
+  const nas = new FakeNas();
+  const phone = await device(makeContext, nas);
+  const { trip, stop: a } = await seedTrip(phone);
+  const ids = await app(
+    phone,
+    async (m, { trip, a }) => {
+      const b = await m.addStop(trip, 'Stop B');
+      const moment = await m.addMoment({
+        tripId: trip,
+        cityId: null,
+        stopId: a,
+        title: 'Walk',
+        at: 42,
+      });
+      const id = await m.addPhoto(new Blob(['original']), {
+        tripId: trip,
+        stopId: a,
+        momentId: moment,
+        kind: 'stop',
+      });
+      return { b, moment, id };
+    },
+    { trip, a },
+  );
+  await sync(phone);
+  const snapshot = nas.latest();
+  const other = await device(makeContext, nas);
+  const queued = await app(
+    other,
+    async (m, { snapshot, ids }) => {
+      await m.importBackup({ ...snapshot, photosMeta: [] });
+      await m.updateMoment(ids.moment, { stopId: ids.b });
+      await m.importBackup({ ...snapshot, moments: undefined });
+      return (await m.outstandingPhotos())[ids.id].stopId;
+    },
+    { snapshot, ids },
+  );
+  expect(queued).toBe(ids.b);
+
+  const requested = Promise.withResolvers<void>();
+  const resume = Promise.withResolvers<void>();
+  const download = '**/*kind=photo&id=' + ids.id;
+  await other.route(download, async (route) => {
+    requested.resolve();
+    await resume.promise;
+    await route.fallback();
+  });
+  const restoring = app(other, async (m) =>
+    m.nasBackup.restorePhotos(Object.values(await m.outstandingPhotos())),
+  );
+  try {
+    await Promise.race([
+      requested.promise,
+      restoring.then(() => {
+        throw new Error('No photo download was requested');
+      }),
+    ]);
+    await app(other, (m, { moment, stopId }) => m.updateMoment(moment, { stopId }), {
+      moment: ids.moment,
+      stopId: a,
+    });
+  } finally {
+    resume.resolve();
+  }
+  expect((await restoring).fetched).toBe(1);
+  expect(
+    await app(
+      other,
+      async (m, id) => {
+        const p = await m.db.photos.get(id);
+        return [p.stopId, await p.blob.text(), Object.keys(await m.outstandingPhotos())];
+      },
+      ids.id,
+    ),
+  ).toEqual([a, 'original', []]);
+
+  // A held file that cannot be read must not block moving the Moment or lose
+  // the original's identity. This also exercises the local placement writer.
+  const awaiting = await app(
+    other,
+    async (m, { b, moment, id }) => {
+      const read = Blob.prototype.arrayBuffer;
+      Blob.prototype.arrayBuffer = async () => {
+        throw new Error('Synthetic read failure');
+      };
+      try {
+        await m.updateMoment(moment, { stopId: b });
+        const waiting = (await m.outstandingPhotos())[id];
+        const held = await m.db.photos.get(id);
+        return [waiting.stopId, waiting.sha256 === held.sha256];
+      } finally {
+        Blob.prototype.arrayBuffer = read;
+      }
+    },
+    ids,
+  );
+  expect(awaiting).toEqual([ids.b, true]);
+});
+
 test('conflict choices clear only derived dates and preserve historical endpoints', async ({
   makeContext,
 }) => {
@@ -1631,6 +1812,7 @@ test('stale captures and resolved cross-trip references cannot commit', async ({
   const result = await app(page, async (m) => {
     const a = await m.createTrip('custom');
     const b = await m.createTrip('custom');
+    const ownLeg = await m.addCity(a, 'Verona', 'EUR');
     const leg = await m.addCity(b, 'Oslo', 'NOK');
     const cover = await m.addPhoto(new Blob(['image']), { kind: 'cover', tripId: b });
     const doc = await m.addPhoto(new Blob(['ticket']), { kind: 'receipt', tripId: a });
@@ -1646,10 +1828,18 @@ test('stale captures and resolved cross-trip references cannot commit', async ({
       );
     const references = [
       await refusal(m.updateTrip(a, { coverPhotoId: cover })),
+      await refusal(m.updateTrip(a, { outbound: { ticketBy: 'flight:' + leg } })),
+      await refusal(m.updateCity(ownLeg, { entry: { coveredBy: 'transfer-out:' + leg } })),
       await refusal(m.linkDocument(doc, { kind: 'need', ref: 'hotel:' + leg })),
       await refusal(m.importBackup(edited, new Map(), { dryRun: true, fillEmpty: true })),
       await refusal(m.importBackup(edited, new Map(), { fillEmpty: true })),
     ];
+    const stop = await m.addStop(a, 'Old stop', ownLeg);
+    await m.deleteStop(stop);
+    const staleAttachment = await refusal(
+      m.addPhoto(new Blob(['image']), { kind: 'stop', tripId: a, stopId: stop }),
+    );
+    const staleLink = await refusal(m.linkDocument(doc, { kind: 'need', ref: 'book:' + stop }));
     await m.deleteTrip(a);
     const stale = await Promise.all(
       [
@@ -1665,9 +1855,11 @@ test('stale captures and resolved cross-trip references cannot commit', async ({
         table.where('tripId').equals(a).count(),
       ),
     );
-    return { references, stale, count };
+    return { references, stale, staleAttachment, staleLink, count };
   });
-  expect(result.references).toEqual(Array(4).fill(expect.stringContaining('another trip')));
+  expect(result.references).toEqual(Array(6).fill(expect.stringContaining('another trip')));
   expect(result.stale).toEqual(Array(5).fill(expect.stringContaining('trip no longer exists')));
+  expect(result.staleAttachment).toContain('no longer exists');
+  expect(result.staleLink).toContain('no longer exists');
   expect(result.count).toEqual([0, 0, 0, 0, 0]);
 });
diff --git a/tests/unit/insights.test.ts b/tests/unit/insights.test.ts
index b0dd73da99288ba137f40c344c24ab27b064009c..2f7583d39ebba9da3b955db1647472a4a573c687 100644
--- a/tests/unit/insights.test.ts
+++ b/tests/unit/insights.test.ts
@@ -280,7 +280,7 @@ describe('what the London airports have cost', () => {
   // spending sheet wrote it — ever meant both.
   it('never halves a transfer the app stamped, whatever its description says', () => {
     const by = ukTransferByAirport(
-      [trip({ id: 'e', partySize: 2, outbound: { hub: 'STN' } })],
+      [trip({ id: 'e', partySize: 2, outbound: { hub: 'STN' }, homeward: { hub: 'STN' } })],
       [
         exp({
           tripId: 'e',
@@ -299,7 +299,7 @@ describe('what the London airports have cost', () => {
   // not £12. The app records a return ticket the way the sheet always has.
   it('halves a return ticket the app recorded as one', () => {
     const by = ukTransferByAirport(
-      [trip({ id: 'g', partySize: 2, outbound: { hub: 'STN' } })],
+      [trip({ id: 'g', partySize: 2, outbound: { hub: 'STN' }, homeward: { hub: 'STN' } })],
       [
         exp({
           tripId: 'g',
@@ -324,6 +324,7 @@ describe('what the London airports have cost', () => {
           subcategory: 'Airport Transfer (UK)',
           description: 'Airport transfer (UK) — return',
           need: 'transfer-uk:back',
+          notes: 'Outbound was Stansted',
           amountGBP: 30,
         }),
       ],
@@ -349,6 +350,22 @@ describe('what the London airports have cost', () => {
     expect(by).toEqual({});
   });
 
+  it('keeps a combined fare out when only one airport is recorded', () => {
+    const onlyOut = trip({ id: 'f', partySize: 2, outbound: { hub: 'STN' } });
+    const combined = exp({
+      tripId: onlyOut.id,
+      subcategory: 'Airport Transfer (UK)',
+      description: 'Coach (Return)',
+      notes: 'Outbound was Stansted',
+      amountGBP: 24,
+    });
+    expect(ukTransferByAirport([onlyOut], [combined])).toEqual({});
+    expect(ukTransferByAirport([onlyOut], [{ ...combined, need: 'transfer-uk:out' }])).toEqual({});
+    expect(
+      ukTransferByAirport([onlyOut], [{ ...combined, description: 'Luton and Gatwick coach' }]),
+    ).toEqual({});
+  });
+
   it('takes the middle, so a voucher or a taxi does not become the usual fare', () => {
     const by = ukTransferByAirport(
       [trip({ id: 'd', partySize: 2 })],
diff --git a/tests/unit/sync.test.ts b/tests/unit/sync.test.ts
index 040dcd77e2fb66d27f6986de1d14b6f7445e808b..fd6b2a55b16a867fa413a4497aa5a83b8b4c44f3 100644
--- a/tests/unit/sync.test.ts
+++ b/tests/unit/sync.test.ts
@@ -757,6 +757,7 @@ describe('documents and what they are for', () => {
       const m = mergeRecords(start, l, r, true).merged;
       expect(m.photosMeta).toEqual([]);
       expect(m.kv.map((k) => k.key)).toContain(tomb.key);
+      expect(m.kv).toContainEqual(offRow);
     }
     expect(docLink(offRow)).toEqual(offRow.value);
   });
```

**Paths the rework touched:**

- `README.md`
- `docs/iphone-mac-acceptance.md`
- `docs/nas-backup-setup.md`
- `src/components/MomentCapture.svelte`
- `src/lib/attachments.ts`
- `src/lib/db.ts`
- `src/lib/expenses.ts`
- `src/lib/export.ts`
- `src/lib/insights.ts`
- `src/lib/moments.ts`
- `src/lib/nas.svelte.ts`
- `src/lib/needs.ts`
- `src/lib/opportunities.ts`
- `src/lib/photos.ts`
- `src/lib/stops.ts`
- `src/lib/sync.ts`
- `src/lib/trip-shape.ts`
- `src/lib/trips.ts`
- `src/routes/Home.svelte`
- `src/routes/Settings.svelte`
- `tests/e2e/backup.spec.ts`
- `tests/e2e/booking-workflow.spec.ts`
- `tests/e2e/nas-health.spec.ts`
- `tests/e2e/opportunities.spec.ts`
- `tests/e2e/production-readiness.spec.ts`
- `tests/e2e/roundtrip.spec.ts`
- `tests/e2e/sync.spec.ts`
- `tests/unit/insights.test.ts`
- `tests/unit/sync.test.ts`

**The builder's rework commit messages — claims to verify against the diff, never evidence:**

```
6f9ab2a Unify original recovery and preserve current travel decisions

Original bytes and recovery status: verify the held bytes against recorded
identity with ZIP/JSON restore, manual Sync and Check NAS copy. Retain readable
previous bytes, distinguish absent, suspect and remote-only results, clear
obsolete upload failures, and keep routine background sync bounded.

Placement and user decisions: resolve a recovered or queued photo's placement
from the current Moment. Keep explicit unlinks through local deletion, merge
tombstones and verified restore. Use one effective ownership check in NAS
preview and Sync. Refuse new stale and foreign references at normal writes
while preserving unresolved historical records.

Travel decisions: preserve recorded fields in add-only restore and leave an
unknown endpoint empty. Refresh only the same Finder service, require the
current selection, and keep open-jaw endpoints and the return quote on their
own legs. Use the recorded journey and party for historical transfer prices.

Reproducible family proof uses fixed bytes, dates and fares in the backup,
sync, NAS health, booking workflow, opportunities, roundtrip and insights
suites. The receiver is isolated, the previous build is exercised in Chromium,
and the physical iPhone and live NAS remain owner checks.

aa4611d Separate unanswered NAS checks from local recovery

Exercise a healthy held original with an unanswered NAS digest request in the shared recovery browser case. Keep the local file out of the recovery count and preserve the remote check result.
```

## Check against the contract

- [ ] **ac-1** — Parse a sanitised Finder results fixture and its clipboard equivalent to the same expected fields. Cover quoted separators, embedded newlines, escaped quotes, CRLF/BOM and invalid or ambiguous headers, price maps and money. Include an index column if observed. _(proof: reads equivalent Finder file and clipboard rows without shifting columns)_
- [ ] **ac-2** — A complete £15.50 + £18.50 fare remains £34 per person with unknown accommodation. Distinguish a missing leg from £0. Hand-calculated pairs change order between fare and total. Preserve blockers, ties, stale and past quotes, party basis and source rounding. Check like-for-like transfer and hotel samples, excluding pending FX and skeletons. _(proof: ranks complete quoted fares independently of accommodation and transfers)_
- [ ] **ac-3** — For direct, open-jaw, independently ticketed and through-connected legs, derive the expected needs and booked/paid states from fixed records. Keep identity across edits/reordering, legacy inbound/outbound matches, reserved and pay-on-day coverage. _(proof: derives separate middle ticket needs and recognises through coverage)_
- [ ] **ac-4** — A 03:02 service, 34-minute approach and 15-minute cushion yield 02:13, or 02:28 when the cushion is exhausted. Check ordinary untimed journeys, unknown versus zero, previous-day and timezone rollover, impossible connections and separate landing/home times using known instants. _(proof: counts travel to the coach separately from the boarding cushion)_
- [ ] **ac-5** — Use two fixed edits and their common base, including equal timestamps and both device orders. Merge independent notes while retaining a coherent amount, currency, conversion, manual/pending state and rate provenance, or raise a recoverable conflict. Inspect other genuinely coupled record fields on the same basis. _(proof: keeps coupled financial values from a coherent edit during merge)_
- [ ] **ac-6** — Both trip and all-ledger CSV paths retain column order, amounts, real negative numeric values, subtotals, commas/quotes/newlines and FX exclusions; formula-like user text including leading control/whitespace is emitted in a spreadsheet-safe literal form. Keep stored descriptions untouched. Exercise safe harmless test strings. _(proof: exports editable expense text as literal cells while preserving numeric values)_
- [ ] **ac-7** — Physical iPhone acceptance, about 8–10 minutes. Supply a disposable preview origin with sync off, one synthetic two-city trip, independent middle flight, timed coach, known next-day London landing, an inline and a leftover journal image, two contrasting fare options, and a small downloadable sample PDF. Give final screen labels and expected values in docs/iphone-mac-acceptance.md. (1) From Home compare fares and totals then start a separate minimal draft, leave and reopen. (2) On the prepared trip see all three tickets, 02:13 leave-home and landing day/time. Save the PDF once to the trip from Files, associate it with the middle booking and its expense, add a screenshot from Photos, record one purchase and reopen. (3) After preparing offline use, enable flight mode, reopen both attachments and enlarge both journal images; dismiss back to the same place. Restore connectivity. Stop on unexpected loss/duplication. Keep NAS, migration and hostile inputs in automated checks. _(proof: manual:OWNER)_

## Flow impact — detected vs reported

**Detected from the diff:**

- **back-up-and-restore-device** — touched via src/routes/Settings.svelte, src/lib/export.ts, src/lib/backup-validation.ts, src/lib/zip.ts, src/lib/photos.ts, src/lib/db.ts
- **capture-moments-and-photos** — touched via src/components/MomentCapture.svelte, src/components/PhotoGallery.svelte, src/lib/moments.ts, src/lib/photos.ts, src/lib/tz.ts, src/lib/db.ts
- **compare-travel-costs** — touched via src/routes/Home.svelte, src/lib/insights.ts, src/lib/csv.ts, src/lib/db.ts
- **consider-destinations-and-choose-trip** — touched via src/routes/Home.svelte, src/routes/Opportunity.svelte, src/components/FinderImport.svelte, src/components/OptionEditor.svelte, src/lib/options.ts, src/lib/opportunities.ts, src/lib/insights.ts, src/lib/db.ts
- **create-and-edit-trip** — touched via src/routes/NewTrip.svelte, src/routes/TripEdit.svelte, src/components/DepartureEditor.svelte, src/lib/trips.ts, src/lib/trip-shape.ts, src/lib/tz.ts, src/lib/db.ts
- **export-trip-and-save-journal** — touched via src/components/tabs/PlanTab.svelte, src/components/JournalView.svelte, src/lib/export.ts, src/lib/csv.ts, src/lib/db.ts
- **follow-stops-and-record-visits** — touched via src/components/PhotoGallery.svelte, src/lib/stops.ts, src/lib/photos.ts, src/lib/moments.ts, src/lib/tz.ts, src/lib/db.ts
- **install-work-offline-and-update** — touched via src/routes/Settings.svelte, src/lib/db.ts
- **prepare-bookings-and-departures** — touched via src/components/tabs/PlanTab.svelte, src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/NextDeparture.svelte, src/lib/needs.ts, src/lib/prep.ts, src/lib/readiness.ts, src/lib/db.ts
- **record-and-review-expenses** — touched via src/components/ExpenseCapture.svelte, src/components/tabs/ExpensesTab.svelte, src/lib/expenses.ts, src/lib/expense-defaults.ts, src/lib/photos.ts, src/lib/db.ts
- **research-and-revise-trip-plan** — touched via src/components/tabs/PlanTab.svelte, src/lib/stops.ts, src/lib/db.ts
- **sync-devices-and-resolve-conflicts** — touched via src/routes/Settings.svelte, src/components/ConflictList.svelte, src/lib/nas.svelte.ts, src/lib/sync.ts, src/lib/conflicts.ts, src/lib/backup-validation.ts, src/lib/export.ts, src/lib/db.ts, nas/systema-backup.php

**Possibly affected (shares a mechanic with a detected flow):**

_none_

**What the agent reported:**

## prepare-bookings-and-departures — truth-proposed

Delivers the approved Delta: a ticket for every journey between places, coverage by another ticket, approach and cushion apart, landing and home times, and saved originals from each booking. Update proposed in the lane.

## create-and-edit-trip — truth-proposed

New trip starts from a destination or a flight link alone and is reopened as the same trip; nothing is invented. Update proposed in the lane.

## record-and-review-expenses — truth-proposed

Receipts become trip documents linked to the expense and kept when it is deleted; descriptions used before are offered; Pays for links a booking. Update proposed in the lane.

## export-trip-and-save-journal — truth-proposed

Journal photographs open enlarged and return to the same place; CSV text a spreadsheet would run is written as literal text. Update proposed in the lane.

## capture-moments-and-photos — mechanics-updated

Shared photo storage now verifies originals and keeps trip documents (kind receipt) out of Moment and Stop galleries; capturing and reopening a Moment is unchanged.

## follow-stops-and-record-visits — mechanics-updated

PhotoGallery and photo storage were touched for the shared viewer and original checks; Stops, directions and visits behave as before.

## install-work-offline-and-update — mechanics-updated

db.ts gained optional fields only (no version bump); install, offline reopen and deferred update unchanged, cold offline reopen re-proved in tests/pwa/update.spec.ts.

## research-and-revise-trip-plan — mechanics-updated

PlanTab now hosts Tickets and documents; prompts, pasted plans and Stop reconciliation are unchanged.

## back-up-and-restore-device — truth-proposed

Restore preserves recorded fields and newer unlinks. ZIP and embedded JSON recover a suspect held original only with verified bytes. Missing files and interrupted recovery remain visible.

## sync-devices-and-resolve-conflicts — truth-proposed

Check and Sync use the same ownership decision. Manual Sync checks held originals named by the NAS, repairs verified copies at current Moment placement and clears obsolete upload retries.

## consider-destinations-and-choose-trip — truth-proposed

Finder preserves distinct services and refreshes exact repeats. Only the current selection is promoted and its arrival and return departure retain their own places.

## compare-travel-costs — mechanics-updated

Measured transfers use recorded airport, direction and party size. Combined fares with uncertain endpoints stay out of airport comparisons.


**Gaps between detected and reported:**

_None — the report matches what was detected._

## Flow truth this change touches

### back-up-and-restore-device — Works now (update proposed)

Proposed step changes:
− Traveller Download a full backup ZIP and save it off the device.
−   Shows: A download contains records and photo files, with progress or a failure message.
−   Changes: Only the local file-backup marker changes.
− Traveller Select a ZIP or legacy JSON backup.
−   Shows: Validation and a preview show what would be added; damaged input is refused before writes.
−   Changes: The preview adds no records.
− Traveller Confirm Restore these records, optionally enabling fill-empty-fields separately.
−   Shows: Added records, preserved differences and missing photos are reported.
−   Changes: Missing IDs are added; matching records remain, with blank fields filled only when explicitly requested.
+ Traveller Download a full backup ZIP and save it off the device.
+   Shows: A download contains records, photo and document files, with progress, any damaged local copy named and left out, or a failure message.
+   Changes: Only the local file-backup marker changes.
+ Traveller Select a ZIP or legacy JSON backup.
+   Shows: Validation and a preview show what would be added, including files that are not the recorded originals and originals to fetch from the NAS; damaged input is refused before writes.
+   Changes: The preview adds no records.
+ Traveller Confirm Restore these records, optionally enabling fill-empty-fields separately.
+   Shows: Added records, preserved differences, missing or damaged files and a part-way stop are reported.
+   Changes: Missing IDs and document links are added; only verified originals are stored; matching records remain, with blank fields filled only when explicitly requested; originals the backup lists without files stay outstanding until fetched.

Touchpoints: src/routes/Settings.svelte, src/lib/export.ts, src/lib/backup-validation.ts, src/lib/zip.ts, src/lib/photos.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### capture-moments-and-photos — Works now

Touchpoints: src/components/MomentCapture.svelte, src/components/tabs/StopsTab.svelte, src/components/PhotoGallery.svelte, src/lib/moments.ts, src/lib/photos.ts, src/lib/exif.ts, src/lib/tz.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### compare-travel-costs — Works now

Touchpoints: src/routes/Insights.svelte, src/routes/Home.svelte, src/lib/insights.ts, src/lib/csv.ts, src/lib/download.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### consider-destinations-and-choose-trip — Works now (update proposed)

Proposed step changes:
− Traveller Add a destination manually, or select Finder CSV rows and optional search settings.
−   Shows: Destinations and selected options appear under Considering.
−   Changes: Local opportunities and options are created or refreshed.
− Traveller Open a destination, edit research or options and compare estimates.
−   Shows: Costs, stale fares, assumptions and missing inputs are shown.
−   Changes: Research and option edits persist locally.
+ Traveller Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
+   Shows: Destinations and selected options appear under Considering; a table that cannot be lined up, or settings that cannot be read, is refused and named; rows already listed are marked.
+   Changes: Local opportunities and options are created or refreshed without duplicates.
+ Traveller Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
+   Shows: Each option shows its fare per person as quoted, then a separately labelled estimate built from recorded history and allowances; incomplete, stale, tied and blocked options and changed assumptions are said plainly, and the figures behind a fare/estimate reversal are available.
+   Changes: Research and option edits persist locally; an edit drops the search figures its inputs no longer match.
  Traveller Choose an option.
    Shows: A linked trip appears with known facts and a list of details still to add.
    Changes: Trip and cities are created; quotes remain separate from payments, and research and alternatives remain.

Touchpoints: src/routes/Home.svelte, src/routes/Opportunity.svelte, src/components/FinderImport.svelte, src/components/OptionEditor.svelte, src/lib/options.ts, src/lib/opportunities.ts, src/lib/insights.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### create-and-edit-trip — Works now (update proposed)

Proposed step changes:
− Traveller Choose a preset.
−   Shows: The new trip opens on Edit trip.
−   Changes: A trip and any preset expense placeholders are created.
+ Traveller Name where they are going, or paste a flight link and confirm what it plainly says, and save; or choose a pattern.
+   Shows: A destination-only trip opens on its Plan with what is known so far; a pattern opens Edit trip.
+   Changes: A trip is created with no invented date, currency, booking or money; a pattern also creates its expense placeholders; a link is stored as given and never fetched.
  Traveller Add or edit city legs, currency, times, accommodation and travel details.
    Shows: Saved feedback, derived trip information and chronology problems are displayed.
    Changes: Fields save locally; impossible arrival/departure ordering is refused.
  Traveller Finish editing and return to the trip.
    Shows: The trip opens with its plan and departure information.
    Changes: The saved trip is available from Home without requiring a network.

Touchpoints: src/routes/NewTrip.svelte, src/routes/TripEdit.svelte, src/routes/Trip.svelte, src/components/DepartureEditor.svelte, src/lib/trips.ts, src/lib/presets.ts, src/lib/trip-shape.ts, src/lib/tz.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### export-trip-and-save-journal — Works now (update proposed)

Proposed step changes:
− Traveller Download the trip pack, expense CSV or numbered photographs, or copy a journaling prompt.
−   Shows: Portable files or a copy or share fallback are offered.
−   Changes: Source records stay on the device.
+ Traveller Download the trip pack, expense CSV or numbered photographs, or copy a journaling prompt.
+   Shows: Portable files or a copy or share fallback are offered; private documents are never included.
+   Changes: Source records stay on the device; text that a spreadsheet would run is written as literal text.
  Traveller Write a journal externally, paste it and save.
    Shows: Success or failure is reported; clearing a saved journal asks for confirmation.
    Changes: Journal text is stored on the trip.
− Traveller Open Journal on the Plan tab.
−   Shows: Rendered journal, matched photographs, remaining gallery and available route pins appear.
−   Changes: Completed trips with a journal open on their remembered or default journal view.
+ Traveller Open Journal on the Plan tab and tap a photograph.
+   Shows: Rendered journal, matched photographs, remaining gallery and available route pins appear; a tapped photograph opens enlarged and closes back to the same place.
+   Changes: Completed trips with a journal open on their remembered or default journal view.

Touchpoints: src/components/tabs/ExportTab.svelte, src/components/tabs/PlanTab.svelte, src/components/JournalView.svelte, src/lib/export.ts, src/lib/csv.ts, src/lib/journal.ts, src/lib/markdown.ts, src/lib/download.ts, src/lib/copy.svelte.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### follow-stops-and-record-visits — Works now

Touchpoints: src/components/tabs/StopsTab.svelte, src/components/StopsMap.svelte, src/components/PhotoGallery.svelte, src/components/PhotoPicker.svelte, src/lib/stops.ts, src/lib/maps.ts, src/lib/photos.ts, src/lib/moments.ts, src/lib/tz.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### install-work-offline-and-update — Works now

Touchpoints: src/App.svelte, src/components/UpdateToast.svelte, src/routes/Settings.svelte, src/lib/router.svelte.ts, src/lib/db.ts, vite.config.ts

Evidence: 3 steps: 3 manually verified

### prepare-bookings-and-departures — Works now (update proposed)

Proposed step changes:
− Systema Derive needs, personal preparation and the next departure from the saved trip.
−   Shows: Before you go, Getting ready and departure information distinguish planned, booked and paid.
−   Changes: Booking needs are derived rather than stored as a second task list.
− Traveller Open a need and enter the known reservation or actual payment.
−   Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated.
−   Changes: Booking facts and linked payment changes save together; a reference alone creates no payment.
+ Systema Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
+   Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals; the departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home.
+   Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved.
+ Traveller Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt.
+   Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is.
+   Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied.
  Traveller Mark check-in or preparation items, add personal items or put irrelevant ones aside.
    Shows: The remaining preparation updates.
    Changes: Preparation and check-in choices persist on the trip or departure.

Touchpoints: src/components/tabs/PlanTab.svelte, src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/PersonalPrep.svelte, src/components/NextDeparture.svelte, src/lib/needs.ts, src/lib/prep.ts, src/lib/readiness.ts, src/lib/quotes.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### record-and-review-expenses — Works now (update proposed)

Proposed step changes:
− Traveller Enter an amount, choose a purchase template or category and confirm city or whole-trip scope.
−   Shows: The sheet supplies relevant defaults and editable details.
−   Changes: The purchase remains a draft.
− Traveller Save the purchase and optional receipts, reviewing any duplicate warning.
−   Shows: The expense appears or the draft remains with an error; missing rates are labelled pending.
−   Changes: Expense and receipts save together; a manual GBP amount is retained.
+ Traveller Enter an amount, choose a purchase template, category or a description used before, and confirm city or whole-trip scope.
+   Shows: The sheet supplies relevant defaults, recent descriptions for that heading and editable details.
+   Changes: The purchase remains a draft; a reused description is copied, not shared.
+ Traveller Save the purchase with any receipts or saved documents and the booking it pays for, reviewing any duplicate warning.
+   Shows: The expense appears or the draft remains with an error; missing rates are labelled pending; its documents open from it, offline.
+   Changes: Expense, new documents and links save together; a manual GBP amount is retained; deleting the expense leaves its documents with the trip.
  Systema Show real spending totals and resolve pending conversion when rates become available.
    Shows: Unpriced entries are counted separately from priced totals.
    Changes: Rate resolution changes only the still-matching pending expense; estimates remain separate from spending.

Touchpoints: src/components/ExpenseCapture.svelte, src/components/tabs/ExpensesTab.svelte, src/components/Keypad.svelte, src/lib/expenses.ts, src/lib/expense-defaults.ts, src/lib/money.ts, src/lib/fx.ts, src/lib/photos.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### research-and-revise-trip-plan — Works now

Touchpoints: src/routes/PromptBuilder.svelte, src/components/tabs/PlanTab.svelte, src/components/PastePlanDialog.svelte, src/components/PlanRevision.svelte, src/lib/prompt.ts, src/lib/plan-revision.ts, src/lib/stops.ts, src/lib/headings.ts, src/lib/copy.svelte.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### sync-devices-and-resolve-conflicts — Works now (update proposed)

Proposed step changes:
− Systema Validate the remote snapshot, upload eligible photos and merge against shared history.
−   Shows: Settings reports progress, connection failures or partial photo success.
−   Changes: Record changes merge transactionally; a fresh device merges before pushing.
− Systema Push a changed merged snapshot, retrying when the receiver reports a newer snapshot.
−   Shows: Sync distinguishes success, partial photo uploads and failure.
−   Changes: Sync history advances after accepted writes; idle sync creates no snapshot.
− Traveller Review edits made on two devices and choose the version to keep.
−   Shows: Settings presents both versions of a recorded conflict.
−   Changes: The selected resolution participates in subsequent sync.
− Traveller Check the NAS copy or retry failed photos.
−   Shows: Health checks identify missing or failed files.
−   Changes: Available missing photos can be queued again; snapshot absence alone never removes photos.
+ Systema Validate the remote snapshot, upload eligible photos and documents, download verified originals and merge against shared history.
+   Shows: Settings reports progress, connection failures, partial photo success and originals still to arrive.
+   Changes: Record changes merge transactionally with coupled fields kept together; a fresh device merges before pushing; originals the NAS lists but this device lacks stay in what it sends.
+ Systema Push a changed merged snapshot, retrying once when the receiver reports a newer snapshot.
+   Shows: Sync distinguishes success, partial photo uploads, failure, a second refusal (not finished) and a lost reply (not confirmed).
+   Changes: Sync history advances only after accepted writes; idle sync creates no snapshot.
+ Traveller Review edits made on two devices and choose the version to keep.
+   Shows: Settings presents both versions of a recorded conflict, and refuses one that no longer matches what is in place.
+   Changes: The selected resolution participates in subsequent sync.
+ Traveller Check the NAS copy, retry failed photos or stop looking for an original.
+   Shows: Health checks identify missing, damaged or failed files.
+   Changes: Available missing photos can be queued again; snapshot absence alone never removes photos; giving one up is a deletion that syncs.

Touchpoints: src/routes/Settings.svelte, src/components/ConflictList.svelte, src/lib/nas.svelte.ts, src/lib/sync.ts, src/lib/conflicts.ts, src/lib/backup-validation.ts, src/lib/settings.ts, src/lib/export.ts, src/lib/db.ts, nas/systema-backup.php

Evidence: 4 steps: 4 manually verified

## Also look for

- Anything outside the contract's scope or non-goals.
- Silent failures, swallowed errors, missing edge cases.
- Secrets, unsafe defaults, and anything risky for the tier.

## The builder's family proof plan

The builder was asked for one before this review: Family proof plan, before the first review: for subtle work — a parser, a resolver, a provider or transaction boundary, a record another reader must still parse — name each invariant, every consumer of it, its equivalence classes and how they interact, and prove them against independently derived expected results on one reproducible, focused route (committed fixtures, fixed seeds). Point to that route and its limits rather than pasting it. Routine work needs none of this. Find
where its commit messages say it lives; subtle work without one, or a plan
whose expected results come only from the implementation under test, is a
finding.

## Close each family in this round

A counterexample is one instance of an invariant. For every finding: name the
invariant it breaks (its family), sweep the repository for every instance of
that invariant — each consumer, sibling function and caller, not only this
diff — and list every instance you found plus the consumers you checked and
found clean. One round that names the whole family saves a round per instance.

## How to finish

Review only — change no files, run no fixes, write no records. Judge the diff
itself: the builder's summary, an earlier review and a green test run are all
claims about the code, not evidence about it.

End your reply with exactly `SAFE TO SEAL` or `DO NOT SEAL` on its own
final line, and say why. That is a recommendation to the owner, who records
the outcome — sealing is never the reviewer's to do.

If your verdict is `DO NOT SEAL`, make the hand-off self-contained: save your findings as ONE JSON array to EXACTLY this reserved file — if you are a Claude Code session, this lane's own scope hook allows writing only this one path outside the lane, so it is also the only place you CAN write it (a reviewer on a different provider's own sandbox is not covered by this):

`/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261125-make-trip-planning-tickets-and-travel-re-5f26/findings.json`

with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Then report two things verbatim: the exact temporary file path, and the exact command, using this change's own contract id (shown above as **Contract**): `prismatica seal <id> --request-changes --findings <that path>`. The owner should never have to reconstruct that JSON from your prose by hand.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
