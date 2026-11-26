---
id: 20261125-make-trip-planning-tickets-and-travel-re-5f26
title: Make trip planning, tickets and travel records easier to use and recover
issue: https://github.com/ethan-ghoreishi/systema/issues/29
intent: 20261125-make-trip-planning-tickets-and-travel-re-5f26
tier: heavy
stage: review
baseline:
  commit: 2910caea3f83859d420b61f11f22c734efa72386
  branch: main
branch: change/20261125-make-trip-planning-tickets-and-travel-re-5f26
worktree: /Users/Ehsan/workspace/active/systema-lanes/20261125-make-trip-planning-tickets-and-travel-re-5f26
builder: claude
planHash: 2e4925dc63f81fbd8f2767cb6f2ffd1b3ac7292ed110d677ec72abffa1df1afa
allowedPaths:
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
forbiddenPaths:
  - tests/unit/fixtures/old-*.ts
  - tests/e2e/systema-backup-v1*.php
nonGoals:
  - Preserve all existing trip, city, Stop, Moment, visit, expense,
    document/photo IDs, bytes, dates, links, journal markup, manual GBP and
    unknowns. Validate untrusted input before writes, keep related changes
    atomic, preserve drafts on failure. Keep memory bounded for large archives.
  - Preserve existing NAS copies and the new app’s ability to read and restore
    supported historical backups, including add-only restore and explicit
    fill-blanks. For new documents, support safe mixed-version use where
    straightforward. Otherwise require an explicit upgrade before the affected
    operation can put data at risk. Existing offline work and unsent edits must
    remain recoverable.
  - Use isolated synthetic browser contexts and temporary receiver storage.
    Never copy personal records, credentials or private tickets into tests,
    logs, project history or the issue. Owner retains seal, acceptance, release
    and live verification.
  - Live fare scraping, automatically selecting or purchasing the cheapest
    listing, private Google protocol as a required dependency, flight tracking,
    route or astronomical daylight services.
  - Apple Notes migration, OCR, Share Extension, accounts, runtime AI, a global
    file manager, compulsory tags, supplier database, whole-library
    deduplication and a general sync-engine rewrite. Revisit only with a
    demonstrated need.
  - No cosmetic redesign, provider repo changes, production NAS experiments or
    release of unrelated prior work.
  - "Desired rule (not yet truth): r-local-first-records"
  - "Desired rule (not yet truth): r-honest-money-and-time"
  - "Desired rule (not yet truth): r-preserve-personal-history"
  - "Desired rule (not yet truth): r-restore-preserves-existing-work"
  - "Desired rule (not yet truth): r-external-ai-by-handoff"
acceptanceChecks:
  - id: ac-1
    description: Parse a sanitised Finder results fixture and its clipboard
      equivalent to the same expected fields. Cover quoted separators, embedded
      newlines, escaped quotes, CRLF/BOM and invalid or ambiguous headers, price
      maps and money. Include an index column if observed.
    test: reads equivalent Finder file and clipboard rows without shifting columns
  - id: ac-2
    description: A complete £15.50 + £18.50 fare remains £34 per person with unknown
      accommodation. Distinguish a missing leg from £0. Hand-calculated pairs
      change order between fare and total. Preserve blockers, ties, stale and
      past quotes, party basis and source rounding. Check like-for-like transfer
      and hotel samples, excluding pending FX and skeletons.
    test: ranks complete quoted fares independently of accommodation and transfers
  - id: ac-3
    description: For direct, open-jaw, independently ticketed and through-connected
      legs, derive the expected needs and booked/paid states from fixed records.
      Keep identity across edits/reordering, legacy inbound/outbound matches,
      reserved and pay-on-day coverage.
    test: derives separate middle ticket needs and recognises through coverage
  - id: ac-4
    description: A 03:02 service, 34-minute approach and 15-minute cushion yield
      02:13, or 02:28 when the cushion is exhausted. Check ordinary untimed
      journeys, unknown versus zero, previous-day and timezone rollover,
      impossible connections and separate landing/home times using known
      instants.
    test: counts travel to the coach separately from the boarding cushion
  - id: ac-5
    description: Use two fixed edits and their common base, including equal
      timestamps and both device orders. Merge independent notes while retaining
      a coherent amount, currency, conversion, manual/pending state and rate
      provenance, or raise a recoverable conflict. Inspect other genuinely
      coupled record fields on the same basis.
    test: keeps coupled financial values from a coherent edit during merge
  - id: ac-6
    description: Both trip and all-ledger CSV paths retain column order, amounts,
      real negative numeric values, subtotals, commas/quotes/newlines and FX
      exclusions; formula-like user text including leading control/whitespace is
      emitted in a spreadsheet-safe literal form. Keep stored descriptions
      untouched. Exercise safe harmless test strings.
    test: exports editable expense text as literal cells while preserving numeric
      values
  - id: ac-7
    description: Physical iPhone acceptance, about 8–10 minutes. Supply a disposable
      preview origin with sync off, one synthetic two-city trip, independent
      middle flight, timed coach, known next-day London landing, an inline and a
      leftover journal image, two contrasting fare options, and a small
      downloadable sample PDF. Give final screen labels and expected values in
      docs/iphone-mac-acceptance.md. (1) From Home compare fares and totals then
      start a separate minimal draft, leave and reopen. (2) On the prepared trip
      see all three tickets, 02:13 leave-home and landing day/time. Save the PDF
      once to the trip from Files, associate it with the middle booking and its
      expense, add a screenshot from Photos, record one purchase and reopen. (3)
      After preparing offline use, enable flight mode, reopen both attachments
      and enlarge both journal images; dismiss back to the same place. Restore
      connectivity. Stop on unexpected loss/duplication. Keep NAS, migration and
      hostile inputs in automated checks.
    test: manual:OWNER
