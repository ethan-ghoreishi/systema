---
id: prepare-bookings-and-departures
proposalType: update
reason: Shared ground return tickets now open the selected ride, and the trip’s
  document list manages originals and their matches.
proposedBy: agent
createdAt: 2026-12-25T00:58:44.135Z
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
      shows: "Before you go lists each ticket and ride as planned, booked or paid,
        says which ticket a covered journey is on, and opens its saved
        originals, with the traveller's own list (Getting ready) under the
        derived lines in the same card: Add is always offered, the list opens a
        week before the recorded start, including a date-only trip and folds
        from the trip's start — setting off for a booked ride to the airport or
        station that meets the departure buffer, or leaving home, or the first
        day in the zone that supplied it — also while the page stays open; a
        line just added shows the list until the next return to the app or that
        start, and a reword under way keeps it in view. Tickets and documents is
        open before the trip and folded from the same start. The departure card
        gives leave-by from the ride’s own time less the time to reach it and
        the cushion, when it lands and, where the ride home is known, when you
        are home. A timed return alone supplies no start. A timed ride advances
        the fold only when the corresponding transfer is booked or paid."
      changes: Booking needs are derived rather than stored; a payment or document
        stays with the departure it was for when legs are added or moved; a fold
        or unfold of the traveller's own is kept for the session.
      assumes: []
      evidence:
        method: manual
        at: 2026-12-12T16:48:37.497Z
        commit: ba53d2f38852009b96cd6b3cd6448c07e3b1d4c6
    - actor: Traveller
      action: Open a need and enter the known reservation or actual payment, say which
        other ticket it is on, or attach a saved ticket or receipt. Open either
        direction of a shared ground return to edit that ride, and use Open
        shared ticket to edit the purchase.
      shows: A reference-only save reads booked; payment appears in Expenses with any
        pending currency rate stated; a journey on another ticket reads booked
        once that ticket is. The covered ride shows its own departure and
        arrival and can open the shared documents.
      changes: Booking facts and linked payment changes save together; a reference
        alone creates no payment; a document is linked, not copied. A ride-only
        edit changes its own timetable. One original purchase continues to cover
        both directions while booked or paid; a separately held ticket keeps its
        own direction.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-25T00:58:43.972Z
    - actor: Traveller
      action: Mark check-in or preparation items, add, reword or delete personal
        items, or put irrelevant ones aside.
      shows: The remaining preparation updates; the derived lines' count and states
        never change; adding or rewording onto a line already there is refused
        by name, and a failed save (the trip deleted elsewhere) says so and
        keeps the typed text. Unsaved Add and reword text is kept for the
        session and is where it was on return; a reword whose line another
        device changes keeps its words, to add as a line of their own; a trip a
        sync deletes leaves them on the trip list to copy or dismiss. A tick,
        skip, restore, delete or reword aimed at a removed line or its
        replacement in another section is refused. A suggestion keeps other
        typed words in place. A pending Add, reword or recovery save leaves
        newer input available. Tick, skip and restore check that the rule still
        applies to the stored legs. Finish or cancel an open reword before
        starting another, including during recovery.
      changes: Preparation choices are written to the trip as stored, so quick ticks
        or an intervening sync never undo each other; Trip.prep keeps its shape;
        a personal line never writes an expense, quote or booking reference;
        check-in persists on the departure; unsaved words stay on this device
        for the session, never synced or backed up.
      assumes: []
      evidence:
        method: manual
        at: 2026-12-12T16:48:37.497Z
        commit: ba53d2f38852009b96cd6b3cd6448c07e3b1d4c6
    - actor: Traveller
      action: Use Manage on a saved file in Tickets and documents to review its uses,
        match it, take it off a place, replace it, or confirm deletion.
      shows: The list shows where the file is used. After replacement both files
        remain available with the trip and the new file serves the checked
        matches.
      changes: Replacement adds a new private original and moves the current matches
        in one transaction. A stale selection or failed write leaves the earlier
        file and matches intact. Confirmed deletion applies to the selected
        original and its current uses.
      assumes: []
      evidence:
        method: inferred
        at: 2026-12-25T00:58:43.972Z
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
    - src/routes/Home.svelte
    - src/lib/trip-shape.ts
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
        - 4
    - file: tests/e2e/roundtrip.spec.ts
      steps:
        - 4
    - file: tests/unit/needs.test.ts
      steps:
        - 1
    - file: tests/unit/readiness.test.ts
      steps:
        - 1
    - file: tests/e2e/opportunities.spec.ts
      steps:
        - 3
    - file: tests/e2e/stops-travel.spec.ts
      steps:
        - 1
    - file: tests/unit/prep.test.ts
      steps:
        - 1
    - file: tests/unit/attachments.test.ts
      steps:
        - 4
