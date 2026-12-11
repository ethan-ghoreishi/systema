---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
patchId: 8fd7bddff8dd2c86d92ad30a1e30d3d0ff0b29a7
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: Scoped plan text agrees with the reviewed scope and saved base
    summary: P1. One-city Apply can delete a neighbouring city's saved Markdown
      under a level-two heading. The same review also accepts a level-two
      heading naming the wrong city in the pasted answer. A stale editor draft
      is discarded when Edit plan is reopened after the saved base changes.
    counterexample: "On Verona–Tirana, save # Verona with Arena, followed by ##
      Tirana and ### Pyramid. Review and apply Verona alone with a replacement
      Arena. The saved text loses the Tirana section while its leg-bound Stop
      remains. Paste ## Tirana and its route as the Verona answer to see Pyramid
      attributed to Verona. Separately, type an Edit plan draft, leave the tab,
      sync a different saved plan, then reopen Edit plan. The editor opens the
      new saved text and overwrites the old draft in session memory."
  - family: Repeated-city plans remain readable and complete in every consumer
    summary: P1. The revised heading matcher still drops headings the baseline
      recognised and excludes unassigned Stops carrying those labels from scoped
      recovery.
    counterexample: "On Vienna–Salzburg–Vienna, use # Vienna2027 for the first visit
      and # ViennaWeekend for the second. The current Plan filter and city
      prompt omit the second block from Vienna, and extraction assigns its Stop
      to ViennaWeekend. On Verona–Tirana with # TiranaWeekend as the only Tirana
      heading, the plan need is open and an unassigned visited Pyramid with that
      saved provenance is excluded when re-pasting Tirana, allowing a
      duplicate."
  - family: Finder copies preserve fields and refuse stray tabs
    summary: P2. Numbered Tab-view validation checks column count after CSV parsing,
      which still accepts text after a closing quote and can swallow a complete
      following destination into Notes.
    counterexample: Number the header and first two data lines in
      tests/fixtures/reliability/finder-results.csv as a Tab-view copy. Append
      an opening quote and clipped note to Testhaven's empty Notes field, and
      set Examplia's Notes to the valid quoted value "valid note". Preview
      returns Testhaven only, with the Examplia line in its Notes and skipped
      equal to zero.
  - family: Earlier Finder imports retain distinguishable records and genuine visit
      attribution
    summary: P2. A later import can supply a formerly unknown country on a linked
      destination, which the research prompt retroactively treats as confirmed
      country evidence for completed trips.
    counterexample: A completed Valencia trip has an America/Caracas leg and links
      to a clean Valencia destination with unknown country. Keep separate
      numbered Valencia entries for Spain and Venezuela. Import Valencia, Spain.
      The clean destination gains Spain, and the original Spanish entry's
      research prompt now claims a previous visit while the Venezuelan entry
      does not. No trip evidence changed.
createdAt: 2026-12-11T11:23:02.456Z
sealedAt: 2026-12-11T11:39:51.328Z
---

# Review: Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling

> A fresh-eyes review, bound to one exact diff. If the code changes after this,
> the seal breaks and the review must be redone — the maths checks, not the chat.
> A Fresh Reviewer is a NEW session that did not build this diff.
> The same provider is fine — what must not be reused is the session that wrote
> the code, because it already believes the diff is right.

- **Contract:** 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
- **Issue:** https://github.com/ethan-ghoreishi/systema/issues/33
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Diff patch-id:** `8fd7bddff8dd2c86d92ad30a1e30d3d0ff0b29a7`
- **Computed by:** prismatica 0.13.0 · build sha256:20755b1b381377fd · installed package, not registry-verified

## Intent revisions — supersedes the original request only where it conflicts

- **2026-12-10T04:00:36.289Z** _(The Mac cannot know whether an offline device has chosen an identical option. Removing its ID leaves a trip that the existing repair cannot relink.)_

  For Finder destination tidy, replace the exception that permits dropping an exact copy with a different ID. Retain every distinct option ID and its note, even when its content is identical and no local trip points to it. Repair a late offline choice by relinking its destination while preserving its optionId.

- **2026-12-10T19:52:18.563Z** _(The selected-option badge and removal warning must use the destination and option together. A bare line in a JupyterLab Comma-view copy could be either part of a note or an incomplete row, with no way to tell from the clipboard text.)_

  JupyterLab Comma-view copies preserve literal quotes and are accepted when each record is on one numbered line. If an unmarked line could be part of a cell or a damaged row, refuse the copy and ask for the saved CSV or the JupyterLab Tab view. The saved CSV and numbered Tab-view copies still support multiline cells and preserve the same fields.

- **2026-12-11T00:59:29.391Z** _(Four sealed rejections exposed recurring risks in automatic plan reconstruction and Finder consolidation across offline devices. Explicit review scope and direct access to earlier imports preserve the everyday benefits and remove the need to infer destructive changes.)_

  Replace scope inferred from headings or edited text with a deliberate one-city or whole-trip revision. The Research screen's city action already supplies the choice. Confirm the scope at review and use the reviewed saved base. In a one-city paste, replace one safely identifiable block in place or insert a missing block for recovery. Keep the exact text, order and structure outside that block. Keep existing nested headings and prose in the answer, including any introductory text; add a city heading only when needed to file a headingless answer. A city visited on several legs, more than one relevant saved or pasted block, or an ambiguous or conflicting heading or target requires correcting the draft or explicitly choosing whole-trip review. Keep the draft through that choice. Do not use a stricter write rule to change how existing legacy headings are read. Preserve all repeated-city blocks in the Plan filter, city prompts, Stop extraction and derived plan needs. Edit plan preserves the exact submitted text and can save formatting-only changes with no Stop writes when the existing extractor yields the same candidates. Route-changing full-plan edits require an explicit whole-trip review. Review Stops from plan still reads the saved plan and does not replace its text. Preserve existing matching, history and missing-city recovery.

Supersede the earlier Finder tidy and offline relinking requirements. On Home, keep numbered legacy destinations directly accessible in one Earlier Finder imports disclosure. Use cleaned display labels there, show known countries and distinguish the original entries. Each link opens its original, fully usable destination. Keep each record, research entry, option and existing trip link in place. When choosing an option from an earlier import, use the clean name for the new trip city while retaining the original destination and option IDs. Keep genuine visit recognition for existing linked trips. Normal imports use the existing clean-destination and option-refresh rules with country distinctions, excluding numbered legacy records from import matching. When only earlier imports exist, a fresh import may create one clean destination for the city and country. Repeating it refreshes that destination. Preserve the supported CSV and clipboard formats and refuse malformed numbered rows before preview.

Retain personal preparation with transactional writes and draft protection, the existing travel disclosures with recorded start evidence and remembered choices, and current research prompts including the foreground sync trigger. The saved default companions compatibility rule still applies to exact default wording; current user edits are literal in every output.

Update README.md and docs/iphone-mac-acceptance.md to document the resulting journeys and named proof. Refresh the affected Flow proposals and report through Prismatica against the resulting implementation. Describe earlier Finder access and explicit plan revision in their own Flows, remove Finder migration and replay claims from the destinations, sync and restore proposals and report, and retain the preparation, travel and foreground sync changes that the final patch proves.

## The Delta this change was framed from

# A revision speaks only for the cities in its scope: the cities a paste names, the one the traveller chooses for an unlabelled answer, or the blocks Edit plan changed. Stops of every other city keep their content, route state and relative order. Review states the scope. Re-pasting a city returns its kept-off-route places with their history.

_approved · about "research-and-revise-trip-plan" step 2_

## Today

Pasting or editing a plan runs the revision over every extracted Stop. A Plan-tab paste of one city on a multi-city trip drops the other cities' plan text and moves their Stops to Kept off the route. The city action keeps the text but still resets the other cities' manual order.

## Instead

A revision speaks only for the cities in its scope: the cities a paste names, the one the traveller chooses for an unlabelled answer, or the blocks Edit plan changed. Stops of every other city keep their content, route state and relative order. Review states the scope. Re-pasting a city returns its kept-off-route places with their history.

## Keep

- The plan stays a draft until review is applied; a failed save keeps the draft.
- Within scope, ambiguous places must be decided before Apply, and matching, personal-place retention, checklist retirement and Kept off the route behave as today.
- Edit plan remains a whole-text edit with staged review.
- Choosing the whole trip, and plans without city headings, behave as today.

## New assumptions

- A Stop belongs to a revision's scope by its leg, or with no leg by the city its planSource names; a hand-added place with no leg can be matched but is never retired by a scoped revision.

## Show me

On a two-city trip whose Tirana Stops are hand-ordered, Plan tab > Paste revised plan with only a "# Verona" answer: review says Tirana stays as it is; after Apply, Tirana's plan section, Stops and their order are exactly as before and Verona is revised.



## Re-review after a rejection — scoped to the rework

The last review of this contract asked for changes. This is NOT the whole plan
restated: it is what changed since the previously reviewed head, the findings
that review recorded, and the paths the rework touched — read any file you need
from the lane. The same Check already bound to this head is not to be rerun
wholesale.

**Approved intent:** `.prismatica/intents/20261209-revise-one-city-safely-tidy-finder-dupli-1aca.md`

**What changed since the previously reviewed head:**

