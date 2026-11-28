---
id: 20261125-make-trip-planning-tickets-and-travel-re-5f26
contractId: 20261125-make-trip-planning-tickets-and-travel-re-5f26
contractHash: 7f266225491cd8fb8c262263d003d65a24071f981d77b6951899dc58a9956a1d
createdAt: 2026-11-25T20:49:40.152Z
skills:
  - ui-work
  - build
  - simplify
---

# Build brief: Make trip planning, tickets and travel records easier to use and recover

> This brief is scoped and self-contained. A fresh session can resume from it
> alone. Prismatica will check your work deterministically — it never reads this
> chat, only Git and your tests.

- **Linked issue:** https://github.com/ethan-ghoreishi/systema/issues/29
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Work in the lane:** /Users/Ehsan/workspace/active/systema-lanes/20261125-make-trip-planning-tickets-and-travel-re-5f26

## The plan the owner approved

This is the complete approved proposal, verbatim. `assumptions` and
`possibleConflicts` are the Planner's advisory reading — treat them as leads to
verify against the code, never as established fact.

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

## The approved Delta this change must deliver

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


## Flows near this scope (understand before you change them)

Compact cards — read a Flow's canonical file when your change touches it.

- **Back up and restore a device** (`back-up-and-restore-device`) — Download a full backup and restore missing records without replacing existing work.
  touchpoints: `src/routes/Settings.svelte`, `src/lib/export.ts`, `src/lib/backup-validation.ts`, `src/lib/zip.ts`, `src/lib/photos.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/back-up-and-restore-device.md`
- **Capture a Moment** (`capture-moments-and-photos`) — Keep an encounter or event with optional time, place, Stop link and photographs.
  touchpoints: `src/components/MomentCapture.svelte`, `src/components/tabs/StopsTab.svelte`, `src/components/PhotoGallery.svelte`, `src/lib/moments.ts`, `src/lib/photos.ts`, `src/lib/exif.ts`, `src/lib/tz.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/capture-moments-and-photos.md`
- **Compare recorded travel costs** (`compare-travel-costs`) — Compare saved city costs and travel patterns with the evidence limits visible.
  touchpoints: `src/routes/Insights.svelte`, `src/routes/Home.svelte`, `src/lib/insights.ts`, `src/lib/csv.ts`, `src/lib/download.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/compare-travel-costs.md`
- **Compare options and choose a trip** (`consider-destinations-and-choose-trip`) — Turn destination research and travel options into a trip while retaining alternatives.
  touchpoints: `src/routes/Home.svelte`, `src/routes/Opportunity.svelte`, `src/components/FinderImport.svelte`, `src/components/OptionEditor.svelte`, `src/lib/options.ts`, `src/lib/opportunities.ts`, `src/lib/insights.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/consider-destinations-and-choose-trip.md`
- **Create and edit a trip** (`create-and-edit-trip`) — Keep a trip, its city legs, dates and departure details on the device.
  touchpoints: `src/routes/NewTrip.svelte`, `src/routes/TripEdit.svelte`, `src/routes/Trip.svelte`, `src/components/DepartureEditor.svelte`, `src/lib/trips.ts`, `src/lib/presets.ts`, `src/lib/trip-shape.ts`, `src/lib/tz.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/create-and-edit-trip.md`
- **Export a trip and save its journal** (`export-trip-and-save-journal`) — Take records out of Systema and keep a finished journal with the trip.
  touchpoints: `src/components/tabs/ExportTab.svelte`, `src/components/tabs/PlanTab.svelte`, `src/components/JournalView.svelte`, `src/lib/export.ts`, `src/lib/csv.ts`, `src/lib/journal.ts`, `src/lib/markdown.ts`, `src/lib/download.ts`, `src/lib/copy.svelte.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/export-trip-and-save-journal.md`
- **Follow Stops and record visits** (`follow-stops-and-record-visits`) — Use the planned route while keeping a separate record of actual visits.
  touchpoints: `src/components/tabs/StopsTab.svelte`, `src/components/StopsMap.svelte`, `src/components/PhotoGallery.svelte`, `src/components/PhotoPicker.svelte`, `src/lib/stops.ts`, `src/lib/maps.ts`, `src/lib/photos.ts`, `src/lib/moments.ts`, `src/lib/tz.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/follow-stops-and-record-visits.md`
- **Install, work offline and update** (`install-work-offline-and-update`) — Use the cached app and receive updates without reloading during expense entry.
  touchpoints: `src/App.svelte`, `src/components/UpdateToast.svelte`, `src/routes/Settings.svelte`, `src/lib/router.svelte.ts`, `src/lib/db.ts`, `vite.config.ts` · canonical: `.prismatica/flows/install-work-offline-and-update.md`
