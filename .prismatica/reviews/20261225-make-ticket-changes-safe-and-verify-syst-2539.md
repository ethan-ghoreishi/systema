---
id: 20261225-make-ticket-changes-safe-and-verify-syst-2539
contractId: 20261225-make-ticket-changes-safe-and-verify-syst-2539
patchId: 70eae3406a6d10eb4e35df3ef970bedf4fc19bda
reviewer: claude
state: sealed
verdict: request_changes
findings:
  - family: One reference on both rides is one ticket
    summary: "bookNeed in src/lib/needs.ts:1126-1130 refuses 'The same ticket covers
      the way back' whenever the other ride has any stored reference. It never
      compares that reference with this ride's own (ref, line 1111), so a return
      ticket whose single reference is recorded on both rides is refused as
      'already has a ticket of its own'. Baseline saves it as one payment
      covering both rides. The plan keeps only 'a genuine separate payment or
      reservation' separate, and ac-2 says a return fare covers its eligible
      partner. The only way through is to erase the other ride's stored
      reference, and that booked ride then reads 'not booked yet' until the
      purchase is saved. Instances, all refused on HEAD and accepted on fe0a6fe:
      transfer-uk:out, transfer-uk:back, transfer-in:<city> and
      transfer-out:<city>, reproduced in the booking sheet with an amount, both
      with the reference already on both rides and with it typed in the same
      save; the same four with the box ticked and no amount, reproduced through
      bookNeed; and transfer-in:<city> when the way out's reference is still in
      the flight's slot (legExit), reproduced through bookNeed. Clean, refused
      as planned: different references, a reference only on the other ride, an
      other ride with its own payment, and purchase changes on a covered ride.
      Clean, no change needed: rides already covered, crossed pointers in
      coverageHeld (needs.ts:597), flights with ticketBy or throughTicket,
      ExpenseCapture, DepartureEditor, TripDocuments, insights.ts and backup
      validation. Fix: refuse on the other ride's reference only when it differs
      from the reference this save leaves on this ride, and keep the stored
      reference. Extend the four-ride table in 'departure details prefill Price
      it; return tickets keep their two timetables through payment and editing'
      with the same reference on both rides, with and without an amount, beside
      the existing different-reference refusal."
    counterexample: "Trip with a coach to STN at 04:00 and a coach home at 22:30. In
      Before you go, save booking reference NX123 on 'Getting to STN', then
      NX123 on 'Getting home from STN'. Open 'Getting to STN', enter 22, tick
      'The same ticket covers the way back' and save. HEAD says 'Not saved: The
      other journey is unavailable or already has a ticket of its own.' and
      records no payment. On fe0a6fe the same steps save one £22 payment, the
      outbound reads paid and the return reads booked on the shared ticket."
createdAt: 2026-12-25T02:58:18.959Z
sealedAt: 2026-12-25T03:38:17.994Z
---

# Review: Make ticket changes safe and verify Systema releases before merge

> A fresh-eyes review, bound to one exact diff. If the code changes after this,
> the seal breaks and the review must be redone — the maths checks, not the chat.
> A Fresh Reviewer is a NEW session that did not build this diff.
> The same provider is fine — what must not be reused is the session that wrote
> the code, because it already believes the diff is right.

- **Contract:** 20261225-make-ticket-changes-safe-and-verify-syst-2539
- **Issue:** https://github.com/ethan-ghoreishi/systema/issues/36
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Diff patch-id:** `70eae3406a6d10eb4e35df3ef970bedf4fc19bda`
- **Computed by:** prismatica 0.13.0 · build sha256:20755b1b381377fd · installed package, not registry-verified

## The plan the owner approved

Verbatim. `assumptions` and `possibleConflicts` are the Planner's advisory
reading — check them against the diff rather than accepting them.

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

## The Delta this change was framed from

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



## Findings from the previous review