docsDelta:
  - README.md
  - docs/nas-backup-setup.md
  - docs/iphone-mac-acceptance.md
createdAt: 2026-11-25T20:49:34.826Z
amendments: []
---

# Make trip planning, tickets and travel records easier to use and recover

- **Issue:** https://github.com/ethan-ghoreishi/systema/issues/29
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Baseline:** 2910caea3f83859d420b61f11f22c734efa72386 on main _(never re-baselined)_
- **Intent:** 20261125-make-trip-planning-tickets-and-travel-re-5f26

## You may only change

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

## Never touch

- tests/unit/fixtures/old-*.ts
- tests/e2e/systema-backup-v1*.php

## Non-goals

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

## Acceptance checks (definition of done)

- [ ] **ac-1** — Parse a sanitised Finder results fixture and its clipboard equivalent to the same expected fields. Cover quoted separators, embedded newlines, escaped quotes, CRLF/BOM and invalid or ambiguous headers, price maps and money. Include an index column if observed. _(proof: reads equivalent Finder file and clipboard rows without shifting columns)_
- [ ] **ac-2** — A complete £15.50 + £18.50 fare remains £34 per person with unknown accommodation. Distinguish a missing leg from £0. Hand-calculated pairs change order between fare and total. Preserve blockers, ties, stale and past quotes, party basis and source rounding. Check like-for-like transfer and hotel samples, excluding pending FX and skeletons. _(proof: ranks complete quoted fares independently of accommodation and transfers)_
- [ ] **ac-3** — For direct, open-jaw, independently ticketed and through-connected legs, derive the expected needs and booked/paid states from fixed records. Keep identity across edits/reordering, legacy inbound/outbound matches, reserved and pay-on-day coverage. _(proof: derives separate middle ticket needs and recognises through coverage)_
- [ ] **ac-4** — A 03:02 service, 34-minute approach and 15-minute cushion yield 02:13, or 02:28 when the cushion is exhausted. Check ordinary untimed journeys, unknown versus zero, previous-day and timezone rollover, impossible connections and separate landing/home times using known instants. _(proof: counts travel to the coach separately from the boarding cushion)_
- [ ] **ac-5** — Use two fixed edits and their common base, including equal timestamps and both device orders. Merge independent notes while retaining a coherent amount, currency, conversion, manual/pending state and rate provenance, or raise a recoverable conflict. Inspect other genuinely coupled record fields on the same basis. _(proof: keeps coupled financial values from a coherent edit during merge)_
- [ ] **ac-6** — Both trip and all-ledger CSV paths retain column order, amounts, real negative numeric values, subtotals, commas/quotes/newlines and FX exclusions; formula-like user text including leading control/whitespace is emitted in a spreadsheet-safe literal form. Keep stored descriptions untouched. Exercise safe harmless test strings. _(proof: exports editable expense text as literal cells while preserving numeric values)_
- [ ] **ac-7** — Physical iPhone acceptance, about 8–10 minutes. Supply a disposable preview origin with sync off, one synthetic two-city trip, independent middle flight, timed coach, known next-day London landing, an inline and a leftover journal image, two contrasting fare options, and a small downloadable sample PDF. Give final screen labels and expected values in docs/iphone-mac-acceptance.md. (1) From Home compare fares and totals then start a separate minimal draft, leave and reopen. (2) On the prepared trip see all three tickets, 02:13 leave-home and landing day/time. Save the PDF once to the trip from Files, associate it with the middle booking and its expense, add a screenshot from Photos, record one purchase and reopen. (3) After preparing offline use, enable flight mode, reopen both attachments and enlarge both journal images; dismiss back to the same place. Restore connectivity. Stop on unexpected loss/duplication. Keep NAS, migration and hostile inputs in automated checks. _(proof: manual:OWNER)_

## Docs to update

- README.md
- docs/nas-backup-setup.md
- docs/iphone-mac-acceptance.md

## Amendments

_none_