---

# Proposed update: Prepare bookings and departures

_Proposed by agent · Works now_

**Reason:** Shared ground return tickets now open the selected ride, and the trip’s document list manages originals and their matches.

## Goal

See what remains to arrange, keep reservation and payment facts, and prepare to leave.

## Starts when

The traveller opens the Plan tab of an upcoming trip.

## Needs first

- A trip with enough details to derive the relevant needs.

## Steps

1. **Systema** Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
   - Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals, with the traveller's own list (Getting ready) under the derived lines in the same card: Add is always offered, the list opens a week before the recorded start, including a date-only trip and folds from the trip's start — setting off for a booked ride to the airport or station that meets the departure buffer, or leaving home, or the first day in the zone that supplied it — also while the page stays open; a line just added shows the list until the next return to the app or that start, and a reword under way keeps it in view. Tickets and documents is open before the trip and folded from the same start. The departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home. A timed return alone supplies no start. A timed ride advances the fold only when the corresponding transfer is booked or paid.
   - Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved; a fold or unfold of the traveller's own is kept for the session.

2. **Traveller** Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt. Open either direction of a shared ground return to edit that ride, and use Open shared ticket to edit the purchase.
   - Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is. The covered ride shows its own departure and arrival and can open the shared documents.
   - Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied. A ride-only edit changes its own timetable. One original purchase continues to cover both directions while booked or paid; a separately held ticket keeps its own direction.

3. **Traveller** Mark check-in or preparation items, add, reword or delete personal items, or put irrelevant ones aside.
   - Shows: The remaining preparation updates; the derived lines' count and states never change; adding or rewording onto a line already there is refused by name, and a failed save (the trip deleted elsewhere) says so and keeps the typed text. Unsaved Add and reword text is kept for the session and is where it was on return; a reword whose line another device changes keeps its words, to add as a line of their own; a trip a sync deletes leaves them on the trip list to copy or dismiss. A tick, skip, restore, delete or reword aimed at a removed line or its replacement in another section is refused. A suggestion keeps other typed words in place. A pending Add, reword or recovery save leaves newer input available. Tick, skip and restore check that the rule still applies to the stored legs. Finish or cancel an open reword before starting another, including during recovery.
   - Changes: Preparation choices are written to the trip as stored, so quick ticks or an intervening sync never undo each other; Trip.prep keeps its shape; a personal line never writes an expense, quote or booking reference; check-in persists on the departure; unsaved words stay on this device for the session, never synced or backed up.

4. **Traveller** Use Manage on a saved file in Tickets and documents to review its uses, match it, take it off a place, replace it, or confirm deletion.
   - Shows: The list shows where the file is used. After replacement both files remain available with the trip and the new file serves the checked matches.
   - Changes: Replacement adds a new private original and moves the current matches in one transaction. A stale selection or failed write leaves the earlier file and matches intact. Confirmed deletion applies to the selected original and its current uses.

## Ends with

Remaining arrangements, departure and landing times, and the saved originals reflect the saved evidence.

## Variations

_none_

## Rules

_none stated_

## Involves

_not specified_

**Kept as the current Flow has it (not mentioned by this proposal):** presentation

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=db4282d93d2bc519 truth.goal=1f1e2449383c5b68 truth.startsWhen=457ddd16f8e0ced7 truth.needs=a145daacceb8cf4c truth.steps=be1732d523ab4b38 truth.endsWith=6e77e9fa4bbc5a76 truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=8dc195fd1e125070 mechanics.routes=caaa01918db83a7e mechanics.components=46c7745af88815de mechanics.entities=4f59960ebad318dd mechanics.tests=58936979352e318d -->
