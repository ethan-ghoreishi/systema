---
id: create-and-edit-trip
proposalType: update
reason: New trip now starts from a destination or a flight link alone, saved as
  a draft with nothing invented, and reopened later as the same trip.
proposedBy: agent
createdAt: 2026-11-25T22:12:21.100Z
status: works
presentation:
  title: Create and edit a trip
  journey: Travel
  order: 1
truth:
  goal: Keep a trip, its city legs, dates and departure details on the device.
  startsWhen: The traveller chooses New trip on Home or edits an existing trip.
  needs: []
  steps:
    - actor: Traveller
      action: Name where they are going, or paste a flight link and confirm what it
        plainly says, and save; or choose a pattern.
      shows: A destination-only trip opens on its Plan with what is known so far; a
        pattern opens Edit trip.
      changes: A trip is created with no invented date, currency, booking or money; a
        pattern also creates its expense placeholders; a link is stored as given
        and never fetched.
      assumes: []
      evidence:
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Traveller
      action: Add or edit city legs, currency, times, accommodation and travel details.
      shows: Saved feedback, derived trip information and chronology problems are
        displayed.
      changes: Fields save locally; impossible arrival/departure ordering is refused.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-09T20:02:09.184Z
        commit: c485e59cd81b6bd1b6880b60ed752a53bd6b1e18
    - actor: Traveller
      action: Finish editing and return to the trip.
      shows: The trip opens with its plan and departure information.
      changes: The saved trip is available from Home without requiring a network.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-09T20:02:09.184Z
        commit: c485e59cd81b6bd1b6880b60ed752a53bd6b1e18
  endsWith: The trip has saved legs and travel details that feed planning and
    preparation.
  variations: []
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/routes/NewTrip.svelte
    - src/routes/TripEdit.svelte
    - src/routes/Trip.svelte
    - src/components/DepartureEditor.svelte
    - src/lib/trips.ts
    - src/lib/presets.ts
    - src/lib/trip-shape.ts
    - src/lib/tz.ts
    - src/lib/db.ts
  routes:
    - "#/new"
    - "#/trip/:id/edit"
    - "#/trip/:id/plan"
  components:
    - src/routes/NewTrip.svelte
    - src/routes/TripEdit.svelte
    - src/routes/Trip.svelte
    - src/components/DepartureEditor.svelte
  entities:
    - Trip
    - City
    - Expense
  tests:
    - file: tests/e2e/smoke.spec.ts
      steps: []
    - file: tests/e2e/booking-workflow.spec.ts
      steps: []
---

# Proposed update: Create and edit a trip

_Proposed by agent · Works now_

**Reason:** New trip now starts from a destination or a flight link alone, saved as a draft with nothing invented, and reopened later as the same trip.

## Goal

Keep a trip, its city legs, dates and departure details on the device.

## Starts when

The traveller chooses New trip on Home or edits an existing trip.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Name where they are going, or paste a flight link and confirm what it plainly says, and save; or choose a pattern.
   - Shows: A destination-only trip opens on its Plan with what is known so far; a pattern opens Edit trip.
   - Changes: A trip is created with no invented date, currency, booking or money; a pattern also creates its expense placeholders; a link is stored as given and never fetched.

2. **Traveller** Add or edit city legs, currency, times, accommodation and travel details.
   - Shows: Saved feedback, derived trip information and chronology problems are displayed.
   - Changes: Fields save locally; impossible arrival/departure ordering is refused.

3. **Traveller** Finish editing and return to the trip.
   - Shows: The trip opens with its plan and departure information.
   - Changes: The saved trip is available from Home without requiring a network.

## Ends with

The trip has saved legs and travel details that feed planning and preparation.

## Variations

_none_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, truth.needs, truth.variations, truth.rules, truth.involves, mechanics.touchpoints, mechanics.routes, mechanics.components, mechanics.entities, mechanics.tests

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=dc2f9d78ce1775a4 truth.goal=941e38731d84971f truth.startsWhen=19b92b1ec0fb0ce4 truth.needs=4f53cda18c2baa0c truth.steps=41d4d2ce18c3c8d2 truth.endsWith=7c427922f5e697f4 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=1aa762d3f7d11a70 mechanics.routes=ef60677b208495b4 mechanics.components=f00c02f14e93e68f mechanics.entities=507f0630eae3c6fb mechanics.tests=79ea12da3d1d3c38 -->
