---
id: 20261225-make-ticket-changes-safe-and-verify-syst-2539
title: Make ticket changes safe and verify Systema releases before merge
issue: https://github.com/ethan-ghoreishi/systema/issues/36
intent: 20261225-make-ticket-changes-safe-and-verify-syst-2539
tier: heavy
stage: accept
baseline:
  commit: fe0a6fe90bf631c6a2cdadf21f0b01cd0b0fc17d
  branch: main
branch: change/20261225-make-ticket-changes-safe-and-verify-syst-2539
worktree: /Users/Ehsan/workspace/active/systema-lanes/20261225-make-ticket-changes-safe-and-verify-syst-2539
builder: claude
planHash: f0b19a2ee68e5a144405b4df271e616c9e7ab9ead1d66baa1f9815b47b62900e
allowedPaths:
  - package.json
  - .node-version
  - .github/workflows/prismatica-gate.yml
  - .github/workflows/deploy.yml
  - scripts/test-release.mjs
  - playwright.config.ts
  - playwright.pwa.config.ts
  - src/components/TripDocuments.svelte
  - src/components/BeforeYouGo.svelte
  - src/components/BookNeed.svelte
  - src/components/ExpenseCapture.svelte
  - src/lib/attachments.ts
  - src/lib/needs.ts
  - tests/e2e/fixtures.ts
  - tests/e2e/booking-workflow.spec.ts
  - tests/e2e/roundtrip.spec.ts
  - tests/e2e/backup.spec.ts
  - tests/e2e/nas-fake.ts
  - tests/e2e/php-receiver.spec.ts
  - tests/unit/attachments.test.ts
  - tests/unit/needs.test.ts
  - README.md
  - AGENTS.md
  - docs/iphone-mac-acceptance.md
forbiddenPaths: []
nonGoals:
  - The user's trip, city, visit, Moment, expense and document identities,
    private bytes and links outside the explicitly managed associations or
    deletion. A new file gets an immutable ID of its own.
  - Backup and sync formats, explicit verified recovery, existing
    pending-original and conflict behaviour, offline use, and current and older
    client compatibility.
  - One-way bookings, historical reference and payment facts, intercity ticketBy
    and through-ticket behaviour, quotes, currency evidence, and Prismatica
    owner authority.
  - Prismatica upgrades, changes to review policy, CI orchestration services and
    a custom parser for acceptance traceability.
  - New booking or document schemas, NAS server changes or purges,
    recategorising old spending, and unrelated WebKit investigation. Use
    synthetic data and isolated browsers and receivers.
  - "Desired rule (not yet truth): r-honest-money-and-time"
  - "Desired rule (not yet truth): r-local-first-records"
  - "Desired rule (not yet truth): r-private-documents"
  - "Desired rule (not yet truth): r-restore-preserves-existing-work"
acceptanceChecks:
  - id: ac-1
    description: Verification handover. The owner confirms the main PR requirement
      with zero extra approvals, strict Actions-sourced Gate and main-only Pages
      policy. The reviewed implementation has a green local Check and release
      proof with the negative controls below. After publication, the owner
      checks the expanded Gate and actual case results on the final PR head
      before exact-head merge. A failed, skipped, pending or stale required
      result blocks this transition.
    test: manual:OWNER
  - id: ac-2
    description: A return fare covers one eligible partner when paid or reserved. A
      stale pointer alone cannot settle it, and independent paid or reserved
      evidence keeps its identity and direction. Use the named Vitest case for
      derivation and the required real writer/UI evidence below for saved
      timetable fields and the one original expense.
    test: counts the other direction as held when one return ticket covers it
  - id: ac-3
    description: Effective document matches include valid legacy expense
      associations and exclude links already taken off. The selection used to
      transfer associations is checked in Vitest. The required browser and
      two-device evidence below establishes rollback, actual bytes, delete and
      restore.
    test: takes an older receipt off its own expense, or moves it, by saying so
  - id: ac-4
    description: On a disposable installed iPhone preview, one brief pass with a
      synthetic PDF confirms the native Files picker, reopening the corrected
      PDF offline, and editing the selected return with the native time input.
      Automated evidence carries the ledger, sync, recovery and regression
      checks.
    test: manual:OWNER
