---
id: 20261225-make-ticket-changes-safe-and-verify-syst-2539
contractId: 20261225-make-ticket-changes-safe-and-verify-syst-2539
contractHash: f7e36255d891558dc0d119a42c78a29eac3435e91b9293238bb5c06393776cc7
createdAt: 2026-12-25T00:44:31.786Z
skills:
  - ui-work
  - build
  - simplify
---

# Build brief: Make ticket changes safe and verify Systema releases before merge

> This brief is scoped and self-contained. A fresh session can resume from it
> alone. Prismatica will check your work deterministically — it never reads this
> chat, only Git and your tests.

- **Linked issue:** https://github.com/ethan-ghoreishi/systema/issues/36
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Work in the lane:** /Users/Ehsan/workspace/active/systema-lanes/20261225-make-ticket-changes-safe-and-verify-syst-2539

## The plan the owner approved

This is the complete approved proposal, verbatim. `assumptions` and
`possibleConflicts` are the Planner's advisory reading — treat them as leads to
verify against the code, never as established fact.

````yaml
# Approved intent: Make ticket changes safe and verify Systema releases before merge

The owner imported this plan and confirmed the change. Its approved meaning is
recorded here verbatim; the transport snapshot is deliberately omitted.

- **Kind:** existing-flow
- **Risk tier:** heavy
- **Builder:** codex

## What the owner asked for

This is the wording the owner and the planning agent settled on together, taken
from the plan itself — not a description reconstructed afterwards.

> Use the techniques, tools and knowledge a Principal Product UX Researcher and Strategist as well as a Principal Software Engineer and Senior Code Auditor would use. Use $prismatica:prismatica-start skill to investigate and prepare one focused lane for Systema (ethan-ghoreishi/systema), with Codex as the builder.
> 
> 1. Verification and release reliability
> 
> A previous lane required 16 independent reviews, passed local Prismatica Check and the remote Gate, but failed the GitHub build because 20 files were incorrectly formatted.
> 
> Current repository inspection confirms differences between Prismatica's configured checks and GitHub's deployment workflow, including formatting, PWA testing, real PHP receiver testing and Node versions. Browser testing is also duplicated. Investigate the reported branch protection gap, intermittent WebKit failures and acceptance-test traceability limitations rather than assuming their causes.
> 
> Determine the simplest reliable verification approach that catches consequential failures before review, publication and deployment. Consider aligning or consolidating existing checks and adjusting GitHub protection where justified. Preserve meaningful safeguards without unnecessarily repeating expensive tests.
> 
> Prismatica's planned improvements to review cycles and Playwright acceptance traceability should not delay this work.
> 
> 2. Tickets and documents
> 
> Files added to Tickets and Documents cannot currently be deleted or amended. Make managing existing attachments straightforward and safe. Investigate the underlying record, attachment, backup and sync behaviour to prevent orphaned files, unintended deletion or loss of shared documents.
> 
> 3. Return tickets
> 
> When “The same ticket covers the way back” is selected, the return journey appears under Already sorted, but opening it leads to the outbound booking, preventing independent editing of return departure times.
> 
> Support one return-ticket purchase covering both directions, with independently editable journey details, correct downstream travel information and no duplicate expenses or bookings. Eliminate the need to create two separate tickets and divide the price manually.
> 
> Planning principles
> 
> Explore the repository independently, reproduce the reported problems, challenge assumptions and choose the simplest maintainable solutions. Prefer removing duplication and unnecessary complexity over introducing new abstractions or infrastructure.
> 
> Preserve existing functionality, personal data, record identity, cross-device sync, backup and recovery safeguards. Anticipate affected consumers, related edge cases and unintended consequences. Define precise, proportionate acceptance checks and distinguish automated evidence from genuinely necessary owner testing.
> 
> Keep the scope sufficient to resolve all three problems, but avoid unrelated refactoring, speculative improvements, excessive restrictions and unnecessary verification costs.
> 
> Produce a validated, import-ready Prismatica plan for owner approval. Do not implement anything yet.
> 
> Critically reassess the proposed plan before finalising it. Pay particular attention to whether:
> - The acceptance criteria and evidence adequately establish all three intended outcomes.
> - Consolidating verification leaves any route to publication or deployment without meaningful checks, including during this lane's own transition.
> - The scope, WebKit investigation and testing requirements are proportionate to the actual risks.
> Use your direct repository access to challenge these concerns and your own assumptions. Refine the plan only where justified. Prioritise simplicity, reliability, meaningful verification and efficient implementation while minimising avoidable builder-reviewer cycles.
> 
> Return the optimal, validated, import-ready plan.

## Why

Catch release failures on the reviewed candidate and give travellers a safe way to correct the attachment or journey they actually selected. The same lane proves the stronger verification path on a real change without adding another product-review round.

