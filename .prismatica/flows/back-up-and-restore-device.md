---
id: back-up-and-restore-device
createdAt: 2026-11-09T14:20:02.154Z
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
  variations: []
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
approval:
  hash: 56c8300bc4416a03a39484d47520b86922cb968487048f5b466e3294ae751587
  at: 2026-11-28T02:01:22.629Z
  by: owner
  signature: B0yGUGNSUywZ2NrQxqZUTwuo+Ql7giImzrkISRJ3Bhj80cn8Nv5j/C+MdV3Gp+vNF9EXL3WCOO0MuDnadgo7BQ==
  publicKey: |
    -----BEGIN PUBLIC KEY-----
    MCowBQYDK2VwAyEAxxaiErDKWXw9qQrVISVCyYQrsfvEEbOKmcLKt92Rkro=
    -----END PUBLIC KEY-----
---

# Back up and restore a device

_Works now · approved 2026-11-28T02:01:22.629Z by owner (signed)_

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

_none_

## Rules

_none stated_

## Involves

_not specified_

