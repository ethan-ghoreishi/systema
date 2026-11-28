---
id: export-trip-and-save-journal
createdAt: 2026-11-09T14:20:02.154Z
status: works
presentation:
  title: Export a trip and save its journal
  journey: Travel
  order: 7
truth:
  goal: Take records out of Systema and keep a finished journal with the trip.
  startsWhen: The traveller opens the Export tab.
  needs: []
  steps:
    - actor: Traveller
      action: Download the trip pack, expense CSV or numbered photographs, or copy a
        journaling prompt.
      shows: Portable files or a copy or share fallback are offered; private documents
        are never included.
      changes: Source records stay on the device; text that a spreadsheet would run is
        written as literal text.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:23.809Z
        commit: 6a6eb083886cece4ab22fec4791645e29288bb23
    - actor: Traveller
      action: Write a journal externally, paste it and save.
      shows: Success or failure is reported; clearing a saved journal asks for
        confirmation.
      changes: Journal text is stored on the trip.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:23.809Z
        commit: 6a6eb083886cece4ab22fec4791645e29288bb23
    - actor: Traveller
      action: Open Journal on the Plan tab and tap a photograph.
      shows: Rendered journal, matched photographs, remaining gallery and available
        route pins appear; a tapped photograph opens enlarged and closes back to
        the same place.
      changes: Completed trips with a journal open on their remembered or default
        journal view.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:23.809Z
        commit: 6a6eb083886cece4ab22fec4791645e29288bb23
  endsWith: Portable records are available and the saved journal can be read with
    the photographs.
  variations: []
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/components/tabs/ExportTab.svelte
    - src/components/tabs/PlanTab.svelte
    - src/components/JournalView.svelte
    - src/lib/export.ts
    - src/lib/csv.ts
    - src/lib/journal.ts
    - src/lib/markdown.ts
    - src/lib/download.ts
    - src/lib/copy.svelte.ts
    - src/lib/db.ts
  routes:
    - "#/trip/:id/export"
    - "#/trip/:id/plan"
  components:
    - src/components/tabs/ExportTab.svelte
    - src/components/tabs/PlanTab.svelte
    - src/components/JournalView.svelte
  entities:
    - Trip
    - City
    - Stop
    - Moment
    - Expense
    - Photo
  tests:
    - file: tests/e2e/moments.spec.ts
      steps: []
    - file: tests/e2e/expenses.spec.ts
      steps: []
    - file: tests/e2e/maps.spec.ts
      steps: []
approval:
  hash: 5a69cca7db774a55f10b0b712dc6f4c01ef6cb27b567799218fc9dcce86cfd8c
  at: 2026-11-28T02:01:22.665Z
  by: owner
  signature: u+WBoYkNEEhgjWMRDEice4I2YNpNll2BhVO3t868IT4u1CJmsONUu+jHp+9Fk4y/3qW7qiMrq49iTnw1Ip+YCQ==
  publicKey: |
    -----BEGIN PUBLIC KEY-----
    MCowBQYDK2VwAyEAxxaiErDKWXw9qQrVISVCyYQrsfvEEbOKmcLKt92Rkro=
    -----END PUBLIC KEY-----
---

# Export a trip and save its journal

_Works now · approved 2026-11-28T02:01:22.665Z by owner (signed)_

## Goal

Take records out of Systema and keep a finished journal with the trip.

## Starts when

The traveller opens the Export tab.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Download the trip pack, expense CSV or numbered photographs, or copy a journaling prompt.
   - Shows: Portable files or a copy or share fallback are offered; private documents are never included.
   - Changes: Source records stay on the device; text that a spreadsheet would run is written as literal text.

2. **Traveller** Write a journal externally, paste it and save.
   - Shows: Success or failure is reported; clearing a saved journal asks for confirmation.
   - Changes: Journal text is stored on the trip.

3. **Traveller** Open Journal on the Plan tab and tap a photograph.
   - Shows: Rendered journal, matched photographs, remaining gallery and available route pins appear; a tapped photograph opens enlarged and closes back to the same place.
   - Changes: Completed trips with a journal open on their remembered or default journal view.

## Ends with

Portable records are available and the saved journal can be read with the photographs.

## Variations

_none_

## Rules

_none stated_

## Involves

_not specified_
