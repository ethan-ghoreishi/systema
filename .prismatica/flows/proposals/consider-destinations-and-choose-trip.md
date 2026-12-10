---
id: consider-destinations-and-choose-trip
proposalType: update
reason: Finder copies preserve literal fields and refuse ambiguous line
  boundaries. The tidy records actual moves and keeps research entries whole.
  Chosen actions use the destination and option together.
proposedBy: agent
createdAt: 2026-12-10T20:09:10.468Z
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
      shows: The preview shows selected rows and their literal text, including search
        notes. The Comma view requires one numbered line per row. For an
        unmarked line it names the line and asks for the saved CSV or JupyterLab
        Tab view, which both carry multiline cells. Malformed rows do not reach
        import. Rows already listed are marked.
      changes: Local opportunities and options are created or refreshed without
        duplicates.
      assumes: []
      evidence:
        method: test
        at: 2026-12-10T20:08:34.152Z
        note: a Finder preview preserves literal quotes and refuses an unmarked
          clipboard line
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
        method: test
        at: 2026-12-10T20:08:34.152Z
        note: Finder chosen badges, removal warnings and research links use the
          destination and option pair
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
      differs: Home offers a confirmed tidy of numbered destinations and proven late
        trip links. Records join within the same non-blank country, using the
        oldest destination. The tidy keeps each distinct option ID and note,
        gives a colliding version its own ID, and preserves whole research
        entries. It records the actual moves as part of the same write. A late
        choice is relinked only when the record identifies one surviving option.
        When the evidence is missing or conflicting, the trip link and travel
        details stay as saved. Replaying a pre-tidy restore or sync on a device
        with the record adds no duplicates.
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

**Reason:** Finder copies preserve literal fields and refuse ambiguous line boundaries. The tidy records actual moves and keeps research entries whole. Chosen actions use the destination and option together.

## Goal

Turn destination research and travel options into a trip while retaining alternatives.

## Starts when

The traveller opens Considering on Home or adds a Finder search.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
   - Shows: The preview shows selected rows and their literal text, including search notes. The Comma view requires one numbered line per row. For an unmarked line it names the line and asks for the saved CSV or JupyterLab Tab view, which both carry multiline cells. Malformed rows do not reach import. Rows already listed are marked.
   - Changes: Local opportunities and options are created or refreshed without duplicates.

2. **Traveller** Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
   - Shows: Each option shows its fare per person as quoted, then a separately labelled estimate built from recorded history and allowances; incomplete, stale, tied and blocked options and changed assumptions are said plainly, and the figures behind a fare/estimate reversal are available. Chosen badges and removal warnings apply to the exact destination and option pair.
   - Changes: Research and option edits persist locally; an edit drops the search figures its inputs no longer match.

3. **Traveller** Choose an option.
   - Shows: A linked trip appears with known facts and a list of details still to add.
   - Changes: Trip and cities are created; quotes remain separate from payments, and research and alternatives remain.

## Ends with

A linked trip is available for planning without losing the research behind the choice.

## Variations

- **Tidy numbered destinations** — Home offers a confirmed tidy of numbered destinations and proven late trip links. Records join within the same non-blank country, using the oldest destination. The tidy keeps each distinct option ID and note, gives a colliding version its own ID, and preserves whole research entries. It records the actual moves as part of the same write. A late choice is relinked only when the record identifies one surviving option. When the evidence is missing or conflicting, the trip link and travel details stay as saved. Replaying a pre-tidy restore or sync on a device with the record adds no duplicates. _(Works now)_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** nothing

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=f3efbf8347b99d0b truth.goal=1c5de3c66b8bc998 truth.startsWhen=c56550d14e0053b9 truth.needs=4f53cda18c2baa0c truth.steps=a48ce993bb1b85ee truth.endsWith=6bacbddf8fbd5aa6 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=713847add1d18948 mechanics.routes=15d28467b776c63c mechanics.components=7ca0e51499145242 mechanics.entities=2c877f3d8903f6d0 mechanics.tests=a5079ef4182e8476 -->