`````diff
diff --git a/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md b/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
index 6ff49133acae7bb056955bfe840de8cb8a9c06d5..9601475768af84fbc70ad4767810d8b996622c99 100644
--- a/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
+++ b/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
@@ -1,10 +1,10 @@
 ---
 id: consider-destinations-and-choose-trip
 proposalType: update
-reason: New imports use a clean destination. Earlier Finder records keep their
-  original identities.
+reason: Validate both numbered copies. Distinguish earlier entries and recognise
+  completed visits to the same known city and country.
 proposedBy: agent
-createdAt: 2026-12-11T01:14:47.983Z
+createdAt: 2026-12-11T11:13:24.495Z
 status: works
 presentation:
   title: Compare options and choose a trip
@@ -21,14 +21,16 @@ truth:
         optional search settings, and select rows.
       shows: The preview shows the supported CSV or clipboard fields with literal
         quotes. A damaged numbered Comma-view row names the line and offers the
-        saved CSV or Tab view. Existing clean options are marked.
+        saved CSV or Tab view. Existing clean options are marked. Both numbered
+        views reject clipped records before preview. Quoted multiline Notes
+        remain readable in the saved CSV and Tab view.
       changes: Import files selected rows under the clean city and recorded country.
         Repeating a search refreshes matching options and keeps their IDs and
         notes.
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.275Z
     - actor: Traveller
       action: Open a destination, edit research or options (a link alone is enough to
         start one) and compare by fare or by estimate.
@@ -43,7 +45,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.275Z
     - actor: Traveller
       action: Choose an option.
       shows: A linked trip appears with known facts and a list of details still to
@@ -54,14 +56,16 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.275Z
   endsWith: A linked trip is available for planning without losing the research
     behind the choice.
   variations:
     - name: Open earlier Finder imports
       differs: Home shows clean labels and recorded countries. Each link opens the
         original destination for research, comparison and choosing. Opening the
-        list keeps destinations and trips as saved.
+        list keeps destinations and trips as saved. Import numbers distinguish
+        identical source rows. A completed linked trip with a matching city leg
+        confirms a visit across entries for the same known city and country.
       status: works
   rules: []
   involves: []
@@ -101,7 +105,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** New imports use a clean destination. Earlier Finder records keep their original identities.
+**Reason:** Validate both numbered copies. Distinguish earlier entries and recognise completed visits to the same known city and country.
 
 ## Goal
 
@@ -118,7 +122,7 @@ _nothing extra required_
 ## Steps
 
 1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
-   - Shows: The preview shows the supported CSV or clipboard fields with literal quotes. A damaged numbered Comma-view row names the line and offers the saved CSV or Tab view. Existing clean options are marked.
+   - Shows: The preview shows the supported CSV or clipboard fields with literal quotes. A damaged numbered Comma-view row names the line and offers the saved CSV or Tab view. Existing clean options are marked. Both numbered views reject clipped records before preview. Quoted multiline Notes remain readable in the saved CSV and Tab view.
    - Changes: Import files selected rows under the clean city and recorded country. Repeating a search refreshes matching options and keeps their IDs and notes.
 
 2. **Traveller** Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
@@ -135,7 +139,7 @@ A linked trip is available for planning without losing the research behind the c
 
 ## Variations
 
-- **Open earlier Finder imports** — Home shows clean labels and recorded countries. Each link opens the original destination for research, comparison and choosing. Opening the list keeps destinations and trips as saved. _(Works now)_
+- **Open earlier Finder imports** — Home shows clean labels and recorded countries. Each link opens the original destination for research, comparison and choosing. Opening the list keeps destinations and trips as saved. Import numbers distinguish identical source rows. A completed linked trip with a matching city leg confirms a visit across entries for the same known city and country. _(Works now)_
 
 ## Rules
 
diff --git a/.prismatica/flows/proposals/follow-stops-and-record-visits.md b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
index 87ab9a0daf5a8f2734ece81899cff244e9dd65c0..d990e444028f927204e2c0d5f5cedc794fa01fcd 100644
--- a/.prismatica/flows/proposals/follow-stops-and-record-visits.md
+++ b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
@@ -1,9 +1,10 @@
 ---
 id: follow-stops-and-record-visits
 proposalType: update
-reason: A booked ride advances the default fold when it satisfies the departure buffer.
+reason: Fold a leg early only when the ride is held or paid and its timing meets
+  the departure buffer.
 proposedBy: agent
-createdAt: 2026-12-11T01:14:47.983Z
+createdAt: 2026-12-11T11:13:24.495Z
 status: works
 presentation:
   title: Follow Stops and record visits
@@ -20,13 +21,15 @@ truth:
         counts. A leg with a later leg to follow folds at its own departure or
         when you set off for a booked ride that meets the departure buffer. A
         suspect or too-tight ride leaves the fold tied to departure. Untimed
-        legs stay open by default. Reordering opens every group.
+        legs stay open by default. Reordering opens every group. A planned ride
+        leaves the list open until departure. A confirmed return ticket covering
+        the ride counts as booked.
       changes: The chosen view, and any fold or unfold the traveller makes, are
         remembered locally for the session, across opening a Stop and returning.
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.301Z
     - actor: Traveller
       action: Open directions for a Stop with a pin.
       shows: Google Maps opens for the destination.
@@ -101,7 +104,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** A booked ride advances the default fold when it satisfies the departure buffer.
+**Reason:** Fold a leg early only when the ride is held or paid and its timing meets the departure buffer.
 
 ## Goal
 
@@ -118,7 +121,7 @@ _nothing extra required_
 ## Steps
 
 1. **Traveller** Open the list or map, choose a city and open a Stop.
-   - Shows: On a multi-leg route, each leg has a heading with stop and visited counts. A leg with a later leg to follow folds at its own departure or when you set off for a booked ride that meets the departure buffer. A suspect or too-tight ride leaves the fold tied to departure. Untimed legs stay open by default. Reordering opens every group.
+   - Shows: On a multi-leg route, each leg has a heading with stop and visited counts. A leg with a later leg to follow folds at its own departure or when you set off for a booked ride that meets the departure buffer. A suspect or too-tight ride leaves the fold tied to departure. Untimed legs stay open by default. Reordering opens every group. A planned ride leaves the list open until departure. A confirmed return ticket covering the ride counts as booked.
    - Changes: The chosen view, and any fold or unfold the traveller makes, are remembered locally for the session, across opening a Stop and returning.
 
 2. **Traveller** Open directions for a Stop with a pin.
diff --git a/.prismatica/flows/proposals/prepare-bookings-and-departures.md b/.prismatica/flows/proposals/prepare-bookings-and-departures.md
index 398e7e7464ffe5f62378e3af4c6233a51c14a7dc..87bf9c6ce61e27038457e04af3286e3dacf304b9 100644
--- a/.prismatica/flows/proposals/prepare-bookings-and-departures.md
+++ b/.prismatica/flows/proposals/prepare-bookings-and-departures.md
@@ -1,10 +1,10 @@
 ---
 id: prepare-bookings-and-departures
 proposalType: update
-reason: Drafts survive suggestions and pending preparation saves. Recorded start
-  evidence controls the default disclosure.
+reason: Check rules against the stored trip and legs. Protect the current reword
+  and use confirmed rides for travel folds.
 proposedBy: agent
-createdAt: 2026-12-11T01:14:47.983Z
+createdAt: 2026-12-11T11:13:24.495Z
 status: works
 presentation:
   title: Prepare bookings and departures
@@ -34,14 +34,15 @@ truth:
         open before the trip and folded from the same start. The departure card
         gives leave-by from the ride’s own time less the time to reach it and
         the cushion, when it lands and, where the ride home is known, when you
-        are home."
+        are home. A timed return alone supplies no start. A timed ride advances
+        the fold only when the corresponding transfer is booked or paid."
       changes: Booking needs are derived rather than stored; a payment or document
         stays with the departure it was for when legs are added or moved; a fold
         or unfold of the traveller's own is kept for the session.
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.288Z
     - actor: Traveller
       action: Open a need and enter the known reservation or actual payment, say which
         other ticket it is on, or attach a saved ticket or receipt.
@@ -68,7 +69,9 @@ truth:
         skip, restore, delete or reword aimed at a removed line or its
         replacement in another section is refused. A suggestion keeps other
         typed words in place. A pending Add, reword or recovery save leaves
-        newer input available.
+        newer input available. Tick, skip and restore check that the rule still
+        applies to the stored legs. Finish or cancel an open reword before
+        starting another, including during recovery.
       changes: Preparation choices are written to the trip as stored, so quick ticks
         or an intervening sync never undo each other; Trip.prep keeps its shape;
         a personal line never writes an expense, quote or booking reference;
@@ -77,7 +80,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.288Z
   endsWith: Remaining arrangements, departure and landing times, and the saved
     originals reflect the saved evidence.
   variations: []
@@ -141,7 +144,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Drafts survive suggestions and pending preparation saves. Recorded start evidence controls the default disclosure.
+**Reason:** Check rules against the stored trip and legs. Protect the current reword and use confirmed rides for travel folds.
 
 ## Goal
 
@@ -158,7 +161,7 @@ The traveller opens the Plan tab of an upcoming trip.
 ## Steps
 
 1. **Systema** Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
-   - Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals, with the traveller's own list (Getting ready) under the derived lines in the same card: Add is always offered, the list opens a week before the recorded start, including a date-only trip and folds from the trip's start — setting off for a booked ride to the airport or station that meets the departure buffer, or leaving home, or the first day in the zone that supplied it — also while the page stays open; a line just added shows the list until the next return to the app or that start, and a reword under way keeps it in view. Tickets and documents is open before the trip and folded from the same start. The departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home.
+   - Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals, with the traveller's own list (Getting ready) under the derived lines in the same card: Add is always offered, the list opens a week before the recorded start, including a date-only trip and folds from the trip's start — setting off for a booked ride to the airport or station that meets the departure buffer, or leaving home, or the first day in the zone that supplied it — also while the page stays open; a line just added shows the list until the next return to the app or that start, and a reword under way keeps it in view. Tickets and documents is open before the trip and folded from the same start. The departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home. A timed return alone supplies no start. A timed ride advances the fold only when the corresponding transfer is booked or paid.
    - Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved; a fold or unfold of the traveller's own is kept for the session.
 
 2. **Traveller** Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt.
@@ -166,7 +169,7 @@ The traveller opens the Plan tab of an upcoming trip.
    - Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied.
 
 3. **Traveller** Mark check-in or preparation items, add, reword or delete personal items, or put irrelevant ones aside.
-   - Shows: The remaining preparation updates; the derived lines' count and states never change; adding or rewording onto a line already there is refused by name, and a failed save (the trip deleted elsewhere) says so and keeps the typed text. Unsaved Add and reword text is kept for the session and is where it was on return; a reword whose line another device changes keeps its words, to add as a line of their own; a trip a sync deletes leaves them on the trip list to copy or dismiss. A tick, skip, restore, delete or reword aimed at a removed line or its replacement in another section is refused. A suggestion keeps other typed words in place. A pending Add, reword or recovery save leaves newer input available.
+   - Shows: The remaining preparation updates; the derived lines' count and states never change; adding or rewording onto a line already there is refused by name, and a failed save (the trip deleted elsewhere) says so and keeps the typed text. Unsaved Add and reword text is kept for the session and is where it was on return; a reword whose line another device changes keeps its words, to add as a line of their own; a trip a sync deletes leaves them on the trip list to copy or dismiss. A tick, skip, restore, delete or reword aimed at a removed line or its replacement in another section is refused. A suggestion keeps other typed words in place. A pending Add, reword or recovery save leaves newer input available. Tick, skip and restore check that the rule still applies to the stored legs. Finish or cancel an open reword before starting another, including during recovery.
    - Changes: Preparation choices are written to the trip as stored, so quick ticks or an intervening sync never undo each other; Trip.prep keeps its shape; a personal line never writes an expense, quote or booking reference; check-in persists on the departure; unsaved words stay on this device for the session, never synced or backed up.
 
 ## Ends with
diff --git a/.prismatica/flows/proposals/research-and-revise-trip-plan.md b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
index 9756e0c5948f2f46d63f2c560f9e8ba4d8fe09ee..f6060dd1dc6a70acc3c6b7850091a873f496a918 100644
--- a/.prismatica/flows/proposals/research-and-revise-trip-plan.md
+++ b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
@@ -1,10 +1,10 @@
 ---
 id: research-and-revise-trip-plan
 proposalType: update
-reason: Choose one city or the whole trip. Retain plan structure, legacy
-  headings and personal history.
+reason: Use rendered Markdown boundaries and the recorded city of an unassigned
+  Stop at review and Apply.
 proposedBy: agent
-createdAt: 2026-12-11T01:14:47.983Z
+createdAt: 2026-12-11T11:13:24.495Z
 status: works
 presentation:
   title: Research and revise a plan
@@ -26,7 +26,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.262Z
     - actor: Traveller
       action: Run the prompt outside Systema. Paste the answer through the Research
         prompt’s city action or the Plan tab’s Paste revised plan. You can also
@@ -38,13 +38,16 @@ truth:
         a deliberate whole-trip review. The draft stays available. The Plan
         filter and city prompts include every block for a returning city and
         recognise legacy headings. Review Stops from plan reads the saved text.
+        Underlined and indented city headings use the same Markdown
+        interpretation as the Plan. Uncertain boundaries require whole-trip
+        review.
       changes: A city paste replaces only its existing block, or adds a missing one.
         Edit plan keeps the submitted text. Formatting that yields the same
         places leaves Stops as saved. Route changes require whole-trip review.
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.262Z
     - actor: Traveller
       action: Decide each ambiguous place, review the other matches and apply the plan.
       shows: Apply checks the saved plan, Stops and legs and validates the reviewed
@@ -53,11 +56,12 @@ truth:
         their text, relative order, fields and route state. Matching retains
         personal edits, visit history, checklists, photos, bookings and Moment
         links. Re-pasting a missing city can put its original places back on the
-        route.
+        route. A Stop imported before legs existed can be recovered with its
+        original visit and links when its heading identifies the city.
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T01:14:33.181Z
+        at: 2026-12-11T11:13:24.262Z
   endsWith: The revised plan and Stops are saved together with personal records retained.
   variations: []
   rules:
@@ -113,7 +117,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Choose one city or the whole trip. Retain plan structure, legacy headings and personal history.
+**Reason:** Use rendered Markdown boundaries and the recorded city of an unassigned Stop at review and Apply.
 
 ## Goal
 
@@ -134,12 +138,12 @@ _nothing extra required_
    - Changes: Copy saves only the answers changed on this screen over the currently stored trip. The app makes no AI request.
 
 2. **Traveller** Run the prompt outside Systema. Paste the answer through the Research prompt’s city action or the Plan tab’s Paste revised plan. You can also use Edit plan on the Plan tab or Review Stops from plan on the Stops tab.
-   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. Multiple visits or conflicting headings require corrected text or a deliberate whole-trip review. The draft stays available. The Plan filter and city prompts include every block for a returning city and recognise legacy headings. Review Stops from plan reads the saved text.
+   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. Multiple visits or conflicting headings require corrected text or a deliberate whole-trip review. The draft stays available. The Plan filter and city prompts include every block for a returning city and recognise legacy headings. Review Stops from plan reads the saved text. Underlined and indented city headings use the same Markdown interpretation as the Plan. Uncertain boundaries require whole-trip review.
    - Changes: A city paste replaces only its existing block, or adds a missing one. Edit plan keeps the submitted text. Formatting that yields the same places leaves Stops as saved. Route changes require whole-trip review.
 
 3. **Traveller** Decide each ambiguous place, review the other matches and apply the plan.
    - Shows: Apply checks the saved plan, Stops and legs and validates the reviewed matches. A refusal keeps the draft.
-   - Changes: The revision and reviewed Stops save together. Other cities retain their text, relative order, fields and route state. Matching retains personal edits, visit history, checklists, photos, bookings and Moment links. Re-pasting a missing city can put its original places back on the route.
+   - Changes: The revision and reviewed Stops save together. Other cities retain their text, relative order, fields and route state. Matching retains personal edits, visit history, checklists, photos, bookings and Moment links. Re-pasting a missing city can put its original places back on the route. A Stop imported before legs existed can be recovered with its original visit and links when its heading identifies the city.
 
 ## Ends with
 
diff --git a/README.md b/README.md
index ddc13f40750cf8d519c198c47e8acf2c795a1fd4..e85da531baa63629a20d92fbd30c6dbba8f37f95 100644
--- a/README.md
+++ b/README.md
@@ -90,7 +90,10 @@ subscription.**
   its research, compare its options, or choose a trip. Existing links still
   open that entry. New results go to a clean destination for the city and
   country. Paste the results again to refresh its options with their existing
-  IDs and notes.
+  IDs and notes. Each earlier entry has its own link and import number, even
+  when two source rows had the same number. A completed trip linked to an
+  earlier entry counts as a visit for another entry with the same city and
+  known country. Choosing an option still belongs to its original entry.
   A table that can't be
   lined up is refused — as is one with two headings for one column (`Out date`
   and `Out Date`) or a time no clock shows. A blank return day stays unknown. The search's price map and its older calendar exports
@@ -221,8 +224,12 @@ subscription.**
   folds away again once the trip is under way (from the same start as **Tickets
   and documents**), and a fold of your own wins. Adding a line shows the list
   until you next come back to the app or the trip starts; a reword under way
-  keeps its line in view. A tick, skip, restore, delete or reword aimed at a line moved to a different
-  section or removed elsewhere is refused. The wording and section identify
+  keeps its line in view. A timed ride can bring the start forward once the
+  booking is held or paid and the ride allows the departure buffer. A timed
+  return alone supplies no start. A tick, skip, restore, delete or reword aimed at a line moved to a different
+  section or removed elsewhere is refused. This includes rules that cease to
+  apply when the legs change. Finish or cancel a reword before editing a
+  second line, including when the first line changes on another device. The wording and section identify
   your line, so an identical replacement in the same section looks the same.
   Each tick and edit is made to the trip as stored, so two quick ticks, or a
   sync landing between them, never undo each other. A line already on the list
@@ -304,7 +311,11 @@ subscription.**
      heading. If the answer names another city, has several blocks, or the
      trip returns to the selected city, keep the draft and correct it or choose
      whole-trip review. All visits remain visible in the Plan filter and city
-     prompt, including older headings such as **A morning in Verona**.
+     prompt, including older headings such as **A morning in Verona** or
+     **Verona2027**. City boundaries follow rendered Markdown headings,
+     including underlined titles. If the boundary is uncertain, use whole-trip
+     review. A recovered Stop can keep its visit and Moment link even when
+     its original city heading was recorded before the trip had legs.
      **Edit plan** saves formatting verbatim when the extracted places are
      the same. For changes to the route, use **Review Stops for whole trip**.
      **Review Stops from plan** on the Stops tab uses the saved text. Apply
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index 09cec83c5fe3be4d5d6dade18491375959e9aab2..b38068443b1d09af6259cf150086366f822cd0a2 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -132,7 +132,8 @@ no time — it starts folded and needs one tap.
   disposable, so these destinations go with it.
 - If the disposable preview has numbered destinations, open **Earlier Finder
   imports** on Home and tap one. Its research and options should still open
-  under their original record.
+  under their original record. If two entries share the same city, country and
+  source row number, their import numbers distinguish the two links.
 - In **ZZ Verona and Tirana → Plan**, open **Paste plan** and paste this
   starter itinerary. Choose **The whole trip's plan**, review and apply.
 
@@ -177,11 +178,12 @@ not establish native iPhone or live NAS behaviour.
 | Guarantee | Named evidence |
 | --- | --- |
 | Plan and Research use explicit scope. Apply preserves other cities and refuses a stale review. Legacy headings and every repeated visit remain readable. | `an explicitly scoped revision preserves every other city's plan and Stops`, `both paste routes honour explicit scope and keep the plan structure`, `the city paste keeps its target and saved base through concurrent edits` |
-| Re-pasting a missing city restores its Stops and links. | `re-pasting a lost city brings its kept-off-route places back with their visits` |
-| Finder copies preserve quotes and supported multiline cells. Truncated or unmarked numbered rows are refused before preview. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
-| Earlier imports keep their original destinations, research, options and links. New imports refresh the clean destination on repetition. | `earlier Finder destinations stay usable and repeat imports refresh the clean destination`, `Finder chosen badges, removal warnings and research links use the destination and option pair` |
-| Preparation writes keep bookings separate and protect drafts, including through sync and delayed saves. | `a personal line in Before you go can be edited and never settles a booking`, `a personal line is changed only while its words are on the list` |
-| Travel folds follow recorded dates and use rides that satisfy the departure buffer. Explicit choices survive navigation. | `while travelling, finished cities and documents start folded and a choice survives opening a stop`, `a fold follows the trip start and the time now, and only your choice overrides it` |
+| Underlined and indented headings delimit cities. Fenced examples stay literal. An uncertain boundary leaves the draft available. | `uses rendered city boundaries and preserves the original neighbouring Markdown`, `both paste routes honour explicit scope and keep the plan structure` |
+| Re-pasting a missing city restores its Stops and links, including a visit recorded under a qualified heading before legs existed. | `re-pasting a lost city brings its kept-off-route places back with their visits` |
+| Finder copies preserve quotes and supported multiline cells. Truncated rows in either numbered view and unmarked rows are refused before preview. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
+| Earlier imports with identical row numbers open separately. Visit evidence follows a recorded city and country across entries. Each option stays with its original destination. New imports refresh the clean destination on repetition. | `earlier Finder destinations stay usable and repeat imports refresh the clean destination`, `Finder chosen badges, removal warnings and research links use the destination and option pair` |
+| Preparation writes keep bookings separate and protect drafts, including a reword orphaned by sync. Rules are checked against the current legs on every tick, skip and restore. | `a personal line in Before you go can be edited and never settles a booking`, `a personal line is changed only while its words are on the list` |
+| Travel folds follow recorded dates and use booked or paid rides that satisfy the departure buffer. A planned coach or a lone return supplies no earlier start. Explicit choices survive navigation. | `while travelling, finished cities and documents start folded and a choice survives opening a stop`, `a fold follows the trip start and the time now, and only your choice overrides it` |
 | Prompt outputs use current saved facts and literal active answers. Foreground sync updates the open prompt. | `every prompt on an open screen describes the party from the trip size now`, `returning to the app pulls another device leg change into an open prompt` |
 
 The browser tests use isolated records. The physical iPhone and JupyterLab
