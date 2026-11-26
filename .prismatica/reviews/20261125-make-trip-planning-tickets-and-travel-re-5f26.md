---
id: 20261125-make-trip-planning-tickets-and-travel-re-5f26
contractId: 20261125-make-trip-planning-tickets-and-travel-re-5f26
patchId: 3426eb8931bacab3fd07826e16403fbb6bc9d42d
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: Booking identity and payment across itinerary edits
    summary: Resolve the same service and payment in the booking list, Book it,
      Expenses and document targets. A description match cannot override an
      explicit leg. Read old transfer references in every leg position.
    counterexample: On two Verona stays, the first has an unstamped GBP120 Hotel —
      Verona payment with cityId A. Save GBP80 for B in Book it. The same row is
      rewritten to B and the ledger totals GBP80 instead of GBP200. Separately,
      append Tirana after a Verona leg with exit.ref COACH-X and a transfer:a
      row noting Booking COACH-X. The new middle flight changes from unbooked to
      Booked on the coach reference.
  - family: Draft edits preserve independent facts
    summary: Compare the edited fields with what the form opened and what is stored
      at save. Preserve untouched source facts, quoted figures and absences. A
      stale edit must not recreate a removed option.
    counterexample: From finder-results.csv, edit only the note on Port Sample.
      OptionEditor and putOption replace the overnight text with Hotel ×1, drop
      the GBP1164.50 Finder total and promotion calls BCN Stopover. Examplia
      loses its GBP69 total too. A stale Testhaven form restores a GBP15.50 fare
      over GBP85 or re-adds the removed option. A notes-only DepartureEditor
      save supplies flight for an absent mode, even in the ride-home sheet, and
      conflicts with a newly saved train mode.
  - family: Durable recovery and deliberate deletion of originals and links
    summary: Keep the strongest known identity and the user's deletion or unlink
      decision through ZIP, embedded JSON, NAS and merge. Surface genuinely
      hashless recovery as unverified. Preserve shared bytes when an owner goes.
    counterexample: "Queue p with the digest of GOOD, import an older size-only
      manifest for p, then supply BAD! of the same length. BAD! is stored and
      the retry clears. Size-only ZIP and embedded JSON can also clear a
      deletion. In both no-base merge orders, a link at 1000 overrides an
      original deletion at 2000. Unlink a receipt, delete its expense and
      restore the pre-unlink backup: both explicit and legacy links reappear."
  - family: Recoverable progress and truthful backup status
    summary: Keep each committed original with its owner and retry state across
      interruption. Carry confirmed work across both sync attempts and report
      verified, unverified, missing and refused outcomes accurately in Settings
      and backup summaries.
    counterexample: "On a fresh device list p1, p2, p3 for a remote trip. Return p1,
      then HTTP 503 for p2. p1 is stored, the trip and retry list are absent,
      and the result omits the download. Accept one photo POST then refuse both
      data POSTs as stale: the last attempt omits the accepted photo. File
      preview reports intact for a size-only copy; NAS text attributes
      unavailable client hashing to an old record."
  - family: Trip ownership across restore and sync
    summary: File preview, import and NAS merge must leave affected references valid
      in the combined records before committing or publishing. Preserve dangling
      references that still have no known target.
    counterexample: Trip B has a document link to missing expense E. An
      independently valid trip A supplies E. Import succeeds and the next backup
      fails Systema validation; sync also reports success and sends that invalid
      result. Reproduced reverse references from stop, expense and Moment to
      city; Moment to stop; original to stop, expense and Moment; document link
      to original and expense.
  - family: Mixed-version document round trip
    summary: Use an enforceable upgrade boundary wherever an older writer can
      discard originals or links. Preserve historical reads, offline edits and a
      retry after update. Cover both NAS publication and offline file restore.
    counterexample: A held linked PDF produces a v1 NAS snapshot. With its NAS file
      missing, 2910cae pushes an unrelated edit with zero originals through a
      pre-v4 receiver. Even with the bytes available, 2910cae writes a v1 ZIP
      with two links, restores it offline, and re-exports it. Current Systema
      restores the PDF and edit but zero links. Receiver v4 cannot protect that
      file operation.
  - family: Direction, precision and chronology of travel facts
    summary: Keep start, return, stay duration and clock precision tied to their
      source across edits, promotion, Home, Plan, calendar, fill-empty and sync.
      Preserve legacy records while refusing to impose contradictory values on
      an existing leg.
    counterexample: "Clear the only outbound time on 12 March: the saved trip still
      reads as one day. A middle departure on 13 March and final arrival on 14
      March produce a complete two-day span with no final departure. A 13:00
      arrival and 10:00 departure on one day are applied by fill-empty and
      merge. 2027-03-12Txx:xx generates midnight-based calendar alerts; an
      invalid outbound day hides a valid return; a missing airport yields a
      definite clock-order claim. An undated hotel stay is labelled one night."
  - family: Attributable Finder and historical pricing
    summary: Use search settings and historical costs only where the supplied
      evidence supports the table, party and stay. Preserve the distinction
      between a measured price, an allowance and an unknown.
    counterexample: An unstamped GBP120 hotel row with destination Tirana and no
      cityId becomes a GBP120 Verona room-night because Verona is the only
      hotel-marked leg. Separately, trips.config.json with csv_path 902 and
      travellers 3 applies the three-person basis to trips.csv by filename. A
      genuinely absent path may still use the documented filename fallback.