## Today

PR #34 at 0d89c5f79b02 passed Prismatica Gate (run 48916485587) and failed Pages formatting on 20 files (run 48916485633). Prettier also rejected the historical plan-revision.ts through stdin and accepted the current file. The corrected head's second browser run alone took 14m51s, and Pages ran the full suite again on main. Gate uses Node 24 and full history. Pages uses Node 22 and adds formatting, real PHP receiver tests and production PWA tests. The only required check on main is the strict, Actions-sourced prismatica-gate, enforced for admins. There is no explicit required-PR rule and no applicable ruleset. The github-pages environment accepts main only. The two Actions workflows are the only active ones.

The installed Prismatica checks named Vitest results and only the aggregate Playwright exit status. A successful run can contain skipped or retried tests. CI run 48971657454 recorded two iPhone-profile WebKit context-teardown timeouts and a disabled Save timeout, all passing on retry. A historical backup Blob read error was a different failure and did not recur in six isolated runs with a persistent WebKit profile.

Chromium and persistent WebKit reproduced both product symptoms. Delete document is under Match. There is no replacement action. A £22 transfer with a return saved at 22:30 opened the outbound form at 04:00 from Already sorted. In a further Chromium probe, I selected the return in Expenses, recorded a shared outbound purchase elsewhere, then saved the old Expenses draft. The return disappears from the picker yet the stale form saves a £17 row alongside the £22 purchase. The timetable fields for both directions already exist.

Documents are immutable receipt originals. Associations are separate rows, with explicit unlinks and an implicit association on legacy receipts. Sync can publish new document metadata and links even if uploading the new bytes failed. Automatic retirement of the previous file on replacement could leave another device with neither an accessible previous file nor the new one. Existing deletion and deliberate recovery already have distinct semantics.

## Instead

Verification. Put the existing Prettier check in the npm lint entry that local Check and Gate already call. Align local guidance and both workflows on Node 24. Keep Svelte typecheck, Vitest JSON, production build, secret scan and the existing Playwright projects in the required workflow. Reuse one small command locally and inside the same prismatica-gate job for the existing PWA update and offline tests plus PHP lint and the current, previous and original real receiver tests. Reuse the loopback receiver and its synthetic per-test folders. Fail clearly on absent PHP, failed startup, empty or wholly skipped expected coverage, or a failing test. Clean up the receiver. Keep full Git history and require the existing previous-writer cases to actually run in their intended project. Keep small Playwright reports and failure traces from the browser, PHP and PWA invocations in separate outputs. Preserve exact titles, projects and outcomes even when Prismatica only prints an aggregate result. Cancel obsolete runs only for superseded heads of the same PR. Leave Pages deployment serialised without cancelling an active deployment.

Rollout. Prove the shared commands against the committed implementation before independent review and before PR publication. Reuse the result through record-only changes when its inputs still match. In the same reviewed patch, make the PHP and PWA steps unconditional on the normal required PR job and remove the duplicate Pages matrix. Before this lane merges, the owner enables Require a pull request before merging on main, with zero additional GitHub approvals and no bypass for the rule. Keep the existing required job name, expected Actions source, strict up-to-date setting and admin enforcement. The owner confirms success of the expanded job on the final PR head and current merge candidate, with the checks actually executed, then uses Prismatica's exact-head merge. If the protection or required job cannot be verified, hold this merge and keep the existing Pages verification on main. Atlas-only PRs keep their existing owner-approved route. They cannot carry application or workflow changes through that exception.

Deployment. Only a main push or a main manual retry can build, upload and deploy to the existing main-only Pages environment. Keep deployment credentials at that boundary. On main, use the lockfile, run the cheap format check and build the actual artifact before upload. Check the tested PR merge tree against the deployed main source tree at this transition. Before a release passport, verify the deployed version and app shell on the real Pages origin using an explicit read-only smoke. Keep the owner-controlled checked revert route. The existing Pages workflow remains in force until the protected merge.

WebKit. Use the existing persistent profile. Run the changed document and return journeys on Chromium and WebKit with visible first-attempt outcomes. Repeat a targeted case when a failure recurs. Distinguish an IndexedDB or product failure from a fixture shutdown timeout using the first-failure trace and the assertion or teardown phase. Fix an evidenced shared cause if it affects this lane. Keep baseline retry policy and unrelated tests. Old recovered failures do not require a separate soak run or a blanket timeout or worker change.

Documents. Give a saved file a discoverable management action in Tickets and documents. Show where it is used. Taking it off one place leaves the file intact. A replacement prepares a new immutable original, rechecks the current trip, document and selected matches, then stores the new bytes and transfers the current matches together in one transaction. Include effective legacy expense links and honour existing explicit unlinks. Keep the old file available in the trip, clearly identified after the change. Delete it only through the separate explicit action. This lets another device still open the previous file during a partial sync. For global deletion, confirm current known uses and scope, recheck the same trip, receipt and associations, then use the existing tombstone path. Preserve deliberate restore, genuine concurrent reuse, offline access and private sharing boundaries. A validation or write failure leaves the original and links intact.

