---
id: consider-destinations-and-choose-trip
createdAt: 2026-11-09T14:20:02.154Z
status: works
presentation:
  title: Compare options and choose a trip
  journey: Travel
  order: 0
truth:
  goal: Turn destination research and travel options into a trip while retaining
    alternatives.
  startsWhen: The traveller opens Considering on Home or adds a Finder search.
  needs: []
  steps:
    - actor: Traveller
      action: Add a destination manually, or pick or paste Finder results with
        optional search settings, and select rows.
      shows: Destinations and selected options appear under Considering; a table that
        cannot be lined up, or settings that cannot be read, is refused and
        named; rows already listed are marked.
      changes: Local opportunities and options are created or refreshed without
        duplicates.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:03.986Z
        commit: a85f557a5cb5dca5173e640b577515611d468d6b
    - actor: Traveller
      action: Open a destination, edit research or options (a link alone is enough to
        start one) and compare by fare or by estimate.
      shows: Each option shows its fare per person as quoted, then a separately
        labelled estimate built from recorded history and allowances;
        incomplete, stale, tied and blocked options and changed assumptions are
        said plainly, and the figures behind a fare/estimate reversal are
        available.
      changes: Research and option edits persist locally; an edit drops the search
        figures its inputs no longer match.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:03.986Z
        commit: a85f557a5cb5dca5173e640b577515611d468d6b
    - actor: Traveller
      action: Choose an option.
      shows: A linked trip appears with known facts and a list of details still to
        add.
      changes: Trip and cities are created; quotes remain separate from payments, and
        research and alternatives remain.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:03.986Z
        commit: a85f557a5cb5dca5173e640b577515611d468d6b
  endsWith: A linked trip is available for planning without losing the research
    behind the choice.
  variations: []
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/routes/Home.svelte
    - src/routes/Opportunity.svelte
    - src/components/FinderImport.svelte
    - src/components/OptionEditor.svelte
    - src/lib/options.ts
    - src/lib/opportunities.ts
    - src/lib/insights.ts
    - src/lib/db.ts
  routes:
    - "#/"
    - "#/opp/:id"
  components:
    - src/routes/Home.svelte
    - src/routes/Opportunity.svelte
    - src/components/FinderImport.svelte
    - src/components/OptionEditor.svelte
  entities:
    - Opportunity
    - TripOption
    - Trip
    - City
    - Expense
  tests:
    - file: tests/e2e/opportunities.spec.ts
      steps: []
approval:
  hash: 1ee57b7a01cf68ae412fb500704df691edeb5741c7287cfcaecc5cd87e17ced9
  at: 2026-11-28T02:01:22.646Z
  by: owner
  signature: T5Kgsg+sAcZrC9X7Ocpz5T1lrLVtjdW6ZL3/eT+VxWxyA7QVTHraLTSsni7ZOA7CKD8vpLJ3bS7cwqgnklPODQ==
  publicKey: |
    -----BEGIN PUBLIC KEY-----
    MCowBQYDK2VwAyEAxxaiErDKWXw9qQrVISVCyYQrsfvEEbOKmcLKt92Rkro=
    -----END PUBLIC KEY-----
---

# Compare options and choose a trip

_Works now · approved 2026-11-28T02:01:22.646Z by owner (signed)_

## Goal

Turn destination research and travel options into a trip while retaining alternatives.

## Starts when

The traveller opens Considering on Home or adds a Finder search.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
   - Shows: Destinations and selected options appear under Considering; a table that cannot be lined up, or settings that cannot be read, is refused and named; rows already listed are marked.
   - Changes: Local opportunities and options are created or refreshed without duplicates.

2. **Traveller** Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
   - Shows: Each option shows its fare per person as quoted, then a separately labelled estimate built from recorded history and allowances; incomplete, stale, tied and blocked options and changed assumptions are said plainly, and the figures behind a fare/estimate reversal are available.
   - Changes: Research and option edits persist locally; an edit drops the search figures its inputs no longer match.

3. **Traveller** Choose an option.
   - Shows: A linked trip appears with known facts and a list of details still to add.
   - Changes: Trip and cities are created; quotes remain separate from payments, and research and alternatives remain.

## Ends with

A linked trip is available for planning without losing the research behind the choice.

## Variations

_none_

## Rules

_none stated_

## Involves

_not specified_
