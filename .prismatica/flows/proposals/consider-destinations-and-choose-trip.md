---
id: consider-destinations-and-choose-trip
proposalType: update
reason: A JupyterLab Tab-view Finder copy now reads as the file does, and Home
  offers a confirmed tidy of destinations an older copy filed under row numbers,
  keeping every option id and note and repairing a late choice from another
  device (change 20261209-revise-one-city-safely-tidy-finder-dupli-1aca).
proposedBy: agent
createdAt: 2026-12-10T14:19:39.364Z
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
      shows: Destinations and selected options appear under Considering; a copy from
        JupyterLab's Tab or Comma view reads as the saved file does; a table
        that cannot be lined up, a tab left inside a comma-split cell, or
        settings that cannot be read, is refused and named; rows already listed
        are marked.
      changes: Local opportunities and options are created or refreshed without
        duplicates.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-10T00:00:00.000Z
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
  variations:
    - name: Tidy numbered destinations
      differs: When destinations carry a copied row number before the city
        ("31\tNantes"), or a trip chosen on another device still names a
        destination tidied away since, Home offers Tidy destinations; once
        confirmed, one transaction makes each city one destination in the same
        non-blank country only (the oldest record, renamed), keeping every
        option with its own id and note (an exact copy too, which another device
        may have chosen), appending each distinct research text once, compared
        as whole paragraphs, and relinking every trip to its chosen option; an
        id held with different content is kept under an id derived from its
        record, so a restored or synced record maps to it again. A late trip is
        relinked keeping its option id. A second tidy, or one after a restore
        brings a numbered record back, adds nothing, and the result syncs as
        ordinary edits.
      status: works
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
    - file: tests/unit/options.test.ts
      steps:
        - 1
---

# Proposed update: Compare options and choose a trip

_Proposed by agent · Works now_

**Reason:** A JupyterLab Tab-view Finder copy now reads as the file does, and Home offers a confirmed tidy of destinations an older copy filed under row numbers, keeping every option id and note and repairing a late choice from another device (change 20261209-revise-one-city-safely-tidy-finder-dupli-1aca).

## Goal

Turn destination research and travel options into a trip while retaining alternatives.

## Starts when

The traveller opens Considering on Home or adds a Finder search.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
   - Shows: Destinations and selected options appear under Considering; a copy from JupyterLab's Tab or Comma view reads as the saved file does; a table that cannot be lined up, a tab left inside a comma-split cell, or settings that cannot be read, is refused and named; rows already listed are marked.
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

- **Tidy numbered destinations** — When destinations carry a copied row number before the city ("31\tNantes"), or a trip chosen on another device still names a destination tidied away since, Home offers Tidy destinations; once confirmed, one transaction makes each city one destination in the same non-blank country only (the oldest record, renamed), keeping every option with its own id and note (an exact copy too, which another device may have chosen), appending each distinct research text once, compared as whole paragraphs, and relinking every trip to its chosen option; an id held with different content is kept under an id derived from its record, so a restored or synced record maps to it again. A late trip is relinked keeping its option id. A second tidy, or one after a restore brings a numbered record back, adds nothing, and the result syncs as ordinary edits. _(Works now)_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** nothing

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=f3efbf8347b99d0b truth.goal=1c5de3c66b8bc998 truth.startsWhen=c56550d14e0053b9 truth.needs=4f53cda18c2baa0c truth.steps=a48ce993bb1b85ee truth.endsWith=6bacbddf8fbd5aa6 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=713847add1d18948 mechanics.routes=15d28467b776c63c mechanics.components=7ca0e51499145242 mechanics.entities=2c877f3d8903f6d0 mechanics.tests=a5079ef4182e8476 -->