- **Prepare bookings and departures** (`prepare-bookings-and-departures`) — See what remains to arrange, keep reservation and payment facts, and prepare to leave.
  touchpoints: `src/components/tabs/PlanTab.svelte`, `src/components/BeforeYouGo.svelte`, `src/components/BookNeed.svelte`, `src/components/PersonalPrep.svelte`, `src/components/NextDeparture.svelte`, `src/lib/needs.ts`, `src/lib/prep.ts`, `src/lib/readiness.ts`, `src/lib/quotes.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/prepare-bookings-and-departures.md`
- **Record and review expenses** (`record-and-review-expenses`) — Keep actual spending, receipts and a truthful trip total.
  touchpoints: `src/components/ExpenseCapture.svelte`, `src/components/tabs/ExpensesTab.svelte`, `src/components/Keypad.svelte`, `src/lib/expenses.ts`, `src/lib/expense-defaults.ts`, `src/lib/money.ts`, `src/lib/fx.ts`, `src/lib/photos.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/record-and-review-expenses.md`
- **Research and revise a plan** (`research-and-revise-trip-plan`) — Bring external research into a trip and reconcile Stops while retaining personal history.
  touchpoints: `src/routes/PromptBuilder.svelte`, `src/components/tabs/PlanTab.svelte`, `src/components/PastePlanDialog.svelte`, `src/components/PlanRevision.svelte`, `src/lib/prompt.ts`, `src/lib/plan-revision.ts`, `src/lib/stops.ts`, `src/lib/headings.ts`, `src/lib/copy.svelte.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/research-and-revise-trip-plan.md`
- **Sync devices and review conflicts** (`sync-devices-and-resolve-conflicts`) — Share changes through the configured NAS and retain conflicting edits for review.
  touchpoints: `src/routes/Settings.svelte`, `src/components/ConflictList.svelte`, `src/lib/nas.svelte.ts`, `src/lib/sync.ts`, `src/lib/conflicts.ts`, `src/lib/backup-validation.ts`, `src/lib/settings.ts`, `src/lib/export.ts`, `src/lib/db.ts`, `nas/systema-backup.php` · canonical: `.prismatica/flows/sync-devices-and-resolve-conflicts.md`

## App rules

- **r-external-ai-by-handoff** — Research and journaling use copied prompts and pasted answers; Systema must not call an AI API or require a paid backend.
- **r-honest-money-and-time** — Keep estimates separate from actual payments, expose unpriced expenses and preserve explicit uncertainty in recorded event times.
- **r-local-first-records** — Keep travel records on the device and support core capture and reading offline; NAS sync is optional.
- **r-preserve-personal-history** — Plan revisions must retain personal edits, visit history, photographs and linked Moments rather than deleting them when the route changes.
- **r-restore-preserves-existing-work** — Validate backups before writes and add missing records without replacing existing records; filling blank fields requires a separate explicit choice.


## The goal

Make trip planning, tickets and travel records easier to use and recover

## Stay in scope — you may ONLY change

