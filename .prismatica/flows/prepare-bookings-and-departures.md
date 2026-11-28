---
id: prepare-bookings-and-departures
createdAt: 2026-11-09T14:20:02.154Z
status: works
presentation:
  title: Prepare bookings and departures
  journey: Travel
  order: 3
truth:
  goal: See what remains to arrange, keep reservation and payment facts, and
    prepare to leave.
  startsWhen: The traveller opens the Plan tab of an upcoming trip.
  needs:
    - A trip with enough details to derive the relevant needs.
  steps:
    - actor: Systema
      action: Derive needs, personal preparation and the next departure from the saved
        trip, with a ticket for every journey between places (out, each hop,
        home) and the journey another ticket covers marked as riding on it.
      shows: Before you go lists each ticket and ride as planned, booked or paid, says
        which ticket a covered journey is on, and opens its saved originals; the
        departure card gives leave-by from the ride’s own time less the time to
        reach it and the cushion, when it lands and, where the ride home is
        known, when you are home.
      changes: Booking needs are derived rather than stored; a payment or document
        stays with the departure it was for when legs are added or moved.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:55.733Z
        commit: 0c678afa4a1c9d16acd813759a434ae0504a1ae7
    - actor: Traveller
      action: Open a need and enter the known reservation or actual payment, say which
        other ticket it is on, or attach a saved ticket or receipt.
      shows: A reference-only save reads booked; payment appears in Expenses with any
        pending currency rate stated; a journey on another ticket reads booked
        once that ticket is.
      changes: Booking facts and linked payment changes save together; a reference
        alone creates no payment; a document is linked, not copied.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:55.733Z
        commit: 0c678afa4a1c9d16acd813759a434ae0504a1ae7
    - actor: Traveller
      action: Mark check-in or preparation items, add personal items or put irrelevant
        ones aside.
      shows: The remaining preparation updates.
      changes: Preparation and check-in choices persist on the trip or departure.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:03:55.733Z
        commit: 0c678afa4a1c9d16acd813759a434ae0504a1ae7
  endsWith: Remaining arrangements, departure and landing times, and the saved
    originals reflect the saved evidence.
  variations: []
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/components/tabs/PlanTab.svelte
    - src/components/BeforeYouGo.svelte
    - src/components/BookNeed.svelte
    - src/components/PersonalPrep.svelte
    - src/components/NextDeparture.svelte
    - src/components/TripDocuments.svelte
    - src/components/AttachmentViewer.svelte
    - src/lib/needs.ts
    - src/lib/prep.ts
    - src/lib/readiness.ts
    - src/lib/quotes.ts
    - src/lib/attachments.ts
    - src/lib/db.ts
  routes:
    - "#/trip/:id/plan"
  components:
    - src/components/tabs/PlanTab.svelte
    - src/components/BeforeYouGo.svelte
    - src/components/BookNeed.svelte
    - src/components/PersonalPrep.svelte
    - src/components/NextDeparture.svelte
  entities:
    - Trip
    - City
    - Stop
    - Expense
  tests:
    - file: tests/e2e/booking-workflow.spec.ts
      steps:
        - 1
        - 2
    - file: tests/e2e/roundtrip.spec.ts
      steps: []
    - file: tests/unit/needs.test.ts
      steps:
        - 1
    - file: tests/unit/readiness.test.ts
      steps:
        - 1
approval:
  hash: 6862cdcff09765437a2b35e37a71e279df6402039540e92b15bc62ba37c46f6b
  at: 2026-11-28T02:01:22.675Z
  by: owner
  signature: ERmnSOWwAWLhKO+JrXl4Kq9MAyuyWwF863xOkDlv1oFSbiE9Y6uMebTWtTNPevMuinLC+UQ0s9zWlrOOhjWOBw==
  publicKey: |
    -----BEGIN PUBLIC KEY-----
    MCowBQYDK2VwAyEAxxaiErDKWXw9qQrVISVCyYQrsfvEEbOKmcLKt92Rkro=
    -----END PUBLIC KEY-----
---

# Prepare bookings and departures

_Works now · approved 2026-11-28T02:01:22.675Z by owner (signed)_

## Goal

See what remains to arrange, keep reservation and payment facts, and prepare to leave.

## Starts when

The traveller opens the Plan tab of an upcoming trip.

## Needs first

- A trip with enough details to derive the relevant needs.

## Steps

1. **Systema** Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
   - Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals; the departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home.
   - Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved.

2. **Traveller** Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt.
   - Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is.
   - Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied.

3. **Traveller** Mark check-in or preparation items, add personal items or put irrelevant ones aside.
   - Shows: The remaining preparation updates.
   - Changes: Preparation and check-in choices persist on the trip or departure.

## Ends with

Remaining arrangements, departure and landing times, and the saved originals reflect the saved evidence.

## Variations

_none_

## Rules

_none stated_

## Involves

_not specified_