Return transfers. Open the selected direction's timetable from Before you go, including Already sorted. Show the shared ticket and a way to open its purchase and documents. Keep the existing trip or city plans and the one original expense. A journey-only save can set or clear that leg's times and duration without writing the opposite plan or purchase. The owning purchase is where the amount, shared reference and coverage are changed. Recheck coverage at write time in BookNeed and in the Expenses Pays for save, including when a previously offered option disappears. Preserve draft input on refusal. A genuine separate payment or reservation stays separate. A historical reference already stored on a covered leg stays intact and is insufficient by itself to rewrite ownership. Removing coverage or a payment cannot clear the timetable or create a second booking.

## Advisory — the planning agent's reading, not established fact

The two lists below are the planning agent's interpretation. Deterministic code
checked that this plan is complete, in scope, correctly bound, and correctly
tiered; it did not and cannot check whether this reading of the app is right.
Verify them against the code.

**Assumptions**

- The checkbox governs the existing UK and per-city ground-transfer pairs. Intercity ticket handling is regression coverage.
- Amend means changing matches or choosing a new file. No separate rename model is needed. The previous file remains available until the traveller chooses Delete.

**Possible conflicts**

- Local Prismatica Check reads main's configuration and its patch fingerprint excludes .prismatica. Keep the changes in executable package scripts and reviewed workflows.
- An Actions check name does not establish what ran. The local bound evidence and independent review establish the new workflow content, GitHub requires the expanded job for the PR, and the owner checks that job's actual steps and final head before merging.

## The complete approved plan