createdAt: 2026-11-26T13:49:18.815Z
sealedAt: 2026-11-26T19:03:32.628Z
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
- **Diff patch-id:** `3426eb8931bacab3fd07826e16403fbb6bc9d42d`
- **Computed by:** prismatica 0.12.0 · build sha256:f6e81d1349bc5133 · installed package, not registry-verified

## The plan the owner approved

Verbatim. `assumptions` and `possibleConflicts` are the Planner's advisory
reading — check them against the diff rather than accepting them.

````yaml
# Approved intent: Make trip planning, tickets and travel records easier to use and recover

The owner imported this plan and confirmed the change. Its approved meaning is
recorded here verbatim; the transport snapshot is deliberately omitted.

- **Kind:** existing-flow
- **Risk tier:** heavy
- **Builder:** claude

## What the owner asked for

This is the wording the owner and the planning agent settled on together, taken
from the plan itself — not a description reconstructed afterwards.

> Plan and deliver one heavy-tier, iPhone-first improvement to Systema’s connected travel workflow, from considering a fare through planning, booking, departures, expenses and preserving memories. Make routine work effortless and reported facts trustworthy. Validate the reported reliability issues, prioritising single-device use and material data loss. Preserve existing personal records, offline use, backup compatibility and privacy. Give Claude implementation and UX autonomy within these outcomes. Prove the attachment lifecycle early, use a simple explicit upgrade where needed, and verify everyday UX in the browser. Claude may organise the work into internal stages within this single lane.

## Why

Anchor the change in preparing a booking: the selected fare, actual itinerary, original document, payment and later recovery must describe the same trip. Reuse existing detailed editors, gallery, ledger, compatibility fixtures and backup mechanism. Claude chooses the interaction and representation, and may simplify proposed approaches against evidence while retaining the outcomes.

## Today

At 2910caea, NewTrip saves on preset choice and immediately opens the full editor. Promotion already writes the London landing into homeward. FinderImport sends file and textarea to the same comma parser: a real 87-row November output parsed in memory, the equivalent tab clipboard sample failed. Finder’s daytime_hours clips each stay to 08:00–20:00 local, while Opportunity labels it daylight. options.ts sums a lone fare with zero and does not offer fare sort. JournalView renders both image placements without the PhotoGallery open action; ExpenseCapture lists newly picked image counts. Trips have per-leg exits but needs.ts creates only two main ticket needs. readiness.ts subtracts only contingency from a timed coach. Light inactive tab text computes to 2.86:1 on paper. The upload path checks available hashes but downloadPhotos and restorePhotos accept the returned blob. ZIP CRC verifies the container; import does not compare bytes to the original recorded digest. applyMerge only removes photo rows and the outgoing snapshot is rebuilt from locally held blobs. Settings restricts metadata-only fetch to newly added trips. The first-push predicate counts trips and settings even though opportunity writes already schedule sync. A second stale-parent refusal can record success. Settings.run claims nothing changed on errors after committed batches. useOtherVersion patches without checking the kept values. CSV quoting only protects CSV structure.

## Instead

Start with a destination or known leg and reopen the draft later with no invented date, currency certainty or booking. Keep existing presets useful. Offer a low-effort optional flight-link path for either direction and separate tickets: preserve a safe source link, prefill only reliably readable facts for confirmation, support manual completion offline. A saved link alone must give a useful starting point; never require its resolution. Prioritise an at-a-glance fare per person, times and date changes, labelled estimates, details on demand. Prefer original Finder figures when comparable; distinguish recorded history, quoted fare, inferred allowance and unknown. Show which changes explain a rank reversal. Audit one-trip/global historical matching, sample count, recency, denominators, city ambiguity, and changed assumptions after edits. Do not present a taxi, bag store or hotel as required merely because an allowance was used.

Collect screenshots and PDFs directly from Photos/Files into a trip before knowing what they belong to. Open originals offline from the trip, booking and reopened expense. Reuse existing stored bytes across links, preserve a shared original on unlink or deletion of one owner, deliberately handle whole-trip deletion. Keep private receipts/tickets out of journal, covers, export packs and sharing by default. Preserve original filename/type where available, HEIC fallback, journal placement, captions, zoom and return position. Expense capture and Book it should reuse entered supplier/operator or purchase descriptions and recent local choices where useful for repeat entry or an existing insight. Notes remain optional personal context. Check amount-first food capture, reference-only and linked payment editing; no duplicate spend or mandatory taxonomy.

Claude chooses internal stages and test placement within this lane. Before building out the screens, follow one synthetic PDF and screenshot from capture to offline reopen, shared booking/expense links, unlink and deletion of one linked record, deliberate original and trip deletion, ZIP restore and NAS recovery. Compare known bytes and surviving links. Check that default journals, covers and share/export packs exclude private documents. Exercise the previous released reader and writer (including an unrelated edit and push) against the chosen format, then reopen with the new app. Use the frozen fixtures where faithful and the actual prior build or receiver where the fixtures omit write-back. If a safe round trip is impractical, prove the risky operation is refused before loss, retained bytes and edits survive, and updating and retrying succeeds. Keep the rest of the trip usable where safe. Record the chosen boundary and its evidence for the ordinary independent review. Internal stages need no extra formal approval.