docsDelta:
  - README.md
  - AGENTS.md
  - docs/iphone-mac-acceptance.md
createdAt: 2026-12-25T00:44:27.467Z
amendments: []
---

# Make ticket changes safe and verify Systema releases before merge

- **Issue:** https://github.com/ethan-ghoreishi/systema/issues/36
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Baseline:** fe0a6fe90bf631c6a2cdadf21f0b01cd0b0fc17d on main _(never re-baselined)_
- **Intent:** 20261225-make-ticket-changes-safe-and-verify-syst-2539

## You may only change

- package.json
- .node-version
- .github/workflows/prismatica-gate.yml
- .github/workflows/deploy.yml
- scripts/test-release.mjs
- playwright.config.ts
- playwright.pwa.config.ts
- src/components/TripDocuments.svelte
- src/components/BeforeYouGo.svelte
- src/components/BookNeed.svelte
- src/components/ExpenseCapture.svelte
- src/lib/attachments.ts
- src/lib/needs.ts
- tests/e2e/fixtures.ts
- tests/e2e/booking-workflow.spec.ts
- tests/e2e/roundtrip.spec.ts
- tests/e2e/backup.spec.ts
- tests/e2e/nas-fake.ts
- tests/e2e/php-receiver.spec.ts
- tests/unit/attachments.test.ts
- tests/unit/needs.test.ts
- README.md
- AGENTS.md
- docs/iphone-mac-acceptance.md

## Never touch

_nothing explicitly forbidden_

## Non-goals

- The user's trip, city, visit, Moment, expense and document identities, private bytes and links outside the explicitly managed associations or deletion. A new file gets an immutable ID of its own.
- Backup and sync formats, explicit verified recovery, existing pending-original and conflict behaviour, offline use, and current and older client compatibility.
- One-way bookings, historical reference and payment facts, intercity ticketBy and through-ticket behaviour, quotes, currency evidence, and Prismatica owner authority.
- Prismatica upgrades, changes to review policy, CI orchestration services and a custom parser for acceptance traceability.
- New booking or document schemas, NAS server changes or purges, recategorising old spending, and unrelated WebKit investigation. Use synthetic data and isolated browsers and receivers.
- Desired rule (not yet truth): r-honest-money-and-time
- Desired rule (not yet truth): r-local-first-records
- Desired rule (not yet truth): r-private-documents
- Desired rule (not yet truth): r-restore-preserves-existing-work

## Acceptance checks (definition of done)

- [ ] **ac-1** — Verification handover. The owner confirms the main PR requirement with zero extra approvals, strict Actions-sourced Gate and main-only Pages policy. The reviewed implementation has a green local Check and release proof with the negative controls below. After publication, the owner checks the expanded Gate and actual case results on the final PR head before exact-head merge. A failed, skipped, pending or stale required result blocks this transition. _(proof: manual:OWNER)_
- [ ] **ac-2** — A return fare covers one eligible partner when paid or reserved. A stale pointer alone cannot settle it, and independent paid or reserved evidence keeps its identity and direction. Use the named Vitest case for derivation and the required real writer/UI evidence below for saved timetable fields and the one original expense. _(proof: counts the other direction as held when one return ticket covers it)_
- [ ] **ac-3** — Effective document matches include valid legacy expense associations and exclude links already taken off. The selection used to transfer associations is checked in Vitest. The required browser and two-device evidence below establishes rollback, actual bytes, delete and restore. _(proof: takes an older receipt off its own expense, or moves it, by saying so)_
- [ ] **ac-4** — On a disposable installed iPhone preview, one brief pass with a synthetic PDF confirms the native Files picker, reopening the corrected PDF offline, and editing the selected return with the native time input. Automated evidence carries the ledger, sync, recovery and regression checks. _(proof: manual:OWNER)_

## Docs to update

- README.md
- AGENTS.md
- docs/iphone-mac-acceptance.md

## Amendments

_none_