```json
{
  "format": "prismatica/start@1",
  "request": "Use the techniques, tools and knowledge a Principal Product UX Researcher and Strategist as well as a Principal Software Engineer and Senior Code Auditor would use. Use $prismatica:prismatica-start skill to investigate and prepare one focused lane for Systema (ethan-ghoreishi/systema), with Codex as the builder.\n\n1. Verification and release reliability\n\nA previous lane required 16 independent reviews, passed local Prismatica Check and the remote Gate, but failed the GitHub build because 20 files were incorrectly formatted.\n\nCurrent repository inspection confirms differences between Prismatica's configured checks and GitHub's deployment workflow, including formatting, PWA testing, real PHP receiver testing and Node versions. Browser testing is also duplicated. Investigate the reported branch protection gap, intermittent WebKit failures and acceptance-test traceability limitations rather than assuming their causes.\n\nDetermine the simplest reliable verification approach that catches consequential failures before review, publication and deployment. Consider aligning or consolidating existing checks and adjusting GitHub protection where justified. Preserve meaningful safeguards without unnecessarily repeating expensive tests.\n\nPrismatica's planned improvements to review cycles and Playwright acceptance traceability should not delay this work.\n\n2. Tickets and documents\n\nFiles added to Tickets and Documents cannot currently be deleted or amended. Make managing existing attachments straightforward and safe. Investigate the underlying record, attachment, backup and sync behaviour to prevent orphaned files, unintended deletion or loss of shared documents.\n\n3. Return tickets\n\nWhen “The same ticket covers the way back” is selected, the return journey appears under Already sorted, but opening it leads to the outbound booking, preventing independent editing of return departure times.\n\nSupport one return-ticket purchase covering both directions, with independently editable journey details, correct downstream travel information and no duplicate expenses or bookings. Eliminate the need to create two separate tickets and divide the price manually.\n\nPlanning principles\n\nExplore the repository independently, reproduce the reported problems, challenge assumptions and choose the simplest maintainable solutions. Prefer removing duplication and unnecessary complexity over introducing new abstractions or infrastructure.\n\nPreserve existing functionality, personal data, record identity, cross-device sync, backup and recovery safeguards. Anticipate affected consumers, related edge cases and unintended consequences. Define precise, proportionate acceptance checks and distinguish automated evidence from genuinely necessary owner testing.\n\nKeep the scope sufficient to resolve all three problems, but avoid unrelated refactoring, speculative improvements, excessive restrictions and unnecessary verification costs.\n\nProduce a validated, import-ready Prismatica plan for owner approval. Do not implement anything yet.\n\nCritically reassess the proposed plan before finalising it. Pay particular attention to whether:\n- The acceptance criteria and evidence adequately establish all three intended outcomes.\n- Consolidating verification leaves any route to publication or deployment without meaningful checks, including during this lane's own transition.\n- The scope, WebKit investigation and testing requirements are proportionate to the actual risks.\nUse your direct repository access to challenge these concerns and your own assumptions. Refine the plan only where justified. Prioritise simplicity, reliability, meaningful verification and efficient implementation while minimising avoidable builder-reviewer cycles.\n\nReturn the optimal, validated, import-ready plan.",
  "builder": "codex",
  "summary": "Make ticket changes safe and verify Systema releases before merge",
  "rationale": "Catch release failures on the reviewed candidate and give travellers a safe way to correct the attachment or journey they actually selected. The same lane proves the stronger verification path on a real change without adding another product-review round.",
  "kind": "existing-flow",
  "flowId": "prepare-bookings-and-departures",
  "currentBehaviour": "PR #34 at 0d89c5f79b02 passed Prismatica Gate (run 48916485587) and failed Pages formatting on 20 files (run 48916485633). Prettier also rejected the historical plan-revision.ts through stdin and accepted the current file. The corrected head's second browser run alone took 14m51s, and Pages ran the full suite again on main. Gate uses Node 24 and full history. Pages uses Node 22 and adds formatting, real PHP receiver tests and production PWA tests. The only required check on main is the strict, Actions-sourced prismatica-gate, enforced for admins. There is no explicit required-PR rule and no applicable ruleset. The github-pages environment accepts main only. The two Actions workflows are the only active ones.\n\nThe installed Prismatica checks named Vitest results and only the aggregate Playwright exit status. A successful run can contain skipped or retried tests. CI run 48971657454 recorded two iPhone-profile WebKit context-teardown timeouts and a disabled Save timeout, all passing on retry. A historical backup Blob read error was a different failure and did not recur in six isolated runs with a persistent WebKit profile.\n\nChromium and persistent WebKit reproduced both product symptoms. Delete document is under Match. There is no replacement action. A £22 transfer with a return saved at 22:30 opened the outbound form at 04:00 from Already sorted. In a further Chromium probe, I selected the return in Expenses, recorded a shared outbound purchase elsewhere, then saved the old Expenses draft. The return disappears from the picker yet the stale form saves a £17 row alongside the £22 purchase. The timetable fields for both directions already exist.\n\nDocuments are immutable receipt originals. Associations are separate rows, with explicit unlinks and an implicit association on legacy receipts. Sync can publish new document metadata and links even if uploading the new bytes failed. Automatic retirement of the previous file on replacement could leave another device with neither an accessible previous file nor the new one. Existing deletion and deliberate recovery already have distinct semantics.",
  "desiredBehaviour": "Verification. Put the existing Prettier check in the npm lint entry that local Check and Gate already call. Align local guidance and both workflows on Node 24. Keep Svelte typecheck, Vitest JSON, production build, secret scan and the existing Playwright projects in the required workflow. Reuse one small command locally and inside the same prismatica-gate job for the existing PWA update and offline tests plus PHP lint and the current, previous and original real receiver tests. Reuse the loopback receiver and its synthetic per-test folders. Fail clearly on absent PHP, failed startup, empty or wholly skipped expected coverage, or a failing test. Clean up the receiver. Keep full Git history and require the existing previous-writer cases to actually run in their intended project. Keep small Playwright reports and failure traces from the browser, PHP and PWA invocations in separate outputs. Preserve exact titles, projects and outcomes even when Prismatica only prints an aggregate result. Cancel obsolete runs only for superseded heads of the same PR. Leave Pages deployment serialised without cancelling an active deployment.\n\nRollout. Prove the shared commands against the committed implementation before independent review and before PR publication. Reuse the result through record-only changes when its inputs still match. In the same reviewed patch, make the PHP and PWA steps unconditional on the normal required PR job and remove the duplicate Pages matrix. Before this lane merges, the owner enables Require a pull request before merging on main, with zero additional GitHub approvals and no bypass for the rule. Keep the existing required job name, expected Actions source, strict up-to-date setting and admin enforcement. The owner confirms success of the expanded job on the final PR head and current merge candidate, with the checks actually executed, then uses Prismatica's exact-head merge. If the protection or required job cannot be verified, hold this merge and keep the existing Pages verification on main. Atlas-only PRs keep their existing owner-approved route. They cannot carry application or workflow changes through that exception.\n\nDeployment. Only a main push or a main manual retry can build, upload and deploy to the existing main-only Pages environment. Keep deployment credentials at that boundary. On main, use the lockfile, run the cheap format check and build the actual artifact before upload. Check the tested PR merge tree against the deployed main source tree at this transition. Before a release passport, verify the deployed version and app shell on the real Pages origin using an explicit read-only smoke. Keep the owner-controlled checked revert route. The existing Pages workflow remains in force until the protected merge.\n\nWebKit. Use the existing persistent profile. Run the changed document and return journeys on Chromium and WebKit with visible first-attempt outcomes. Repeat a targeted case when a failure recurs. Distinguish an IndexedDB or product failure from a fixture shutdown timeout using the first-failure trace and the assertion or teardown phase. Fix an evidenced shared cause if it affects this lane. Keep baseline retry policy and unrelated tests. Old recovered failures do not require a separate soak run or a blanket timeout or worker change.\n\nDocuments. Give a saved file a discoverable management action in Tickets and documents. Show where it is used. Taking it off one place leaves the file intact. A replacement prepares a new immutable original, rechecks the current trip, document and selected matches, then stores the new bytes and transfers the current matches together in one transaction. Include effective legacy expense links and honour existing explicit unlinks. Keep the old file available in the trip, clearly identified after the change. Delete it only through the separate explicit action. This lets another device still open the previous file during a partial sync. For global deletion, confirm current known uses and scope, recheck the same trip, receipt and associations, then use the existing tombstone path. Preserve deliberate restore, genuine concurrent reuse, offline access and private sharing boundaries. A validation or write failure leaves the original and links intact.\n\nReturn transfers. Open the selected direction's timetable from Before you go, including Already sorted. Show the shared ticket and a way to open its purchase and documents. Keep the existing trip or city plans and the one original expense. A journey-only save can set or clear that leg's times and duration without writing the opposite plan or purchase. The owning purchase is where the amount, shared reference and coverage are changed. Recheck coverage at write time in BookNeed and in the Expenses Pays for save, including when a previously offered option disappears. Preserve draft input on refusal. A genuine separate payment or reservation stays separate. A historical reference already stored on a covered leg stays intact and is insufficient by itself to rewrite ownership. Removing coverage or a payment cannot clear the timetable or create a second booking.",
  "mustNotChange": [
    "The user's trip, city, visit, Moment, expense and document identities, private bytes and links outside the explicitly managed associations or deletion. A new file gets an immutable ID of its own.",
    "Backup and sync formats, explicit verified recovery, existing pending-original and conflict behaviour, offline use, and current and older client compatibility.",
    "One-way bookings, historical reference and payment facts, intercity ticketBy and through-ticket behaviour, quotes, currency evidence, and Prismatica owner authority."
  ],
  "assumptions": [
    "The checkbox governs the existing UK and per-city ground-transfer pairs. Intercity ticket handling is regression coverage.",
    "Amend means changing matches or choosing a new file. No separate rename model is needed. The previous file remains available until the traveller chooses Delete."
  ],
  "possibleConflicts": [
    "Local Prismatica Check reads main's configuration and its patch fingerprint excludes .prismatica. Keep the changes in executable package scripts and reviewed workflows.",
    "An Actions check name does not establish what ran. The local bound evidence and independent review establish the new workflow content, GitHub requires the expanded job for the PR, and the owner checks that job's actual steps and final head before merging."
  ],
  "scope": {
    "allow": [
      "package.json",
      ".node-version",
      ".github/workflows/prismatica-gate.yml",
      ".github/workflows/deploy.yml",
      "scripts/test-release.mjs",
      "playwright.config.ts",
      "playwright.pwa.config.ts",
      "src/components/TripDocuments.svelte",
      "src/components/BeforeYouGo.svelte",
      "src/components/BookNeed.svelte",
      "src/components/ExpenseCapture.svelte",
      "src/lib/attachments.ts",
      "src/lib/needs.ts",
      "tests/e2e/fixtures.ts",
      "tests/e2e/booking-workflow.spec.ts",
      "tests/e2e/roundtrip.spec.ts",
      "tests/e2e/backup.spec.ts",
      "tests/e2e/nas-fake.ts",
      "tests/e2e/php-receiver.spec.ts",
      "tests/unit/attachments.test.ts",
      "tests/unit/needs.test.ts",
      "README.md",
      "AGENTS.md",
      "docs/iphone-mac-acceptance.md"
    ],
    "forbid": []
  },
  "exclusions": [
    "Prismatica upgrades, changes to review policy, CI orchestration services and a custom parser for acceptance traceability.",
    "New booking or document schemas, NAS server changes or purges, recategorising old spending, and unrelated WebKit investigation. Use synthetic data and isolated browsers and receivers."
  ],
  "acceptance": [
    {
      "description": "Verification handover. The owner confirms the main PR requirement with zero extra approvals, strict Actions-sourced Gate and main-only Pages policy. The reviewed implementation has a green local Check and release proof with the negative controls below. After publication, the owner checks the expanded Gate and actual case results on the final PR head before exact-head merge. A failed, skipped, pending or stale required result blocks this transition.",
      "test": "manual:OWNER"
    },
    {
      "description": "A return fare covers one eligible partner when paid or reserved. A stale pointer alone cannot settle it, and independent paid or reserved evidence keeps its identity and direction. Use the named Vitest case for derivation and the required real writer/UI evidence below for saved timetable fields and the one original expense.",
      "test": "counts the other direction as held when one return ticket covers it"
    },
    {
      "description": "Effective document matches include valid legacy expense associations and exclude links already taken off. The selection used to transfer associations is checked in Vitest. The required browser and two-device evidence below establishes rollback, actual bytes, delete and restore.",
      "test": "takes an older receipt off its own expense, or moves it, by saying so"
    },
    {
      "description": "On a disposable installed iPhone preview, one brief pass with a synthetic PDF confirms the native Files picker, reopening the corrected PDF offline, and editing the selected return with the native time input. Automated evidence carries the ledger, sync, recovery and regression checks.",
      "test": "manual:OWNER"
    }
  ],
  "risk": {
    "touchesAuth": false,
    "touchesPayments": true,
    "touchesSavedData": true,
    "copyOnly": false,
    "rationale": "Changes which record a booking or expense can pay, how private document matches are moved or deleted, and where required release checks run. GitHub branch settings remain an owner action and app authentication is outside the work."
  },
  "delta": {
    "step": 2,
    "today": "Opening the covered ground return opens the payment owner's journey. Delete is hidden under Match, and correcting a file takes several separate steps.",
    "instead": "Open and edit the selected journey with its shared purchase available separately. Manage a saved file where it is listed, change its matches or choose a replacement, and remove an original only by a clearly scoped action.",
    "keep": [
      "A reference alone records a reservation without spending. One purchase keeps its original ledger row, and a document can serve several places from one private original."
    ],
    "assumptions": [],
    "showMe": "Before review, run the actual Check and shared PHP/PWA command on the committed implementation. A known malformed input must fail the same formatting entry that Check calls. An absent receiver or skipped expected case must fail the release command, and a deliberate failing PWA assertion must reach a non-zero exit. Use disposable local controls and restore the clean candidate before gathering positive evidence. Review the workflow itself to prove those exits fail the required job and branch dispatch cannot deploy. After owner-approved publication, use the final PR run to confirm this wiring with the new steps and required receiver, PWA and previous-client cases all executed. No intentionally broken PR, extra review or second full local matrix is needed.\n\nFirst test the two payment writers. Recreate the stale Expenses case with £17 typed before a £22 shared purchase arrives. The stale save must leave exactly the same £22 expense ID and retain the draft. Change a covered return from 22:30 to 23:40 with an arrival after midnight. After reload the outbound is still 04:00, the purchase is still £22, and home information uses the new next-day arrival while leave-by remains tied to the outbound. Extend the existing Playwright titles 'departure details prefill Price it; return tickets keep their two timetables through payment and editing' and 'Add expense for a booking fills the row waiting for it, and never pays for it twice'. Use the unit coverage case and existing city-transfer, separate-ticket, payment removal and legacy controls to cover the sibling directions and reference-only cases without repeating the whole UI for each. Check the booking and document links, the Next departure and Home timing consumers, and reuse existing calendar and cost tests for unaffected behaviour. If the stale or direct writer can still pay the covered side, fix the save boundary before review.\n\nFirst replace a PDF with distinct bytes and two matches. Deliberately fail a write after one mutation and verify that no changes persist. On success, the new file serves the original booking and expense by their unchanged IDs. The old PDF remains readable from the trip and an earlier unlink does not become a new match. Add the exact browser title 'managing a shared document preserves its booking and expense through replacement and deletion'. Use one booking and one expense. Also check unmatched files and legacy matches through the unit selection assertions. Check invalid file, cancel, global delete and one offline reader, and reuse existing privacy tests. In the existing two-device document journey, let replacement metadata arrive while one upload fails, then retry and verify the new bytes and old file, with no duplicate matches. Restore an earlier ZIP once and verify it preserves the transfer, and reuse the existing delete-versus-concurrent-use and real previous-writer checks. The frozen previous-writer journey predates current document support. Exercise one bounded write-back using the immediately preceding app from the lane baseline as well, to verify that a document-aware older client can make an independent edit while carrying the old and new originals and link decisions. If either device loses access to the old file during replacement, or a restored file regains a moved match, fix the lifecycle before adding UI polish.\n\nRecord the exact implementation revision, literal browser titles, projects and pass/skip/retry outcomes beside the existing acceptance notes. Keep the actual PHP, PWA and prior-writer results and link the final PR run. The Vitest titles prove the two state rules, the browser results prove interaction and persistence, and the owner observations cover branch settings and native device behaviour. Run focused failures before final Check to shorten feedback cycles. Hand off one coherent patch with the point of failure and proof route for each safeguard."
  },
  "desiredRules": [
    "r-honest-money-and-time",
    "r-local-first-records",
    "r-private-documents",
    "r-restore-preserves-existing-work"
  ],
  "docsDelta": [
    "README.md",
    "AGENTS.md",
    "docs/iphone-mac-acceptance.md"
  ]
}
```
````

