---
id: research-and-revise-trip-plan
proposalType: update
reason: A plan revision now speaks only for the cities it names, on every paste
  path and Edit plan; a default-worded companions answer follows the current
  party size (change 20261209-revise-one-city-safely-tidy-finder-dupli-1aca).
proposedBy: agent
createdAt: 2026-12-10T00:35:22.418Z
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
      shows: A prompt is copied or offered through the copy fallback; a companions
        answer still in the app's own default wording describes the current
        party size.
      changes: Preferences are remembered; the app makes no AI request.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-10T00:00:00.000Z
    - actor: Traveller
      action: Run the prompt outside Systema and paste the answer — through a city's
        Paste plan, or Plan tab's Paste revised plan — or edit the existing
        plan.
      shows: Review Stops says which cities' plans it replaces and that every other
        city stays as it is; an answer naming no single city asks whether it
        replaces one city's plan or the whole trip's; Edit plan changing one
        city's block reviews only that city. It shows extracted places, proposed
        matches and retained places; a place two or more existing records could
        be is marked and offers only those in-scope records (with leg and visit)
        or a new place.
      changes: The plan remains a draft until review is applied; a one-city answer is
        placed under that city's single heading, with any chatter kept under it.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-10T00:00:00.000Z
    - actor: Traveller
      action: Decide each ambiguous place, review the other matches and apply the plan.
      shows: Apply stays unavailable until every ambiguous place is decided; the plan
        and Stops update together; a failed save retains the draft.
      changes: "Only the cities in scope are revised: every other city's plan text and
        Stops (fields, on- or off-route state and relative order) are left as
        they were. Within scope, personal edits, visits, photos, bookings and
        linked Moments are retained; visited places removed from the route stay
        off it; a new place under a city the trip visits more than once stays
        unassigned; unticked checklist items the plan wrote and no longer lists
        are retired, while ticked, hand-added and older items stay; re-pasting a
        city brings its kept-off-route places back with their history."
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-10T00:00:00.000Z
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

**Reason:** A plan revision now speaks only for the cities it names, on every paste path and Edit plan; a default-worded companions answer follows the current party size (change 20261209-revise-one-city-safely-tidy-finder-dupli-1aca).

## Goal

Bring external research into a trip and reconcile Stops while retaining personal history.

## Starts when

The traveller opens the research prompt or pastes or edits a plan.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Choose research preferences and copy a trip or city prompt.
   - Shows: A prompt is copied or offered through the copy fallback; a companions answer still in the app's own default wording describes the current party size.
   - Changes: Preferences are remembered; the app makes no AI request.

2. **Traveller** Run the prompt outside Systema and paste the answer — through a city's Paste plan, or Plan tab's Paste revised plan — or edit the existing plan.
   - Shows: Review Stops says which cities' plans it replaces and that every other city stays as it is; an answer naming no single city asks whether it replaces one city's plan or the whole trip's; Edit plan changing one city's block reviews only that city. It shows extracted places, proposed matches and retained places; a place two or more existing records could be is marked and offers only those in-scope records (with leg and visit) or a new place.
   - Changes: The plan remains a draft until review is applied; a one-city answer is placed under that city's single heading, with any chatter kept under it.

3. **Traveller** Decide each ambiguous place, review the other matches and apply the plan.
   - Shows: Apply stays unavailable until every ambiguous place is decided; the plan and Stops update together; a failed save retains the draft.
   - Changes: Only the cities in scope are revised: every other city's plan text and Stops (fields, on- or off-route state and relative order) are left as they were. Within scope, personal edits, visits, photos, bookings and linked Moments are retained; visited places removed from the route stay off it; a new place under a city the trip visits more than once stays unassigned; unticked checklist items the plan wrote and no longer lists are retired, while ticked, hand-added and older items stay; re-pasting a city brings its kept-off-route places back with their history.

## Ends with

The revised plan and Stops are saved together with personal records retained.

## Variations

_none_

## Rules

- r-preserve-personal-history

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, truth.variations, truth.involves, mechanics.touchpoints, mechanics.routes, mechanics.components, mechanics.entities

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=45eaf1e67d575afb truth.goal=f09d35616a222156 truth.startsWhen=2db879488d97828d truth.needs=4f53cda18c2baa0c truth.steps=4bf4b331e9fd38e3 truth.endsWith=8d07577ae4756412 truth.variations=4f53cda18c2baa0c truth.rules=0f2a636753d91eb8 truth.involves=4f53cda18c2baa0c mechanics.touchpoints=66964d5c0a67e60e mechanics.routes=949c5ed8ebff8721 mechanics.components=461ffd91fadf7c23 mechanics.entities=ec067e5549e6e8af mechanics.tests=4383bbc1fab3fb6b -->