- src/app.css
- nas/systema-backup.php
- tests/pwa/update.spec.ts
- README.md
- docs/nas-backup-setup.md
- docs/iphone-mac-acceptance.md
- src/routes/Home.svelte
- src/routes/Opportunity.svelte
- src/routes/NewTrip.svelte
- src/routes/TripEdit.svelte
- src/routes/Trip.svelte
- src/routes/Settings.svelte
- src/routes/Insights.svelte
- src/components/BeforeYouGo.svelte
- src/components/BookNeed.svelte
- src/components/NextDeparture.svelte
- src/components/DepartureEditor.svelte
- src/components/ExpenseCapture.svelte
- src/components/JournalView.svelte
- src/components/PhotoGallery.svelte
- src/components/PhotoPicker.svelte
- src/components/FinderImport.svelte
- src/components/OptionEditor.svelte
- src/components/PersonalPrep.svelte
- src/components/ConflictList.svelte
- src/components/MomentCapture.svelte
- src/components/AttachmentViewer.svelte
- src/components/TripDocuments.svelte
- src/components/TripCover.svelte
- src/components/CoverPicker.svelte
- src/components/tabs/ExpensesTab.svelte
- src/components/tabs/ExportTab.svelte
- src/components/tabs/PlanTab.svelte
- src/components/tabs/StopsTab.svelte
- src/lib/db.ts
- src/lib/sync.ts
- src/lib/nas.svelte.ts
- src/lib/nas-diagnostics.ts
- src/lib/conflicts.ts
- src/lib/photos.ts
- src/lib/photo-format.ts
- src/lib/attachments.ts
- src/lib/backup-validation.ts
- src/lib/export.ts
- src/lib/zip.ts
- src/lib/csv.ts
- src/lib/sheet.ts
- src/lib/insights.ts
- src/lib/expenses.ts
- src/lib/expense-defaults.ts
- src/lib/vocab.ts
- src/lib/quotes.ts
- src/lib/money.ts
- src/lib/trips.ts
- src/lib/trip-shape.ts
- src/lib/opportunities.ts
- src/lib/options.ts
- src/lib/presets.ts
- src/lib/needs.ts
- src/lib/readiness.ts
- src/lib/prep.ts
- src/lib/tz.ts
- src/lib/format.ts
- src/lib/journal.ts
- src/lib/moments.ts
- src/lib/stops.ts
- src/lib/cover.ts
- src/lib/settings.ts
- src/lib/download.ts
- tests/unit/options.test.ts
- tests/unit/readiness.test.ts
- tests/unit/needs.test.ts
- tests/unit/compat.test.ts
- tests/unit/expenses.test.ts
- tests/unit/csv.test.ts
- tests/unit/export.test.ts
- tests/unit/photos.test.ts
- tests/unit/zip.test.ts
- tests/unit/backup-validation.test.ts
- tests/unit/sync.test.ts
- tests/unit/insights.test.ts
- tests/unit/trip-shape.test.ts
- tests/unit/prep.test.ts
- tests/unit/journal.test.ts
- tests/unit/attachments.test.ts
- tests/e2e/opportunities.spec.ts
- tests/e2e/mobile.spec.ts
- tests/e2e/booking-workflow.spec.ts
- tests/e2e/production-readiness.spec.ts
- tests/e2e/sync.spec.ts
- tests/e2e/data-safety.spec.ts
- tests/e2e/expenses.spec.ts
- tests/e2e/backup.spec.ts
- tests/e2e/roundtrip.spec.ts
- tests/e2e/nas-health.spec.ts
- tests/e2e/php-receiver.spec.ts
- tests/e2e/migration.spec.ts
- tests/e2e/moments.spec.ts
- tests/e2e/travel-reliability.spec.ts
- tests/e2e/nas-fake.ts
- tests/e2e/fixtures.ts
- tests/fixtures/reliability/finder-results.csv
- tests/fixtures/reliability/sample-ticket.pdf
- src/App.svelte
- src/components/AppShell.svelte
- src/components/TopBar.svelte
- src/components/Icon.svelte
- src/components/UpdateToast.svelte
- src/lib/router.svelte.ts
- src/lib/viewport.ts
- src/lib/ui-memory.ts
- tests/e2e/plan-capture-revision.spec.ts

Never touch:

- tests/unit/fixtures/old-*.ts
- tests/e2e/systema-backup-v1*.php
- Preserve all existing trip, city, Stop, Moment, visit, expense, document/photo IDs, bytes, dates, links, journal markup, manual GBP and unknowns. Validate untrusted input before writes, keep related changes atomic, preserve drafts on failure. Keep memory bounded for large archives.
- Preserve existing NAS copies and the new app’s ability to read and restore supported historical backups, including add-only restore and explicit fill-blanks. For new documents, support safe mixed-version use where straightforward. Otherwise require an explicit upgrade before the affected operation can put data at risk. Existing offline work and unsent edits must remain recoverable.
- Use isolated synthetic browser contexts and temporary receiver storage. Never copy personal records, credentials or private tickets into tests, logs, project history or the issue. Owner retains seal, acceptance, release and live verification.
- Live fare scraping, automatically selecting or purchasing the cheapest listing, private Google protocol as a required dependency, flight tracking, route or astronomical daylight services.
- Apple Notes migration, OCR, Share Extension, accounts, runtime AI, a global file manager, compulsory tags, supplier database, whole-library deduplication and a general sync-engine rewrite. Revisit only with a demonstrated need.
- No cosmetic redesign, provider repo changes, production NAS experiments or release of unrelated prior work.
- Desired rule (not yet truth): r-local-first-records
- Desired rule (not yet truth): r-honest-money-and-time
- Desired rule (not yet truth): r-preserve-personal-history
- Desired rule (not yet truth): r-restore-preserves-existing-work
- Desired rule (not yet truth): r-external-ai-by-handoff

## Definition of done