## The approved Delta this change must deliver

# Open and edit the selected journey with its shared purchase available separately. Manage a saved file where it is listed, change its matches or choose a replacement, and remove an original only by a clearly scoped action.

_approved · about "prepare-bookings-and-departures" step 2_

## Today

Opening the covered ground return opens the payment owner's journey. Delete is hidden under Match, and correcting a file takes several separate steps.

## Instead

Open and edit the selected journey with its shared purchase available separately. Manage a saved file where it is listed, change its matches or choose a replacement, and remove an original only by a clearly scoped action.

## Keep

- A reference alone records a reservation without spending. One purchase keeps its original ledger row, and a document can serve several places from one private original.

## New assumptions

_none_

## Show me

Before review, run the actual Check and shared PHP/PWA command on the committed implementation. A known malformed input must fail the same formatting entry that Check calls. An absent receiver or skipped expected case must fail the release command, and a deliberate failing PWA assertion must reach a non-zero exit. Use disposable local controls and restore the clean candidate before gathering positive evidence. Review the workflow itself to prove those exits fail the required job and branch dispatch cannot deploy. After owner-approved publication, use the final PR run to confirm this wiring with the new steps and required receiver, PWA and previous-client cases all executed. No intentionally broken PR, extra review or second full local matrix is needed.