```json
[
  {
    "family": "A saved shared ticket settles the other ride",
    "summary": "bookNeed in src/lib/needs.ts:1173 clears the owning ride's old coveredBy only when the reference was edited or money was entered. If the ride already has a reference and only 'The same ticket covers the way back' is ticked, both rides point at each other and coverageHeld (needs.ts:588) rejects the coverage. Baseline cleared the pointer for an existing reference. Instances: transfer-uk:out, transfer-uk:back, transfer-in:<city>, transfer-out:<city>; transfer-uk:back and transfer-out:<city> reproduced, the other two share the code. Clean: saves with an amount, saves that edit the reference, payment-held coverage, flight ticketBy. Fix: when this save supplies bothWays, ref or an amount and nextCoverage === need.key, clear the ride's own coveredBy and write that plan even when no journey field changed. Never clear it on a timetable-only save: nextCoverage then falls back to the stored pointer, so older data where both rides point at each other and the partner is paid would lose its coverage. Prove in 'departure details prefill Price it; return tickets keep their two timetables through payment and editing', with a control that a times-only save on such a covered ride leaves its coverage and the payment unchanged.",
    "counterexample": "Outbound paid £22 covers a return that holds transferRef HOME and coveredBy transfer-uk:out. Delete the £22 payment in Expenses, open the return in Before you go, tick 'The same ticket covers the way back' and save. Status says 'Getting home from STN: booked.', the stored pointers are outbound.coveredBy=transfer-uk:back and homeward.coveredBy=transfer-uk:out, and Getting to STN still reads 'not booked yet' with 'Book it'. Reopening the return shows the box ticked. On fe0a6fe the same bookNeed call makes the outbound booked and covered."
  },
  {
    "family": "A ride's own payment beats coverage",
    "summary": "groundNeed drops coverage when it is given a payment, but the older-payment pass in tripNeeds (src/lib/needs.ts:797-802) attaches an unstamped payment afterwards and leaves coveredBy set. The need is both paid and covered, so BookNeed hides its payment fields and the new guard at needs.ts:1100 refuses the edit. Instances: transfer-out:<city> reproduced, transfer-in:<city> by the same pass; ExpensesTab.svelte:171 ignores the purchase passed to onClose and is reachable only through this state. Clean: stamped payments, transfer-uk:out and transfer-uk:back, hotels, timed entries, flights. Fix: delete need.coveredBy in that pass. Prove in 'counts the other direction as held when one return ticket covers it'.",
    "counterexample": "City Rome with entry.transferRef IN, exit.coveredBy transfer-in:c1, and an unstamped £17 Airport Transfer (Abroad) expense described 'Airport transfer — Rome'. tripNeeds returns transfer-out:c1 as paid with both paymentId and coveredBy. In Expenses, open that row and choose 'Reference and journey details': the sheet says it is on the same return ticket and has no amount field, and 'Open shared ticket' closes it and opens nothing. bookNeed with amountGBP 18 is refused; on fe0a6fe it saves."
  },
  {
    "family": "A recorded payment stays editable",
    "summary": "ExpenseCapture.svelte:359 now looks up the booking when 'Pays for' was not touched, so the duplicate-payment check at line 370 also runs on ordinary edits. A second payment row stamped with the same non-flight booking can no longer be saved. Baseline ran the lookup only when paysFor was chosen. Instances: hotel:<city> reproduced in the UI; transfer-uk:out, transfer-uk:back, transfer-in:<city>, transfer-out:<city> including old transfer:<city> rows, and book:<stop> use the same key lookup. Clean: flights, the first payment row, new expenses, an explicit Pays for choice. Fix: use the settled or waiting row only when paysFor was chosen and keep the coverage check. Prove in 'Add expense for a booking fills the row waiting for it, and never pays for it twice'.",
    "counterexample": "Two expenses stamped hotel:c1, £100 and £40, as two devices recording payments offline can produce. Open the £40 row, change it to £45 and save without touching 'Pays for'. The save is refused with 'that booking already has a payment in Expenses — open that one to change it' and the stored row stays at £40."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.
Review the whole current patch, including behaviour outside those findings.

## Files in this diff

- .github/workflows/deploy.yml
- .github/workflows/prismatica-gate.yml
- .node-version
- AGENTS.md
- README.md
- docs/iphone-mac-acceptance.md
- package.json
- playwright.config.ts
- playwright.pwa.config.ts
- scripts/test-release.mjs
- src/components/BeforeYouGo.svelte
- src/components/BookNeed.svelte
- src/components/ExpenseCapture.svelte
- src/components/TripDocuments.svelte
- src/lib/attachments.ts
- src/lib/needs.ts
- tests/e2e/booking-workflow.spec.ts
- tests/e2e/nas-fake.ts
- tests/e2e/roundtrip.spec.ts
- tests/unit/attachments.test.ts
- tests/unit/needs.test.ts

## Check against the contract

- [ ] **ac-1** — Verification handover. The owner confirms the main PR requirement with zero extra approvals, strict Actions-sourced Gate and main-only Pages policy. The reviewed implementation has a green local Check and release proof with the negative controls below. After publication, the owner checks the expanded Gate and actual case results on the final PR head before exact-head merge. A failed, skipped, pending or stale required result blocks this transition. _(proof: manual:OWNER)_
- [ ] **ac-2** — A return fare covers one eligible partner when paid or reserved. A stale pointer alone cannot settle it, and independent paid or reserved evidence keeps its identity and direction. Use the named Vitest case for derivation and the required real writer/UI evidence below for saved timetable fields and the one original expense. _(proof: counts the other direction as held when one return ticket covers it)_
- [ ] **ac-3** — Effective document matches include valid legacy expense associations and exclude links already taken off. The selection used to transfer associations is checked in Vitest. The required browser and two-device evidence below establishes rollback, actual bytes, delete and restore. _(proof: takes an older receipt off its own expense, or moves it, by saying so)_
- [ ] **ac-4** — On a disposable installed iPhone preview, one brief pass with a synthetic PDF confirms the native Files picker, reopening the corrected PDF offline, and editing the selected return with the native time input. Automated evidence carries the ledger, sync, recovery and regression checks. _(proof: manual:OWNER)_

## Flow impact — detected vs reported

**Detected from the diff:**

- **prepare-bookings-and-departures** — touched via src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/TripDocuments.svelte, src/lib/needs.ts, src/lib/attachments.ts
- **record-and-review-expenses** — touched via src/components/ExpenseCapture.svelte
- **research-and-revise-trip-plan** — touched via src/lib/needs.ts

**Possibly affected (shares a mechanic with a detected flow):**

- **back-up-and-restore-device** — shares entity "Trip" with "prepare-bookings-and-departures"
- **capture-moments-and-photos** — shares entity "Stop" with "prepare-bookings-and-departures"
- **compare-travel-costs** — shares entity "Trip" with "prepare-bookings-and-departures"
- **consider-destinations-and-choose-trip** — shares entity "Trip" with "prepare-bookings-and-departures"
- **create-and-edit-trip** — shares entity "Trip" with "prepare-bookings-and-departures"
- **export-trip-and-save-journal** — shares entity "Trip" with "prepare-bookings-and-departures"
- **follow-stops-and-record-visits** — shares entity "Stop" with "prepare-bookings-and-departures"
- **install-work-offline-and-update** — shares entity "Trip" with "prepare-bookings-and-departures"
- **sync-devices-and-resolve-conflicts** — shares entity "Trip" with "prepare-bookings-and-departures"

**What the agent reported:**

## prepare-bookings-and-departures — truth-proposed

The covered ground ride now edits its own timetable, with the shared purchase separate. Manage shows document uses and guards replacement and deletion. The proposal maps the writer, UI and sync tests.

## record-and-review-expenses — truth-proposed

Pays for checks current coverage inside the save transaction and preserves a refused draft. The proposal maps the named browser case.

## research-and-revise-trip-plan — unchanged

The shared needs file still exposes the same ticket and departure identity interfaces to plan revision. The edited branches handle ground coverage and booking saves; plan parsing and revision writes do not use those branches.

## back-up-and-restore-device — unchanged

Originals and link decisions retain the existing ZIP format, tombstones and add-only recovery. The targeted earlier-ZIP and deleted-original restore cases exercised these paths.

## capture-moments-and-photos — unchanged

The new actions require a receipt in its original trip and operate on private document links. Moment and trip photograph writers keep their existing paths.

## compare-travel-costs — unchanged

The purchase and its price stay in the original expense. Existing coverage-based and legacy-return fare attribution passed the named cost case.

## consider-destinations-and-choose-trip — unchanged

Option and quote inputs, parties, chosen routes and prices keep their existing data. The booking changes affect the selected ground ride and its own purchase.

## create-and-edit-trip — unchanged

Trip and city plans still use their existing fields. The return journey proves an Edit trip timetable prefills the booking and that saving the return leaves the outbound intact.

## export-trip-and-save-journal — unchanged

Both originals retain the private receipt kind. The format, journal and trip-pack filters are unchanged and the document journey verifies private bytes and backup links.

## follow-stops-and-record-visits — unchanged

Stop booking and time or visit writes retain their existing branch. Booking document matches still use the same trip and Stop identity checks.

## install-work-offline-and-update — unchanged

The same original viewer opens corrected bytes offline; production update and cold offline cases remain required. No service worker application code changed.

## sync-devices-and-resolve-conflicts — unchanged

Replacement uses existing immutable originals and link decisions. The named two-device and baseline writer cases cover partial uploads, retry, concurrent reuse and write-back.

## Read these claims with this in mind

- **back-up-and-restore-device** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts
- **capture-moments-and-photos** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts
- **create-and-edit-trip** — reported unaffected, but its own mapped tests changed here: tests/e2e/booking-workflow.spec.ts
- **sync-devices-and-resolve-conflicts** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts

A test can change for refactoring or coverage without any behaviour change, and
behaviour can change without a test moving — so this decides nothing. It is here
because a reviewer weighing "unaffected" should be weighing it against this.


**Gaps between detected and reported:**

_None — the report matches what was detected._

## Flow truth this change touches

### prepare-bookings-and-departures — Works now (update proposed)

Proposed step changes:
  Systema Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
    Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals, with the traveller's own list (Getting ready) under the derived lines in the same card: Add is always offered, the list opens a week before the recorded start, including a date-only trip and folds from the trip's start — setting off for a booked ride to the airport or station that meets the departure buffer, or leaving home, or the first day in the zone that supplied it — also while the page stays open; a line just added shows the list until the next return to the app or that start, and a reword under way keeps it in view. Tickets and documents is open before the trip and folded from the same start. The departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home. A timed return alone supplies no start. A timed ride advances the fold only when the corresponding transfer is booked or paid.
    Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved; a fold or unfold of the traveller's own is kept for the session.
− Traveller Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt.
−   Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is.
−   Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied.
+ Traveller Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt. Open either direction of a shared ground return to edit that ride, and use Open shared ticket to edit the purchase.
+   Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is. The covered ride shows its own departure and arrival and can open the shared documents.
+   Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied. A ride-only edit changes its own timetable. One original purchase continues to cover both directions while booked or paid; a separately held ticket keeps its own direction.
  Traveller Mark check-in or preparation items, add, reword or delete personal items, or put irrelevant ones aside.
    Shows: The remaining preparation updates; the derived lines' count and states never change; adding or rewording onto a line already there is refused by name, and a failed save (the trip deleted elsewhere) says so and keeps the typed text. Unsaved Add and reword text is kept for the session and is where it was on return; a reword whose line another device changes keeps its words, to add as a line of their own; a trip a sync deletes leaves them on the trip list to copy or dismiss. A tick, skip, restore, delete or reword aimed at a removed line or its replacement in another section is refused. A suggestion keeps other typed words in place. A pending Add, reword or recovery save leaves newer input available. Tick, skip and restore check that the rule still applies to the stored legs. Finish or cancel an open reword before starting another, including during recovery.
    Changes: Preparation choices are written to the trip as stored, so quick ticks or an intervening sync never undo each other; Trip.prep keeps its shape; a personal line never writes an expense, quote or booking reference; check-in persists on the departure; unsaved words stay on this device for the session, never synced or backed up.
+ Traveller Use Manage on a saved file in Tickets and documents to review its uses, match it, take it off a place, replace it, or confirm deletion.
+   Shows: The list shows where the file is used. After replacement both files remain available with the trip and the new file serves the checked matches.
+   Changes: Replacement adds a new private original and moves the current matches in one transaction. A stale selection or failed write leaves the earlier file and matches intact. Confirmed deletion applies to the selected original and its current uses.

Touchpoints: src/components/tabs/PlanTab.svelte, src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/PersonalPrep.svelte, src/components/NextDeparture.svelte, src/components/TripDocuments.svelte, src/components/AttachmentViewer.svelte, src/lib/needs.ts, src/lib/prep.ts, src/lib/readiness.ts, src/lib/quotes.ts, src/lib/attachments.ts, src/lib/db.ts, src/routes/Home.svelte, src/lib/trip-shape.ts

Evidence: 3 steps: 3 manually verified

### record-and-review-expenses — Works now (update proposed)

Proposed step changes:
  Traveller Enter an amount, choose a purchase template, category or a description used before, and confirm city or whole-trip scope.
    Shows: The sheet supplies relevant defaults, recent descriptions for that heading and editable details.
    Changes: The purchase remains a draft; a reused description is copied, not shared.
− Traveller Save the purchase with any receipts or saved documents and the booking it pays for, reviewing any duplicate warning.
−   Shows: The expense appears or the draft remains with an error; missing rates are labelled pending; its documents open from it, offline.
−   Changes: Expense, new documents and links save together; a manual GBP amount is retained; deleting the expense leaves its documents with the trip.
+ Traveller Save the purchase with any receipts or saved documents and the booking it pays for, reviewing any duplicate warning.
+   Shows: The expense appears or the draft remains with an error; missing rates are labelled pending; its documents open from it, offline. If the chosen journey became covered by another purchase while the draft was open, the sheet explains why and keeps the draft.
+   Changes: Expense, new documents and links save together; a manual GBP amount is retained; deleting the expense leaves its documents with the trip. A covered journey cannot receive a second payment through a stale booking choice.
  Systema Show real spending totals and resolve pending conversion when rates become available.
    Shows: Unpriced entries are counted separately from priced totals.
    Changes: Rate resolution changes only the still-matching pending expense; estimates remain separate from spending.

Touchpoints: src/components/ExpenseCapture.svelte, src/components/tabs/ExpensesTab.svelte, src/components/Keypad.svelte, src/lib/expenses.ts, src/lib/expense-defaults.ts, src/lib/money.ts, src/lib/fx.ts, src/lib/photos.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### research-and-revise-trip-plan — Works now

Touchpoints: src/routes/PromptBuilder.svelte, src/components/tabs/PlanTab.svelte, src/components/PastePlanDialog.svelte, src/components/PlanRevision.svelte, src/lib/prompt.ts, src/lib/plan-revision.ts, src/lib/stops.ts, src/lib/headings.ts, src/lib/copy.svelte.ts, src/lib/db.ts, src/lib/needs.ts, src/lib/markdown.ts

Evidence: 3 steps: 3 code inferred

## Also look for

- Anything outside the contract's scope or non-goals.
- Silent failures, swallowed errors, missing edge cases.
- Secrets, unsafe defaults, and anything risky for the tier.

## The builder's family proof plan

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Close each family in this round

Independently probe the user-visible result on this patch. For subtle work,
derive a sibling case the builder's test could miss, including after a redesign.
A bound Check tells you which configured checks passed. Judge the current
behaviour even when the builder and the earlier reviewer agree.
Missing or inadequate material evidence is a finding.
Accept equivalent usable evidence from any committed location.

A counterexample is one instance of an invariant. For every finding: name the
invariant it breaks (its family), sweep the repository for every instance of
that invariant — each consumer, sibling function and caller, not only this
diff — and list every instance you found plus the consumers you checked and
found clean. One round that names the whole family saves a round per instance.

## How to finish

Review only — change no files, run no fixes, write no records. Verify builder
claims and earlier findings on the current patch.

End your reply with exactly `SAFE TO SEAL` or `DO NOT SEAL` on its own
final line, and say why. That is a recommendation to the owner, who records
the outcome — sealing is never the reviewer's to do.

If your verdict is `DO NOT SEAL`, make the hand-off self-contained: save your findings as ONE JSON array to EXACTLY this reserved file — if you are a Claude Code session, this lane's own scope hook allows writing only this one path outside the lane, so it is also the only place you CAN write it (a reviewer on a different provider's own sandbox is not covered by this):

`/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261225-make-ticket-changes-safe-and-verify-syst-2539/findings.json`

with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Then report two things verbatim: the exact temporary file path, and the exact command, using this change's own contract id (shown above as **Contract**): `prismatica seal <id> --request-changes --findings <that path>`. The owner should never have to reconstruct that JSON from your prose by hand.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
