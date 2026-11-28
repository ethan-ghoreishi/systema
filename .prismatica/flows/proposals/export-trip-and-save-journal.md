---
id: export-trip-and-save-journal
proposalType: update
reason: Journal photographs open enlarged and close back to the same place; CSV
  text that a spreadsheet would run is exported as literal text.
proposedBy: agent
createdAt: 2026-11-25T22:12:21.100Z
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
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Traveller
      action: Write a journal externally, paste it and save.
      shows: Success or failure is reported; clearing a saved journal asks for
        confirmation.
      changes: Journal text is stored on the trip.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-09T20:02:18.467Z
        commit: 9a9c14c9e3e85cf5878e450fa2be786cd068fea8
    - actor: Traveller
      action: Open Journal on the Plan tab and tap a photograph.
      shows: Rendered journal, matched photographs, remaining gallery and available
        route pins appear; a tapped photograph opens enlarged and closes back to
        the same place.
      changes: Completed trips with a journal open on their remembered or default
        journal view.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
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
---

# Proposed update: Export a trip and save its journal

_Proposed by agent · Works now_

**Reason:** Journal photographs open enlarged and close back to the same place; CSV text that a spreadsheet would run is exported as literal text.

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

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, truth.needs, truth.variations, truth.rules, truth.involves, mechanics.touchpoints, mechanics.routes, mechanics.components, mechanics.entities, mechanics.tests

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=61ccf8546c3cc65e truth.goal=07c7e36d69e56d2d truth.startsWhen=9557d9a4addf88e8 truth.needs=4f53cda18c2baa0c truth.steps=ddfd41f2c55e86bc truth.endsWith=f0de3e8bb0b58275 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=05a4b3c49e72fea8 mechanics.routes=ecc2cfefc8e76d8b mechanics.components=5ad82edfbe02dfca mechanics.entities=cf0c5f7178e7c17d mechanics.tests=2c5e883244faf803 -->