diff --git a/src/components/BeforeYouGo.svelte b/src/components/BeforeYouGo.svelte
index 5e3a9ef2eb55c3fe3caedcc367b89c953dc7f5b7..cebcae8bd5f75255ff22330f96ac79599d3dfb38 100644
--- a/src/components/BeforeYouGo.svelte
+++ b/src/components/BeforeYouGo.svelte
@@ -1,6 +1,6 @@
 <script lang="ts">
   import { liveQuery } from 'dexie';
-  import { db, type City, type Photo, type Trip } from '../lib/db';
+  import type { City, Photo, Trip } from '../lib/db';
   import { documentsFor, tripDocLinks, tripDocuments } from '../lib/attachments';
   import {
     STATE_WORD,
@@ -8,7 +8,6 @@
     outstanding,
     setCheckedIn,
     tripIsOver,
-    tripNeeds,
     type Need,
   } from '../lib/needs';
   import { focusOpener } from '../lib/ui-memory';
@@ -16,7 +15,7 @@
   import BookNeed from './BookNeed.svelte';
   import Icon from './Icon.svelte';
   import PersonalPrep from './PersonalPrep.svelte';
-  import { prepItems, watchClock } from '../lib/prep';
+  import { prepItems } from '../lib/prep';
 
   /**
    * What is still unresolved before this trip — worked out, not ticked.
@@ -30,17 +29,8 @@
    * Under them, in the same card, the traveller's own list (PersonalPrep): the
    * card shows while either half has something to say.
    */
-  let { trip, cities }: { trip: Trip; cities: City[] } = $props();
-
-  const expensesQ = liveQuery(() => db.expenses.where('tripId').equals(trip.id).toArray());
-  const stopsQ = liveQuery(() => db.stops.where('tripId').equals(trip.id).toArray());
-
-  // Once a minute: only check-in appears on a clock, and it appears calmly.
-  let now = $state(Date.now());
-  $effect(() => watchClock((t) => (now = t)));
-
+  let { trip, cities, needs, now }: { trip: Trip; cities: City[]; needs: Need[]; now: number } = $props();
   const over = $derived(tripIsOver(trip, cities, now));
-  const needs = $derived(tripNeeds(trip, cities, $expensesQ ?? [], $stopsQ ?? [], now));
   const todo = $derived(outstanding(needs));
   const done = $derived(needs.filter((n) => n.done));
   // On a ticket nobody has bought yet: not a second thing to sort out, but
@@ -180,7 +170,7 @@
       {/if}
     {/if}
 
-    <PersonalPrep {trip} {cities} />
+    <PersonalPrep {trip} {cities} {needs} />
   </section>
 {/if}
 
diff --git a/src/components/PersonalPrep.svelte b/src/components/PersonalPrep.svelte
index 49e0c0aa15d94776734c27fd7829520c8c9c2e33..cdd71346c317e4a15281661d1204142a7e2e1c53 100644
--- a/src/components/PersonalPrep.svelte
+++ b/src/components/PersonalPrep.svelte
@@ -5,6 +5,7 @@
   import { recall, remember } from '../lib/ui-memory';
   import {
     GROUPS,
+    bookedRide,
     GROUP_LABEL,
     PREP_DRAFTS,
     ownPrepSuggestions,
@@ -20,6 +21,7 @@
     type PrepGroup,
     type PrepItem,
   } from '../lib/prep';
+  import type { Need } from '../lib/needs';
   import { tripDisplayName } from '../lib/trip-shape';
 
   /**
@@ -39,7 +41,7 @@
    * the list itself opens the week before and folds away once you have left,
    * unless you have opened or folded it yourself.
    */
-  let { trip, cities }: { trip: Trip; cities: City[] } = $props();
+  let { trip, cities, needs }: { trip: Trip; cities: City[]; needs: Need[] } = $props();
 
   let now = $state(Date.now());
   $effect(() => watchClock((t) => (now = t)));
@@ -47,7 +49,8 @@
   const tripsQ = liveQuery(() => db.trips.toArray());
   const suggestions = $derived(ownPrepSuggestions($tripsQ ?? [], trip.id));
 
-  const due = $derived(prepIsDue(trip, cities, now));
+  const booked = $derived(bookedRide(needs, 'transfer-uk:out'));
+  const due = $derived(prepIsDue(trip, cities, now, booked));
   const all = $derived(prepItems(trip, cities));
   const items = $derived(all.filter((i) => !i.skipped));
   const aside = $derived(all.filter((i) => i.skipped));
@@ -110,7 +113,7 @@
   // you next come back to the app or the trip starts; then the list folds as
   // it would have. A reword under way keeps its line in view.
   let added = $state(false);