Required browser evidence for completion: extend the nearest existing Playwright journeys with synthetic setup and actions through visible controls. (1) Start a trip with only a destination, leave, reopen and add a second leg without re-entering the first or creating a second trip. (2) Paste or pick Finder results, recover from a bad table/config without stale assumptions, and choose rows without duplicate import. Compare a manual and imported option whose fare and estimated-total rankings reverse: assert the visible winner, amounts, per-person labels and basis in each mode, including an incomplete quote. Check the Home summary and promotion retain known facts. (3) Collect an unassigned document from trip entry, associate it later without re-uploading, and reopen the original from a booking and a saved expense after a cold offline reopen of a cached app. Cover both screenshots and PDFs across this journey. (4) Save an operator or purchase description, reuse it on a second expense without typing it again, edit the suggestion and reopen both rows. The first description and each actual payment must survive independently. (5) Open both the inline and remaining journal photographs, verify the enlarged view shows the selected image, and dismiss back to the same journal position. Use the existing Moment/journal fixture. Use browser evidence for these actions; reserve physical Files, zoom and PWA behaviour for the short owner walkthrough.

In connected journeys, exercise middle booking and expense save/edit, return or through coverage, unlink/cancel, check-in, the Home and Plan timing displays, timed phases and calendar export. Test the original and changed layouts on narrow iPhone and desktop for long labels, 200% text/zoom, light/dark AA contrast, focus/return, Escape, keyboard, reachable actions, empty/loading/error/retry states. Capture representative changes. Use one fixture across nearby checks where helpful; reuse the early attachment proof wherever it already exercises the shipped entry point.

Before review, use fixed synthetic records and independent expected bytes, times and ledger rows on the existing backup, data-safety, sync and receiver routes. Compare original bytes and recorded size/digest at full-backup creation, ZIP/legacy JSON import, NAS upload/download/check/restore; discriminate CRC-valid wrong content, same-size corruption, empty/missing files and old records without hashes. Cover bounded memory, unsupported previews and unavailable digest. Follow a manifest with a missing original through an unrelated push, offline or interrupted restore to an existing trip, restart, retry and explicit deletion. Verify durable outstanding references and idempotent completion without reverting newer edits. Exercise distinct-device attachment move/unlink/tombstone in both orders, stale conflict resolution after a newer edit or deletion, and repeat resolution. Compare actual snapshot, links and Settings status for research-only first sync, idle, partial progress, repeated stale-parent refusal and an uncertain reply. Use isolated real PHP for default/wrong/configured tokens, protected static storage and supported historical receivers. Record what was actually verified about storage access. Avoid duplicate suites or a full archive rehash on each idle sync.

The configured journeys check runs Playwright. For independent review, cite each relevant executed browser test title and project on the reviewed patch and identify skipped environment-specific cases. Run the isolated PHP CI route and production PWA/update path where configured separately. Named automated acceptance entries below are genuine domain checks in the Vitest JSON report. The owner attests the physical-device walkthrough. Keep one brief, one formal review path and the existing release process. Update the walkthrough with final screen labels, expected values and a reproducible disposable fixture setup that needs no developer console on the phone. Reconcile affected Atlas truths through the established owner workflow.

## Advisory — the planning agent's reading, not established fact

The two lists below are the planning agent's interpretation. Deterministic code
checked that this plan is complete, in scope, correctly bound, and correctly
tiered; it did not and cannot check whether this reading of the app is right.
Verify them against the code.

**Assumptions**

- One iPhone does most recording; Mac-to-iPhone handoff is occasional. Small targeted lost-update and recovery fixes justify their cost, a general distributed rewrite does not.
- The reported clipboard gesture was not captured. Use the producer’s ordinary results export and the actual Jupyter copy representation when available. Do not require a delimiter toggle. The sample Google booking page supplied no verifiable current offer.

**Possible conflicts**

- Old photo validators accept only stop/receipt/cover and old writers rebuild manifests. A warning shown only by the new app cannot constrain a previously installed writer. Test the actual old write path or rejection boundary before choosing the format.
- NAS receiver currently authenticates nonempty matching tokens including the shipped placeholder. Protected endpoints must fail closed for unset/default/wrong tokens; configured tokens must still permit intended legacy and current traffic. Public diagnostics must reveal no private content or perform unnecessary writes. Stored snapshots/photos under the web root rely on server configuration. Exercise real PHP in the isolated fixture for default/configured states and safe storage; document existing installations, a reversible private location or explicit static denial and how to verify it. Never infer live protection from a directory index, PHP app test or a 200 health check.

## The complete approved plan