First test the two payment writers. Recreate the stale Expenses case with £17 typed before a £22 shared purchase arrives. The stale save must leave exactly the same £22 expense ID and retain the draft. Change a covered return from 22:30 to 23:40 with an arrival after midnight. After reload the outbound is still 04:00, the purchase is still £22, and home information uses the new next-day arrival while leave-by remains tied to the outbound. Extend the existing Playwright titles 'departure details prefill Price it; return tickets keep their two timetables through payment and editing' and 'Add expense for a booking fills the row waiting for it, and never pays for it twice'. Use the unit coverage case and existing city-transfer, separate-ticket, payment removal and legacy controls to cover the sibling directions and reference-only cases without repeating the whole UI for each. Check the booking and document links, the Next departure and Home timing consumers, and reuse existing calendar and cost tests for unaffected behaviour. If the stale or direct writer can still pay the covered side, fix the save boundary before review.

First replace a PDF with distinct bytes and two matches. Deliberately fail a write after one mutation and verify that no changes persist. On success, the new file serves the original booking and expense by their unchanged IDs. The old PDF remains readable from the trip and an earlier unlink does not become a new match. Add the exact browser title 'managing a shared document preserves its booking and expense through replacement and deletion'. Use one booking and one expense. Also check unmatched files and legacy matches through the unit selection assertions. Check invalid file, cancel, global delete and one offline reader, and reuse existing privacy tests. In the existing two-device document journey, let replacement metadata arrive while one upload fails, then retry and verify the new bytes and old file, with no duplicate matches. Restore an earlier ZIP once and verify it preserves the transfer, and reuse the existing delete-versus-concurrent-use and real previous-writer checks. The frozen previous-writer journey predates current document support. Exercise one bounded write-back using the immediately preceding app from the lane baseline as well, to verify that a document-aware older client can make an independent edit while carrying the old and new originals and link decisions. If either device loses access to the old file during replacement, or a restored file regains a moved match, fix the lifecycle before adding UI polish.

