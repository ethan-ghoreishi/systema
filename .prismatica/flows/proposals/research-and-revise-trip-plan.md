---
id: research-and-revise-trip-plan
proposalType: update
reason: Plan readers share city ownership, drafts keep their original saved
  base, scope must be clear before Apply, and copying saves the prompt fields
  edited here.
proposedBy: agent
createdAt: 2026-12-10T20:09:10.468Z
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
      shows: The default companions wording describes the current party in the
        preview, city prompt, whole-trip prompt and download. Untouched answers
        follow the saved trip and the app leaves typed input in place.
      changes: Copy saves only the answers changed on this screen over the currently
        stored trip. The app makes no AI request.
      assumes: []
      evidence:
        method: test
        at: 2026-12-10T20:08:34.152Z
        note: every prompt on an open screen describes the party from the trip size now
    - actor: Traveller
      action: Run the prompt outside Systema. Paste the answer through the Research
        prompt’s city action or the Plan tab’s Paste revised plan. You can also
        use Edit plan on the Plan tab or Review Stops from plan on the Stops
        tab.
      shows: Review Stops names the scope and shows how the places match. A city paste
        keeps the city and saved plan from when the paste opened. A paste
        without clear city headings asks which plan it replaces. Edit plan keeps
        the other blocks. If an unknown heading makes a mixed edit ambiguous,
        choose a whole-trip review or correct the heading. Review Stops from
        plan reads the saved text. The Plan filter, city prompt, Stop extractor
        and revision share the leading city heading rule, so qualified and
        repeated blocks for a city appear together.
      changes: The plan remains a draft until review is applied; a one-city answer is
        placed under that city's single heading, with any chatter kept under it.
      assumes: []
      evidence:
        method: test
        at: 2026-12-10T20:08:34.152Z
        note: every way into a plan revision keeps its city scope, read as Stops are
          read
    - actor: Traveller
      action: Decide each ambiguous place, review the other matches and apply the plan.
      shows: Apply checks the saved base, city scope, reviewed places and matches. It
        stops if the saved base changed, a city was removed, a scoped plan
        touches another city or has an unowned heading, or a match is
        unresolved. The plan and Stops save together and a refusal keeps the
        draft.
      changes: "Only the cities in scope are revised: every other city's plan text and
        Stops (fields, on- or off-route state and relative order) are left as
        they were. Within scope, personal edits, visits, photos, bookings and
        linked Moments are retained; visited places removed from the route stay
        off it; a new place under a city the trip visits more than once stays
        unassigned; unticked checklist items the plan wrote and no longer lists
        are retired, while ticked, hand-added and older items stay; re-pasting a
        city brings its kept-off-route places back with their history. Each
        revised leg's new places go where that leg sits in the whole route;
        removing a city's whole block from a plan read city by city takes its
        plan's places off the route, as for the whole trip."
      assumes: []
      evidence:
        method: test
        at: 2026-12-10T20:08:34.152Z
        note: a scoped revision applies only text, matches and a saved plan that agree
          with its scope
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

**Reason:** Plan readers share city ownership, drafts keep their original saved base, scope must be clear before Apply, and copying saves the prompt fields edited here.

## Goal

Bring external research into a trip and reconcile Stops while retaining personal history.

## Starts when

The traveller opens the research prompt or pastes or edits a plan.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Choose research preferences and copy a trip or city prompt.
   - Shows: The default companions wording describes the current party in the preview, city prompt, whole-trip prompt and download. Untouched answers follow the saved trip and the app leaves typed input in place.
   - Changes: Copy saves only the answers changed on this screen over the currently stored trip. The app makes no AI request.

2. **Traveller** Run the prompt outside Systema. Paste the answer through the Research prompt’s city action or the Plan tab’s Paste revised plan. You can also use Edit plan on the Plan tab or Review Stops from plan on the Stops tab.
   - Shows: Review Stops names the scope and shows how the places match. A city paste keeps the city and saved plan from when the paste opened. A paste without clear city headings asks which plan it replaces. Edit plan keeps the other blocks. If an unknown heading makes a mixed edit ambiguous, choose a whole-trip review or correct the heading. Review Stops from plan reads the saved text. The Plan filter, city prompt, Stop extractor and revision share the leading city heading rule, so qualified and repeated blocks for a city appear together.
   - Changes: The plan remains a draft until review is applied; a one-city answer is placed under that city's single heading, with any chatter kept under it.

3. **Traveller** Decide each ambiguous place, review the other matches and apply the plan.
   - Shows: Apply checks the saved base, city scope, reviewed places and matches. It stops if the saved base changed, a city was removed, a scoped plan touches another city or has an unowned heading, or a match is unresolved. The plan and Stops save together and a refusal keeps the draft.
   - Changes: Only the cities in scope are revised: every other city's plan text and Stops (fields, on- or off-route state and relative order) are left as they were. Within scope, personal edits, visits, photos, bookings and linked Moments are retained; visited places removed from the route stay off it; a new place under a city the trip visits more than once stays unassigned; unticked checklist items the plan wrote and no longer lists are retired, while ticked, hand-added and older items stay; re-pasting a city brings its kept-off-route places back with their history. Each revised leg's new places go where that leg sits in the whole route; removing a city's whole block from a plan read city by city takes its plan's places off the route, as for the whole trip.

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
