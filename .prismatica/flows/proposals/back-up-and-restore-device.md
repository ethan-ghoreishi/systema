---
id: back-up-and-restore-device
proposalType: update
reason: Describe the evidence available after a Finder destination restore.
proposedBy: agent
createdAt: 2026-12-10T20:09:10.468Z
status: works
presentation:
  title: Back up and restore a device
  journey: Travel
  order: 8
truth:
  goal: Download a full backup and restore missing records without replacing
    existing work.
  startsWhen: The traveller opens Settings to download or restore a backup.
  needs: []
  steps:
    - actor: Traveller
      action: Download a full backup ZIP and save it off the device.
      shows: A download contains records, photo and document files, with progress, any
        damaged local copy named and left out, or a failure message.
      changes: Only the local file-backup marker changes.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Traveller
      action: Select a ZIP or legacy JSON backup.
      shows: Validation and a preview show what would be added, including files that
        are not the recorded originals and originals to fetch from the NAS;
        damaged input is refused before writes.
      changes: The preview adds no records.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Traveller
      action: Confirm Restore these records, optionally enabling fill-empty-fields
        separately.
      shows: Added records, preserved differences, missing or damaged files and a
        part-way stop are reported.
      changes: Missing IDs and document links are added; only verified originals are
        stored; matching records remain, with blank fields filled only when
        explicitly requested; originals the backup lists without files stay
        outstanding until fetched.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
  endsWith: A separate backup is available and a validated restore preserves
    existing records.
  variations:
    - name: Restore Finder destinations
      differs: Restoring pre-tidy destinations into a device that holds the tidy
        record lets you replay without appending already held entries. A fresh
        restore carries the saved research and options. A trip link stays as
        saved if the store lacks evidence of its option move.
      status: works
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/routes/Settings.svelte
    - src/lib/export.ts
    - src/lib/backup-validation.ts
    - src/lib/zip.ts
    - src/lib/photos.ts
    - src/lib/db.ts
  routes:
    - "#/settings"
  components:
    - src/routes/Settings.svelte
  entities:
    - Trip
    - City
    - Stop
    - Moment
    - Expense
    - Photo
    - Opportunity
  tests:
    - file: tests/e2e/backup.spec.ts
      steps: []
    - file: tests/e2e/roundtrip.spec.ts
      steps: []
---

# Proposed update: Back up and restore a device

_Proposed by agent · Works now_

**Reason:** Describe the evidence available after a Finder destination restore.

## Goal

Download a full backup and restore missing records without replacing existing work.

## Starts when

The traveller opens Settings to download or restore a backup.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Download a full backup ZIP and save it off the device.
   - Shows: A download contains records, photo and document files, with progress, any damaged local copy named and left out, or a failure message.
   - Changes: Only the local file-backup marker changes.

2. **Traveller** Select a ZIP or legacy JSON backup.
   - Shows: Validation and a preview show what would be added, including files that are not the recorded originals and originals to fetch from the NAS; damaged input is refused before writes.
   - Changes: The preview adds no records.

3. **Traveller** Confirm Restore these records, optionally enabling fill-empty-fields separately.
   - Shows: Added records, preserved differences, missing or damaged files and a part-way stop are reported.
   - Changes: Missing IDs and document links are added; only verified originals are stored; matching records remain, with blank fields filled only when explicitly requested; originals the backup lists without files stay outstanding until fetched.

## Ends with

A separate backup is available and a validated restore preserves existing records.

## Variations

- **Restore Finder destinations** — Restoring pre-tidy destinations into a device that holds the tidy record lets you replay without appending already held entries. A fresh restore carries the saved research and options. A trip link stays as saved if the store lacks evidence of its option move. _(Works now)_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, mechanics.touchpoints, mechanics.routes, mechanics.components, mechanics.entities, mechanics.tests

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=2f14370fd5084ed4 truth.goal=e680c9c4c2479dc0 truth.startsWhen=b6fe0ba203a61d64 truth.needs=4f53cda18c2baa0c truth.steps=6a97910eea920f96 truth.endsWith=4bb54960f737517d truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=1737f75fcfaa0359 mechanics.routes=821b0aecdf8a0322 mechanics.components=d7a5bc954497c79e mechanics.entities=9910af61a7d14a06 mechanics.tests=dbe6df5a57d60eeb -->