```json
{
  "format": "prismatica/start@1",
  "request": "Plan and deliver one heavy-tier, iPhone-first improvement to Systema’s connected travel workflow, from considering a fare through planning, booking, departures, expenses and preserving memories. Make routine work effortless and reported facts trustworthy. Validate the reported reliability issues, prioritising single-device use and material data loss. Preserve existing personal records, offline use, backup compatibility and privacy. Give Claude implementation and UX autonomy within these outcomes. Prove the attachment lifecycle early, use a simple explicit upgrade where needed, and verify everyday UX in the browser. Claude may organise the work into internal stages within this single lane.",
  "builder": "claude",
  "summary": "Make trip planning, tickets and travel records easier to use and recover",
  "rationale": "Anchor the change in preparing a booking: the selected fare, actual itinerary, original document, payment and later recovery must describe the same trip. Reuse existing detailed editors, gallery, ledger, compatibility fixtures and backup mechanism. Claude chooses the interaction and representation, and may simplify proposed approaches against evidence while retaining the outcomes.",
  "kind": "existing-flow",
  "flowId": "prepare-bookings-and-departures",
  "currentBehaviour": "At 2910caea, NewTrip saves on preset choice and immediately opens the full editor. Promotion already writes the London landing into homeward. FinderImport sends file and textarea to the same comma parser: a real 87-row November output parsed in memory, the equivalent tab clipboard sample failed. Finder’s daytime_hours clips each stay to 08:00–20:00 local, while Opportunity labels it daylight. options.ts sums a lone fare with zero and does not offer fare sort. JournalView renders both image placements without the PhotoGallery open action; ExpenseCapture lists newly picked image counts. Trips have per-leg exits but needs.ts creates only two main ticket needs. readiness.ts subtracts only contingency from a timed coach. Light inactive tab text computes to 2.86:1 on paper. The upload path checks available hashes but downloadPhotos and restorePhotos accept the returned blob. ZIP CRC verifies the container; import does not compare bytes to the original recorded digest. applyMerge only removes photo rows and the outgoing snapshot is rebuilt from locally held blobs. Settings restricts metadata-only fetch to newly added trips. The first-push predicate counts trips and settings even though opportunity writes already schedule sync. A second stale-parent refusal can record success. Settings.run claims nothing changed on errors after committed batches. useOtherVersion patches without checking the kept values. CSV quoting only protects CSV structure.",
  "desiredBehaviour": "Start with a destination or known leg and reopen the draft later with no invented date, currency certainty or booking. Keep existing presets useful. Offer a low-effort optional flight-link path for either direction and separate tickets: preserve a safe source link, prefill only reliably readable facts for confirmation, support manual completion offline. A saved link alone must give a useful starting point; never require its resolution. Prioritise an at-a-glance fare per person, times and date changes, labelled estimates, details on demand. Prefer original Finder figures when comparable; distinguish recorded history, quoted fare, inferred allowance and unknown. Show which changes explain a rank reversal. Audit one-trip/global historical matching, sample count, recency, denominators, city ambiguity, and changed assumptions after edits. Do not present a taxi, bag store or hotel as required merely because an allowance was used.\n\nCollect screenshots and PDFs directly from Photos/Files into a trip before knowing what they belong to. Open originals offline from the trip, booking and reopened expense. Reuse existing stored bytes across links, preserve a shared original on unlink or deletion of one owner, deliberately handle whole-trip deletion. Keep private receipts/tickets out of journal, covers, export packs and sharing by default. Preserve original filename/type where available, HEIC fallback, journal placement, captions, zoom and return position. Expense capture and Book it should reuse entered supplier/operator or purchase descriptions and recent local choices where useful for repeat entry or an existing insight. Notes remain optional personal context. Check amount-first food capture, reference-only and linked payment editing; no duplicate spend or mandatory taxonomy.\n\nClaude chooses internal stages and test placement within this lane. Before building out the screens, follow one synthetic PDF and screenshot from capture to offline reopen, shared booking/expense links, unlink and deletion of one linked record, deliberate original and trip deletion, ZIP restore and NAS recovery. Compare known bytes and surviving links. Check that default journals, covers and share/export packs exclude private documents. Exercise the previous released reader and writer (including an unrelated edit and push) against the chosen format, then reopen with the new app. Use the frozen fixtures where faithful and the actual prior build or receiver where the fixtures omit write-back. If a safe round trip is impractical, prove the risky operation is refused before loss, retained bytes and edits survive, and updating and retrying succeeds. Keep the rest of the trip usable where safe. Record the chosen boundary and its evidence for the ordinary independent review. Internal stages need no extra formal approval.\n\nRequired browser evidence for completion: extend the nearest existing Playwright journeys with synthetic setup and actions through visible controls. (1) Start a trip with only a destination, leave, reopen and add a second leg without re-entering the first or creating a second trip. (2) Paste or pick Finder results, recover from a bad table/config without stale assumptions, and choose rows without duplicate import. Compare a manual and imported option whose fare and estimated-total rankings reverse: assert the visible winner, amounts, per-person labels and basis in each mode, including an incomplete quote. Check the Home summary and promotion retain known facts. (3) Collect an unassigned document from trip entry, associate it later without re-uploading, and reopen the original from a booking and a saved expense after a cold offline reopen of a cached app. Cover both screenshots and PDFs across this journey. (4) Save an operator or purchase description, reuse it on a second expense without typing it again, edit the suggestion and reopen both rows. The first description and each actual payment must survive independently. (5) Open both the inline and remaining journal photographs, verify the enlarged view shows the selected image, and dismiss back to the same journal position. Use the existing Moment/journal fixture. Use browser evidence for these actions; reserve physical Files, zoom and PWA behaviour for the short owner walkthrough.\n\nIn connected journeys, exercise middle booking and expense save/edit, return or through coverage, unlink/cancel, check-in, the Home and Plan timing displays, timed phases and calendar export. Test the original and changed layouts on narrow iPhone and desktop for long labels, 200% text/zoom, light/dark AA contrast, focus/return, Escape, keyboard, reachable actions, empty/loading/error/retry states. Capture representative changes. Use one fixture across nearby checks where helpful; reuse the early attachment proof wherever it already exercises the shipped entry point.\n\nBefore review, use fixed synthetic records and independent expected bytes, times and ledger rows on the existing backup, data-safety, sync and receiver routes. Compare original bytes and recorded size/digest at full-backup creation, ZIP/legacy JSON import, NAS upload/download/check/restore; discriminate CRC-valid wrong content, same-size corruption, empty/missing files and old records without hashes. Cover bounded memory, unsupported previews and unavailable digest. Follow a manifest with a missing original through an unrelated push, offline or interrupted restore to an existing trip, restart, retry and explicit deletion. Verify durable outstanding references and idempotent completion without reverting newer edits. Exercise distinct-device attachment move/unlink/tombstone in both orders, stale conflict resolution after a newer edit or deletion, and repeat resolution. Compare actual snapshot, links and Settings status for research-only first sync, idle, partial progress, repeated stale-parent refusal and an uncertain reply. Use isolated real PHP for default/wrong/configured tokens, protected static storage and supported historical receivers. Record what was actually verified about storage access. Avoid duplicate suites or a full archive rehash on each idle sync.\n\nThe configured journeys check runs Playwright. For independent review, cite each relevant executed browser test title and project on the reviewed patch and identify skipped environment-specific cases. Run the isolated PHP CI route and production PWA/update path where configured separately. Named automated acceptance entries below are genuine domain checks in the Vitest JSON report. The owner attests the physical-device walkthrough. Keep one brief, one formal review path and the existing release process. Update the walkthrough with final screen labels, expected values and a reproducible disposable fixture setup that needs no developer console on the phone. Reconcile affected Atlas truths through the established owner workflow.",
  "mustNotChange": [
    "Preserve all existing trip, city, Stop, Moment, visit, expense, document/photo IDs, bytes, dates, links, journal markup, manual GBP and unknowns. Validate untrusted input before writes, keep related changes atomic, preserve drafts on failure. Keep memory bounded for large archives.",
    "Preserve existing NAS copies and the new app’s ability to read and restore supported historical backups, including add-only restore and explicit fill-blanks. For new documents, support safe mixed-version use where straightforward. Otherwise require an explicit upgrade before the affected operation can put data at risk. Existing offline work and unsent edits must remain recoverable.",
    "Use isolated synthetic browser contexts and temporary receiver storage. Never copy personal records, credentials or private tickets into tests, logs, project history or the issue. Owner retains seal, acceptance, release and live verification."
  ],
  "assumptions": [
    "One iPhone does most recording; Mac-to-iPhone handoff is occasional. Small targeted lost-update and recovery fixes justify their cost, a general distributed rewrite does not.",
    "The reported clipboard gesture was not captured. Use the producer’s ordinary results export and the actual Jupyter copy representation when available. Do not require a delimiter toggle. The sample Google booking page supplied no verifiable current offer."
  ],
  "possibleConflicts": [
    "Old photo validators accept only stop/receipt/cover and old writers rebuild manifests. A warning shown only by the new app cannot constrain a previously installed writer. Test the actual old write path or rejection boundary before choosing the format.",
    "NAS receiver currently authenticates nonempty matching tokens including the shipped placeholder. Protected endpoints must fail closed for unset/default/wrong tokens; configured tokens must still permit intended legacy and current traffic. Public diagnostics must reveal no private content or perform unnecessary writes. Stored snapshots/photos under the web root rely on server configuration. Exercise real PHP in the isolated fixture for default/configured states and safe storage; document existing installations, a reversible private location or explicit static denial and how to verify it. Never infer live protection from a directory index, PHP app test or a 200 health check."
  ],
  "scope": {
    "allow": [
      "src/app.css",
      "nas/systema-backup.php",
      "tests/pwa/update.spec.ts",
      "README.md",
      "docs/nas-backup-setup.md",
      "docs/iphone-mac-acceptance.md",
      "src/routes/Home.svelte",
      "src/routes/Opportunity.svelte",
      "src/routes/NewTrip.svelte",
      "src/routes/TripEdit.svelte",
      "src/routes/Trip.svelte",
      "src/routes/Settings.svelte",
      "src/routes/Insights.svelte",
      "src/components/BeforeYouGo.svelte",
      "src/components/BookNeed.svelte",
      "src/components/NextDeparture.svelte",
      "src/components/DepartureEditor.svelte",
      "src/components/ExpenseCapture.svelte",
      "src/components/JournalView.svelte",
      "src/components/PhotoGallery.svelte",
      "src/components/PhotoPicker.svelte",
      "src/components/FinderImport.svelte",
      "src/components/OptionEditor.svelte",
      "src/components/PersonalPrep.svelte",
      "src/components/ConflictList.svelte",
      "src/components/MomentCapture.svelte",
      "src/components/AttachmentViewer.svelte",
      "src/components/TripDocuments.svelte",
      "src/components/TripCover.svelte",
      "src/components/CoverPicker.svelte",
      "src/components/tabs/ExpensesTab.svelte",
      "src/components/tabs/ExportTab.svelte",
      "src/components/tabs/PlanTab.svelte",
      "src/components/tabs/StopsTab.svelte",
      "src/lib/db.ts",
      "src/lib/sync.ts",
      "src/lib/nas.svelte.ts",
      "src/lib/nas-diagnostics.ts",
      "src/lib/conflicts.ts",
      "src/lib/photos.ts",
      "src/lib/photo-format.ts",
      "src/lib/attachments.ts",
      "src/lib/backup-validation.ts",
      "src/lib/export.ts",
      "src/lib/zip.ts",
      "src/lib/csv.ts",
      "src/lib/sheet.ts",
      "src/lib/insights.ts",
      "src/lib/expenses.ts",
      "src/lib/expense-defaults.ts",
      "src/lib/vocab.ts",
      "src/lib/quotes.ts",
      "src/lib/money.ts",
      "src/lib/trips.ts",
      "src/lib/trip-shape.ts",
      "src/lib/opportunities.ts",
      "src/lib/options.ts",
      "src/lib/presets.ts",
      "src/lib/needs.ts",
      "src/lib/readiness.ts",
      "src/lib/prep.ts",
      "src/lib/tz.ts",
      "src/lib/format.ts",
      "src/lib/journal.ts",
      "src/lib/moments.ts",
      "src/lib/stops.ts",
      "src/lib/cover.ts",
      "src/lib/settings.ts",
      "src/lib/download.ts",
      "tests/unit/options.test.ts",
      "tests/unit/readiness.test.ts",
      "tests/unit/needs.test.ts",
      "tests/unit/compat.test.ts",
      "tests/unit/expenses.test.ts",
      "tests/unit/csv.test.ts",
      "tests/unit/export.test.ts",
      "tests/unit/photos.test.ts",
      "tests/unit/zip.test.ts",
      "tests/unit/backup-validation.test.ts",
      "tests/unit/sync.test.ts",
      "tests/unit/insights.test.ts",
      "tests/unit/trip-shape.test.ts",
      "tests/unit/prep.test.ts",
      "tests/unit/journal.test.ts",
      "tests/unit/attachments.test.ts",
      "tests/e2e/opportunities.spec.ts",
      "tests/e2e/mobile.spec.ts",
      "tests/e2e/booking-workflow.spec.ts",
      "tests/e2e/production-readiness.spec.ts",
      "tests/e2e/sync.spec.ts",
      "tests/e2e/data-safety.spec.ts",
      "tests/e2e/expenses.spec.ts",
      "tests/e2e/backup.spec.ts",
      "tests/e2e/roundtrip.spec.ts",
      "tests/e2e/nas-health.spec.ts",
      "tests/e2e/php-receiver.spec.ts",
      "tests/e2e/migration.spec.ts",
      "tests/e2e/moments.spec.ts",
      "tests/e2e/travel-reliability.spec.ts",
      "tests/e2e/nas-fake.ts",
      "tests/e2e/fixtures.ts",
      "tests/fixtures/reliability/finder-results.csv",
      "tests/fixtures/reliability/sample-ticket.pdf",
      "src/App.svelte",
      "src/components/AppShell.svelte",
      "src/components/TopBar.svelte",
      "src/components/Icon.svelte",
      "src/components/UpdateToast.svelte",
      "src/lib/router.svelte.ts",
      "src/lib/viewport.ts",
      "src/lib/ui-memory.ts",
      "tests/e2e/plan-capture-revision.spec.ts"
    ],
    "forbid": [
      "tests/unit/fixtures/old-*.ts",
      "tests/e2e/systema-backup-v1*.php"
    ]
  },
  "exclusions": [
    "Live fare scraping, automatically selecting or purchasing the cheapest listing, private Google protocol as a required dependency, flight tracking, route or astronomical daylight services.",
    "Apple Notes migration, OCR, Share Extension, accounts, runtime AI, a global file manager, compulsory tags, supplier database, whole-library deduplication and a general sync-engine rewrite. Revisit only with a demonstrated need.",
    "No cosmetic redesign, provider repo changes, production NAS experiments or release of unrelated prior work."
  ],
  "acceptance": [
    {
      "description": "Parse a sanitised Finder results fixture and its clipboard equivalent to the same expected fields. Cover quoted separators, embedded newlines, escaped quotes, CRLF/BOM and invalid or ambiguous headers, price maps and money. Include an index column if observed.",
      "test": "reads equivalent Finder file and clipboard rows without shifting columns"
    },
    {
      "description": "A complete £15.50 + £18.50 fare remains £34 per person with unknown accommodation. Distinguish a missing leg from £0. Hand-calculated pairs change order between fare and total. Preserve blockers, ties, stale and past quotes, party basis and source rounding. Check like-for-like transfer and hotel samples, excluding pending FX and skeletons.",
      "test": "ranks complete quoted fares independently of accommodation and transfers"
    },
    {
      "description": "For direct, open-jaw, independently ticketed and through-connected legs, derive the expected needs and booked/paid states from fixed records. Keep identity across edits/reordering, legacy inbound/outbound matches, reserved and pay-on-day coverage.",
      "test": "derives separate middle ticket needs and recognises through coverage"
    },
    {
      "description": "A 03:02 service, 34-minute approach and 15-minute cushion yield 02:13, or 02:28 when the cushion is exhausted. Check ordinary untimed journeys, unknown versus zero, previous-day and timezone rollover, impossible connections and separate landing/home times using known instants.",
      "test": "counts travel to the coach separately from the boarding cushion"
    },
    {
      "description": "Use two fixed edits and their common base, including equal timestamps and both device orders. Merge independent notes while retaining a coherent amount, currency, conversion, manual/pending state and rate provenance, or raise a recoverable conflict. Inspect other genuinely coupled record fields on the same basis.",
      "test": "keeps coupled financial values from a coherent edit during merge"
    },
    {
      "description": "Both trip and all-ledger CSV paths retain column order, amounts, real negative numeric values, subtotals, commas/quotes/newlines and FX exclusions; formula-like user text including leading control/whitespace is emitted in a spreadsheet-safe literal form. Keep stored descriptions untouched. Exercise safe harmless test strings.",
      "test": "exports editable expense text as literal cells while preserving numeric values"
    },
    {
      "description": "Physical iPhone acceptance, about 8–10 minutes. Supply a disposable preview origin with sync off, one synthetic two-city trip, independent middle flight, timed coach, known next-day London landing, an inline and a leftover journal image, two contrasting fare options, and a small downloadable sample PDF. Give final screen labels and expected values in docs/iphone-mac-acceptance.md. (1) From Home compare fares and totals then start a separate minimal draft, leave and reopen. (2) On the prepared trip see all three tickets, 02:13 leave-home and landing day/time. Save the PDF once to the trip from Files, associate it with the middle booking and its expense, add a screenshot from Photos, record one purchase and reopen. (3) After preparing offline use, enable flight mode, reopen both attachments and enlarge both journal images; dismiss back to the same place. Restore connectivity. Stop on unexpected loss/duplication. Keep NAS, migration and hostile inputs in automated checks.",
      "test": "manual:OWNER"
    }
  ],
  "risk": {
    "touchesAuth": true,
    "touchesPayments": true,
    "touchesSavedData": true,
    "copyOnly": false,
    "rationale": "Receiver access, recorded money, attachments, multi-record updates and restore/merge cross trust and persistence boundaries. Heavy tier applies; there is no payment processing."
  },
  "delta": {
    "step": 1,
    "today": "Plan derives outward and home ticket needs, per-city transfers and departure prompts. An independently booked middle service can have a departure but no corresponding ticket need.",
    "instead": "Show the arrangements each known journey actually requires, when to leave and land, and the saved original ticket when needed. Let the traveller add details over time, from either booking or expense entry.",
    "keep": [
      "Derived needs, stable links, separate booked and paid states, one spend per actual purchase."
    ],
    "assumptions": [],
    "showMe": "Open a London → Verona → Tirana → London example. Reopen the middle ticket offline, find the final London landing and distinguish a separately purchased leg from a connection covered by another ticket."
  },
  "desiredRules": [
    "r-local-first-records",
    "r-honest-money-and-time",
    "r-preserve-personal-history",
    "r-restore-preserves-existing-work",
    "r-external-ai-by-handoff"
  ],
  "docsDelta": [
    "README.md",
    "docs/nas-backup-setup.md",
    "docs/iphone-mac-acceptance.md"
  ]
}
```
````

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