Record the exact implementation revision, literal browser titles, projects and pass/skip/retry outcomes beside the existing acceptance notes. Keep the actual PHP, PWA and prior-writer results and link the final PR run. The Vitest titles prove the two state rules, the browser results prove interaction and persistence, and the owner observations cover branch settings and native device behaviour. Run focused failures before final Check to shorten feedback cycles. Hand off one coherent patch with the point of failure and proof route for each safeguard.


## Flows near this scope (understand before you change them)

Compact cards — read a Flow's canonical file when your change touches it.

- **Prepare bookings and departures** (`prepare-bookings-and-departures`) — See what remains to arrange, keep reservation and payment facts, and prepare to leave.
  touchpoints: `src/components/tabs/PlanTab.svelte`, `src/components/BeforeYouGo.svelte`, `src/components/BookNeed.svelte`, `src/components/PersonalPrep.svelte`, `src/components/NextDeparture.svelte`, `src/components/TripDocuments.svelte`, `src/components/AttachmentViewer.svelte`, `src/lib/needs.ts`, `src/lib/prep.ts`, `src/lib/readiness.ts`, `src/lib/quotes.ts`, `src/lib/attachments.ts`, `src/lib/db.ts`, `src/routes/Home.svelte`, `src/lib/trip-shape.ts` · canonical: `.prismatica/flows/prepare-bookings-and-departures.md`
