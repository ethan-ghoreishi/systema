---
id: prepare-bookings-and-departures
proposalType: update
reason: "Delta 20261125-show-the-arrangements-each-known-journey-7b9e: every
  journey between places has its ticket, coverage by another ticket is explicit,
  leave-by separates the approach from the cushion, landing and home are
  separate times, and saved originals open from each booking."
proposedBy: agent
createdAt: 2026-11-25T22:12:21.100Z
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
        method: inferred
        at: 2026-11-25T22:20:00.000Z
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
        method: inferred
        at: 2026-11-25T22:20:00.000Z
    - actor: Traveller
      action: Mark check-in or preparation items, add personal items or put irrelevant
        ones aside.
      shows: The remaining preparation updates.
      changes: Preparation and check-in choices persist on the trip or departure.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-09T20:02:56.723Z
        commit: ead42fcc43c9114a5a6457beb98b6d8ccabd1d66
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
---

# Proposed update: Prepare bookings and departures

_Proposed by agent · Works now_

**Reason:** Delta 20261125-show-the-arrangements-each-known-journey-7b9e: every journey between places has its ticket, coverage by another ticket is explicit, leave-by separates the approach from the cushion, landing and home are separate times, and saved originals open from each booking.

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

**Kept as the current Flow has it (not mentioned by this proposal):** presentation, truth.needs, truth.variations, truth.rules, truth.involves, mechanics.routes, mechanics.components, mechanics.entities

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=db4282d93d2bc519 truth.goal=1f1e2449383c5b68 truth.startsWhen=457ddd16f8e0ced7 truth.needs=a145daacceb8cf4c truth.steps=9012999acabade91 truth.endsWith=e5914e5224cb0904 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=b2ee9782f65d8d44 mechanics.routes=caaa01918db83a7e mechanics.components=46c7745af88815de mechanics.entities=4f59960ebad318dd mechanics.tests=92523b74286e0e5d -->