- **ac-1** — Parse a sanitised Finder results fixture and its clipboard equivalent to the same expected fields. Cover quoted separators, embedded newlines, escaped quotes, CRLF/BOM and invalid or ambiguous headers, price maps and money. Include an index column if observed. → proven by `reads equivalent Finder file and clipboard rows without shifting columns`
- **ac-2** — A complete £15.50 + £18.50 fare remains £34 per person with unknown accommodation. Distinguish a missing leg from £0. Hand-calculated pairs change order between fare and total. Preserve blockers, ties, stale and past quotes, party basis and source rounding. Check like-for-like transfer and hotel samples, excluding pending FX and skeletons. → proven by `ranks complete quoted fares independently of accommodation and transfers`
- **ac-3** — For direct, open-jaw, independently ticketed and through-connected legs, derive the expected needs and booked/paid states from fixed records. Keep identity across edits/reordering, legacy inbound/outbound matches, reserved and pay-on-day coverage. → proven by `derives separate middle ticket needs and recognises through coverage`
- **ac-4** — A 03:02 service, 34-minute approach and 15-minute cushion yield 02:13, or 02:28 when the cushion is exhausted. Check ordinary untimed journeys, unknown versus zero, previous-day and timezone rollover, impossible connections and separate landing/home times using known instants. → proven by `counts travel to the coach separately from the boarding cushion`
- **ac-5** — Use two fixed edits and their common base, including equal timestamps and both device orders. Merge independent notes while retaining a coherent amount, currency, conversion, manual/pending state and rate provenance, or raise a recoverable conflict. Inspect other genuinely coupled record fields on the same basis. → proven by `keeps coupled financial values from a coherent edit during merge`
- **ac-6** — Both trip and all-ledger CSV paths retain column order, amounts, real negative numeric values, subtotals, commas/quotes/newlines and FX exclusions; formula-like user text including leading control/whitespace is emitted in a spreadsheet-safe literal form. Keep stored descriptions untouched. Exercise safe harmless test strings. → proven by `exports editable expense text as literal cells while preserving numeric values`
- **ac-7** — Physical iPhone acceptance, about 8–10 minutes. Supply a disposable preview origin with sync off, one synthetic two-city trip, independent middle flight, timed coach, known next-day London landing, an inline and a leftover journal image, two contrasting fare options, and a small downloadable sample PDF. Give final screen labels and expected values in docs/iphone-mac-acceptance.md. (1) From Home compare fares and totals then start a separate minimal draft, leave and reopen. (2) On the prepared trip see all three tickets, 02:13 leave-home and landing day/time. Save the PDF once to the trip from Files, associate it with the middle booking and its expense, add a screenshot from Photos, record one purchase and reopen. (3) After preparing offline use, enable flight mode, reopen both attachments and enlarge both journal images; dismiss back to the same place. Restore connectivity. Stop on unexpected loss/duplication. Keep NAS, migration and hostile inputs in automated checks. → proven by `manual:OWNER`

## Docs to update as part of this change

- README.md
- docs/nas-backup-setup.md
- docs/iphone-mac-acceptance.md

## Recommended skills (quality only — never gates)

- **ui-work** — visual / front-end work — layout, styling, interaction — _(use your agent’s equivalent)_
- **build** — implementing the change against the contract — _(use your agent’s equivalent)_
- **simplify** — reducing risk by simplifying the change — _(use your agent’s equivalent)_

## Current progress

Not started — no checks have run yet. Default state is "not ready".

## Before the first review

Family proof plan, before the first review: for subtle work — a parser, a resolver, a provider or transaction boundary, a record another reader must still parse — name each invariant, every consumer of it, its equivalence classes and how they interact, and prove them against independently derived expected results on one reproducible, focused route (committed fixtures, fixed seeds). Point to that route and its limits rather than pasting it. Routine work needs none of this. Say in your commit message where it lives.

## Before you finish

Run `prismatica flow report --auto`. It records the flows your diff provably
touched, and then prints the exact command for every flow it will not decide
for you — a merely possible hit, or a flow nothing maps to files. Answer those
yourself: `--auto` never claims a test passed and never claims behaviour is
unchanged, because no file list can establish either.

File it BEFORE `check` and commit it WITH your work — a report sitting
uncommitted proves nothing, and `check` refuses an uncommitted proof input.

## How your work will be judged

Deterministic checks run on every push and at the merge gate: the diff must stay
inside the allowed files, every acceptance check must trace to a passing test,
docs must be updated, a sealed review must match your exact diff, and the owner must sign a decision over your diff. Nothing merges until they all pass. Default is "not ready".

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.

