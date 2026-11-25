---
id: sync-devices-and-resolve-conflicts
proposalType: update
reason: Downloads are verified, outstanding originals stay listed through any
  push, coupled fields merge whole, repeated refusals and lost replies are
  reported honestly, conflicts are never applied over newer edits, and the
  receiver refuses a token nobody set.
proposedBy: agent
createdAt: 2026-11-25T22:12:21.100Z
status: works
presentation:
  title: Sync devices and review conflicts
  journey: Travel
  order: 9
truth:
  goal: Share changes through the configured NAS and retain conflicting edits for
    review.
  startsWhen: A configured device starts automatic or manual sync.
  needs:
    - A reachable compatible NAS receiver with a token of the owner’s choosing,
      with URL and token configured separately on each device.
  steps:
    - actor: Systema
      action: Validate the remote snapshot, upload eligible photos and documents,
        download verified originals and merge against shared history.
      shows: Settings reports progress, connection failures, partial photo success and
        originals still to arrive.
      changes: Record changes merge transactionally with coupled fields kept together;
        a fresh device merges before pushing; originals the NAS lists but this
        device lacks stay in what it sends.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Systema
      action: Push a changed merged snapshot, retrying once when the receiver reports
        a newer snapshot.
      shows: Sync distinguishes success, partial photo uploads, failure, a second
        refusal (not finished) and a lost reply (not confirmed).
      changes: Sync history advances only after accepted writes; idle sync creates no
        snapshot.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Traveller
      action: Review edits made on two devices and choose the version to keep.
      shows: Settings presents both versions of a recorded conflict, and refuses one
        that no longer matches what is in place.
      changes: The selected resolution participates in subsequent sync.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Traveller
      action: Check the NAS copy, retry failed photos or stop looking for an original.
      shows: Health checks identify missing, damaged or failed files.
      changes: Available missing photos can be queued again; snapshot absence alone
        never removes photos; giving one up is a deletion that syncs.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
  endsWith: Devices converge through the NAS and conflicting edits remain reviewable.
  variations: []
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/routes/Settings.svelte
    - src/components/ConflictList.svelte
    - src/lib/nas.svelte.ts
    - src/lib/sync.ts
    - src/lib/conflicts.ts
    - src/lib/backup-validation.ts
    - src/lib/settings.ts
    - src/lib/export.ts
    - src/lib/db.ts
    - nas/systema-backup.php
  routes:
    - "#/settings"
  components:
    - src/routes/Settings.svelte
    - src/components/ConflictList.svelte
  entities:
    - Trip
    - City
    - Stop
    - Moment
    - Expense
    - Photo
    - Opportunity
    - ConflictRecord
  tests:
    - file: tests/e2e/sync.spec.ts
      steps: []
    - file: tests/e2e/roundtrip.spec.ts
      steps: []
---

# Proposed update: Sync devices and review conflicts

_Proposed by agent · Works now_

**Reason:** Downloads are verified, outstanding originals stay listed through any push, coupled fields merge whole, repeated refusals and lost replies are reported honestly, conflicts are never applied over newer edits, and the receiver refuses a token nobody set.

## Goal

Share changes through the configured NAS and retain conflicting edits for review.

## Starts when

A configured device starts automatic or manual sync.

## Needs first

- A reachable compatible NAS receiver with a token of the owner’s choosing, with URL and token configured separately on each device.

## Steps

1. **Systema** Validate the remote snapshot, upload eligible photos and documents, download verified originals and merge against shared history.
   - Shows: Settings reports progress, connection failures, partial photo success and originals still to arrive.
   - Changes: Record changes merge transactionally with coupled fields kept together; a fresh device merges before pushing; originals the NAS lists but this device lacks stay in what it sends.

2. **Systema** Push a changed merged snapshot, retrying once when the receiver reports a newer snapshot.
   - Shows: Sync distinguishes success, partial photo uploads, failure, a second refusal (not finished) and a lost reply (not confirmed).
   - Changes: Sync history advances only after accepted writes; idle sync creates no snapshot.

3. **Traveller** Review edits made on two devices and choose the version to keep.
   - Shows: Settings presents both versions of a recorded conflict, and refuses one that no longer matches what is in place.
   - Changes: The selected resolution participates in subsequent sync.

4. **Traveller** Check the NAS copy, retry failed photos or stop looking for an original.
   - Shows: Health checks identify missing, damaged or failed files.
   - Changes: Available missing photos can be queued again; snapshot absence alone never removes photos; giving one up is a deletion that syncs.

## Ends with

Devices converge through the NAS and conflicting edits remain reviewable.

## Variations

_none_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, truth.variations, truth.rules, truth.involves, mechanics.touchpoints, mechanics.routes, mechanics.components, mechanics.entities, mechanics.tests

**Removes from the current Flow (deliberately — approving drops these):**
- truth.needs: A reachable compatible NAS receiver, with URL and token configured separately on each device.

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=7171cb30cfa1d6b1 truth.goal=24dab71f0860290a truth.startsWhen=a7b17bbc4afeb6be truth.needs=d960d85a81f5f4e4 truth.steps=95f035ab3853d329 truth.endsWith=ae9d85c779fb4648 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=af04ef18c691fe69 mechanics.routes=821b0aecdf8a0322 mechanics.components=4333d7cb5fd2561b mechanics.entities=0a574d3094241916 mechanics.tests=8c0e30141a307545 -->
