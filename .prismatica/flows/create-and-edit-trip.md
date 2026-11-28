---
id: create-and-edit-trip
createdAt: 2026-11-09T14:20:02.154Z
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
        method: manual
        at: 2026-11-28T02:03:12.997Z
        commit: 15b7143eef587e05dd2ee70509a3680389b77b4b
    - actor: Traveller
      action: Add or edit city legs, currency, times, accommodation and travel details.
      shows: Saved feedback, derived trip information and chronology problems are
        displayed.
      changes: Fields save locally; impossible arrival/departure ordering is refused.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:12.997Z
        commit: 15b7143eef587e05dd2ee70509a3680389b77b4b
    - actor: Traveller
      action: Finish editing and return to the trip.
      shows: The trip opens with its plan and departure information.
      changes: The saved trip is available from Home without requiring a network.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:12.997Z
        commit: 15b7143eef587e05dd2ee70509a3680389b77b4b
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
approval:
  hash: 0061cb0c5b87b7435e6c67f24ae515e3041ffcbd1aff551273315dbb33098037
  at: 2026-11-28T02:01:22.656Z
  by: owner
  signature: BpnSdPYjVGE9R1Jptj5KPS04XAKx076q/jI64TJ7QjsI+wxIHlYOfm0ZaiaqO1KNUSiDaMcHrSwWT5X5TY6mCQ==
  publicKey: |
    -----BEGIN PUBLIC KEY-----
    MCowBQYDK2VwAyEAxxaiErDKWXw9qQrVISVCyYQrsfvEEbOKmcLKt92Rkro=
    -----END PUBLIC KEY-----
---

# Create and edit a trip

_Works now · approved 2026-11-28T02:01:22.656Z by owner (signed)_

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
