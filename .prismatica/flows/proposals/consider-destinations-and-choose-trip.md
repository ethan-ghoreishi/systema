---
id: consider-destinations-and-choose-trip
proposalType: update
reason: Every refusal the opening header decides comes before any row is read.
proposedBy: agent
createdAt: 2026-12-11T21:25:21.550Z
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
      shows: The opening header determines the table format for both file selection
        and paste, and every refusal it decides (Comma view, price map, older
        format, missing or repeated columns) comes before any row is read. The
        saved CSV keeps quoted multiline notes and refuses stray tabs, even when
        a note contains a whole tab-separated table. A numbered JupyterLab Tab
        copy preserves the same fields, needs the complete results header, and
        reports the physical line of a truncated header or row. JupyterLab
        Comma-view and pandas copies with a leading blank index heading are
        refused, even with quoted column names. A plain tab-separated table
        keeps quoted multiline notes. Existing clean options are marked.
      changes: Import files selected rows under the clean destination with the same
        city and country, a blank country being its own. Row order never changes
        where rows go, and no destination gains or lends a country. Repeating a
        search refreshes matching options and keeps their IDs and notes.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-11T21:25:21.550Z
    - actor: Traveller
      action: Open a destination, edit research or options (a link alone is enough to
        start one) and compare by fare or by estimate.
      shows: Each option shows its fare per person as quoted, then a separately
        labelled estimate built from recorded history and allowances;
        incomplete, stale, tied and blocked options and changed assumptions are
        said plainly, and the figures behind a fare/estimate reversal are
        available. Chosen badges and removal warnings apply to the exact
        destination and option pair.
      changes: Research and option edits persist locally; an edit drops the search
        figures its inputs no longer match.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-11T21:25:21.550Z
    - actor: Traveller
      action: Choose an option.
      shows: A linked trip appears with known facts and a list of details still to
        add.
      changes: Trip and cities are created; quotes remain separate from payments, and
        research and alternatives remain. A new trip uses the clean city name
        and links to the original destination and option.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-11T21:25:21.550Z
  endsWith: A linked trip is available for planning without losing the research
    behind the choice.
  variations:
    - name: Open earlier Finder imports
      differs: Home shows clean labels and recorded countries. Each link opens the
        original destination for research, comparison and choosing. Opening the
        list keeps destinations and trips as saved. Import numbers distinguish
        identical source rows. The research prompt claims a previous visit only
        for a destination with no country, from a completed trip with a matching
        city leg chosen from it or from no destination. A destination with a
        country claims none, since no trip records a country and an older device
        can add one later.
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

**Reason:** Every refusal the opening header decides comes before any row is read.

## Goal

Turn destination research and travel options into a trip while retaining alternatives.

## Starts when

The traveller opens Considering on Home or adds a Finder search.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
   - Shows: The opening header determines the table format for both file selection and paste, and every refusal it decides (Comma view, price map, older format, missing or repeated columns) comes before any row is read. The saved CSV keeps quoted multiline notes and refuses stray tabs, even when a note contains a whole tab-separated table. A numbered JupyterLab Tab copy preserves the same fields, needs the complete results header, and reports the physical line of a truncated header or row. JupyterLab Comma-view and pandas copies with a leading blank index heading are refused, even with quoted column names. A plain tab-separated table keeps quoted multiline notes. Existing clean options are marked.
   - Changes: Import files selected rows under the clean destination with the same city and country, a blank country being its own. Row order never changes where rows go, and no destination gains or lends a country. Repeating a search refreshes matching options and keeps their IDs and notes.

2. **Traveller** Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
   - Shows: Each option shows its fare per person as quoted, then a separately labelled estimate built from recorded history and allowances; incomplete, stale, tied and blocked options and changed assumptions are said plainly, and the figures behind a fare/estimate reversal are available. Chosen badges and removal warnings apply to the exact destination and option pair.
   - Changes: Research and option edits persist locally; an edit drops the search figures its inputs no longer match.

3. **Traveller** Choose an option.
   - Shows: A linked trip appears with known facts and a list of details still to add.
   - Changes: Trip and cities are created; quotes remain separate from payments, and research and alternatives remain. A new trip uses the clean city name and links to the original destination and option.

## Ends with

A linked trip is available for planning without losing the research behind the choice.

## Variations

- **Open earlier Finder imports** — Home shows clean labels and recorded countries. Each link opens the original destination for research, comparison and choosing. Opening the list keeps destinations and trips as saved. Import numbers distinguish identical source rows. The research prompt claims a previous visit only for a destination with no country, from a completed trip with a matching city leg chosen from it or from no destination. A destination with a country claims none, since no trip records a country and an older device can add one later. _(Works now)_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** nothing

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=f3efbf8347b99d0b truth.goal=1c5de3c66b8bc998 truth.startsWhen=c56550d14e0053b9 truth.needs=4f53cda18c2baa0c truth.steps=a48ce993bb1b85ee truth.endsWith=6bacbddf8fbd5aa6 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=713847add1d18948 mechanics.routes=15d28467b776c63c mechanics.components=7ca0e51499145242 mechanics.entities=2c877f3d8903f6d0 mechanics.tests=a5079ef4182e8476 -->