## Files in this diff

- README.md
- docs/iphone-mac-acceptance.md
- docs/nas-backup-setup.md
- nas/systema-backup.php
- src/app.css
- src/components/AttachmentViewer.svelte
- src/components/BeforeYouGo.svelte
- src/components/BookNeed.svelte
- src/components/ConflictList.svelte
- src/components/DepartureEditor.svelte
- src/components/ExpenseCapture.svelte
- src/components/FinderImport.svelte
- src/components/JournalView.svelte
- src/components/NextDeparture.svelte
- src/components/OptionEditor.svelte
- src/components/PhotoGallery.svelte
- src/components/TripCover.svelte
- src/components/TripDocuments.svelte
- src/components/tabs/ExpensesTab.svelte
- src/components/tabs/PlanTab.svelte
- src/lib/attachments.ts
- src/lib/backup-validation.ts
- src/lib/conflicts.ts
- src/lib/csv.ts
- src/lib/db.ts
- src/lib/expense-defaults.ts
- src/lib/expenses.ts
- src/lib/export.ts
- src/lib/insights.ts
- src/lib/nas-diagnostics.ts
- src/lib/nas.svelte.ts
- src/lib/needs.ts
- src/lib/opportunities.ts
- src/lib/options.ts
- src/lib/photo-format.ts
- src/lib/photos.ts
- src/lib/readiness.ts
- src/lib/sync.ts
- src/lib/trip-shape.ts
- src/lib/trips.ts
- src/lib/tz.ts
- src/lib/ui-memory.ts
- src/lib/zip.ts
- src/routes/Home.svelte
- src/routes/NewTrip.svelte
- src/routes/Opportunity.svelte
- src/routes/Settings.svelte
- src/routes/TripEdit.svelte
- tests/e2e/backup.spec.ts
- tests/e2e/booking-workflow.spec.ts
- tests/e2e/expenses.spec.ts
- tests/e2e/fixtures.ts
- tests/e2e/mobile.spec.ts
- tests/e2e/moments.spec.ts
- tests/e2e/nas-fake.ts
- tests/e2e/opportunities.spec.ts
- tests/e2e/php-receiver.spec.ts
- tests/e2e/production-readiness.spec.ts
- tests/e2e/roundtrip.spec.ts
- tests/e2e/sync.spec.ts
- tests/e2e/travel-reliability.spec.ts
- tests/fixtures/reliability/finder-results.csv
- tests/fixtures/reliability/sample-ticket.pdf
- tests/pwa/update.spec.ts
- tests/unit/attachments.test.ts
- tests/unit/backup-validation.test.ts
- tests/unit/compat.test.ts
- tests/unit/csv.test.ts
- tests/unit/export.test.ts
- tests/unit/insights.test.ts
- tests/unit/needs.test.ts
- tests/unit/options.test.ts
- tests/unit/photos.test.ts
- tests/unit/readiness.test.ts
- tests/unit/sync.test.ts
- tests/unit/trip-shape.test.ts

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
- **capture-moments-and-photos** — touched via src/components/PhotoGallery.svelte, src/lib/photos.ts, src/lib/tz.ts, src/lib/db.ts
- **compare-travel-costs** — touched via src/routes/Home.svelte, src/lib/insights.ts, src/lib/csv.ts, src/lib/db.ts
- **consider-destinations-and-choose-trip** — touched via src/routes/Home.svelte, src/routes/Opportunity.svelte, src/components/FinderImport.svelte, src/components/OptionEditor.svelte, src/lib/options.ts, src/lib/opportunities.ts, src/lib/insights.ts, src/lib/db.ts
- **create-and-edit-trip** — touched via src/routes/NewTrip.svelte, src/routes/TripEdit.svelte, src/components/DepartureEditor.svelte, src/lib/trips.ts, src/lib/trip-shape.ts, src/lib/tz.ts, src/lib/db.ts
- **export-trip-and-save-journal** — touched via src/components/tabs/PlanTab.svelte, src/components/JournalView.svelte, src/lib/export.ts, src/lib/csv.ts, src/lib/db.ts
- **follow-stops-and-record-visits** — touched via src/components/PhotoGallery.svelte, src/lib/photos.ts, src/lib/tz.ts, src/lib/db.ts
- **install-work-offline-and-update** — touched via src/routes/Settings.svelte, src/lib/db.ts
- **prepare-bookings-and-departures** — touched via src/components/tabs/PlanTab.svelte, src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/NextDeparture.svelte, src/lib/needs.ts, src/lib/readiness.ts, src/lib/db.ts
- **record-and-review-expenses** — touched via src/components/ExpenseCapture.svelte, src/components/tabs/ExpensesTab.svelte, src/lib/expenses.ts, src/lib/expense-defaults.ts, src/lib/photos.ts, src/lib/db.ts
- **research-and-revise-trip-plan** — touched via src/components/tabs/PlanTab.svelte, src/lib/db.ts
- **sync-devices-and-resolve-conflicts** — touched via src/routes/Settings.svelte, src/components/ConflictList.svelte, src/lib/nas.svelte.ts, src/lib/sync.ts, src/lib/conflicts.ts, src/lib/backup-validation.ts, src/lib/export.ts, src/lib/db.ts, nas/systema-backup.php

