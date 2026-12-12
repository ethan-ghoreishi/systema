---
id: sync-devices-and-resolve-conflicts
createdAt: 2026-11-09T14:20:02.154Z
status: works
presentation:
  title: Sync devices and review conflicts
  journey: Travel
  order: 9
truth:
  goal: Share changes through the configured NAS and retain conflicting edits for
    review.
  startsWhen: A configured device starts automatic or manual sync, including when
    the app returns to the foreground and the last attempt is over about a
    minute old.
  needs:
    - A reachable compatible NAS receiver with a token of the owner’s choosing,
      with URL and token configured separately on each device.
  steps:
    - actor: Systema
      action: Validate the remote snapshot, upload eligible photos and documents,
        download verified originals and merge against shared history.
      shows: Settings reports progress, connection failures, partial photo success and
        originals still to arrive; open screens show merged changes from other
        devices without a tap.
      changes: Record changes merge transactionally with coupled fields kept together;
        a fresh device merges before pushing; originals the NAS lists but this
        device lacks stay in what it sends.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-11T01:14:33.181Z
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
approval:
  hash: 051e83595109a7509c377d2576119a094bd3017481dd15c0a7149ddf9d28786c
  at: 2026-12-12T16:46:36.104Z
  by: owner
  signature: n/8dC+whPxOAFBMEPvWNE4KD9DtbI4GirmysHb9LB/37PXSXJXMT3t11slK2G2alLP5JMZpuzPCjNq/4tVRYAQ==
  publicKey: |
    -----BEGIN PUBLIC KEY-----
    MCowBQYDK2VwAyEAxxaiErDKWXw9qQrVISVCyYQrsfvEEbOKmcLKt92Rkro=
    -----END PUBLIC KEY-----
---

# Sync devices and review conflicts

_Works now · approved 2026-12-12T16:46:36.104Z by owner (signed)_

## Goal

Share changes through the configured NAS and retain conflicting edits for review.

## Starts when

A configured device starts automatic or manual sync, including when the app returns to the foreground and the last attempt is over about a minute old.

## Needs first

- A reachable compatible NAS receiver with a token of the owner’s choosing, with URL and token configured separately on each device.

## Steps

1. **Systema** Validate the remote snapshot, upload eligible photos and documents, download verified originals and merge against shared history.
   - Shows: Settings reports progress, connection failures, partial photo success and originals still to arrive; open screens show merged changes from other devices without a tap.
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