-  const underway = $derived(tripUnderway(trip, cities, now));
+  const underway = $derived(tripUnderway(trip, cities, now, booked));
   let wasUnderway = untrack(() => underway);
   $effect(() => {
     if (underway && !wasUnderway) added = false;
@@ -234,7 +237,7 @@
                 <button
                   class="btn btn--ghost btn--sm"
                   aria-label={`Reword ${item.label}`}
-                  disabled={editingSave}
+                  disabled={editing !== null || editingSave}
                   onclick={() => {
                     editing = item.key;
                     editGroup = item.group;
diff --git a/src/components/PlanRevision.svelte b/src/components/PlanRevision.svelte
index 752260bda70ff14ce286264ceb690193c451f193..93d0a5da3fc5e9ceb09d88f25ce9e1c6005cf38a 100644
--- a/src/components/PlanRevision.svelte
+++ b/src/components/PlanRevision.svelte
@@ -4,7 +4,6 @@
   import { extractStopsFromPlan, legLabel } from '../lib/stops';
   import { replaceCityBlock } from '../lib/headings';
   import {
-    mayMatch,
     planChoices,
     planCityId,
     planRetained,
@@ -223,7 +222,7 @@
                   <option value={UNDECIDED} disabled>Choose…</option>
                 {/if}
                 <option value="">Add as a new place</option>
-                {#each (deciding ? pool.filter( (s) => choices[i].includes(s.id), ) : pool).filter( (s) => mayMatch(c, s, scope), ) as s (s.id)}
+                {#each (deciding ? pool.filter((s) => choices[i].includes(s.id)) : pool) as s (s.id)}
                   <option value={s.id}>{recordLabel(s)} · keep this record</option>
                 {/each}
               </select>
diff --git a/src/components/tabs/PlanTab.svelte b/src/components/tabs/PlanTab.svelte
index 0793bc50038a5e8aada6cbcdd4b93e6a172cc51e..9976612703646e3090f21fc204c97c2b6604c6dd 100644
--- a/src/components/tabs/PlanTab.svelte
+++ b/src/components/tabs/PlanTab.svelte
@@ -14,7 +14,8 @@
   import PlanRevision from '../PlanRevision.svelte';
   import { samePlanPlaces } from '../../lib/plan-revision';
   import TripDocuments from '../TripDocuments.svelte';
-  import { tripUnderway, watchClock } from '../../lib/prep';
+  import { tripNeeds } from '../../lib/needs';
+  import { bookedRide, tripUnderway, watchClock } from '../../lib/prep';
   import { safeLink } from '../../lib/options';
   import { tripDepartures } from '../../lib/readiness';
   import { shortDateSpan, tripEndIso, tripStartIso } from '../../lib/trip-shape';
@@ -22,6 +23,7 @@
 
   let { trip }: { trip: Trip } = $props();
 
+  const expensesQ = liveQuery(() => db.expenses.where('tripId').equals(trip.id).toArray());
   const citiesQ = liveQuery(() => db.cities.where('tripId').equals(trip.id).sortBy('order'));
   const cities = $derived($citiesQ ?? []);
 
@@ -168,10 +170,11 @@
   let docsChoice = $state<Record<string, boolean>>({});
   let now = $state(Date.now());
   $effect(() => watchClock((t) => (now = t)));
+  const needs = $derived(tripNeeds(trip, cities, $expensesQ ?? [], $stopsQ ?? [], now));
   const docsOpen = $derived(
     docsChoice[docsKey] ??
       recall<boolean | null>(docsKey, null) ??
-      !tripUnderway(trip, cities, now),
+      !tripUnderway(trip, cities, now, bookedRide(needs, 'transfer-uk:out')),
   );
   function docsToggled(e: Event) {
     const o = (e.currentTarget as HTMLDetailsElement).open;
@@ -232,7 +235,7 @@
 
   {#if trip.status !== 'done'}
     <NextDeparture {trip} {cities} />
-    <BeforeYouGo {trip} {cities} />
+    <BeforeYouGo {trip} {cities} {needs} {now} />
     {@render documents()}
   {/if}
 
diff --git a/src/components/tabs/StopsTab.svelte b/src/components/tabs/StopsTab.svelte
index 4507790227bbe139b758248332bb5a4911c92dda..d6fe01aea14dbb83a51d699c374649dfffe41729 100644
--- a/src/components/tabs/StopsTab.svelte
+++ b/src/components/tabs/StopsTab.svelte
@@ -32,7 +32,8 @@
   } from '../../lib/moments';
   import { hasPin, mapsLink } from '../../lib/maps';
   import { legLeft, tripEndIso } from '../../lib/trip-shape';
-  import { watchClock } from '../../lib/prep';
+  import { tripNeeds } from '../../lib/needs';
+  import { bookedRide, watchClock } from '../../lib/prep';
   import PhotoGallery from '../PhotoGallery.svelte';
   import PhotoPicker from '../PhotoPicker.svelte';
   import MomentCapture from '../MomentCapture.svelte';
@@ -80,6 +81,7 @@
   }
 
   const stopsQ = liveQuery(() => db.stops.where('tripId').equals(trip.id).sortBy('order'));
+  const expensesQ = liveQuery(() => db.expenses.where('tripId').equals(trip.id).toArray());
   const citiesQ = liveQuery(() => db.cities.where('tripId').equals(trip.id).sortBy('order'));
   const photosQ = liveQuery(() => db.photos.where('tripId').equals(trip.id).toArray());
   const momentsQ = liveQuery(() => db.moments.where('tripId').equals(trip.id).sortBy('at'));
@@ -88,6 +90,7 @@
   const stops = $derived($stopsQ ?? []);
   const plannedStops = $derived(stops.filter((s) => !s.offPlan));
   const cities = $derived($citiesQ ?? []);
+  const needs = $derived(tripNeeds(trip, cities, $expensesQ ?? [], []));
   const allPhotos = $derived($photosQ ?? []);
   const history = $derived(visitedPlaces(stops, cities));
   const visitNumber = $derived(new Map(history.timed.map((s, i) => [s.id, i + 1])));
@@ -130,7 +133,7 @@
         rows,
         stops: placed.length,
         visited: placed.filter((s) => s.visited).length,
-        left: !!leg && legLeft(leg, cities, now),
+        left: !!leg && legLeft(leg, cities, now, bookedRide(needs, `transfer-out:${leg.id}`)),
       };
     });
   });
diff --git a/src/lib/headings.ts b/src/lib/headings.ts
index 19e8c69713f324c99fbeadcc2180e99e839d13db..0873ec5dd8bb8cbc793a2a3286ed3df3a4586d7c 100644
--- a/src/lib/headings.ts
+++ b/src/lib/headings.ts
@@ -1,8 +1,4 @@
-/**
- * Pure Markdown heading parsing. Used for the Plan tab's auto contents list and
- * (later) the optional deterministic "split plan into stops by heading" helper.
- * No AI, no library — just heading lines, skipping fenced code blocks.
- */
+import { marked } from 'marked';
 
 export interface Heading {
   depth: number; // 1–6
@@ -36,57 +32,71 @@ export interface Section extends Heading {
   body: string;
 }
 
-/**
- * Split the document into heading-delimited sections, each carrying the text
- * that follows it (up to the next heading). Fenced code is ignored for
- * heading detection but kept in bodies.
- */
-export function extractSections(markdown: string): Section[] {
-  const lines = markdown.split(/\r?\n/);
+/** Use the renderer's block grammar, retaining offsets into the original (possibly CRLF) paste. */
+function readHeadings(markdown: string) {
+  const tokens = marked.lexer(markdown);
+  const starts = [0, ...Array.from(markdown.matchAll(/\r\n?|\n/g), (m) => m.index + m[0].length)];
+  const headings: (Heading & { start: number; bodyStart: number })[] = [];
   const used = new Set<string>();
-  const out: Section[] = [];
-  let current: Section | null = null;
-  let buf: string[] = [];
-
-  let inFence = false;
-  let fenceMarker = '';
-
-  const flush = () => {
-    if (current) {
-      current.body = buf.join('\n').trim();
-      out.push(current);
+  let line = 0;
+  let openFence = false;
+  let uncertain = tokens.map((t) => t.raw).join('') !== markdown.replace(/\r\n?/g, '\n');
+  for (const token of tokens) {
+    const lines = token.raw.split('\n');
+    if (token.type === 'heading') {
+      const text = token.text.trim();
+      headings.push({
+        depth: token.depth,
+        text,
+        slug: slugify(text, used),
+        start: starts[line],
+        bodyStart: starts[line + token.raw.trimEnd().split('\n').length] ?? markdown.length,
+      });
+      // A link target, for example, can name a different city from its visible label.
+      if (
+        token.depth === 1 &&
+        (token.tokens?.some((t) => t.type !== 'text') || /&[#\w]+;/.test(text))
+      )
+        uncertain = true;
     }
-    buf = [];
-  };
-
-  for (const line of lines) {
-    const fence = line.match(/^\s*(```|~~~)/);
-    if (fence) {
-      const marker = fence[1];
-      if (!inFence) {
-        inFence = true;
-        fenceMarker = marker;
-      } else if (marker === fenceMarker) {
-        inFence = false;
-        fenceMarker = '';
-      }
-      buf.push(line);
-      continue;
-    }
-
-    const m = !inFence && line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
-    if (m) {
-      flush();
-      const depth = m[1].length;
-      const text = m[2].trim();
-      current = { depth, text, slug: slugify(text, used), body: '' };
-    } else {
-      buf.push(line);
+    if (token.type === 'code') {
+      const fence = /^ {0,3}(`{3,}|~{3,})/.exec(lines[0])?.[1];
+      if (
+        fence &&
+        !lines
+          .slice(1)
+          .some((s) => new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \\t]*$`).test(s))
+      )
+        openFence = true;
     }
+    marked.walkTokens([token], (child) => {
+      if (
+        child.type === 'html' ||
+        child.type === 'def' ||
+        (child !== token && child.type === 'heading' && child.depth === 1)
+      )
+        uncertain = true;
+    });
+    line += lines.length - 1;
   }
-  flush();
+  return { headings, openFence, uncertain };
+}
 
-  return out;
+export function extractHeadings(markdown: string): Heading[] {
+  return readHeadings(markdown).headings.map(({ depth, text, slug }) => ({ depth, text, slug }));
+}
+
+export function extractSections(markdown: string): Section[] {
+  const { headings } = readHeadings(markdown);
+  return headings.map(({ depth, text, slug, bodyStart }, i) => ({
+    depth,
+    text,
+    slug,
+    body: markdown
+      .slice(bodyStart, headings[i + 1]?.start)
+      .trim()
+      .replace(/\r\n?/g, '\n'),
+  }));
 }
 
 export interface PlanSegment {
@@ -94,30 +104,19 @@ export interface PlanSegment {
   text: string;
 }
 
-/** Split on level-1 (`# City`) headings: what precedes them, and each block. */
 function splitByH1(markdown: string) {
-  const segments: PlanSegment[] = [];
-  let start = 0;
-  let city: string | undefined;
-  let pre = markdown;
-  let fenceMarker: string | undefined;
-  for (const row of markdown.matchAll(/[^\n]*(?:\n|$)/g)) {
-    const line = row[0].replace(/\r?\n$/, '');
-    const fence = line.match(/^\s*(```|~~~)/)?.[1];
-    if (fence) {
-      if (!fenceMarker) fenceMarker = fence;
-      else if (fenceMarker === fence) fenceMarker = undefined;
-      continue;
-    }
-    const h1 = !fenceMarker && line.match(/^#\s+(.+?)\s*#*\s*$/);
-    if (!h1) continue;
-    if (city !== undefined) segments.push({ city, text: markdown.slice(start, row.index) });
-    else pre = markdown.slice(0, row.index);
-    city = h1[1].trim();
-    start = row.index;
-  }
-  if (city !== undefined) segments.push({ city, text: markdown.slice(start) });
-  return { pre, segments, openFence: !!fenceMarker };
+  const { headings, openFence, uncertain } = readHeadings(markdown);
+  const cities = headings.filter((h) => h.depth === 1);
+  return {
+    pre: markdown.slice(0, cities[0]?.start),
+    segments: cities.map((h, i) => ({
+      city: h.text,
+      text: markdown.slice(h.start, cities[i + 1]?.start),
+      headerLength: h.bodyStart - h.start,
+    })),
+    openFence,
+    uncertain,
+  };
 }
 
 /**
@@ -131,10 +130,10 @@ export function splitPlanByCity(markdown: string): PlanSegment[] {
   if (segments.length === 0) return [];
   // Don't lose any content that appeared before the first city heading.
   if (pre.trim()) segments[0].text = pre + segments[0].text;
-  return segments.map((s) => ({ ...s, text: s.text.trimEnd() }));
+  return segments.map((s) => ({ city: s.city, text: s.text.trimEnd() }));
 }
 
-const nameCharacter = /[\p{L}\p{M}\p{N}]/u;
+const nameCharacter = /[\p{L}\p{M}]/u;
 const namesByLength = (cities: string[]) =>
   [...new Set(cities.map((city) => city.trim()).filter(Boolean))].sort(
     (a, b) => b.length - a.length,
@@ -218,15 +217,22 @@ export function replaceCityBlock(
   order: string[],
 ): string {
   const key = (name: string) => name.trim().toLowerCase();
+  if (!pasted.trim()) throw new Error('Paste a city plan before applying');
   const mine = key(city);
   const legs = order.filter((name) => key(name) === mine);
   if (legs.length !== 1)
-    throw new Error(legs.length ? 'This city has several visits. Review the whole trip' : 'This city is no longer on the trip');
+    throw new Error(
+      legs.length
+        ? 'This city has several visits. Review the whole trip'
+        : 'This city is no longer on the trip',
+    );
 
   const plan = splitByH1(planText);
   const answer = splitByH1(pasted);
   const owns = (heading: string) => citiesNamed(heading, order).map(key);
   const existing = plan.segments.filter((s) => owns(s.city).includes(mine));
+  if (plan.uncertain || answer.uncertain)
+    throw new Error('This Markdown has an uncertain city boundary. Review the whole trip');
   if (plan.openFence || answer.openFence)
     throw new Error('Close the open code block before applying a city plan');
   if (existing.length > 1 || existing.some((s) => owns(s.city).length !== 1))
@@ -239,8 +245,8 @@ export function replaceCityBlock(
   const nl = (planText || pasted).includes('\r\n') ? '\r\n' : '\n';
   let block: string;
   if (first) {
-    const headerLength = first.text.indexOf('\n') + 1;
-    block = headerLength
+    const headerLength = first.headerLength;
+    block = /[\r\n]$/.test(first.text.slice(0, headerLength))
       ? first.text.slice(0, headerLength) + answer.pre + first.text.slice(headerLength)
       : first.text + (answer.pre ? nl + answer.pre : '');
   } else {
@@ -248,55 +254,35 @@ export function replaceCityBlock(
   }
   block = block.replace(/(?:\r?\n[ \t]*)+$/, '');
 
-  if (existing.length) {
-    const old = existing[0];
+  // Record the intended raw blocks first. Re-lexing the join catches interactions
+  // across a splice, such as the previous paragraph becoming part of a Setext heading.
+  const parts = plan.segments.map((s) => ({ city: s.city, text: s.text }));
+  let pre = plan.pre;
+  const old = existing[0];
+  if (old) {
     const separator = old.text.match(/(?:\r?\n[ \t]*)+$/)?.[0] ?? '';
-    return plan.pre + plan.segments.map((s) => s === old ? block + separator : s.text).join('');
-  }
-
-  const later = order.slice(order.findIndex((name) => key(name) === mine) + 1).map(key);
-  const after = plan.segments.findIndex((s) => {
-    const owners = owns(s.city);
-    return owners.length === 1 && later.includes(owners[0]);
-  });
-  const at = after < 0 ? plan.segments.length : after;
-  const before = plan.pre + plan.segments.slice(0, at).map((s) => s.text).join('');
-  const separator = !before || before.endsWith(nl + nl) ? '' : before.endsWith(nl) ? nl : nl + nl;
-  return before + separator + block + nl + (after < 0 ? '' : nl) +
-    plan.segments.slice(at).map((s) => s.text).join('');
-}
-
-/** Extract ATX (`#`-style) headings, ignoring anything inside fenced code. */
-export function extractHeadings(markdown: string): Heading[] {
-  const lines = markdown.split(/\r?\n/);
-  const used = new Set<string>();
-  const out: Heading[] = [];
-
-  let inFence = false;
-  let fenceMarker = '';
-
-  for (const line of lines) {
-    const fence = line.match(/^\s*(```|~~~)/);
-    if (fence) {
-      const marker = fence[1];
-      if (!inFence) {
-        inFence = true;
-        fenceMarker = marker;
-      } else if (marker === fenceMarker) {
-        inFence = false;
-        fenceMarker = '';
-      }
-      continue;
-    }
-    if (inFence) continue;
-
-    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
-    if (m) {
-      const depth = m[1].length;
-      const text = m[2].trim();
-      out.push({ depth, text, slug: slugify(text, used) });
-    }
+    parts[plan.segments.indexOf(old)] = { city: first?.city ?? city, text: block + separator };
+  } else {
+    const later = order.slice(order.findIndex((name) => key(name) === mine) + 1).map(key);
+    const next = parts.findIndex((s) =>
+      later.includes(headingCity(s.city, order)?.toLowerCase() ?? ''),
+    );
+    const at = next < 0 ? parts.length : next;
+    const before = at ? parts[at - 1].text : pre;
+    const gap = !before || before.endsWith(nl + nl) ? '' : before.endsWith(nl) ? nl : nl + nl;
+    if (at) parts[at - 1].text += gap;
+    else pre += gap;
+    parts.splice(at, 0, { city: first?.city ?? city, text: block + (next < 0 ? nl : nl + nl) });
   }
-
-  return out;
+  const result = pre + parts.map((s) => s.text).join('');
+  const read = splitByH1(result);
+  if (
+    read.uncertain ||
+    read.openFence ||
+    read.pre !== pre ||
+    read.segments.length !== parts.length ||
+    read.segments.some((s, i) => s.city !== parts[i].city || s.text !== parts[i].text)
+  )
+    throw new Error('This Markdown changes a city boundary. Review the whole trip');
+  return result;
 }
diff --git a/src/lib/options.ts b/src/lib/options.ts
index 9b033176838eb12a8a99819aef801f746d868249..3815d8a8fed1d00e14e968b89daf8d1d2d9844b0 100644
--- a/src/lib/options.ts
+++ b/src/lib/options.ts
@@ -217,24 +217,24 @@ function fromTabView(src: string): string | null {
   const lines = src.split('\n');
   const at = lines.findIndex((l) => l.trim());
   if (at < 0 || !/^\t[^\t]+$/.test(lines[at])) return null;
-  const file = lines.slice(at).map((line, i) => {
+  const file = lines.slice(at, lines.findLastIndex((line) => line !== '') + 1).map((line, i) => {
     if (i === 0) return line.slice(1);
     const number = /^\d+\t/.exec(line);
-    if (!number && line.trim())
+    if (!number)
       throw new OptionParseError(
-        `Line ${i + 1} of that copy has no row number in front of it, so it cannot be told which row it belongs to. Pick the .csv file the search saved.`,
+        `Line ${at + i + 1} of that copy has no row number in front of it, so it cannot be told which row it belongs to. Pick the .csv file the search saved.`,
       );
-    return number ? line.slice(number[0].length) : line;
+    return line.slice(number[0].length);
   });
   if (file.some((line) => line.includes('\t'))) throw new OptionParseError(TAB_IN_CELL);
-  return file.join('\n');
+  return '\n'.repeat(at) + file.join('\n') + '\n';
 }
 
 /**
  * Read a saved delimited table, including cells framed by quotes. The raw
  * numbered clipboard view has its own row boundary and bypasses quoting.
  */
-function tableRows(src: string, delimiter: string): { rows: string[][]; tabs: number } {
+function tableRows(src: string, delimiter: string, numberedCsv = false): { rows: string[][]; tabs: number } {
   const rows: string[][] = [];
   let row: string[] = [];
   let cell = '';
@@ -246,6 +246,18 @@ function tableRows(src: string, delimiter: string): { rows: string[][]; tabs: nu
     cell = '';
     fresh = true;
   };
+  let line = 1;
+  let start = 1;
+  const endRow = () => {
+    endCell();
+    if (numberedCsv && rows.length && row.length !== rows[0].length)
+      throw new OptionParseError(
+        `Line ${start} of that copy has ${row.length} cells; the header has ${rows[0].length}. Pick the .csv file the search saved.`,
+      );
+    if (!numberedCsv || rows.length || row.some(Boolean)) rows.push(row);
+    row = [];
+    start = line + 1;
+  };
   for (let i = 0; i < src.length; i += 1) {
     const ch = src[i];
     if (ch === '\t' && delimiter !== '\t') {
@@ -263,21 +275,19 @@ function tableRows(src: string, delimiter: string): { rows: string[][]; tabs: nu
       fresh = false;
     } else if (ch === delimiter) endCell();
     else if (ch === '\n') {
-      endCell();
-      rows.push(row);
-      row = [];
+      endRow();
     } else {
       cell += ch;
       fresh = false;
     }
+    if (ch === '\n') line += 1;
   }
   if (quoted)
     throw new OptionParseError(
       'A quotation mark in that table is never closed, so its rows cannot be told apart. Pick the .csv file the search saved instead.',
     );
-  endCell();
-  rows.push(row);
-  return { rows: rows.filter((r) => r.some((c) => c)), tabs };
+  if (cell || row.length || !src.endsWith('\n')) endRow();
+  return { rows: numberedCsv ? rows : rows.filter((r) => r.some((c) => c)), tabs };
 }
 
 /** What a notebook shows for nothing. */
@@ -380,7 +390,7 @@ function finderTable(text: string): { head: string[]; body: string[][] } {
   let [head, ...body]: [string[]?, ...string[][]] = numbered ?? [];
   for (const delimiter of file == null ? ['\t', ','] : [',']) {
     if (head) break;
-    const { rows, tabs } = tableRows(file ?? pasted, delimiter);
+    const { rows, tabs } = tableRows(file ?? pasted, delimiter, file != null);
     const at = rows.findIndex(isHeader);
     if (at < 0) continue;
     // Read with commas, a TAB is never the file's: refused, never stored.
@@ -409,7 +419,7 @@ function finderTable(text: string): { head: string[]; body: string[][] } {
   }
   // A notebook's caption under the table ("3 rows × 24 columns") is not a
   // row of it. Anything else is, and has to line up (see parseFinderCsv).
-  if (!numbered)
+  if (!numbered && file == null)
     body = body.filter((r) => !(r.filter(Boolean).length === 1 && CAPTION.test(r.find(Boolean)!)));
   const width = head.length;
   const startsWithNumber = (r: string[]) => /^\d+$/.test(r[0]);
diff --git a/src/lib/plan-revision.ts b/src/lib/plan-revision.ts
index 7cbe73548fb27bd02df175ab82abb7651e7e785c..50121e03d9577d06a5710fa12514fee576abc0d7 100644
--- a/src/lib/plan-revision.ts
+++ b/src/lib/plan-revision.ts
@@ -3,7 +3,7 @@ import { cityIds, extractStopsFromPlan, planItem, stopChoices, type StopCandidat
 import { same } from './sync';
 import { newId } from './ids';
 import { updateTrip } from './trips';
-import { replaceCityBlock } from './headings';
+import { headingCity, replaceCityBlock } from './headings';
 import { researchCities } from './prompt';
 
 const key = (name: string) => name.trim().toLocaleLowerCase();
@@ -32,7 +32,7 @@ function stopScope(s: Stop, cities: City[], cityKey: string): 'in' | 'free' | 'o
   }
   const city = s.planSource?.city;
   if (!city) return 'free';
-  return key(city) === cityKey ? 'in' : 'out';
+  return key(headingCity(city, cityNames(cities)) ?? '') === cityKey ? 'in' : 'out';
 }
 
 /** The places a revision may match: all of them, or those of its cities and the free ones. */
@@ -68,17 +68,6 @@ export function planCityId(candidate: StopCandidate, cities: City[]): string | n
   return legs.length === 1 ? legs[0].id : null;
 }
 
-/**
- * Whether a revision may take an existing place as this candidate. In a
- * scoped revision a place with no leg belongs to the city its plan source
- * names, and only that city's candidates may take it; one whose source names
- * no city (see stopScope) may be taken by any.
- */
-export function mayMatch(c: StopCandidate, s: Stop, scope: RevisionScope): boolean {
-  const city = s.planSource?.city;
-  return !scope || !!s.cityId || !city || key(city) === key(c.city ?? '');
-}
-
 /**
  * The existing places each candidate could be, by the same rule legacy import
  * uses (stopChoices). An existing place keeps its own leg, even in a city the
@@ -95,8 +84,8 @@ export function planChoices(
   const legs = cityIds(cities);
   const pool = scopePool(stops, cities, scope);
   return candidates.map((c) => {
-    const own = pool.filter((s) => mayMatch(c, s, scope));
-    const ids = stopChoices(c, own, legs, used).map((s) => s.id);
+    if (scope && key(c.city ?? '') !== key(scope)) return [];
+    const ids = stopChoices(c, pool, legs, used).map((s) => s.id);
     if (ids.length === 1) used.add(ids[0]);
     return ids;
   });
@@ -254,14 +243,6 @@ export async function savePlanRevision(
     throw new Error(
       'A matched place belongs to a city this plan leaves as it is. Review the matches',
     );
-  const stray = candidates.findIndex((c, i) => {
-    const s = stops.find((x) => x.id === matches[i]);
-    return s && !mayMatch(c, s, scope);
-  });
-  if (stray >= 0)
-    throw new Error(
-      `“${candidates[stray].name}” can't keep a place from ${stops.find((s) => s.id === matches[stray])?.planSource?.city}'s plan. Review the matches`,
-    );
   const previous = scopedCandidates(
     extractStopsFromPlan(
       previousText,
diff --git a/src/lib/prep.ts b/src/lib/prep.ts
index 958bd0672445a3959ecbf7427b8a4c8a4ad5c416..2ebc161492be4566e551383e80bb95935dd978a3 100644
--- a/src/lib/prep.ts
+++ b/src/lib/prep.ts
@@ -1,4 +1,5 @@
 import { db, type City, type Trip } from './db';
+import type { Need } from './needs';
 import { tripDepartures } from './readiness';
 import { setOffAt, tripHotelNights, tripShape, tripStartDayInstant } from './trip-shape';
 import { HOME_TZ, instantToWall, timedInstant } from './tz';
@@ -309,6 +310,10 @@ export function ownPrepSuggestions(trips: Trip[], tripId: string): string[] {
   return [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([text]) => text);
 }
 
+export function bookedRide(needs: Need[], key: string): boolean {
+  return needs.some((n) => n.key === key && (n.state === 'booked' || n.state === 'paid'));
+}
+
 /** How long before leaving this starts being worth looking at. */
 export const PREP_WINDOW_DAYS = 7;
 
@@ -317,10 +322,10 @@ export const PREP_WINDOW_DAYS = 7;
  * the same eight the night before are the difference between eating on the
  * plane and not.
  */
-export function prepIsDue(trip: Trip, cities: City[], now = Date.now()): boolean {
+export function prepIsDue(trip: Trip, cities: City[], now = Date.now(), booked?: boolean): boolean {
   if (trip.status === 'done') return false;
   if (trip.status === 'active') return true;
-  const start = tripStart(trip, cities);
+  const start = tripStart(trip, cities, booked);
   return start != null && start > now - 86_400_000 && start - now < PREP_WINDOW_DAYS * 86_400_000;
 }
 
@@ -330,16 +335,15 @@ export function prepIsDue(trip: Trip, cities: City[], now = Date.now()): boolean
  * otherwise from the trip's first day in the zone that supplied it. A later
  * leg's timed departure is never taken for the start of a trip already begun.
  */
-function tripStart(trip: Trip, cities: City[]): number | undefined {
+function tripStart(trip: Trip, cities: City[], booked = !!trip.outbound?.transferRef?.trim()): number | undefined {
   const deps = tripDepartures(trip, cities);
   const out = deps.find((d) => d.key === 'outbound');
-  if (out) return setOffAt(out.at, out);
-  const day = tripStartDayInstant(trip, cities);
-  return day ?? deps[0]?.at;
+  if (out) return booked ? setOffAt(out.at, out) : out.at;
+  return tripStartDayInstant(trip, cities);
 }
 
-export function tripUnderway(trip: Trip, cities: City[], now = Date.now()): boolean {
-  const start = tripStart(trip, cities);
+export function tripUnderway(trip: Trip, cities: City[], now = Date.now(), booked?: boolean): boolean {
+  const start = tripStart(trip, cities, booked);
   return start != null && start <= now;
 }
 
@@ -372,13 +376,18 @@ const prepOf = (trip: Trip) => ({
  * sync landing between them, would otherwise each write back a list missing
  * the other's change. A refusal throws a message meant for the screen.
  */
-async function writePrep(trip: Trip, change: (prep: Prep) => void): Promise<void> {
-  await db.transaction('rw', db.trips, async () => {
+async function writePrep(trip: Trip, change: (prep: Prep) => void, ruleKey?: string): Promise<void> {
+  await db.transaction('rw', [db.trips, db.cities], async () => {
     const stored = await db.trips.get(trip.id);
     if (!stored)
       throw new Error(
         'This trip has been deleted, here or on another device, so nothing was saved',
       );
+    if (ruleKey && !ruleKey.startsWith('own:')) {
+      const cities = await db.cities.where('tripId').equals(stored.id).toArray();
+      if (!prepItems(stored, cities).some((item) => item.key === ruleKey))
+        throw new Error('This line is no longer on the list');
+    }
     const prep = prepOf(stored);
     change(prep);
     await db.trips.update(trip.id, { prep, updatedAt: Date.now() });
@@ -428,7 +437,7 @@ export async function setPrepDone(
   await writePrep(trip, (prep) => {
     current(prep, trip, key, group);
     prep.done = value ? [...new Set([...prep.done, key])] : prep.done.filter((k) => k !== key);
-  });
+  }, key);
 }
 
 /** Put a line aside as not applying to this trip, or bring it back. */
@@ -443,7 +452,7 @@ export async function setPrepSkipped(
     prep.skipped = value
       ? [...new Set([...prep.skipped, key])]
       : prep.skipped.filter((k) => k !== key);
-  });
+  }, key);
 }
 
 /**
diff --git a/src/lib/trip-shape.ts b/src/lib/trip-shape.ts
index 14fac85e7284f08ad4acb39db5d966e7d0e86fba..3a39ccf32e89643e3a5d55566c5bb8e74a79efad 100644
--- a/src/lib/trip-shape.ts
+++ b/src/lib/trip-shape.ts
@@ -610,10 +610,10 @@ export function setOffAt(
  * airport or station, when you leave for that, else its own departure — and a
  * later leg follows. An untimed leg is never taken to be over.
  */
-export function legLeft(leg: City, cities: City[], now = Date.now()): boolean {
+export function legLeft(leg: City, cities: City[], now = Date.now(), booked = !!leg.exit?.transferRef?.trim()): boolean {
   const at = timedInstant(leg.departure, leg.tz);
   if (at == null || !cities.some((c) => c.order > leg.order)) return false;
-  const ride = leg.exit?.transferAt?.trim()
+  const ride = booked && leg.exit?.transferAt?.trim()
     ? planTiming(at, leg.departure!, leg.tz, leg.exit, leg.exit.mode)
     : undefined;
   return setOffAt(at, ride) <= now;
diff --git a/src/routes/Home.svelte b/src/routes/Home.svelte
index 553f8ff7cf2e2927d43d19faa358e6f0482d7ee4..77e167ca61500c2955fab34cce6509d18f04756b 100644
--- a/src/routes/Home.svelte
+++ b/src/routes/Home.svelte
@@ -359,12 +359,12 @@
       <details class="opt-work">
         <summary class="section-title">Earlier Finder imports ({earlier.length})</summary>
         <div class="trip-list">
-          {#each earlier as opp (opp.id)}
+          {#each earlier as opp, i (opp.id)}
             <a class="card trip-card" href={`#/opp/${opp.id}`}>
               <span class="trip-card-name">
                 {finderCity(opp.city)}{#if opp.country}<small>, {opp.country}</small>{/if}
               </span>
-              <span class="trip-card-meta">Row {opp.city.split('\t')[0]} · {opp.options.length}
+              <span class="trip-card-meta">Import {i + 1} · Row {opp.city.split('\t')[0]} · {opp.options.length}
                 {opp.options.length === 1 ? 'option' : 'options'}</span>
             </a>
           {/each}
diff --git a/src/routes/Opportunity.svelte b/src/routes/Opportunity.svelte
index 3eceb4f2ecb375e8c27ad0bdb44689a65acf9b8f..e17cf9f5893ff0a932f3a7efe83d6a9fc15eb515 100644
--- a/src/routes/Opportunity.svelte
+++ b/src/routes/Opportunity.svelte
@@ -55,12 +55,12 @@
    */
   let { id }: { id: string } = $props();
 
-  const oppQ = liveQuery(async () => (await db.opportunities.get(id)) ?? null);
+  const oppsQ = liveQuery(() => db.opportunities.toArray());
   const tripsQ = liveQuery(() => db.trips.toArray());
   const citiesQ = liveQuery(() => db.cities.toArray());
   // Live, because a figure quoted from the ledger has to move with the ledger.
   const factsQ = liveQuery(() => measuredFacts());
-  const opp = $derived($oppQ);
+  const opp = $derived($oppsQ && ($oppsQ.find((entry) => entry.id === id) ?? null));
   const trips = $derived($tripsQ ?? []);
   const facts = $derived($factsQ ?? null);
 
@@ -88,15 +88,17 @@
   );
   const visited = $derived(
     !!opp &&
-      trips.some(
-        (t) =>
-          t.status === 'done' &&
-          ((!opp.country && !NUMBERED.test(opp.city)) || t.opportunityId === opp.id) &&
-          ($citiesQ ?? []).some(
-            (c) =>
-              c.tripId === t.id && finderCity(c.name).toLowerCase() === finderCity(opp.city).toLowerCase(),
-          ),
-      ),
+      trips.some((trip) => {
+        if (trip.status !== 'done') return false;
+        const city = finderCity(opp.city).toLowerCase();
+        if (!($citiesQ ?? []).some((leg) => leg.tripId === trip.id && finderCity(leg.name).toLowerCase() === city))
+          return false;
+        const source = $oppsQ?.find((entry) => entry.id === trip.opportunityId);
+        if (!source) return !trip.opportunityId && !opp.country && !NUMBERED.test(opp.city);
+        return source.id === opp.id || (!!opp.country?.trim() &&
+          finderCity(source.city).toLowerCase() === city &&
+          source.country?.trim().toLowerCase() === opp.country.trim().toLowerCase());
+      }),
   );
 
   let status = $state('');
diff --git a/tests/e2e/opportunities.spec.ts b/tests/e2e/opportunities.spec.ts
index f3453849ed11b8d3e632ade024489797b1234ec6..e9f89b23219e7a717274e4b4c2b499431ea50d35 100644
--- a/tests/e2e/opportunities.spec.ts
+++ b/tests/e2e/opportunities.spec.ts
@@ -336,6 +336,10 @@ test('a Finder preview preserves literal quotes and refuses an unmarked clipboar
   await read.click();
   await expect(sheet.getByRole('alert')).toContainText(/Line 3.*no row number.*Tab view/);
   await expect(sheet.locator('.finder-row')).toHaveCount(0);
+  await table.fill(`\t${header}\n1\t${row}\n2\t${row.split(',').slice(0, 18).join(',')}`);
+  await read.click();
+  await expect(sheet.getByRole('alert')).toContainText(/Line 3.*cells/);
+  await expect(sheet.locator('.finder-row')).toHaveCount(0);
   await table.fill(copy);
   await read.click();
   await expect(sheet.locator('.finder-row')).toContainText('Testhaven');
@@ -735,6 +739,7 @@ test('a personal line in Before you go can be edited and never settles a booking
   await expect(own('Print the passes')).toBeChecked();
   await expect(before.getByText('“Print the boarding pass” was changed elsewhere')).toBeVisible();
   await expect(before.getByLabel('Reword this line')).toHaveValue('Print both boarding passes');
+  await expect(before.getByRole('button', { name: 'Reword Print the passes' })).toBeDisabled();
   await before.getByRole('button', { name: 'Add as a new line' }).click();
   await expect(own('Print both boarding passes')).not.toBeChecked();
   await expect(before.getByLabel('Reword this line')).toHaveCount(0);
@@ -813,6 +818,19 @@ test('a personal line is changed only while its words are on the list', async ({
     };
     // This screen drew "Pack"; another reworded it to "Pack camera".
     const stale = (await db.trips.get('mine'))!;
+    const city = { id: 'prep-leg', tripId: 'mine', name: 'Faro', currency: 'EUR', order: 0,
+      sleep: 'hotel' as const, arrival: '2027-03-12', departure: '2027-03-15' };
+    await db.cities.put(city);
+    const hadRule = prep.prepItems(stale, [city]).some((item) => item.key === 'home:leaving');
+    await db.cities.update(city.id, { departure: city.arrival });
+    const beforeRules = await read();
+    const staleRules = await Promise.all([
+      refused(() => prep.setPrepDone(stale, 'home:leaving', true)),
+      refused(() => prep.setPrepSkipped(stale, 'home:leaving', true)),
+      refused(() => prep.setPrepSkipped(stale, 'home:leaving', false)),
+    ]);
+    const afterRules = await read();
+    await db.cities.delete(city.id);
     await prep.renameOwnPrep(stale, 'Pack', 'Pack camera');
     const tick = await refused(() => prep.setPrepDone(stale, 'own:Pack', true));
     const skip = await refused(() => prep.setPrepSkipped(stale, 'own:Pack', true));
@@ -843,10 +861,14 @@ test('a personal line is changed only while its words are on the list', async ({
       del,
       afterStale,
       added: await read(),
+      hadRule, staleRules, beforeRules, afterRules,
       replacementWrites,
       afterReplacement,
     };
   });
+  expect(out.hadRule).toBe(true);
+  expect(out.staleRules).toEqual(Array(3).fill(expect.stringContaining('no longer')));
+  expect(out.afterRules).toEqual(out.beforeRules);
   expect(out.tick).toBe('“Pack” is no longer on the list');
   expect(out.skip).toBe('“Pack” is no longer on the list');
   expect(out.del).toBe('“Pack” is no longer on the list');
@@ -1936,7 +1958,7 @@ test('earlier Finder destinations stay usable and repeat imports refresh the cle
     const option = parseFinderCsv(csv).rows[0].option;
     const rows = ['fr1','fr2','be','control'].map((id, order) => ({
       id,
-      city: id === 'control' ? 'Faro' : `${31 + order}\tNantes`,
+      city: id === 'control' ? 'Faro' : '31\tNantes',
       country: ['France', 'France', 'Belgium', 'Portugal'][order],
       research: ['Old bridge', 'Sunday market', 'Belgian notes', 'Other place'][order],
       options: [{ ...option, id: 'shared', note: `Note ${order}` }],
@@ -1964,6 +1986,7 @@ test('earlier Finder destinations stay usable and repeat imports refresh the cle
   const before = await snapshot();
   await earlier.locator('summary').click();
   await expect(earlier.getByRole('link')).toHaveCount(3);
+  expect(new Set(await earlier.getByRole('link').allTextContents()).size).toBe(3);
   await expect(earlier.getByRole('link', { name: /Nantes.*France/ })).toHaveCount(2);
   await expect(earlier.getByRole('link', { name: /Nantes.*Belgium/ })).toHaveCount(1);
   await expect(earlier.getByRole('link', { name: /Faro/ })).toHaveCount(0);
@@ -1982,7 +2005,7 @@ test('earlier Finder destinations stay usable and repeat imports refresh the cle
   await page.goto('/#/opp/fr2');
   await expect(page.getByText('Sunday market')).toBeVisible();
   await page.getByRole('button', { name: 'Copy a prompt' }).click();
-  expect(await copiedPrompt()).toContain('There is no confirmed previous visit to Nantes');
+  expect(await copiedPrompt()).toContain('I have been to Nantes before');
   await expect(page.locator('.opt')).toHaveCount(1);
   await expect(page.locator('.opt-diff', { hasText: 'Chosen' })).toHaveCount(0);
   await page.getByRole('button', { name: 'Choose this' }).click();
@@ -2015,6 +2038,12 @@ test('earlier Finder destinations stay usable and repeat imports refresh the cle
   await importCopy('Add 1');
   const first = (await snapshot()).destinations.find((o) => o.city === 'Nantes')!;
   expect(first.country).toBe('France');
+  for (const [id, expected] of [[first.id, 'I have been to Nantes before'], ['be', 'There is no confirmed previous visit to Nantes']]) {
+    await page.goto(`/#/opp/${id}`);
+    await page.getByRole('button', { name: 'Copy a prompt' }).click();
+    expect(await copiedPrompt()).toContain(expected);
+  }
+  await page.goto('/');
   await page.evaluate(async (id) => {
     const { db } = await import('/src/lib/db.ts');
     const row = (await db.opportunities.get(id))!;
diff --git a/tests/e2e/plan-capture-revision.spec.ts b/tests/e2e/plan-capture-revision.spec.ts
index 3bbe35a6c82826d6b28775ac19880b7f3f0dd146..11ab35ff4ce1e080901e981fe913a20b79b1d407 100644
--- a/tests/e2e/plan-capture-revision.spec.ts
+++ b/tests/e2e/plan-capture-revision.spec.ts
@@ -668,7 +668,7 @@ test("an explicitly scoped revision preserves every other city's plan and Stops"
     // Three cities. Barcelona and Porto are as the traveller left them.
     const plan3 =
       'Overview.  \n\n\n# Bologna\n## Route\n### Archiginnasio\nAnatomy theatre\n### Neptune\nFountain\n' +
-      '# Barcelona\n## Route\n### Sagrada\nBasilica\n- [ ] Find the side door\n### Park\nGaudí\n### Born\nQuarter\n### Picasso\nMuseum\n### Montjuïc\nHill\n' +
+      '\nBarcelona\n=========\n## Route\n### Sagrada\nBasilica\n- [ ] Find the side door\n### Park\nGaudí\n### Born\nQuarter\n### Picasso\nMuseum\n### Montjuïc\nHill\n' +
       '# Porto\n## Route\n### Ribeira\nRiver\n### Livraria\nBooks';
     const trip = await seed(plan3, ['Bologna', 'Barcelona', 'Porto']);
     const [, bc, po] = (await legsOf(trip)).map((c: any) => c.id);
@@ -724,7 +724,9 @@ test("an explicitly scoped revision preserves every other city's plan and Stops"
       await st.updateStop((await find(vsv, name)).id, { cityId: v1 });
     await st.updateStop((await find(vsv, 'Prater')).id, { cityId: v2 });
     await st.addStop(vsv, 'Café Central', v2);
-    const viennaHofburg = (await find(vsv, 'Hofburg', null)).id;
+    const hofburg = await find(vsv, 'Hofburg', null);
+    const viennaHofburg = hofburg.id;
+    await db.stops.update(hofburg.id, { planSource: { ...hofburg.planSource, city: 'Day 2 in Vienna2027' } });
 
     const answer = '# Salzburg\n## Route\n### Fortress\nFunicular\n### Hofburg\nNot the Vienna one';
     const r = await review(vsv, answer, 'Salzburg');
@@ -752,8 +754,8 @@ test("an explicitly scoped revision preserves every other city's plan and Stops"
   const untouched = (rows: any[]) => rows.filter((s) => [out.bc, out.po].includes(s.cityId));
   expect(withoutOrder(untouched(out.one.stops))).toEqual(withoutOrder(untouched(out.prior)));
   expect(out.one.text.split('# Bologna')[0]).toBe(out.original.split('# Bologna')[0]);
-  expect(out.one.text.slice(out.one.text.indexOf('# Barcelona'))).toBe(
-    out.original.slice(out.original.indexOf('# Barcelona')),
+  expect(out.one.text.slice(out.one.text.indexOf('Barcelona\n========='))).toBe(
+    out.original.slice(out.original.indexOf('Barcelona\n=========')),
   );
   expect(out.one.stops.find((s: any) => s.id === out.neptune)).toMatchObject({
     notes: 'My own note', visited: true, visitedAt: 1500,
@@ -914,6 +916,8 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   await selection.selectOption({ label: "Verona's plan" });
   for (const answer of [
     '# Tirana\n## Route\n### Pyramid',
+    '   # Tirana\n## Route\n### Market',
+    'Tirana\n=====\n## Route\n### Market',
     '# VERONA / tirana\n## Route\n### Arena',
     '# Verona\n## Route\n### Arena\n# Verona again\n## Castelvecchio',
   ]) {
@@ -988,6 +992,11 @@ test('re-pasting a lost city brings its kept-off-route places back with their vi
       cities,
     );
   }, ids.trip);
+  await page.evaluate(async (id) => {
+    const { db } = await import('/src/lib/db.ts');
+    const stop = (await db.stops.get(id))!;
+    await db.stops.update(id, { cityId: null, planSource: { ...stop.planSource!, city: 'Day 1 in Tirana' } });
+  }, ids.pyramid);
   const lost = await tripState(page, ids.trip);
   expect(lost.planText).not.toContain('# Tirana');
   expect(lost.raw.filter((s: any) => s.cityId === ids.tirana).every((s: any) => s.offPlan)).toBe(
@@ -1007,15 +1016,15 @@ test('re-pasting a lost city brings its kept-off-route places back with their vi
   await expect(sheet.locator('.revision-scope')).toHaveText(
     "Replaces Tirana's plan; Verona stays as it is.",
   );
-  await expect(sheet.getByText('Keeps your record · Tirana · visited')).toBeVisible();
+  await expect(sheet.getByText('Keeps your record · visited', { exact: true })).toBeVisible();
   await sheet.getByRole('button', { name: 'Apply plan' }).click();
   await expect(sheet).toHaveCount(0);
   const back = await tripState(page, ids.trip);
   const was = (id: string) => lost.raw.find((s: any) => s.id === id);
-  const tiranaNow = back.raw.filter((s: any) => s.cityId === ids.tirana);
+  const tiranaNow = back.raw.filter((s: any) => s.cityId === ids.tirana || s.id === ids.pyramid);
   // The same records, on the route, with their visit, note and booking.
   expect(tiranaNow.map((s: any) => [s.id, s.name, !!s.offPlan])).toEqual(
-    ['Skanderbeg Square', 'Pyramid', "Bunk'Art"].map((n) => {
+    ['Skanderbeg Square', "Bunk'Art", 'Pyramid'].map((n) => {
       const s = lost.raw.find((r: any) => r.name === n);
       return [s.id, n, false];
     }),
@@ -1160,7 +1169,7 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page) {
   page.on('pageerror', (e) => errors.push(e.message));
   await page.goto('/');
   const viennaA = '# A morning in Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
-  const viennaB = '# Vienna, day two\n## Prater\nWheel\n## Hofburg\nPalace';
+  const viennaB = '# Vienna2027, day two\n## Prater\nWheel\n## Hofburg\nPalace';
   const { trip, legs } = await page.evaluate(async (planText) => {
     const load = (p: string) => import(/* @vite-ignore */ p);
     const { db } = await load('/src/lib/db.ts');
diff --git a/tests/e2e/stops-travel.spec.ts b/tests/e2e/stops-travel.spec.ts
index 57c515928d270fcf8493bbcf3ff4e6834acbc73f..b6635a672100977abb3a10139e78ed0ee95166b7 100644
--- a/tests/e2e/stops-travel.spec.ts
+++ b/tests/e2e/stops-travel.spec.ts
@@ -601,11 +601,16 @@ test('while travelling, finished cities and documents start folded and a choice
     await updateTrip(dateOnly, { outbound: { day: '2027-03-12', tz: 'Europe/London' } });
     const tight = await make('2027-03-12T10:00');
     const departure = { at: '2027-03-12T10:00', tz: 'Europe/London', hub: 'STN', mode: 'flight' as const,
-      transferAt: '09:00', transferArr: '09:50', bufferMin: 60 };
+      transferAt: '09:00', transferArr: '09:50', transferRef: 'COACH', bufferMin: 60 };
     await updateTrip(tight, { outbound: departure });
     const first = (await db.cities.where('tripId').equals(tight).sortBy('order'))[0];
     await db.cities.update(first.id, { tz: 'Europe/London', exit: departure });
-    return { trip: await make('2027-03-14T10:00'), untimed: await make(), dateOnly, tight };
+    const planned = await make('2027-03-12T10:00');
+    const ride = { ...departure, transferAt: '08:00', transferArr: '08:30', transferRef: undefined };
+    await updateTrip(planned, { outbound: ride });
+    const leg = (await db.cities.where('tripId').equals(planned).sortBy('order'))[0];
+    await db.cities.update(leg.id, { tz: 'Europe/London', exit: ride });
+    return { trip: await make('2027-03-14T10:00'), untimed: await make(), dateOnly, tight, planned };
   });
   const group = (city: string) => page.locator('details.stop-group', { hasText: city });
   const docs = page
@@ -623,6 +628,25 @@ test('while travelling, finished cities and documents start folded and a choice
   await page.goto(`/#/trip/${ids.dateOnly}/plan`);
   await expect(ready).toHaveJSProperty('open', true);
   await page.clock.setFixedTime(new Date('2027-03-12T09:20:00Z'));
+  await page.goto(`/#/trip/${ids.planned}/plan`);
+  await expect(docs).toHaveJSProperty('open', true);
+  await expect(ready).toHaveJSProperty('open', true);
+  await page.goto(`/#/trip/${ids.planned}/stops`);
+  await expect(group('Verona')).toHaveJSProperty('open', true);
+  // The same timed rides now have a held return ticket for the other direction.
+  await page.evaluate(async (id) => {
+    const { db } = await import('/src/lib/db.ts');
+    const trip = (await db.trips.get(id))!;
+    await db.trips.update(id, { outbound: { ...trip.outbound, coveredBy: 'transfer-uk:back' },
+      homeward: { ...trip.homeward, transferRef: 'RETURN' } });
+    const leg = (await db.cities.where('tripId').equals(id).sortBy('order'))[0];
+    await db.cities.update(leg.id, { exit: { ...leg.exit, coveredBy: `transfer-in:${leg.id}` },
+      entry: { ...leg.entry, transferRef: 'RETURN' } });
+  }, ids.planned);
+  await expect(group('Verona')).toHaveJSProperty('open', false);
+  await page.goto(`/#/trip/${ids.planned}/plan`);
+  await expect(docs).toHaveJSProperty('open', false);
+  await expect(ready).toHaveJSProperty('open', false);
   await page.goto(`/#/trip/${ids.tight}/plan`);
   await expect(docs).toHaveJSProperty('open', true);
   await expect(ready).toHaveJSProperty('open', true);
@@ -790,13 +814,13 @@ test('a fold follows the trip start and the time now, and only your choice overr
     const { addStop } = await import('/src/lib/stops.ts');
     const id = await createTrip('custom');
     await updateTrip(id, {
-      outbound: { at: '2027-03-20T10:00', tz: 'Europe/London', hub: 'STN', transferAt: '06:00' },
+      outbound: { at: '2027-03-20T10:00', tz: 'Europe/London', hub: 'STN', transferAt: '06:00', transferRef: 'COACH' },
     });
     const porto = await addCity(id, 'Porto', 'EUR', {
       tz: 'Europe/Lisbon',
       arrival: '2027-03-20T12:30',
       departure: '2027-03-22T10:00',
-      exit: { mode: 'flight', transferAt: '06:00' },
+      exit: { mode: 'flight', transferAt: '06:00', transferRef: 'COACH' },
     });
     const lisbon = await addCity(id, 'Lisbon', 'EUR', {
       tz: 'Europe/Lisbon',
diff --git a/tests/unit/headings.test.ts b/tests/unit/headings.test.ts
index 5d1296813d72e98dc6cbfa0a49bfa546a49a6006..4e352325c6043db2de3aa72b24648c42a579bd3d 100644
--- a/tests/unit/headings.test.ts
+++ b/tests/unit/headings.test.ts
@@ -152,6 +152,21 @@ describe('replaceCityBlock — paste one city at a time', () => {
     expect(() => replaceCityBlock(plan, 'Venice', '### Basilica', names)).toThrow(/possible block/);
   });
 
+  it('uses rendered city boundaries and preserves the original neighbouring Markdown', () => {
+    const names = ['Verona', 'Tirana'];
+    const other = 'Tirana\r\n======\r\n## Route\r\n### Pyramid  \r\n';
+    const base = 'Overview\r\n\r\n  # Verona\r\nold\r\n\r\n' + other;
+    const draft = 'Intro\n\nVerona\n======\n## Route\n### Arena\n~~~~\n~~~\n# example\n~~~~';
+    const saved = replaceCityBlock(base, 'Verona', draft, names);
+    expect(saved).toBe('Overview\r\n\r\nVerona\n======\nIntro\n\n## Route\n### Arena\n~~~~\n~~~\n# example\n~~~~\r\n\r\n' + other);
+    expect(extractSections(saved).map((h) => h.text)).toEqual(['Verona', 'Route', 'Arena', 'Tirana', 'Route', 'Pyramid']);
+    for (const wrong of ['   # Tirana', 'Tirana\n===', '> # Tirana', '<h1>Tirana</h1>', '# Verona\n````\n```'])
+      expect(() => replaceCityBlock(base, 'Verona', wrong, names)).toThrow();
+    expect(cityBlock('# Tirana2027\nPyramid', 'Tirana', names)).toContain('Pyramid');
+    expect(replaceCityBlock('# Tirana2027\nPyramid', 'Tirana', 'new', names)).toBe('# Tirana\n\nnew');
+    expect(() => replaceCityBlock('# Verona / Tirana2027\nPyramid', 'Verona', 'new', names)).toThrow();
+  });
+
   it('counts a city inside a longer one it names once', () => {
     expect(citiesNamed('Bologna Centrale at dawn', ['Bologna', 'Bologna Centrale'])).toEqual([
       'Bologna Centrale',
diff --git a/tests/unit/options.test.ts b/tests/unit/options.test.ts
index 660fed35d28f90bd8a71b6655c4879820698735d..9edba7fd6117266b1018cd54baa1984ec2653b04 100644
--- a/tests/unit/options.test.ts
+++ b/tests/unit/options.test.ts
@@ -988,7 +988,7 @@ it('reads a finder copy with a row number and tab before each comma line', () =>
   refuse(copy.replace(',OK,', ',O\tK,'), /tab inside a cell/);
   refuse(
     `${copy}5\tTruncated city\n`,
-    /Row 4 of that table \(Truncated city\) has no outbound date/,
+    /Line 6.*cells/,
   );
   refuse(`${singleLineCommaView}\n4\tTruncated city`, /Line 4.*cells/);
   refuse(`${singleLineCommaView}\n4\t3 rows × 7 columns`, /Line 4.*cells/);
@@ -999,6 +999,9 @@ it('reads a finder copy with a row number and tab before each comma line', () =>
   const outbound = cells(header).findIndex((c) => c === 'Out');
   for (const width of [outbound + 1, outbound + 2])
     refuse(`${singleLineCommaView}\n${incomplete.slice(0, width).join('\t')}`, /Line 4.*cells/);
+  for (const width of [3, outbound + 1, cells(header).indexOf('Back') + 1])
+    refuse(`${copy}5\t${first.split(',').slice(0, width).join(',')}\n`, /Line 6.*cells/);
+  refuse(`${copy}5\t3 rows × 24 columns\n`, /Line 6.*cells/);
   const unfinished = [...incomplete];
   unfinished[outbound + 1] = '';
   expect(parseFinderCsv(`${singleLineCommaView}\n${unfinished.join('\t')}`).skipped).toBe(1);
diff --git a/tests/unit/prep.test.ts b/tests/unit/prep.test.ts
index 63f7c8b4719a86d837a729bbe514d840a9c1c0aa..4e088a661a2f98833f35b9ba9775437c6ef80d29 100644
--- a/tests/unit/prep.test.ts
+++ b/tests/unit/prep.test.ts
@@ -188,9 +188,13 @@ describe('getting yourself ready', () => {
     const transfer = {
       tz: 'Europe/London',
       at: '2026-12-11T06:30',
-      transferAt: '07:00',
+      transferAt: '07:00', transferRef: 'COACH',
       mode: 'flight' as const,
     };
+    const returnOnly = trip({ outbound: undefined, startDate: '' });
+    const home = leg({ arrival: undefined });
+    expect(prepIsDue(returnOnly, [home], NOW)).toBe(false);
+    expect(tripUnderway(returnOnly, [home], utc('2026-12-13T00:00Z'))).toBe(false);
     const at = utc('2026-12-11T00:00Z');
     const first = leg({ departure: transfer.at, tz: transfer.tz, exit: transfer });
     const next = leg({ id: 'c2', name: 'Lisbon', order: 1 });
@@ -209,7 +213,7 @@ describe('getting yourself ready', () => {
   it('starts the trip, and leaves a city, with its booked ride to the airport', () => {
     const at = (wall: string) => Date.parse(`${wall}:00Z`); // London is UTC in December
     const coach = trip({
-      outbound: { at: '2026-12-11T10:00', tz: 'Europe/London', hub: 'STN', transferAt: '06:00' },
+      outbound: { at: '2026-12-11T10:00', tz: 'Europe/London', hub: 'STN', transferAt: '06:00', transferRef: 'COACH' },
     });
     expect(tripUnderway(coach, [leg()], at('2026-12-11T05:59'))).toBe(false);
     expect(tripUnderway(coach, [leg()], at('2026-12-11T06:30'))).toBe(true);
@@ -225,7 +229,7 @@ describe('getting yourself ready', () => {
     const faro = leg({
       departure: '2026-12-12T10:00',
       tz: 'Europe/London',
-      exit: { mode: 'flight', transferAt: '06:00' },
+      exit: { mode: 'flight', transferAt: '06:00', transferRef: 'COACH' },
     });
     const next = leg({ id: 'c2', name: 'Lisbon', order: 1 });
     expect(legLeft(faro, [faro, next], at('2026-12-12T05:59'))).toBe(false);
`````

**Paths the rework touched:**

- `.prismatica/flows/proposals/consider-destinations-and-choose-trip.md`
- `.prismatica/flows/proposals/follow-stops-and-record-visits.md`
- `.prismatica/flows/proposals/prepare-bookings-and-departures.md`
- `.prismatica/flows/proposals/research-and-revise-trip-plan.md`
- `README.md`
- `docs/iphone-mac-acceptance.md`
- `src/components/BeforeYouGo.svelte`
- `src/components/PersonalPrep.svelte`
- `src/components/PlanRevision.svelte`
- `src/components/tabs/PlanTab.svelte`
- `src/components/tabs/StopsTab.svelte`
- `src/lib/headings.ts`
- `src/lib/options.ts`
- `src/lib/plan-revision.ts`
- `src/lib/prep.ts`
- `src/lib/trip-shape.ts`
- `src/routes/Home.svelte`
- `src/routes/Opportunity.svelte`
- `tests/e2e/opportunities.spec.ts`
- `tests/e2e/plan-capture-revision.spec.ts`
- `tests/e2e/stops-travel.spec.ts`
- `tests/unit/headings.test.ts`
- `tests/unit/options.test.ts`
- `tests/unit/prep.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
099a375 Resolve six review findings at the plan, Finder and preparation boundaries

The previous fix (92d9313, followed by 593ada1) used ATX-only city
boundaries. Its exact-text check never put an underlined heading after the
replacement or a short delimiter inside a longer fence. Use the renderer's
lexer and re-read the assembled blocks before Apply. Exercise CRLF, nested
and indented headings, unclosed fences and the unchanged neighbouring city.

The repeated-visit fixture used word-separated city headings, and recovery
gave Pyramid a leg. Use one city reader for saved provenance and scope.
Exercise Vienna2027 in the filter, prompt, extracted route and plan needs,
and recover an unassigned, visited Pyramid with its original Moment.
Try forcing a qualified Vienna Stop into Salzburg's review as a control.

The Finder width test clipped the cell-shaped copy only. Check complete CSV
records after joining numbered physical lines, before the unfinished-search
and caption paths. Exercise clips after a date and a return flight, quoted
multiline Notes and the real import preview.

Earlier imports previously differed by row number, and visit proof stopped
at the linked record. Exercise two indistinguishable source rows, the new
clean destination and a different country. Keep option and trip links local
to the original record while recognising a recorded city and country visit.

Stale preparation checks previously removed hand-written lines only, and
orphan recovery had no competing editor. Check rules using current legs
in the write transaction. Test stale tick, skip and restore plus a live
reword that survives a sync and another available Edit action.

The fold tests called a timed ride booked without recording its booking.
Use the transfer need's actual state. Test the same ride planned and then
covered by a held ticket, a booked ride inside the buffer, and a return
with no recorded start. Preserve session choices and reordered views.

Named acceptance and sibling tests a
… (truncated)

3e5c8cd Record the passing Check for the six reworked families
```

**Findings from the previous review:**

```json
[
  {
    "family": "Scoped plan text agrees with the reviewed scope and saved base",
    "summary": "P1. Prove that every saved block outside the chosen city survives and that the answer has only the reviewed city, including Markdown rendered as headings or fences.",
    "counterexample": "For Verona–Tirana, Apply a Verona answer when the saved Tirana heading uses an equals-sign underline. savePlanRevision writes the new Verona block and drops Tirana's Markdown while retaining its Stop. A pasted indented # Tirana can instead be accepted as Verona content, and a three-backtick line inside a four-backtick fence can hide the saved Tirana section after Apply."
  },
  {
    "family": "Repeated-city plans remain readable and complete in every consumer",
    "summary": "P1. Preserve legacy city recognition and apply one city identity to unassigned Stop provenance, review and recovery.",
    "counterexample": "A visited unassigned Pyramid imported before legs existed has planSource.city of Day 1 in Tirana. Add the legs and re-paste Tirana to recover it. scopePool excludes the original and Apply proposes a new Pyramid. A legacy # Tirana2027 heading recognised by the old reader also ceases to settle Tirana's plan need."
  },
  {
    "family": "Finder copies preserve fields and refuse stray tabs",
    "summary": "P2. Validate the full numbered result row in the CSV-shaped Tab view as well as the cell-shaped Comma view, retaining quoted multiline Notes.",
    "counterexample": "Append a properly numbered Tab-view row clipped after the outbound date to a valid row. Preview counts it as an unfinished search. Cut a row just after the valid return flight and preview accepts an importable result with missing trailing fields."
  },
  {
    "family": "Earlier Finder imports retain distinguishable records and genuine visit attribution",
    "summary": "P2. Keep original records independently identifiable and retain confirmed city-and-country visit evidence without conflating option IDs or countries.",
    "counterexample": "Two restored Nantes, France records from independent imports with the same row number and option count have identical Home link text. After a completed trip linked to an earlier Nantes, France, a new clean Nantes, France import tells the traveller there is no confirmed visit because its destination ID differs."
  },
  {
    "family": "Personal preparation actions target current line identity and retain a failed draft",
    "summary": "P2. Refuse stale operations on removed rules and keep an unsaved reword through editor changes and orphan recovery.",
    "counterexample": "Shorten a three-night trip in another tab so Bins, plants, heating disappears. A stale tick or Skip still stores the rule key and affects the rule when it returns. After a sync orphans a reword, choosing Edit on another line overwrites the recovery text without saving or dismissing it."
  },
  {
    "family": "Travel disclosures follow trip state and explicit choices",
    "summary": "P2. Advance the trip or leg fold only from recorded start evidence or a qualifying ride that the booking state confirms.",
    "counterexample": "A planned 08:00 coach arriving 08:30 for a 10:00 flight with a 60-minute buffer folds Documents, Getting ready and the earlier Stops leg by 08:45, while Before you go says not booked yet. A return-only trip with no recorded start also gets a prep window and start inferred from the timed return."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.

## Check against the contract

- [ ] **ac-1** — At the savePlanRevision boundary, exercised through Playwright, apply an explicit one-city revision on a three-city trip with manual order, a hand-added place mid-route, a personal note, a ticked item, an off-route place, a returned place and a visited place with a Moment outside scope. The saved preamble and out-of-scope Markdown are exact. Unaffected Stops keep every field and route state and their relative order, with only order numbers allowed to change. No other city's Stop is offered or accepted as a match, including a legacy unassigned Stop whose plan source identifies that city. On Vienna–Salzburg–Vienna, revising Salzburg preserves every Vienna place, including unassigned examples, and both saved Vienna blocks in their original positions. A stale base or changed Stops/legs refuses Apply atomically and leaves the draft available. In-scope reconciliation retains matching, personal data and visit history. _(proof: manual:Playwright journeys gate "an explicitly scoped revision preserves every other city's plan and Stops" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-2** — On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. _(proof: manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-3** — Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops. _(proof: manual:Playwright journeys gate "re-pasting a lost city brings its kept-off-route places back with their visits" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-4** — Compare the same saved Finder CSV with its numbered JupyterLab Tab and Comma clipboard views. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells. The Comma view requires a complete numbered row before caption filtering or unfinished-search skipping, so a numbered caption or a row clipped after a valid date or flight is refused with its line and the saved CSV or Tab fallback. A structurally complete unfinished-search row still counts as skipped. A stray tab in a comma cell is refused before import. Preserve existing price-map and old-format refusals. _(proof: reads a finder copy with a row number and tab before each comma line)_
- [ ] **ac-5** — Seed two numbered Nantes, France destinations with different research and option notes, overlapping option IDs, a numbered Nantes in another country, and an unrelated control. Home lists the three originals under Earlier Finder imports with clean labels and known countries. Each destination opens separately and retains research viewing and editing, option comparison, editing and choosing. Choosing a legacy option creates a new trip with a clean city name and the original destination and option IDs. Previously saved trips retain their data and genuine recorded visits remain recognised. Chosen indicators, removal warnings and trip research links use the original destination and option pair; legacy destination-only links still open the original research. Opening the disclosure and records makes no data writes to destinations, options, trips or backup/sync records. A fresh import where only numbered records match creates one clean destination; re-importing the same results refreshes that clean destination and preserves its option IDs and notes. The numbered destinations, their contents and links stay as stored through new imports; the other country and control stay separate. Prove this at the normal Finder preview and import entry point with synthetic data. _(proof: manual:Playwright journeys gate "earlier Finder destinations stay usable and repeat imports refresh the clean destination" in tests/e2e/opportunities.spec.ts)_
- [ ] **ac-6** — More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. A suggestion, delayed save or orphan recovery cannot discard unrelated typed words or close a newer editor. A save may temporarily prevent overlap instead of maintaining multiple pending edits; an unsubmitted draft survives a suggestion and a failed save. _(proof: manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts)_
- [ ] **ac-7** — With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group. In the seven-day preparation window, Getting ready defaults open before the recorded start day even when no departure time is known. A ride that readiness identifies as suspect, including one that reaches the hub inside the configured buffer, does not advance the trip or leg fold. A plausible recorded ride can advance it; explicit fold choices remain authoritative. _(proof: manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts)_
- [ ] **ac-8** — Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing. _(proof: manual:Playwright journeys gate "returning to the app pulls another device leg change into an open prompt" in tests/e2e/sync.spec.ts)_
- [ ] **ac-9** — A saved exact app default for a party of 2 follows the trip when it is changed to 3. Every non-default saved answer is honoured. On an open editor, an actively typed companions value, even text identical to app-default wording for another party size, appears literally in the preview, city copy, whole-trip copy and download, including after using a copy action. Use the existing compatibility rule when reading default-shaped saved values and retain the current storage shape. _(proof: manual:Playwright journeys gate "every prompt on an open screen describes the party from the trip size now" in tests/e2e/research.spec.ts)_
- [ ] **ac-10** — About 5 minutes on the existing disposable preview (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the NAS, so foreground sync rests on the automated fake-NAS check. (1) On the Mac, open today's Finder results .csv in JupyterLab, choose the Tab delimiter view, copy the header and a few rows, and paste them into the preview's Home > Add a finder search. Import, then repeat the same paste: expect one destination per city, no numbers, and the second import reported as refreshed. Repeat once from the Comma view. (2) On the iPhone's installed preview with the walkthrough trip: fold a city in Stops, open a Stop, tap Go to Google Maps, return, and the city is still folded. Fold and unfold Tickets and documents. In Before you go, add a line with the iPhone keyboard and reword it. Stop at any unexpected loss or duplicate. _(proof: manual:OWNER)_

## Flow impact — detected vs reported

**Detected from the diff:**

- **capture-moments-and-photos** — touched via src/components/tabs/StopsTab.svelte
- **compare-travel-costs** — touched via src/routes/Home.svelte
- **consider-destinations-and-choose-trip** — touched via src/routes/Home.svelte, src/routes/Opportunity.svelte, src/components/FinderImport.svelte, src/lib/options.ts, src/lib/opportunities.ts
- **create-and-edit-trip** — touched via src/lib/trip-shape.ts
- **export-trip-and-save-journal** — touched via src/components/tabs/PlanTab.svelte
- **follow-stops-and-record-visits** — touched via src/components/tabs/StopsTab.svelte, src/lib/stops.ts
- **prepare-bookings-and-departures** — touched via src/components/tabs/PlanTab.svelte, src/components/BeforeYouGo.svelte, src/components/PersonalPrep.svelte, src/lib/prep.ts
- **research-and-revise-trip-plan** — touched via src/routes/PromptBuilder.svelte, src/components/tabs/PlanTab.svelte, src/components/PlanRevision.svelte, src/lib/prompt.ts, src/lib/plan-revision.ts, src/lib/stops.ts, src/lib/headings.ts
- **sync-devices-and-resolve-conflicts** — touched via src/lib/nas.svelte.ts

**Possibly affected (shares a mechanic with a detected flow):**

- **back-up-and-restore-device** — shares entity "Trip" with "capture-moments-and-photos"
- **install-work-offline-and-update** — shares entity "Trip" with "capture-moments-and-photos"
- **record-and-review-expenses** — shares entity "Photo" with "capture-moments-and-photos"

**What the agent reported:**

## capture-moments-and-photos — mechanics-updated

Mapped implementation touched: touchpoint(s) src/components/tabs/StopsTab.svelte matched changed file(s) src/components/tabs/StopsTab.svelte. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## compare-travel-costs — mechanics-updated

Mapped implementation touched: touchpoint(s) src/routes/Home.svelte matched changed file(s) src/routes/Home.svelte. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## create-and-edit-trip — mechanics-updated

Mapped implementation touched: touchpoint(s) src/lib/trip-shape.ts matched changed file(s) src/lib/trip-shape.ts. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## export-trip-and-save-journal — mechanics-updated

Mapped implementation touched: touchpoint(s) src/components/tabs/PlanTab.svelte matched changed file(s) src/components/tabs/PlanTab.svelte. Derived from the diff alone — this says nothing about whether any test ran or whether behaviour changed.

## install-work-offline-and-update — unchanged

No service worker, router, update or offline code changed.

## record-and-review-expenses — unchanged

No expense code changed; the personal Before you go list never writes an expense, and its test checks the ledger is untouched.

## sync-devices-and-resolve-conflicts — truth-proposed

Once the configured interval has passed, foreground return invokes the existing sync scheduler and open screens reflect merged changes.

## back-up-and-restore-device — unchanged

Opening an earlier Finder entry reads the original destination. Backup and restore keep their existing formats and write rules.

## consider-destinations-and-choose-trip — truth-proposed

Both numbered clipboard views validate complete records. Earlier entries have distinct links. Completed linked city and country evidence informs the research prompt across imports, while choosing an option retains its original pair of IDs.

## research-and-revise-trip-plan — truth-proposed

City review and Apply use Markdown block boundaries and verify the assembled plan. The Plan filter, prompts, Stop extraction, plan needs and recovery recognise qualified city headings. Whole-trip review keeps ambiguous drafts available.

## prepare-bookings-and-departures — truth-proposed

Rule actions read the stored legs. Reword and recovery editors retain their draft until saved or cancelled. Preparation and documents use a recorded start or a timely, confirmed ride.

## follow-stops-and-record-visits — truth-proposed

A planned transfer leaves its leg open until departure. A booked or paid ride can advance the fold if it meets the buffer. Session choices and reordering still take precedence.


**Gaps between detected and reported:**

_None — the report matches what was detected._

## Flow truth this change touches

### capture-moments-and-photos — Works now

Touchpoints: src/components/MomentCapture.svelte, src/components/tabs/StopsTab.svelte, src/components/PhotoGallery.svelte, src/lib/moments.ts, src/lib/photos.ts, src/lib/exif.ts, src/lib/tz.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### compare-travel-costs — Works now

Touchpoints: src/routes/Insights.svelte, src/routes/Home.svelte, src/lib/insights.ts, src/lib/csv.ts, src/lib/download.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### consider-destinations-and-choose-trip — Works now (update proposed)

Proposed step changes:
− Traveller Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
−   Shows: Destinations and selected options appear under Considering; a table that cannot be lined up, or settings that cannot be read, is refused and named; rows already listed are marked.
−   Changes: Local opportunities and options are created or refreshed without duplicates.
− Traveller Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
−   Shows: Each option shows its fare per person as quoted, then a separately labelled estimate built from recorded history and allowances; incomplete, stale, tied and blocked options and changed assumptions are said plainly, and the figures behind a fare/estimate reversal are available.
−   Changes: Research and option edits persist locally; an edit drops the search figures its inputs no longer match.
− Traveller Choose an option.
−   Shows: A linked trip appears with known facts and a list of details still to add.
−   Changes: Trip and cities are created; quotes remain separate from payments, and research and alternatives remain.
+ Traveller Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
+   Shows: The preview shows the supported CSV or clipboard fields with literal quotes. A damaged numbered Comma-view row names the line and offers the saved CSV or Tab view. Existing clean options are marked. Both numbered views reject clipped records before preview. Quoted multiline Notes remain readable in the saved CSV and Tab view.
+   Changes: Import files selected rows under the clean city and recorded country. Repeating a search refreshes matching options and keeps their IDs and notes.
+ Traveller Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
+   Shows: Each option shows its fare per person as quoted, then a separately labelled estimate built from recorded history and allowances; incomplete, stale, tied and blocked options and changed assumptions are said plainly, and the figures behind a fare/estimate reversal are available. Chosen badges and removal warnings apply to the exact destination and option pair.
+   Changes: Research and option edits persist locally; an edit drops the search figures its inputs no longer match.
+ Traveller Choose an option.
+   Shows: A linked trip appears with known facts and a list of details still to add.
+   Changes: Trip and cities are created; quotes remain separate from payments, and research and alternatives remain. A new trip uses the clean city name and links to the original destination and option.

Touchpoints: src/routes/Home.svelte, src/routes/Opportunity.svelte, src/components/FinderImport.svelte, src/components/OptionEditor.svelte, src/lib/options.ts, src/lib/opportunities.ts, src/lib/insights.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### create-and-edit-trip — Works now

Touchpoints: src/routes/NewTrip.svelte, src/routes/TripEdit.svelte, src/routes/Trip.svelte, src/components/DepartureEditor.svelte, src/lib/trips.ts, src/lib/presets.ts, src/lib/trip-shape.ts, src/lib/tz.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### export-trip-and-save-journal — Works now

Touchpoints: src/components/tabs/ExportTab.svelte, src/components/tabs/PlanTab.svelte, src/components/JournalView.svelte, src/lib/export.ts, src/lib/csv.ts, src/lib/journal.ts, src/lib/markdown.ts, src/lib/download.ts, src/lib/copy.svelte.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### follow-stops-and-record-visits — Works now (update proposed)

Proposed step changes:
− Traveller Open the list or map, choose a city and open a Stop.
−   Shows: Planned order, notes, visit guidance, checklists and available pins appear.
−   Changes: The chosen view is remembered locally.
+ Traveller Open the list or map, choose a city and open a Stop.
+   Shows: On a multi-leg route, each leg has a heading with stop and visited counts. A leg with a later leg to follow folds at its own departure or when you set off for a booked ride that meets the departure buffer. A suspect or too-tight ride leaves the fold tied to departure. Untimed legs stay open by default. Reordering opens every group. A planned ride leaves the list open until departure. A confirmed return ticket covering the ride counts as booked.
+   Changes: The chosen view, and any fold or unfold the traveller makes, are remembered locally for the session, across opening a Stop and returning.
  Traveller Open directions for a Stop with a pin.
    Shows: Google Maps opens for the destination.
    Changes: Opening directions does not mark a visit.
  Traveller Mark a visit, correct its time, or edit notes, checklist and photos.
    Shows: Saved feedback and the Visited view show the recorded history; a photo batch that stops part-way says how many saved and offers to retry only the rest; a photo this browser can't show offers its original to save.
    Changes: Visit facts and edits persist independently of planned order; photos already saved stay, and a retry never adds them twice.

Touchpoints: src/components/tabs/StopsTab.svelte, src/components/StopsMap.svelte, src/components/PhotoGallery.svelte, src/components/PhotoPicker.svelte, src/lib/stops.ts, src/lib/maps.ts, src/lib/photos.ts, src/lib/moments.ts, src/lib/tz.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### prepare-bookings-and-departures — Works now (update proposed)

Proposed step changes:
− Systema Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
−   Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals; the departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home.
−   Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved.
+ Systema Derive needs, personal preparation and the next departure from the saved trip, with a ticket for every journey between places (out, each hop, home) and the journey another ticket covers marked as riding on it.
+   Shows: Before you go lists each ticket and ride as planned, booked or paid, says which ticket a covered journey is on, and opens its saved originals, with the traveller's own list (Getting ready) under the derived lines in the same card: Add is always offered, the list opens a week before the recorded start, including a date-only trip and folds from the trip's start — setting off for a booked ride to the airport or station that meets the departure buffer, or leaving home, or the first day in the zone that supplied it — also while the page stays open; a line just added shows the list until the next return to the app or that start, and a reword under way keeps it in view. Tickets and documents is open before the trip and folded from the same start. The departure card gives leave-by from the ride’s own time less the time to reach it and the cushion, when it lands and, where the ride home is known, when you are home. A timed return alone supplies no start. A timed ride advances the fold only when the corresponding transfer is booked or paid.
+   Changes: Booking needs are derived rather than stored; a payment or document stays with the departure it was for when legs are added or moved; a fold or unfold of the traveller's own is kept for the session.
  Traveller Open a need and enter the known reservation or actual payment, say which other ticket it is on, or attach a saved ticket or receipt.
    Shows: A reference-only save reads booked; payment appears in Expenses with any pending currency rate stated; a journey on another ticket reads booked once that ticket is.
    Changes: Booking facts and linked payment changes save together; a reference alone creates no payment; a document is linked, not copied.
− Traveller Mark check-in or preparation items, add personal items or put irrelevant ones aside.
−   Shows: The remaining preparation updates.
−   Changes: Preparation and check-in choices persist on the trip or departure.
+ Traveller Mark check-in or preparation items, add, reword or delete personal items, or put irrelevant ones aside.
+   Shows: The remaining preparation updates; the derived lines' count and states never change; adding or rewording onto a line already there is refused by name, and a failed save (the trip deleted elsewhere) says so and keeps the typed text. Unsaved Add and reword text is kept for the session and is where it was on return; a reword whose line another device changes keeps its words, to add as a line of their own; a trip a sync deletes leaves them on the trip list to copy or dismiss. A tick, skip, restore, delete or reword aimed at a removed line or its replacement in another section is refused. A suggestion keeps other typed words in place. A pending Add, reword or recovery save leaves newer input available. Tick, skip and restore check that the rule still applies to the stored legs. Finish or cancel an open reword before starting another, including during recovery.
+   Changes: Preparation choices are written to the trip as stored, so quick ticks or an intervening sync never undo each other; Trip.prep keeps its shape; a personal line never writes an expense, quote or booking reference; check-in persists on the departure; unsaved words stay on this device for the session, never synced or backed up.

Touchpoints: src/components/tabs/PlanTab.svelte, src/components/BeforeYouGo.svelte, src/components/BookNeed.svelte, src/components/PersonalPrep.svelte, src/components/NextDeparture.svelte, src/components/TripDocuments.svelte, src/components/AttachmentViewer.svelte, src/lib/needs.ts, src/lib/prep.ts, src/lib/readiness.ts, src/lib/quotes.ts, src/lib/attachments.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### research-and-revise-trip-plan — Works now (update proposed)

Proposed step changes:
− Traveller Choose research preferences and copy a trip or city prompt.
−   Shows: A prompt is copied or offered through the copy fallback.
−   Changes: Preferences are remembered; the app makes no AI request.
− Traveller Run the prompt outside Systema and paste the answer, or edit the existing plan.
−   Shows: Review Stops shows extracted places, proposed matches and retained places; a place two or more existing records could be is marked and offers only those records (with leg and visit) or a new place.
−   Changes: The plan remains a draft until review is applied.
− Traveller Decide each ambiguous place, review the other matches and apply the plan.
−   Shows: Apply stays unavailable until every ambiguous place is decided; the plan and Stops update together; a failed save retains the draft.
−   Changes: Personal edits, visits, photos, bookings and linked Moments are retained; visited places removed from the route stay off it; a new place under a city the trip visits more than once stays unassigned; unticked checklist items the plan wrote and no longer lists are retired, while ticked, hand-added and older items stay.
+ Traveller Choose research preferences and copy a trip or city prompt.
+   Shows: Saved app defaults describe the current party. The editor uses literal companions edits in preview, city copy, whole-trip copy and download, including after saving by copying.
+   Changes: Copy saves only the answers changed on this screen over the currently stored trip. The app makes no AI request.
+ Traveller Run the prompt outside Systema. Paste the answer through the Research prompt’s city action or the Plan tab’s Paste revised plan. You can also use Edit plan on the Plan tab or Review Stops from plan on the Stops tab.
+   Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. Multiple visits or conflicting headings require corrected text or a deliberate whole-trip review. The draft stays available. The Plan filter and city prompts include every block for a returning city and recognise legacy headings. Review Stops from plan reads the saved text. Underlined and indented city headings use the same Markdown interpretation as the Plan. Uncertain boundaries require whole-trip review.
+   Changes: A city paste replaces only its existing block, or adds a missing one. Edit plan keeps the submitted text. Formatting that yields the same places leaves Stops as saved. Route changes require whole-trip review.
+ Traveller Decide each ambiguous place, review the other matches and apply the plan.
+   Shows: Apply checks the saved plan, Stops and legs and validates the reviewed matches. A refusal keeps the draft.
+   Changes: The revision and reviewed Stops save together. Other cities retain their text, relative order, fields and route state. Matching retains personal edits, visit history, checklists, photos, bookings and Moment links. Re-pasting a missing city can put its original places back on the route. A Stop imported before legs existed can be recovered with its original visit and links when its heading identifies the city.

Touchpoints: src/routes/PromptBuilder.svelte, src/components/tabs/PlanTab.svelte, src/components/PastePlanDialog.svelte, src/components/PlanRevision.svelte, src/lib/prompt.ts, src/lib/plan-revision.ts, src/lib/stops.ts, src/lib/headings.ts, src/lib/copy.svelte.ts, src/lib/db.ts

Evidence: 3 steps: 3 manually verified

### sync-devices-and-resolve-conflicts — Works now (update proposed)

Proposed step changes:
− Systema Validate the remote snapshot, upload eligible photos and documents, download verified originals and merge against shared history.
−   Shows: Settings reports progress, connection failures, partial photo success and originals still to arrive.
−   Changes: Record changes merge transactionally with coupled fields kept together; a fresh device merges before pushing; originals the NAS lists but this device lacks stay in what it sends.
+ Systema Validate the remote snapshot, upload eligible photos and documents, download verified originals and merge against shared history.
+   Shows: Settings reports progress, connection failures, partial photo success and originals still to arrive; open screens show merged changes from other devices without a tap.
+   Changes: Record changes merge transactionally with coupled fields kept together; a fresh device merges before pushing; originals the NAS lists but this device lacks stay in what it sends.
  Systema Push a changed merged snapshot, retrying once when the receiver reports a newer snapshot.
    Shows: Sync distinguishes success, partial photo uploads, failure, a second refusal (not finished) and a lost reply (not confirmed).
    Changes: Sync history advances only after accepted writes; idle sync creates no snapshot.
  Traveller Review edits made on two devices and choose the version to keep.
    Shows: Settings presents both versions of a recorded conflict, and refuses one that no longer matches what is in place.
    Changes: The selected resolution participates in subsequent sync.
  Traveller Check the NAS copy, retry failed photos or stop looking for an original.
    Shows: Health checks identify missing, damaged or failed files.
    Changes: Available missing photos can be queued again; snapshot absence alone never removes photos; giving one up is a deletion that syncs.

Touchpoints: src/routes/Settings.svelte, src/components/ConflictList.svelte, src/lib/nas.svelte.ts, src/lib/sync.ts, src/lib/conflicts.ts, src/lib/backup-validation.ts, src/lib/settings.ts, src/lib/export.ts, src/lib/db.ts, nas/systema-backup.php

Evidence: 4 steps: 4 code inferred

## Also look for

- Anything outside the contract's scope or non-goals.
- Silent failures, swallowed errors, missing edge cases.
- Secrets, unsafe defaults, and anything risky for the tier.

## The builder's family proof plan

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Close each family in this round

Independently probe the user-visible result on this patch. For subtle work,
derive a sibling case the builder's test could miss, including after a redesign.
A bound Check tells you which configured checks passed. Judge the current
behaviour even when the builder and the earlier reviewer agree.
Missing or inadequate material evidence is a finding.
Accept equivalent usable evidence from any committed location.

A counterexample is one instance of an invariant. For every finding: name the
invariant it breaks (its family), sweep the repository for every instance of
that invariant — each consumer, sibling function and caller, not only this
diff — and list every instance you found plus the consumers you checked and
found clean. One round that names the whole family saves a round per instance.

## How to finish

Review only — change no files, run no fixes, write no records. Verify builder
claims and earlier findings on the current patch.

End your reply with exactly `SAFE TO SEAL` or `DO NOT SEAL` on its own
final line, and say why. That is a recommendation to the owner, who records
the outcome — sealing is never the reviewer's to do.

If your verdict is `DO NOT SEAL`, your session is repository-read-only and cannot write the findings file itself — the owner does, from what you print. These are THREE separate copy actions, never one shell script: the JSON is DATA and must never be pasted at a normal shell prompt. Do not reconstruct or alter the path, the contract id or either command below — both commands come verbatim from Prismatica; you supply only the structured findings JSON, and it must parse as strict JSON before you present it here. End your reply with exactly these three steps, in this order, each its own fenced code block:

**1. Run this exact command** — one fenced `bash` code block containing only this command, on one logical line:

```bash
cat > '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261209-revise-one-city-safely-tidy-finder-dupli-1aca/findings.json'
```

**2. Paste this data, then press Ctrl-D** — one fenced `json` code block containing ONE valid, compact JSON array, with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Strict JSON only: no literal newline inside a quoted string — escape multi-line finding text — and keep the array on one logical line so no viewer's word-wrap can be mistaken for a real line break.

**3. Run this exact command** — one fenced `bash` code block containing only this command, on one logical line:

```bash
prismatica seal '20261209-revise-one-city-safely-tidy-finder-dupli-1aca' --request-changes --findings '/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261209-revise-one-city-safely-tidy-finder-dupli-1aca/findings.json'
```

You remain `--sandbox read-only` throughout: no `--add-dir`, no workspace-write, no heredoc, no shell interpolation, and no other findings transport. The findings file is `/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261209-revise-one-city-safely-tidy-finder-dupli-1aca/findings.json`. Never put any of your findings inside either command: they are data the owner pastes, not shell text.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