**Possibly affected (shares a mechanic with a detected flow):**

_none_

**What the agent reported:**

## prepare-bookings-and-departures — truth-proposed

Delivers the approved Delta: a ticket for every journey between places, coverage by another ticket, approach and cushion apart, landing and home times, and saved originals from each booking. Update proposed in the lane.

## create-and-edit-trip — truth-proposed

New trip starts from a destination or a flight link alone and is reopened as the same trip; nothing is invented. Update proposed in the lane.

## consider-destinations-and-choose-trip — truth-proposed

Finder results read alike from file, notebook copy or spreadsheet; options may be a link alone; fare first, estimate labelled apart, reversals explained. Update proposed in the lane.

## record-and-review-expenses — truth-proposed

Receipts become trip documents linked to the expense and kept when it is deleted; descriptions used before are offered; Pays for links a booking. Update proposed in the lane.

## back-up-and-restore-device — truth-proposed

Originals verified against recorded size and digest at backup and restore; documents and links carried; part-way restores reported; unfetched originals remembered. Update proposed in the lane.

## sync-devices-and-resolve-conflicts — truth-proposed

Verified downloads, outstanding originals kept through any push, coupled fields merged whole, honest stale and lost-reply outcomes, guarded conflict resolution, fail-closed receiver token. Update proposed in the lane.