- **Record and review expenses** (`record-and-review-expenses`) — Keep actual spending, receipts and a truthful trip total.
  touchpoints: `src/components/ExpenseCapture.svelte`, `src/components/tabs/ExpensesTab.svelte`, `src/components/Keypad.svelte`, `src/lib/expenses.ts`, `src/lib/expense-defaults.ts`, `src/lib/money.ts`, `src/lib/fx.ts`, `src/lib/photos.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/record-and-review-expenses.md`
- **Research and revise a plan** (`research-and-revise-trip-plan`) — Bring external research into a trip and reconcile Stops while retaining personal history.
  touchpoints: `src/routes/PromptBuilder.svelte`, `src/components/tabs/PlanTab.svelte`, `src/components/PastePlanDialog.svelte`, `src/components/PlanRevision.svelte`, `src/lib/prompt.ts`, `src/lib/plan-revision.ts`, `src/lib/stops.ts`, `src/lib/headings.ts`, `src/lib/copy.svelte.ts`, `src/lib/db.ts`, `src/lib/needs.ts`, `src/lib/markdown.ts` · canonical: `.prismatica/flows/research-and-revise-trip-plan.md`

## App rules

- **r-external-ai-by-handoff** — Research and journaling use copied prompts and pasted answers; Systema must not call an AI API or require a paid backend.
- **r-honest-money-and-time** — Keep estimates separate from actual payments, expose unpriced expenses and preserve explicit uncertainty in recorded event times.
- **r-local-first-records** — Keep travel records on the device and support core capture and reading offline; NAS sync is optional.
- **r-preserve-personal-history** — Plan revisions must retain personal edits, visit history, photographs and linked Moments rather than deleting them when the route changes.
- **r-restore-preserves-existing-work** — Validate backups before writes and add missing records without replacing existing records; filling blank fields requires a separate explicit choice.
- **r-private-documents** — Tickets, receipts and other trip documents stay private: never in a journal, cover, trip pack or shared photo set unless chosen.


## The goal

Make ticket changes safe and verify Systema releases before merge

## Stay in scope — you may ONLY change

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

Never touch:

- The user's trip, city, visit, Moment, expense and document identities, private bytes and links outside the explicitly managed associations or deletion. A new file gets an immutable ID of its own.
- Backup and sync formats, explicit verified recovery, existing pending-original and conflict behaviour, offline use, and current and older client compatibility.
- One-way bookings, historical reference and payment facts, intercity ticketBy and through-ticket behaviour, quotes, currency evidence, and Prismatica owner authority.
- Prismatica upgrades, changes to review policy, CI orchestration services and a custom parser for acceptance traceability.
- New booking or document schemas, NAS server changes or purges, recategorising old spending, and unrelated WebKit investigation. Use synthetic data and isolated browsers and receivers.
- Desired rule (not yet truth): r-honest-money-and-time
- Desired rule (not yet truth): r-local-first-records
- Desired rule (not yet truth): r-private-documents
- Desired rule (not yet truth): r-restore-preserves-existing-work

## Before dependent work

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Definition of done

- **ac-1** — Verification handover. The owner confirms the main PR requirement with zero extra approvals, strict Actions-sourced Gate and main-only Pages policy. The reviewed implementation has a green local Check and release proof with the negative controls below. After publication, the owner checks the expanded Gate and actual case results on the final PR head before exact-head merge. A failed, skipped, pending or stale required result blocks this transition. → proven by `manual:OWNER`
- **ac-2** — A return fare covers one eligible partner when paid or reserved. A stale pointer alone cannot settle it, and independent paid or reserved evidence keeps its identity and direction. Use the named Vitest case for derivation and the required real writer/UI evidence below for saved timetable fields and the one original expense. → proven by `counts the other direction as held when one return ticket covers it`
- **ac-3** — Effective document matches include valid legacy expense associations and exclude links already taken off. The selection used to transfer associations is checked in Vitest. The required browser and two-device evidence below establishes rollback, actual bytes, delete and restore. → proven by `takes an older receipt off its own expense, or moves it, by saying so`
- **ac-4** — On a disposable installed iPhone preview, one brief pass with a synthetic PDF confirms the native Files picker, reopening the corrected PDF offline, and editing the selected return with the native time input. Automated evidence carries the ledger, sync, recovery and regression checks. → proven by `manual:OWNER`

## Docs to update as part of this change

- README.md
- AGENTS.md
- docs/iphone-mac-acceptance.md

## Recommended skills (quality only — never gates)

- **ui-work** — visual / front-end work — layout, styling, interaction — _(use your agent’s equivalent)_
- **build** — implementing the change against the contract — _(use your agent’s equivalent)_
- **simplify** — reducing risk by simplifying the change — _(use your agent’s equivalent)_

## Current progress

Not started — no checks have run yet. Default state is "not ready".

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

