---
id: follow-stops-and-record-visits
proposalType: update
reason: Extract uses itinerary order for saved headings, as Review Stops does.
  The description reflects the existing Route and fallback rules.
proposedBy: agent
createdAt: 2026-12-12T00:41:53.091Z
status: works
presentation:
  title: Follow Stops and record visits
  journey: Travel
  order: 4
truth:
  goal: Use the planned route while keeping a separate record of actual visits.
  startsWhen: The traveller opens the Stops tab.
  needs: []
  steps:
    - actor: Traveller
      action: Open the list or map, choose a city and open a Stop.
      shows: On a multi-leg route, each leg has a heading with stop and visited
        counts. A leg with a later leg to follow folds at its own departure or
        when you set off for a booked ride that meets the departure buffer. A
        suspect or too-tight ride leaves the fold tied to departure. Untimed
        legs stay open by default. Reordering opens every group. A planned ride
        leaves the list open until departure. A confirmed return ticket covering
        the ride counts as booked.
      changes: The chosen view, and any fold or unfold the traveller makes, are
        remembered locally for the session, across opening a Stop and returning.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-12T00:40:56.666Z
    - actor: Traveller
      action: Open directions for a Stop with a pin.
      shows: Google Maps opens for the destination.
      changes: Opening directions does not mark a visit.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:35.590Z
        commit: 476b6fb1ae9c952ce0e4fc2843325aed30c4bc4e
    - actor: Traveller
      action: Mark a visit, correct its time, or edit notes, checklist and photos.
      shows: Saved feedback and the Visited view show the recorded history; a photo
        batch that stops part-way says how many saved and offers to retry only
        the rest; a photo this browser can't show offers its original to save.
      changes: Visit facts and edits persist independently of planned order; photos
        already saved stay, and a retry never adds them twice.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:35.590Z
        commit: 476b6fb1ae9c952ce0e4fc2843325aed30c4bc4e
  endsWith: Actual visits are recorded while the planned order remains distinct.
  variations:
    - name: Add a place by hand
      differs: The new place joins the leg the planned route ends in (places kept off
        the route don't count), the only leg, or a leg chosen beside the box —
        repeated cities are labelled by leg — and sits with that leg's places.
        With several legs and no route it stays unassigned until chosen.
      status: works
    - name: Extract or review Stops from the saved plan
      differs: "Extract reads each saved city block, including both visits to a
        returning city. Extract and Review Stops use trip order when a saved
        heading matches equal-length city names. Applying the same plan again
        keeps the existing Stop and its booking instruction in that case. Within
        a block, the existing Route and fallback rules decide which headings are
        places. In the fallback, a ### place under ## Day 1 can become a Stop,
        while a #### place in that layout stays in the plan. A place read inside
        Route keeps its nested details, including the anchor, booking, location
        and tasks. Extract checks the current saved plan before adding places or
        filling guides, and asks the traveller to try again after a change.
        Re-pasting a missing city can restore an unassigned Stop with its
        original visit and Moment link when the saved heading identifies its
        city."
      status: works
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/components/tabs/StopsTab.svelte
    - src/components/StopsMap.svelte
    - src/components/PhotoGallery.svelte
    - src/components/PhotoPicker.svelte
    - src/lib/stops.ts
    - src/lib/maps.ts
    - src/lib/photos.ts
    - src/lib/moments.ts
    - src/lib/tz.ts
    - src/lib/db.ts
    - src/lib/trip-shape.ts
    - src/lib/headings.ts
  routes:
    - "#/trip/:id/stops"
    - "#/trip/:id/stops/:stopId"
  components:
    - src/components/tabs/StopsTab.svelte
    - src/components/StopsMap.svelte
    - src/components/PhotoGallery.svelte
    - src/components/PhotoPicker.svelte
  entities:
    - Stop
    - City
    - Moment
    - Photo
  tests:
    - file: tests/e2e/stops-travel.spec.ts
      steps: []
    - file: tests/e2e/maps.spec.ts
      steps: []
    - file: tests/e2e/travel-reliability.spec.ts
      steps:
        - 3
    - file: tests/unit/prep.test.ts
      steps:
        - 1
    - file: tests/e2e/plan-capture-revision.spec.ts
      steps: []
---

# Proposed update: Follow Stops and record visits

_Proposed by agent · Works now_

**Reason:** Extract uses itinerary order for saved headings, as Review Stops does. The description reflects the existing Route and fallback rules.

## Goal

Use the planned route while keeping a separate record of actual visits.

## Starts when

The traveller opens the Stops tab.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Open the list or map, choose a city and open a Stop.
   - Shows: On a multi-leg route, each leg has a heading with stop and visited counts. A leg with a later leg to follow folds at its own departure or when you set off for a booked ride that meets the departure buffer. A suspect or too-tight ride leaves the fold tied to departure. Untimed legs stay open by default. Reordering opens every group. A planned ride leaves the list open until departure. A confirmed return ticket covering the ride counts as booked.
   - Changes: The chosen view, and any fold or unfold the traveller makes, are remembered locally for the session, across opening a Stop and returning.

2. **Traveller** Open directions for a Stop with a pin.
   - Shows: Google Maps opens for the destination.
   - Changes: Opening directions does not mark a visit.

3. **Traveller** Mark a visit, correct its time, or edit notes, checklist and photos.
   - Shows: Saved feedback and the Visited view show the recorded history; a photo batch that stops part-way says how many saved and offers to retry only the rest; a photo this browser can't show offers its original to save.
   - Changes: Visit facts and edits persist independently of planned order; photos already saved stay, and a retry never adds them twice.

## Ends with

Actual visits are recorded while the planned order remains distinct.

## Variations

- **Add a place by hand** — The new place joins the leg the planned route ends in (places kept off the route don't count), the only leg, or a leg chosen beside the box — repeated cities are labelled by leg — and sits with that leg's places. With several legs and no route it stays unassigned until chosen. _(Works now)_
- **Extract or review Stops from the saved plan** — Extract reads each saved city block, including both visits to a returning city. Extract and Review Stops use trip order when a saved heading matches equal-length city names. Applying the same plan again keeps the existing Stop and its booking instruction in that case. Within a block, the existing Route and fallback rules decide which headings are places. In the fallback, a ### place under ## Day 1 can become a Stop, while a #### place in that layout stays in the plan. A place read inside Route keeps its nested details, including the anchor, booking, location and tasks. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** nothing

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=aaa878effea79bb5 truth.goal=8fab949389fa5efb truth.startsWhen=9095521032438780 truth.needs=4f53cda18c2baa0c truth.steps=946e96eb110f00e2 truth.endsWith=daa4a366c49587d8 truth.variations=bf253bb4b8839c8f truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=77ccaa3609a18ce6 mechanics.routes=805cbfd7b2ec999c mechanics.components=c284e577482f0277 mechanics.entities=d574680c88662ee6 mechanics.tests=f44856af5c6a68f6 -->