## export-trip-and-save-journal — truth-proposed

Journal photographs open enlarged and return to the same place; CSV text a spreadsheet would run is written as literal text. Update proposed in the lane.

## compare-travel-costs — mechanics-updated

Shared insights code now leaves out payments still awaiting a rate and one-way rides from transfer and trip figures, and CSV text a spreadsheet would run is written as literal text; the steps and what they disclose are unchanged.

## capture-moments-and-photos — mechanics-updated

Shared photo storage now verifies originals and keeps trip documents (kind receipt) out of Moment and Stop galleries; capturing and reopening a Moment is unchanged.

## follow-stops-and-record-visits — mechanics-updated

PhotoGallery and photo storage were touched for the shared viewer and original checks; Stops, directions and visits behave as before.

## install-work-offline-and-update — mechanics-updated

db.ts gained optional fields only (no version bump); install, offline reopen and deferred update unchanged, cold offline reopen re-proved in tests/pwa/update.spec.ts.

## research-and-revise-trip-plan — mechanics-updated

PlanTab now hosts Tickets and documents; prompts, pasted plans and Stop reconciliation are unchanged.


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

If your verdict is `DO NOT SEAL`, your session is repository-read-only and cannot write the findings file itself — the owner does, from what you print. These are THREE separate copy actions, never one shell script: the JSON is DATA and must never be pasted at a normal shell prompt. Do not reconstruct or alter the path, the contract id or either command below — both commands come verbatim from Prismatica; you supply only the structured findings JSON, and it must parse as strict JSON before you present it here. End your reply with exactly these three steps, in this order, each its own fenced code block:

**1. Run this exact command** — one fenced `bash` code block containing only this command, on one logical line:

```bash
cat > '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261125-make-trip-planning-tickets-and-travel-re-5f26/findings.json'
```

**2. Paste this data, then press Ctrl-D** — one fenced `json` code block containing ONE valid, compact JSON array, with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Strict JSON only: no literal newline inside a quoted string — escape multi-line finding text — and keep the array on one logical line so no viewer's word-wrap can be mistaken for a real line break.

**3. Run this exact command** — one fenced `bash` code block containing only this command, on one logical line:

```bash
prismatica seal '20261125-make-trip-planning-tickets-and-travel-re-5f26' --request-changes --findings '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261125-make-trip-planning-tickets-and-travel-re-5f26/findings.json'
```

You remain `--sandbox read-only` throughout: no `--add-dir`, no workspace-write, no heredoc, no shell interpolation, and no other findings transport. The findings file is `/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261125-make-trip-planning-tickets-and-travel-re-5f26/findings.json`. Never put any of your findings inside either command: they are data the owner pastes, not shell text.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
