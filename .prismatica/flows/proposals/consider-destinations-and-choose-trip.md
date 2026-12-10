---
id: consider-destinations-and-choose-trip
proposalType: update
reason: A JupyterLab copy, Tab or Comma view, reads as the saved file does, a
  note over several lines included, and a stray or incomplete row is refused by
  number rather than skipped. Tidy destinations keeps every option (a different
  one under a taken id moves to an id derived from its record), keeps research
  entry by entry, and relinks a trip only when its city and flight agree —
  through offline choices and edits, a failed write and a restore (change
  20261209-revise-one-city-safely-tidy-finder-dupli-1aca).
proposedBy: agent
createdAt: 2026-12-10T19:14:26.462Z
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
        JupyterLab's Tab or Comma view reads as the saved file does, a note over
        several lines included; a table that cannot be lined up, a Tab-view line
        without its row number, a tab left inside a comma-split cell, a row with
        no city or outbound date, or settings that cannot be read, is refused
        and named by line or row, and no row is skipped; rows already listed are
        marked.
      changes: Local opportunities and options are created or refreshed without
        duplicates.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-10T19:10:00.000Z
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
      differs: "When destinations carry a copied row number before the city
        (\"31\\tNantes\"), or a trip chosen on another device still names a
        destination tidied away since, Home offers Tidy destinations; once
        confirmed, one transaction makes each city one destination in the same
        non-blank country only (the oldest record, renamed). Every option stays
        with its own note: an exact copy keeps its id (another device may have
        chosen it), and a different option under an id already held moves to an
        id derived from its record (and a counter, if that is taken too), so a
        restored or synced record maps to it again. Research is kept entry by
        entry, each once, with a ⁂ line between entries. A trip follows its
        chosen option only when one destination holds it, the trip goes to that
        city, and its outbound date, hub and flight are the option's; otherwise
        its link is left as it was. An option chosen or edited offline, or
        research added, on a record the tidy removed comes back with the next
        sync and is tidied the same way, as is a backup from before the tidy
        once restored; a write that fails part-way changes nothing, a second
        tidy adds nothing, and the result syncs as ordinary edits."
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

**Reason:** A JupyterLab copy, Tab or Comma view, reads as the saved file does, a note over several lines included, and a stray or incomplete row is refused by number rather than skipped. Tidy destinations keeps every option (a different one under a taken id moves to an id derived from its record), keeps research entry by entry, and relinks a trip only when its city and flight agree — through offline choices and edits, a failed write and a restore (change 20261209-revise-one-city-safely-tidy-finder-dupli-1aca).

## Goal

Turn destination research and travel options into a trip while retaining alternatives.

## Starts when

The traveller opens Considering on Home or adds a Finder search.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
   - Shows: Destinations and selected options appear under Considering; a copy from JupyterLab's Tab or Comma view reads as the saved file does, a note over several lines included; a table that cannot be lined up, a Tab-view line without its row number, a tab left inside a comma-split cell, a row with no city or outbound date, or settings that cannot be read, is refused and named by line or row, and no row is skipped; rows already listed are marked.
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

- **Tidy numbered destinations** — When destinations carry a copied row number before the city ("31\tNantes"), or a trip chosen on another device still names a destination tidied away since, Home offers Tidy destinations; once confirmed, one transaction makes each city one destination in the same non-blank country only (the oldest record, renamed). Every option stays with its own note: an exact copy keeps its id (another device may have chosen it), and a different option under an id already held moves to an id derived from its record (and a counter, if that is taken too), so a restored or synced record maps to it again. Research is kept entry by entry, each once, with a ⁂ line between entries. A trip follows its chosen option only when one destination holds it, the trip goes to that city, and its outbound date, hub and flight are the option's; otherwise its link is left as it was. An option chosen or edited offline, or research added, on a record the tidy removed comes back with the next sync and is tidied the same way, as is a backup from before the tidy once restored; a write that fails part-way changes nothing, a second tidy adds nothing, and the result syncs as ordinary edits. _(Works now)_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** nothing

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=f3efbf8347b99d0b truth.goal=1c5de3c66b8bc998 truth.startsWhen=c56550d14e0053b9 truth.needs=4f53cda18c2baa0c truth.steps=a48ce993bb1b85ee truth.endsWith=6bacbddf8fbd5aa6 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=713847add1d18948 mechanics.routes=15d28467b776c63c mechanics.components=7ca0e51499145242 mechanics.entities=2c877f3d8903f6d0 mechanics.tests=a5079ef4182e8476 -->
