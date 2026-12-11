---
id: research-and-revise-trip-plan
proposalType: update
reason: A jump written in the plan and the generated contents stay on the Plan
  tab and reach the plan’s own heading.
proposedBy: agent
createdAt: 2026-12-11T21:25:21.550Z
status: works
presentation:
  title: Research and revise a plan
  journey: Travel
  order: 2
truth:
  goal: Bring external research into a trip and reconcile Stops while retaining
    personal history.
  startsWhen: The traveller opens the research prompt or pastes or edits a plan.
  needs: []
  steps:
    - actor: Traveller
      action: Choose research preferences and copy a trip or city prompt.
      shows: Saved app defaults describe the current party. The editor uses literal
        companions edits in preview, city copy, whole-trip copy and download,
        including after saving by copying.
      changes: Copy saves only the answers changed on this screen over the currently
        stored trip. The app makes no AI request.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-11T21:25:21.550Z
    - actor: Traveller
      action: Run the prompt outside Systema. Paste the answer through the Research
        prompt’s city action or the Plan tab’s Paste revised plan. You can also
        use Edit plan on the Plan tab or Review Stops from plan on the Stops
        tab.
      shows: "A Plan-tab paste for a multi-city trip asks for one city or the whole
        trip. The Research city action supplies its city. The review names the
        scope. A city's plan is every level-1 heading that contains its name,
        read the same way by the Plan filter, city prompts, plan needs, Stop
        extraction and revision scope; a returning city's blocks are read
        together, and a lower heading naming a city stays in its level-1 block.
        The one-city review refuses and keeps the draft, offering whole-trip
        review, when a heading at any level in the answer or the replaced block
        names another city, in the Markdown or as displayed, including names
        containing invisible characters, when either holds raw HTML, when the
        rendered page shows a level-1 heading the plan is not read by or any
        other part of the all-cities view or another city filter would render
        differently, or an existing plan link would lose or change its
        destination, or when the city has several blocks or visits. A link
        written in the overview or another city that would jump into the revised
        block before or after the edit also requires whole-trip review. Links
        with stable targets in retained content still work: a jump written in
        the plan or journal, and the generated contents, scroll to that heading
        in the view being read and never leave the Plan tab, even when an app
        heading shares its id. Reopening Edit plan after a saved-plan change, a
        city paste included, brings back the draft against its original base and
        offers to load the new saved plan."
      changes: A city paste replaces only that city's one level-1 block, or adds a
        missing one, and keeps every other city's text as it was; an added block
        may get a blank line before it. Edit plan keeps the submitted text.
        Formatting that yields the same places leaves Stops as saved. Route
        changes require whole-trip review.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-11T21:25:21.550Z
    - actor: Traveller
      action: Decide each ambiguous place, review the other matches and apply the plan.
      shows: Apply checks the saved plan, Stops and legs, validates the reviewed
        matches and applies the same rendering checks as preview. A refusal
        keeps the draft.
      changes: The revision and reviewed Stops save together. Other cities retain
        their text, relative order, fields and route state. Matching retains
        personal edits, visit history, checklists, photos, bookings and Moment
        links. Re-pasting a missing city can put its original places back on the
        route. A Stop imported before legs existed can be recovered with its
        original visit and links when its heading identifies the city.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-11T21:25:21.550Z
  endsWith: The revised plan and Stops are saved together with personal records retained.
  variations: []
  rules:
    - r-preserve-personal-history
  involves: []
mechanics:
  touchpoints:
    - src/routes/PromptBuilder.svelte
    - src/components/tabs/PlanTab.svelte
    - src/components/PastePlanDialog.svelte
    - src/components/PlanRevision.svelte
    - src/lib/prompt.ts
    - src/lib/plan-revision.ts
    - src/lib/stops.ts
    - src/lib/headings.ts
    - src/lib/copy.svelte.ts
    - src/lib/db.ts
    - src/lib/needs.ts
    - src/lib/markdown.ts
  routes:
    - "#/trip/:id/prompt"
    - "#/trip/:id/plan"
  components:
    - src/routes/PromptBuilder.svelte
    - src/components/tabs/PlanTab.svelte
    - src/components/PastePlanDialog.svelte
    - src/components/PlanRevision.svelte
  entities:
    - Trip
    - City
    - Stop
    - Moment
    - Photo
  tests:
    - file: tests/e2e/research.spec.ts
      steps: []
    - file: tests/e2e/plan-capture-revision.spec.ts
      steps: []
    - file: tests/e2e/travel-reliability.spec.ts
      steps:
        - 2
        - 3
    - file: tests/unit/compat.test.ts
      steps:
        - 3
    - file: tests/unit/headings.test.ts
      steps:
        - 2
    - file: tests/unit/prompt.test.ts
      steps:
        - 1
---

# Proposed update: Research and revise a plan

_Proposed by agent · Works now_

**Reason:** A jump written in the plan and the generated contents stay on the Plan tab and reach the plan’s own heading.

## Goal

Bring external research into a trip and reconcile Stops while retaining personal history.

## Starts when

The traveller opens the research prompt or pastes or edits a plan.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Choose research preferences and copy a trip or city prompt.
   - Shows: Saved app defaults describe the current party. The editor uses literal companions edits in preview, city copy, whole-trip copy and download, including after saving by copying.
   - Changes: Copy saves only the answers changed on this screen over the currently stored trip. The app makes no AI request.

2. **Traveller** Run the prompt outside Systema. Paste the answer through the Research prompt’s city action or the Plan tab’s Paste revised plan. You can also use Edit plan on the Plan tab or Review Stops from plan on the Stops tab.
   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. A link written in the overview or another city that would jump into the revised block before or after the edit also requires whole-trip review. Links with stable targets in retained content still work: a jump written in the plan or journal, and the generated contents, scroll to that heading in the view being read and never leave the Plan tab, even when an app heading shares its id. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
   - Changes: A city paste replaces only that city's one level-1 block, or adds a missing one, and keeps every other city's text as it was; an added block may get a blank line before it. Edit plan keeps the submitted text. Formatting that yields the same places leaves Stops as saved. Route changes require whole-trip review.

3. **Traveller** Decide each ambiguous place, review the other matches and apply the plan.
   - Shows: Apply checks the saved plan, Stops and legs, validates the reviewed matches and applies the same rendering checks as preview. A refusal keeps the draft.
   - Changes: The revision and reviewed Stops save together. Other cities retain their text, relative order, fields and route state. Matching retains personal edits, visit history, checklists, photos, bookings and Moment links. Re-pasting a missing city can put its original places back on the route. A Stop imported before legs existed can be recovered with its original visit and links when its heading identifies the city.

## Ends with

The revised plan and Stops are saved together with personal records retained.

## Variations

_none_

## Rules

- r-preserve-personal-history

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** nothing

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=45eaf1e67d575afb truth.goal=f09d35616a222156 truth.startsWhen=2db879488d97828d truth.needs=4f53cda18c2baa0c truth.steps=4bf4b331e9fd38e3 truth.endsWith=8d07577ae4756412 truth.variations=4f53cda18c2baa0c truth.rules=0f2a636753d91eb8 truth.involves=4f53cda18c2baa0c mechanics.touchpoints=66964d5c0a67e60e mechanics.routes=949c5ed8ebff8721 mechanics.components=461ffd91fadf7c23 mechanics.entities=ec067e5549e6e8af mechanics.tests=4383bbc1fab3fb6b -->
