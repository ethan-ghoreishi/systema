---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
patchId: f5aa5243d69f1f7cb7d49fd2f4f1853c63ac1b22
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: Scoped plan text agrees with the reviewed scope and saved base
    summary: P2. A retained authored Plan jump leaves the itinerary, and generated
      Contents can jump to an app heading with the same ID.
    counterexample: "On an active Verona–Tirana trip, keep ### Pyramid and [Jump to
      Pyramid](#pyramid) in Tirana. Apply a Verona-only edit that leaves that
      target intact. Clicking Jump changes the hash to #pyramid. The router
      turns it into /pyramid and App.svelte renders NotFound. Also add ### Docs
      title in Tirana. PlanTab.svelte:191 uses a document-wide ID lookup, so
      Contents scrolls to Tickets and documents above the itinerary. The named
      rendered-plan test checks href and ID lookup without clicking. Exercise
      actual activation in the all-cities and Tirana views after Apply."
  - family: Repeated-city plans remain readable and complete in every consumer
    summary: P2. A standalone Day beside Route can drop a Stop or its nested details
      and make a substantive edit look text-only.
    counterexample: "On Vienna–Salzburg–Vienna, put ## Route / ### Coffee House and
      ## Day 2 / ### Prater / #### Visit details in the return block. Under
      Visit details add Anchor, Book ahead, Location and a task. In either
      section order, Prater is extracted without those fields, guideBackfill
      emits no patch and samePlanPlaces treats a changed booking line as
      text-only. Moving the same Stop and details under Route preserves them. If
      Prater is #### directly under ## Day 2, it is omitted and renaming it is
      text-only. See stops.ts:452 and :508. Extend the named mixed-day proof
      through candidates, Review, Extract and backfill."
  - family: Finder copies preserve fields and refuse stray tabs
    summary: P2. A TAB-led Comma-view copy can miss the required Tab-view fallback
      because the body is parsed before the format refusal.
    counterexample: Take the complete Testhaven fixture in Comma view with a leading
      TAB above the row numbers. Set the decoded Notes cell to a literal opening
      double quote followed by Gate. In options.ts:387–399, tableRows interprets
      the literal quote as TSV syntax and raises the generic unclosed-quote
      error before the Comma-view refusal. Both file and paste preview reject
      the row but omit the Tab-view instruction required by AC4. The correctly
      quoted saved CSV, numbered Tab view and supported plain TAB copy preserve
      the same note. Extend the exact AC4 test with these controls.
createdAt: 2026-12-11T20:50:55.954Z
sealedAt: 2026-12-11T21:00:26.936Z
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
- **Diff patch-id:** `f5aa5243d69f1f7cb7d49fd2f4f1853c63ac1b22`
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

- **2026-12-11T18:41:56.326Z** _(A destination's country cannot establish a past visit: no trip or leg records a country, and an older device can add one to a countryless destination after its trip was chosen (review 7). The owner accepted reduced automatic visit recognition over an unsupported claim, so ac-5 states the rule the code now follows.)_

  Visit recognition claims a previous visit only where the records establish it. A destination with a country claims none. A destination with no country claims a completed trip to its city chosen from it or from no destination. This replaces "keep genuine visit recognition for existing linked trips".

- **2026-12-11T19:28:08.275Z** _(Review 8: no row check can tell a TAB inside a cell from a cell boundary in a TAB-led copy of cells, and a one-city write checked bytes, not the rendered page. The owner approved dropping JupyterLab's Comma view for the Tab view and the saved CSV, and preferring safe one-city revisions over formatting flexibility.)_

  JupyterLab's Comma view is no longer a supported clipboard format: a TAB-led copy of cells (the Comma view, or pandas to_clipboard) is refused for the Tab view or the saved CSV. A one-city revision refuses raw HTML, a heading that names another city as rendered, and any change to how another part of the plan renders; whole-trip review remains available.

- **2026-12-11T20:37:56.729Z** _(Generated heading IDs can be reassigned to a different place inside a revised city. An unchanged link from another city can therefore still point to a different place. With no stable place identity in Markdown, requiring whole-trip review for this dependency is simpler and safer than matching edited headings.)_

  Keep one-city revisions for self-contained edits. When an authored in-page link in the preamble or another city points into the replaced or inserted block before or after editing, keep the draft and require explicit whole-trip review. Keep generated contents links, existing Markdown and records, and all other agreed functionality.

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

```diff
diff --git a/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md b/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
index 8d6921d4e7b0391e00906ab5d9fe38e2f9de8532..98d61011996922a3f5b6428068c1666a5437644f 100644
--- a/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
+++ b/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
@@ -1,10 +1,10 @@
 ---
 id: consider-destinations-and-choose-trip
 proposalType: update
-reason: Classify clipboard formats by the decoded header and preserve quoted
-  multiline notes.
+reason: Use the opening header to establish one parse mode for both Finder entry
+  points.
 proposedBy: agent
-createdAt: 2026-12-11T20:00:07.926Z
+createdAt: 2026-12-11T20:34:08.275Z
 status: works
 presentation:
   title: Compare options and choose a trip
@@ -19,16 +19,15 @@ truth:
     - actor: Traveller
       action: Add a destination manually, or pick or paste Finder results with
         optional search settings, and select rows.
-      shows: The preview shows supported CSV and clipboard fields with literal quotes.
-        JupyterLab's numbered Tab view needs the complete results header,
-        rejects clipped records, preserves quoted multiline Notes and names the
-        physical line with invalid quoting. A TAB-led copy of cells
-        (JupyterLab's Comma view, or pandas to_clipboard) is refused whole even
-        when the column names are quoted. Choose the Tab view or the saved CSV,
-        since a TAB inside a cell cannot be told from a boundary. A plain TAB
-        table with no extra header cell keeps quoted multiline notes, including
-        text that looks like a header. The file picker and paste use the same
-        parser. Existing clean options are marked.
+      shows: The opening header determines the table format for both file selection
+        and paste. The saved CSV keeps quoted multiline notes and refuses stray
+        tabs, even when a note contains a whole tab-separated table. A numbered
+        JupyterLab Tab copy preserves the same fields, needs the complete
+        results header, and reports the physical line of a truncated header or
+        row. JupyterLab Comma-view and pandas copies with a leading blank index
+        heading are refused, even with quoted column names. A plain
+        tab-separated table keeps quoted multiline notes. Existing clean options
+        are marked.
       changes: Import files selected rows under the clean destination with the same
         city and country, a blank country being its own. Row order never changes
         where rows go, and no destination gains or lends a country. Repeating a
@@ -36,7 +35,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T19:59:30.741Z
+        at: 2026-12-11T20:29:55.890Z
     - actor: Traveller
       action: Open a destination, edit research or options (a link alone is enough to
         start one) and compare by fare or by estimate.
@@ -51,7 +50,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T19:59:30.741Z
+        at: 2026-12-11T20:29:55.890Z
     - actor: Traveller
       action: Choose an option.
       shows: A linked trip appears with known facts and a list of details still to
@@ -62,7 +61,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T19:59:30.741Z
+        at: 2026-12-11T20:29:55.890Z
   endsWith: A linked trip is available for planning without losing the research
     behind the choice.
   variations:
@@ -114,7 +113,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Classify clipboard formats by the decoded header and preserve quoted multiline notes.
+**Reason:** Use the opening header to establish one parse mode for both Finder entry points.
 
 ## Goal
 
@@ -131,7 +130,7 @@ _nothing extra required_
 ## Steps
 
 1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
-   - Shows: The preview shows supported CSV and clipboard fields with literal quotes. JupyterLab's numbered Tab view needs the complete results header, rejects clipped records, preserves quoted multiline Notes and names the physical line with invalid quoting. A TAB-led copy of cells (JupyterLab's Comma view, or pandas to_clipboard) is refused whole even when the column names are quoted. Choose the Tab view or the saved CSV, since a TAB inside a cell cannot be told from a boundary. A plain TAB table with no extra header cell keeps quoted multiline notes, including text that looks like a header. The file picker and paste use the same parser. Existing clean options are marked.
+   - Shows: The opening header determines the table format for both file selection and paste. The saved CSV keeps quoted multiline notes and refuses stray tabs, even when a note contains a whole tab-separated table. A numbered JupyterLab Tab copy preserves the same fields, needs the complete results header, and reports the physical line of a truncated header or row. JupyterLab Comma-view and pandas copies with a leading blank index heading are refused, even with quoted column names. A plain tab-separated table keeps quoted multiline notes. Existing clean options are marked.
    - Changes: Import files selected rows under the clean destination with the same city and country, a blank country being its own. Row order never changes where rows go, and no destination gains or lends a country. Repeating a search refreshes matching options and keeps their IDs and notes.
 
 2. **Traveller** Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
diff --git a/.prismatica/flows/proposals/follow-stops-and-record-visits.md b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
index 4a82c1d9e0ab0459d666a35abadbb533460ba79b..57103da307d7396da07a42cd9f6e2d55f71bdbd1 100644
--- a/.prismatica/flows/proposals/follow-stops-and-record-visits.md
+++ b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
@@ -1,10 +1,10 @@
 ---
 id: follow-stops-and-record-visits
 proposalType: update
-reason: Extract mixed flat and day-grouped places and refuse a stale plan before
-  writing Stops.
+reason: Keep day sections alongside a Route in the extracted itinerary and all
+  saved-plan review paths.
 proposedBy: agent
-createdAt: 2026-12-11T20:00:07.926Z
+createdAt: 2026-12-11T20:34:08.275Z
 status: works
 presentation:
   title: Follow Stops and record visits
@@ -29,7 +29,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T19:59:30.740Z
+        at: 2026-12-11T20:29:55.890Z
     - actor: Traveller
       action: Open directions for a Stop with a pin.
       shows: Google Maps opens for the destination.
@@ -62,11 +62,12 @@ truth:
     - name: Extract or review Stops from the saved plan
       differs: Stop extraction reads qualified city headings and both visits to a
         returning city. It reads flat places alongside places one level below
-        their own day headings. Extract checks the current saved plan before
-        adding places or filling guides, and asks the traveller to try again
-        after a change. Re-pasting a missing city can restore an unassigned Stop
-        with its original visit and Moment link when the saved heading
-        identifies its city.
+        their own day headings, including a standalone day before or after
+        Route. Days nested in unrelated sections stay outside the route. Extract
+        checks the current saved plan before adding places or filling guides,
+        and asks the traveller to try again after a change. Re-pasting a missing
+        city can restore an unassigned Stop with its original visit and Moment
+        link when the saved heading identifies its city.
       status: works
   rules: []
   involves: []
@@ -116,7 +117,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Extract mixed flat and day-grouped places and refuse a stale plan before writing Stops.
+**Reason:** Keep day sections alongside a Route in the extracted itinerary and all saved-plan review paths.
 
 ## Goal
 
@@ -151,7 +152,7 @@ Actual visits are recorded while the planned order remains distinct.
 ## Variations
 
 - **Add a place by hand** — The new place joins the leg the planned route ends in (places kept off the route don't count), the only leg, or a leg chosen beside the box — repeated cities are labelled by leg — and sits with that leg's places. With several legs and no route it stays unassigned until chosen. _(Works now)_
-- **Extract or review Stops from the saved plan** — Stop extraction reads qualified city headings and both visits to a returning city. It reads flat places alongside places one level below their own day headings. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
+- **Extract or review Stops from the saved plan** — Stop extraction reads qualified city headings and both visits to a returning city. It reads flat places alongside places one level below their own day headings, including a standalone day before or after Route. Days nested in unrelated sections stay outside the route. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
 
 ## Rules
 
diff --git a/.prismatica/flows/proposals/research-and-revise-trip-plan.md b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
index 0efe32952baaff57e034a2a14bc63060b0ce8372..7d3d4b196b50def8353a581a7260778216734acb 100644
--- a/.prismatica/flows/proposals/research-and-revise-trip-plan.md
+++ b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
@@ -1,10 +1,11 @@
 ---
 id: research-and-revise-trip-plan
 proposalType: update
-reason: Protect the displayed all-cities plan and city filters at both preview
-  and Apply, including existing plan links.
+reason: A written link from retained content into the city being revised
+  requires whole-trip review. Generated heading IDs cannot establish which
+  heading was intended.
 proposedBy: agent
-createdAt: 2026-12-11T20:00:07.926Z
+createdAt: 2026-12-11T20:42:16.546Z
 status: works
 presentation:
   title: Research and revise a plan
@@ -26,7 +27,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T19:59:30.738Z
+        at: 2026-12-11T20:41:17.091Z
     - actor: Traveller
       action: Run the prompt outside Systema. Paste the answer through the Research
         prompt’s city action or the Plan tab’s Paste revised plan. You can also
@@ -45,10 +46,12 @@ truth:
         rendered page shows a level-1 heading the plan is not read by or any
         other part of the all-cities view or another city filter would render
         differently, or an existing plan link would lose or change its
-        destination, or when the city has several blocks or visits. Reopening
-        Edit plan after a saved-plan change, a city paste included, brings back
-        the draft against its original base and offers to load the new saved
-        plan.
+        destination, or when the city has several blocks or visits. A link
+        written in the overview or another city that would jump into the revised
+        block before or after the edit also requires whole-trip review. Links
+        with stable targets in retained content still work. Reopening Edit plan
+        after a saved-plan change, a city paste included, brings back the draft
+        against its original base and offers to load the new saved plan.
       changes: A city paste replaces only that city's one level-1 block, or adds a
         missing one, and keeps every other city's text as it was; an added block
         may get a blank line before it. Edit plan keeps the submitted text.
@@ -57,7 +60,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T19:59:30.739Z
+        at: 2026-12-11T20:41:17.091Z
     - actor: Traveller
       action: Decide each ambiguous place, review the other matches and apply the plan.
       shows: Apply checks the saved plan, Stops and legs, validates the reviewed
@@ -72,7 +75,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T19:59:30.739Z
+        at: 2026-12-11T20:41:17.091Z
   endsWith: The revised plan and Stops are saved together with personal records retained.
   variations: []
   rules:
@@ -130,7 +133,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Protect the displayed all-cities plan and city filters at both preview and Apply, including existing plan links.
+**Reason:** A written link from retained content into the city being revised requires whole-trip review. Generated heading IDs cannot establish which heading was intended.
 
 ## Goal
 
@@ -151,7 +154,7 @@ _nothing extra required_
    - Changes: Copy saves only the answers changed on this screen over the currently stored trip. The app makes no AI request.
 
 2. **Traveller** Run the prompt outside Systema. Paste the answer through the Research prompt’s city action or the Plan tab’s Paste revised plan. You can also use Edit plan on the Plan tab or Review Stops from plan on the Stops tab.
-   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
+   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. A link written in the overview or another city that would jump into the revised block before or after the edit also requires whole-trip review. Links with stable targets in retained content still work. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
    - Changes: A city paste replaces only that city's one level-1 block, or adds a missing one, and keeps every other city's text as it was; an added block may get a blank line before it. Edit plan keeps the submitted text. Formatting that yields the same places leaves Stops as saved. Route changes require whole-trip review.
 
 3. **Traveller** Decide each ambiguous place, review the other matches and apply the plan.
diff --git a/README.md b/README.md
index a5f8daaf60b0770c14f37f6035b42e78f5384aca..d1ead16485c57c1e49b7abfa48dc244aef52f4a0 100644
--- a/README.md
+++ b/README.md
@@ -82,7 +82,10 @@ subscription.**
   so it keeps the file's fields, literal quotes and notes with a line break. A
   stray tab or malformed quoting in a Tab-view row is refused before import,
   and the copy needs the complete results header (City through Notes), so a
-  header and rows clipped to the same width are refused. The **Comma** view
+  header and rows clipped to the same width are refused with the header's line
+  number. Start a paste with the table header. The preview uses that header
+  to choose the format. A copied table inside a note never becomes a new
+  import, and a stray tab in CSV fails before preview. The **Comma** view
   is refused whole, including when its column names are quoted. Its cells
   cannot show whether a TAB belongs to a cell. A pandas `to_clipboard` copy has
   the same shape. Plain TAB copies without the extra blank header cell can
@@ -328,8 +331,10 @@ subscription.**
      cannot hide a name) names another city, when either holds raw HTML, or
      when the rendered page would show a level-1 heading the plan is not read
      by or any other part would show differently in **All cities** or a city
-     filter. This includes an existing link that would lose its heading or
-     jump to the wrong one, or an overview that would leave a city filter.
+     filter. A link written in the overview or another city that jumps into
+     the block being replaced or added also requires whole-trip review. Links that
+     still reach the same place in the retained plan can stay, and the
+     automatic contents list keeps working.
      Applying a paste leaves an Edit plan
      draft in place, to reopen against the plan it was written on.
      Reading is unchanged: a city's plan is every `# heading` that contains
@@ -337,9 +342,11 @@ subscription.**
      **Verona2027** or **VERONAWEEKEND** stay in the Plan filter, city prompt,
      plan check and Stop extraction, and a returning city's blocks are read
      together. A lower heading that names a city stays part of its `#` block.
-     Stop extraction reads flat places alongside places one level under their
-     own day headings (`### Day 1`, then `#### Prater`). When a block has no
-     Route places, the flat fallback prefers `###` over `##`.
+     Stop extraction reads places one level under their day headings, inside
+     **Route** or in a day section alongside it. It keeps their written order
+     and leaves headings in sections such as **Cultural insight moments**
+     out of the route. When a block has no Route places, the flat fallback
+     prefers `###` over `##`.
      A recovered Stop can keep its visit and Moment link even when its
      original city heading was recorded before the trip had legs.
      **Edit plan** saves formatting verbatim when the extracted places are
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index 7f08fbb72210a4fff46148c09ac09d88089b06e9..dcae232fae9e1c8155aaace289b31e761ca7039c 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -179,11 +179,11 @@ not establish native iPhone or live NAS behaviour.
 | Guarantee | Named evidence |
 | --- | --- |
 | Plan and Research use explicit scope. Apply preserves other cities and refuses a stale review. Legacy headings and every repeated visit remain readable. | `an explicitly scoped revision preserves every other city's plan and Stops`, `both paste routes honour explicit scope and keep the plan structure`, `the city paste keeps its target and saved base through concurrent edits` |
-| The Plan filter, city prompt and plan needs read both visits of a returning city. Stop extraction, review, route-change detection and guide backfill read flat and day-grouped places in route order, including mixed layouts. | `one reading of city headings for every consumer`, `reads a returning city's day-nested places in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
-| A one-city write refuses changes to another city's displayed plan or existing links. It keeps the draft on ambiguous headings, including names joined by invisible characters or markup. It compares the all-cities view and the city filters. The empty Stops list checks the saved plan again before adding places or filling guides. | `a one-city write changes only its own block, or refuses`, `one-city Apply preserves other rendered plans and refuses ambiguous headings`, `Extract Stops refuses stale text before adding places or filling guides` |
+| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read flat and day-grouped places in written order. A standalone day works before or after Route; a day inside a section such as Cultural insight moments stays outside it. | `one reading of city headings for every consumer`, `reads a returning city's day-nested places in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
+| A one-city write keeps the draft and offers whole-trip review when a jump link in the overview or another city would point into the replaced block, before or after the change. Links that keep their targets in the retained plan and generated contents links still work. Review compares all-cities and filtered views and refuses ambiguous headings. The empty Stops list checks the saved plan before adding places or filling guides. | `a one-city write changes only its own block, or refuses`, `one-city Apply preserves other rendered plans and refuses ambiguous headings`, `both paste routes honour explicit scope and keep the plan structure`, `Extract Stops refuses stale text before adding places or filling guides` |
 | Reopening Edit plan after a saved-plan change, a city paste included, restores the draft against its original base and blocks review. Loading the newer saved text requires an explicit choice. | `the city paste keeps its target and saved base through concurrent edits` |
 | Re-pasting a missing city restores its Stops and links, including a visit recorded under a qualified heading before legs existed. | `re-pasting a lost city brings its kept-off-route places back with their visits` |
-| The saved CSV and JupyterLab's Tab view preserve quotes and multiline cells. The Tab view requires a complete header and refuses truncated rows and malformed quotes. Both Finder entry points refuse a TAB-led copy of cells, even with quoted column names. Plain TAB copies preserve quoted multiline notes, including lines that resemble a header. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
+| Both Finder entry points choose the table format from its opening header. A complete tab-separated table hidden inside a quoted CSV note cannot become the preview. The saved CSV and numbered Tab view preserve valid quotes and multiline cells. Truncated numbered headers and rows give the physical line and the saved CSV fallback. Plain TAB copies still preserve quoted multiline notes, and TAB-led copies of cells are refused. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
 | Earlier imports with identical row numbers open separately. A research prompt claims a previous visit only for a destination with no country, from a completed trip to its city chosen from it or from none; a destination with a country claims none, since nothing records its country when the trip was chosen. Each option stays with its original destination. New imports file under the same city and country (a blank country is its own), whatever the row order, and refresh that clean destination on repetition. | `earlier Finder destinations stay usable and repeat imports refresh the clean destination`, `Finder chosen badges, removal warnings and research links use the destination and option pair` |
 | A known-country import files quotes separately from an existing countryless destination. When an older device gives that destination a country and sync brings it here, no entry claims its completed trip, that destination included. A planned trip is never a claimed visit. | `Finder imports cannot supply country evidence for an earlier completed trip`, `a planned destination never becomes an asserted previous visit in the research prompt` |
 | Preparation writes keep bookings separate and protect drafts, including a reword orphaned by sync. Rules are checked against the current legs on every tick, skip and restore. | `a personal line in Before you go can be edited and never settles a booking`, `a personal line is changed only while its words are on the list` |
diff --git a/src/lib/options.ts b/src/lib/options.ts
index af052b3b0e26a7dcf9698afd75649894f8e9d855..d5cc77f786bd61ff7ab5bff5037bef9563d31150 100644
--- a/src/lib/options.ts
+++ b/src/lib/options.ts
@@ -213,9 +213,7 @@ const CAPTION = /^\d+ rows? [×x] \d+ columns?$/;
  * read as the file is. null when the text is not that shape. A line that has
  * lost its number, or any other TAB, is refused: never guessed at, never stored.
  */
-function fromTabView(src: string): string | null {
-  const lines = src.split('\n');
-  const at = lines.findIndex((l) => l.trim());
+function fromTabView(lines: string[], at: number): string | null {
   if (at < 0 || !/^\t[^\t]+$/.test(lines[at])) return null;
   const file = lines.slice(at, lines.findLastIndex((line) => line !== '') + 1).map((line, i) => {
     if (i === 0) return line.slice(1);
@@ -350,6 +348,12 @@ const isHeader = (r: string[]) => {
   return names.includes('City') && names.includes('Out date');
 };
 
+const isFinderPriceMap = (head: string[]) =>
+  !head.includes('Out') && head.some((c) => c === 'Fits' || c === 'Price' || c === 'Calendar £pp');
+
+const isOlderFinder = (head: string[]) =>
+  head.includes('Out') && !head.includes('Back') && head.includes('In');
+
 /** Every column a search writes into its results, in the order it writes them. */
 const RESULT_COLUMNS = COLUMNS.slice(0, COLUMNS.indexOf('Notes') + 1);
 
@@ -376,52 +380,47 @@ const COMMA_VIEW =
  */
 function finderTable(text: string): { head: string[]; body: string[][] } {
   const pasted = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
-  const file = fromTabView(pasted);
-  let head: string[] | undefined;
-  let body: string[][] = [];
-  for (const delimiter of file == null ? ['\t', ','] : [',']) {
-    if (head) break;
-    const { rows, tabs } = tableRows(file ?? pasted, delimiter, file != null);
-    const at = rows.findIndex(isHeader);
-    if (at < 0) continue;
-    // Read with commas, a TAB is never the file's: refused, never stored.
-    if (tabs) throw new OptionParseError(TAB_IN_CELL);
-    head = rows[at];
-    if (delimiter === '\t' && head[0] === '') throw new OptionParseError(COMMA_VIEW);
-    body = rows.slice(at + 1);
-    break;
-  }
-  if (!head)
+  const lines = pasted.split('\n');
+  const headerLine = lines.findIndex((line) => line.trim());
+  const file = fromTabView(lines, headerLine);
+  // The header chooses the format once. Quoted notes can contain a whole table.
+  const delimiter = file == null && lines[headerLine]?.includes('\t') ? '\t' : ',';
+  const { rows, tabs } = tableRows(file ?? pasted, delimiter, file != null);
+  if (tabs) throw new OptionParseError(TAB_IN_CELL);
+  const [written, ...records] = rows;
+  const line = file == null ? '' : `Line ${headerLine + 1}: `;
+  if (!written || !isHeader(written))
     throw new OptionParseError(
-      'That does not look like a Cheap-Trip Finder table. Paste the table including its header row (City, Country, Out date…), or pick the .csv file the search saved.',
+      `${line}That does not look like a Cheap-Trip Finder table. Start the copy with its header row (City, Country, Out date…), or pick the .csv file the search saved.`,
     );
-  const written = head;
-  head = head.map(column);
+  if (delimiter === '\t' && written[0] === '') throw new OptionParseError(COMMA_VIEW);
+  const head = written.map(column);
   if (head.some((c) => /^(?:\.{3}|…)$/.test(c)))
     throw new OptionParseError(
-      'That copy left columns out: the notebook hides some of a wide table behind “…”. Pick the .csv file the search saved, which has them all.',
+      `${line}That copy left columns out: the notebook hides some of a wide table behind “…”. Pick the .csv file the search saved, which has them all.`,
     );
   const named = head.filter(Boolean);
   const twice = named.find((c, i) => named.indexOf(c) !== i);
   if (twice) {
-    const as = [...new Set(written.filter((c, i) => head![i] === twice))];
+    const as = [...new Set(written.filter((c, i) => head[i] === twice))];
     throw new OptionParseError(
-      `That table has two columns called “${twice}”${as.length > 1 ? ` (written ${as.map((c) => `“${c}”`).join(' and ')})` : ''}, so it cannot be told which is meant. Pick the .csv file the search saved.`,
+      `${line}That table has two columns called “${twice}”${as.length > 1 ? ` (written ${as.map((c) => `“${c}”`).join(' and ')})` : ''}, so it cannot be told which is meant. Pick the .csv file the search saved.`,
     );
   }
   // The Tab view shows a header and rows cut to the same width as a whole
   // table, so one is read only with every column a search writes.
-  if (file != null && head.includes('Out') && head.includes('Back')) {
-    const missing = RESULT_COLUMNS.filter((c) => !head!.includes(c));
+  if (file != null && !isFinderPriceMap(head) && !isOlderFinder(head)) {
+    const missing = RESULT_COLUMNS.filter((c) => !head.includes(c));
     if (missing.length)
       throw new OptionParseError(
-        `That copy has no ${missing.map((c) => `“${c}”`).join(', ')} column${missing.length > 1 ? 's' : ''}, so its rows may be cut short. Pick the .csv file the search saved, or copy the whole table.`,
+        `${line}That copy has no ${missing.map((c) => `“${c}”`).join(', ')} column${missing.length > 1 ? 's' : ''}, so its rows may be cut short. Pick the .csv file the search saved, or copy the whole table.`,
       );
   }
   // A notebook's caption under the table ("3 rows × 24 columns") is not a
   // row of it. Anything else is, and has to line up (see parseFinderCsv).
-  if (file == null)
-    body = body.filter((r) => !(r.filter(Boolean).length === 1 && CAPTION.test(r.find(Boolean)!)));
+  let body = file == null
+    ? records.filter((r) => !(r.filter(Boolean).length === 1 && CAPTION.test(r.find(Boolean)!)))
+    : records;
   const width = head.length;
   const startsWithNumber = (r: string[]) => /^\d+$/.test(r[0]);
   if (body.some((r) => r.length === width + 1)) {
@@ -516,13 +515,13 @@ export function parseFinderCsv(text: string): ParsedSearch {
   const { head, body } = finderTable(text);
   if (!head.includes('Out'))
     throw new OptionParseError(
-      head.some((c) => c === 'Fits' || c === 'Price' || c === 'Calendar £pp')
+      isFinderPriceMap(head)
         ? 'That is the search’s price map — the fares it found while looking, not the trips it worked out. Pick the file of the same name without "_price_map", which has the flights and times in it.'
         : 'That table has no flights in it, so there is nothing to compare. Pick the search’s own results .csv (its header runs "…Out,Out flights,Out £pp,Back…").',
     );
   if (!head.includes('Back'))
     throw new OptionParseError(
-      head.includes('In')
+      isOlderFinder(head)
         ? 'That is an older search format, from before the results table settled. Run the search again to get a table this can read.'
         : 'That table has no “Back” column, so there is no way home in it. Pick the search’s own results .csv.',
     );
diff --git a/src/lib/plan-revision.ts b/src/lib/plan-revision.ts
index a6ab9b0d079a364c9674d2d7575c6eba29efaaaa..910d846e3fa88a2dbd8db9e94e2a54f961ae850f 100644
--- a/src/lib/plan-revision.ts
+++ b/src/lib/plan-revision.ts
@@ -73,23 +73,31 @@ function renderedBlocks(markdown: string): HTMLTemplateElement[] {
 const headings = 'h1, h2, h3, h4, h5, h6';
 
 function fragmentTargets(blocks: HTMLTemplateElement[], revised?: HTMLTemplateElement) {
-  const targets = new Map<string, string>();
+  const targets = new Map<string, string | null>();
   let keptIndex = 0;
   for (const block of blocks) {
     for (const [index, element] of [...block.content.querySelectorAll('[id]')].entries()) {
       if (!targets.has(element.id))
-        targets.set(element.id, block === revised ? 'revised city' : `${keptIndex}/${index}`);
+        targets.set(element.id, block === revised ? null : `${keptIndex}/${index}`);
     }
     if (block !== revised) keptIndex += 1;
   }
   return targets;
 }
 
-function fragmentId(href: string): string {
+function fragmentId(href: string, page: string): string | undefined {
+  let url: URL;
   try {
-    return decodeURIComponent(href.slice(1));
+    url = new URL(href, document.baseURI);
   } catch {
-    return href.slice(1);
+    return;
+  }
+  if (!url.hash || url.href.split('#')[0] !== page) return;
+  const id = url.hash.slice(1);
+  try {
+    return decodeURIComponent(id);
+  } catch {
+    return id;
   }
 }
 
@@ -114,11 +122,18 @@ export function prepareCityRevision(
   const nextTargets = fragmentTargets(after, newBlock);
   const kept = before.filter((block) => block !== oldBlock);
   const nextKept = after.filter((block) => block !== newBlock);
+  const page = document.URL.split('#')[0];
   if (kept.length !== nextKept.length) throw changedView();
   for (const [i, block] of kept.entries()) {
-    for (const link of block.content.querySelectorAll('a[href^="#"]')) {
-      const id = fragmentId(link.getAttribute('href')!);
-      if (priorTargets.get(id) !== nextTargets.get(id)) throw changedView();
+    for (const link of block.content.querySelectorAll('a[href*="#"]')) {
+      const id = fragmentId(link.getAttribute('href')!, page);
+      if (!id) continue;
+      const prior = priorTargets.get(id);
+      const next = nextTargets.get(id);
+      // Generated IDs can be reassigned within the replacement, with no stable heading identity.
+      if (prior === null || next === null)
+        throw new Error('Another part of the plan links into this city. Review the whole trip');
+      if (prior !== next) throw changedView();
     }
     // The automatic contents list regenerates both sides of its links together.
     for (const section of [block, nextKept[i]])
diff --git a/src/lib/stops.ts b/src/lib/stops.ts
index 2db3d0750b66fd6b01e260e34150463aeabe1f97..e49d8fe9f8a5d21f7543598d4e32249b0a8da3c8 100644
--- a/src/lib/stops.ts
+++ b/src/lib/stops.ts
@@ -442,9 +442,9 @@ function resolveCity(headingText: string, knownCities: string[]): string | undef
   return cityOfHeading(headingText, knownCities) ?? (headingText.trim() || undefined);
 }
 
-function dayPlaces(sections: Section[]): Set<Section> {
+function dayPlaceRoots(sections: Section[]): Map<Section, Section> {
   const parents: Section[] = [];
-  const places = new Set<Section>();
+  const places = new Map<Section, Section>();
   for (const section of sections) {
     while (parents.length && parents.at(-1)!.depth >= section.depth) parents.pop();
     const parent = parents.at(-1);
@@ -452,7 +452,7 @@ function dayPlaces(sections: Section[]): Set<Section> {
       parent && DAY_HEAD.test(parent.text) && section.depth === parent.depth + 1 &&
       !DAY_HEAD.test(section.text)
     )
-      places.add(section);
+      places.set(section, parents[0]);
     parents.push(section);
   }
   return places;
@@ -464,7 +464,8 @@ function dayPlaces(sections: Section[]): Set<Section> {
  * to deeper non-section headings. Each candidate is tagged with `city`.
  */
 function extractFromBlock(sections: Section[], city: string | undefined): StopCandidate[] {
-  const out: StopCandidate[] = [];
+  const routePlaces = new Map<Section, string>();
+  const grouped = dayPlaceRoots(sections);
 
   const routeIdxs: number[] = [];
   sections.forEach((s, i) => {
@@ -479,7 +480,6 @@ function extractFromBlock(sections: Section[], city: string | undefined): StopCa
       if (sections[i].depth <= routeDepth) break;
       inner.push(sections[i]);
     }
-    const grouped = dayPlaces(inner);
     for (let index = 0; index < inner.length; index += 1) {
       const s = inner[index];
       if (DAY_HEAD.test(s.text) || (s.depth !== routeDepth + 1 && !grouped.has(s))) continue;
@@ -488,21 +488,24 @@ function extractFromBlock(sections: Section[], city: string | undefined): StopCa
         const nested = inner[++index];
         body += `\n\n${'#'.repeat(nested.depth)} ${nested.text}\n${nested.body}`;
       }
-      out.push({ ...toCandidate(s.text, body), city });
+      routePlaces.set(s, body);
     }
   }
 
-  // Keep the legacy flat-level preference alongside each day's own places.
-  if (out.length === 0) {
-    const grouped = dayPlaces(sections);
-    const places = sections.filter((s) => !NON_STOP.test(s.text) && !DAY_HEAD.test(s.text));
-    const depth = places.some((s) => s.depth === 3 && !grouped.has(s)) ? 3 : 2;
-    return places
-      .filter((s) => s.depth === depth || grouped.has(s))
-      .map((s) => ({ ...toCandidate(s.text, s.body), city }));
+  let places: Section[];
+  if (routePlaces.size) {
+    // A standalone day can sit beside a Route. Days inside other sections stay there.
+    places = sections.filter((s) => {
+      if (routePlaces.has(s)) return true;
+      const root = grouped.get(s);
+      return root?.depth === 2 && DAY_HEAD.test(root.text) && !NON_STOP.test(s.text);
+    });
+  } else {
+    const flat = sections.filter((s) => !NON_STOP.test(s.text) && !DAY_HEAD.test(s.text));
+    const depth = flat.some((s) => s.depth === 3 && !grouped.has(s)) ? 3 : 2;
+    places = flat.filter((s) => s.depth === depth || grouped.has(s));
   }
-
-  return out;
+  return places.map((s) => ({ ...toCandidate(s.text, routePlaces.get(s) ?? s.body), city }));
 }
 
 /**
diff --git a/tests/e2e/opportunities.spec.ts b/tests/e2e/opportunities.spec.ts
index 0051f3848724f93efc1aa2a39888bb26ee389cfa..8ddad4e889d8741c1c8d1326a87a769c6817adc3 100644
--- a/tests/e2e/opportunities.spec.ts
+++ b/tests/e2e/opportunities.spec.ts
@@ -347,6 +347,17 @@ test('a Finder preview preserves literal quotes and refuses an unmarked clipboar
   });
   await expect(sheet.getByRole('alert')).toContainText(/Comma view.*Tab view/);
   await expect(sheet.locator('.finder-row')).toHaveCount(0);
+  const embedded = `${header}\n${row}"Outer note\n${header.replaceAll(',', '\t')}\n` +
+    row.replaceAll(',', '\t').replace('Testhaven', 'Wronghaven') + 'Inner note"';
+  await table.fill(embedded);
+  await read.click();
+  await expect(sheet.getByRole('alert')).toContainText(/tab inside a cell/);
+  await expect(sheet.locator('.finder-row')).toHaveCount(0);
+  await sheet.locator('input[type=file]').setInputFiles({
+    name: 'finder-results.csv', mimeType: 'text/csv', buffer: Buffer.from(embedded),
+  });
+  await expect(sheet.getByRole('alert')).toContainText(/tab inside a cell/);
+  await expect(sheet.locator('.finder-row')).toHaveCount(0);
   await table.fill(`${copy}\nTruncated city`);
   await read.click();
   await expect(sheet.getByRole('alert')).toContainText(/Line 3.*no row number/);
diff --git a/tests/e2e/plan-capture-revision.spec.ts b/tests/e2e/plan-capture-revision.spec.ts
index f434bb5a6a9e63af52762677a0692c56864b8a81..7b07e07c90f613ef0ca04d17d467ae802dcd2943 100644
--- a/tests/e2e/plan-capture-revision.spec.ts
+++ b/tests/e2e/plan-capture-revision.spec.ts
@@ -911,11 +911,15 @@ test('one-city Apply preserves other rendered plans and refuses ambiguous headin
   // A caller bypassing preview still cannot write a plan that changes another view.
   const write = async (draft: string) => page.evaluate(async ({ trip, draft }) => {
     const { db } = await import('/src/lib/db.ts');
-    const { savePlanRevision } = await import('/src/lib/plan-revision.ts');
+    const { extractStopsFromPlan } = await import('/src/lib/stops.ts');
+    const { reviewMatches, savePlanRevision } = await import('/src/lib/plan-revision.ts');
     const row = (await db.trips.get(trip))!;
     const cities = await db.cities.where('tripId').equals(trip).sortBy('order');
+    const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
+    const candidates = extractStopsFromPlan(`# Verona\n${draft}`, cities.map((c) => c.name));
+    const matches = reviewMatches(candidates, stops, cities, 'Verona');
     try {
-      await savePlanRevision(row, draft, [], [], [], cities, row.planText, 'Verona');
+      await savePlanRevision(row, draft, candidates, matches, stops, cities, row.planText, 'Verona');
       return '';
     } catch (err) {
       return String(err);
@@ -927,15 +931,42 @@ test('one-city Apply preserves other rendered plans and refuses ambiguous headin
   await dialog.getByRole('button', { name: 'Apply plan' }).click();
   await expect(dialog).toHaveCount(0);
   await expect(prose.locator('#route-1')).toHaveText('Route');
-  await page.evaluate(async ({ trip, firstMissing }) => {
+  const saveFixture = (planText: string) => page.evaluate(async ({ trip, planText }) => {
     const { updateTrip } = await import('/src/lib/trips.ts');
-    await updateTrip(trip, { planText: firstMissing });
-  }, { trip, firstMissing });
+    await updateTrip(trip, { planText });
+  }, { trip, planText });
+  await saveFixture(firstMissing);
   await page.locator('.city-filter').getByRole('button', { name: 'Tirana', exact: true }).click();
   await expect(prose).toContainText('Overview.');
   await expect(prose.getByRole('link', { name: 'map' })).toHaveAttribute('href', 'https://example.com/map');
   await refuse('## Walk\n### Arena', /change how another part/);
   expect((await tripState(page, trip)).planText).toBe(firstMissing);
+
+  const route = '## Route\n### Gate #2\nNorth gate\n### Gate 2\nSouth gate';
+  const swapped = '## Route\n### Gate 2\nSouth gate\n### Gate #2\nNorth gate';
+  const linked = `# Verona\n${route}\n\n# Tirana\n[Jump to gate](#gate-2-1)`;
+  await saveFixture(linked);
+  await page.locator('.city-filter').getByRole('button', { name: 'All cities' }).click();
+  const target = () => prose.getByRole('link', { name: 'Jump to gate' }).evaluate((link) => {
+    const fragment = decodeURIComponent((link as HTMLAnchorElement).hash.slice(1));
+    return link.ownerDocument.getElementById(fragment)?.textContent ?? null;
+  });
+  await expect.poll(target).toBe('Gate 2');
+  const beforeLink = await tripState(page, trip);
+  const crossCityLink = /another part of the plan links into this city/i;
+  await refuse(swapped, crossCityLink);
+  await refuse(`${route} after dark`, crossCityLink);
+  expect(await write(swapped)).toMatch(crossCityLink);
+  expect(await tripState(page, trip)).toEqual(beforeLink);
+  await expect.poll(target).toBe('Gate 2');
+
+  // A reference link in the overview can acquire a target only after replacement.
+  const missingTarget = `[Jump to gate][gate]\n\n[gate]: ${page.url().split('#')[0]}#ga%74e-2-1\n\n` +
+    '# Verona\n## Route\n### Arena\n\n# Tirana\n### Pyramid';
+  await saveFixture(missingTarget);
+  await expect.poll(target).toBeNull();
+  await refuse(swapped, crossCityLink);
+  expect((await tripState(page, trip)).planText).toBe(missingTarget);
 });
 
 test('Extract Stops refuses stale text before adding places or filling guides', async ({ page }) => {
@@ -1050,6 +1081,26 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   expect(prompted.planText).toBe(after.planText);
   expect(prompted.stops).toEqual(after.stops);
 
+  const linkedPlan = prompted.planText.replace('# Tirana\n', '# Tirana\n[Jump to Arena](#arena)\n\n');
+  await page.evaluate(async ({ trip, planText }) => {
+    const { updateTrip } = await import('/src/lib/trips.ts');
+    await updateTrip(trip, { planText });
+  }, { trip: viaPrompt.trip, planText: linkedPlan });
+  await page.getByRole('button', { name: 'Paste Verona plan' }).click();
+  const linkedDraft = sheet.getByLabel('Plan text', { exact: true });
+  await linkedDraft.fill(paste);
+  await review.click();
+  await expect(sheet.getByRole('alert')).toContainText('Another part of the plan links into this city');
+  await expect(review).toBeDisabled();
+  await expect(linkedDraft).toHaveValue(paste);
+  await selection.selectOption({ label: "The whole trip's plan" });
+  await linkedDraft.fill(linkedPlan);
+  await expect(review).toBeEnabled();
+  await sheet.getByRole('button', { name: 'Cancel' }).click();
+  const linkedState = await tripState(page, viaPrompt.trip);
+  expect(linkedState.planText).toBe(linkedPlan);
+  expect(linkedState.raw).toEqual(prompted.raw);
+
   // Saved Tirana text under a lower heading inside Verona's block cannot be told
   // apart from Verona's: a one-city Apply would delete it, so the review refuses,
   // keeps the draft, and the whole-trip choice stays open.
@@ -1119,7 +1170,8 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   await expect(sheet.getByLabel('Plan text (for copying)')).toHaveValue(whole);
   await expect(sheet.getByLabel('Plan text (for copying)')).not.toBeEditable();
   await sheet.getByRole('button', { name: 'Cancel' }).click();
-  await checkRepeatedPlan(page);
+  await checkRepeatedPlan(page, false);
+  await checkRepeatedPlan(page, true);
 });
 
 test('re-pasting a lost city brings its kept-off-route places back with their visits', async ({
@@ -1360,12 +1412,15 @@ test('the city paste keeps its target and saved base through concurrent edits',
 
 // A single read and write fixture reaches the Plan filter, city prompt,
 // Stop extractor and derived needs before and after a scoped change.
-async function checkRepeatedPlan(page: import('@playwright/test').Page) {
+async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst: boolean) {
   const errors: string[] = [];
   page.on('pageerror', (e) => errors.push(e.message));
   await page.goto('/');
   const viennaA = '# A morning in Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
-  const viennaB = '# ViennaWeekend, day two\n### Prater\nWheel\n### Day 1\n#### Hofburg\nPalace';
+  const flatRoute = '## Route\n### Prater\nWheel';
+  const separateDay = '## Day 2\n### Hofburg\nPalace\nAnchor: Courtyard';
+  const viennaB = '# ViennaWeekend, day two\n' +
+    (dayFirst ? [separateDay, flatRoute] : [flatRoute, separateDay]).join('\n');
   const { trip, legs } = await page.evaluate(async (planText) => {
     const load = (p: string) => import(/* @vite-ignore */ p);
     const { db } = await load('/src/lib/db.ts');
@@ -1431,7 +1486,7 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page) {
   expect(await prompt()).toContain('### Prater');
   await page.getByRole('button', { name: 'Edit plan' }).click();
   const editor = page.getByLabel('Itinerary (Markdown)');
-  await editor.fill((await tripState(page, trip)).planText.replace('#### Hofburg', '#### Augarten'));
+  await editor.fill((await tripState(page, trip)).planText.replace('### Hofburg', '### Augarten'));
   await expect(page.getByRole('button', { name: 'Review Stops for whole trip' })).toBeVisible();
   await page.getByRole('button', { name: 'Review Stops for whole trip' }).click();
   await expect(sheet.getByRole('button', { name: /match an existing place for .*Augarten/i })).toBeVisible();
@@ -1460,7 +1515,8 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page) {
   expect(route).toEqual([
     ['Belvedere', legs[0], 'Vienna'], ['Naschmarkt', legs[0], 'Vienna'],
     ['Fortress', legs[1], 'Salzburg'], ['Mirabell', legs[1], 'Salzburg'],
-    ['Prater', legs[2], 'Vienna'], ['Hofburg', legs[2], 'Vienna'], ['Cathedral', legs[3], 'Tours'],
+    ...(dayFirst ? ['Hofburg', 'Prater'] : ['Prater', 'Hofburg']).map((name) => [name, legs[2], 'Vienna']),
+    ['Cathedral', legs[3], 'Tours'],
   ]);
   const written = await page.evaluate(async (trip) => {
     const { db } = await import('/src/lib/db.ts');
diff --git a/tests/unit/headings.test.ts b/tests/unit/headings.test.ts
index 5fb288ac9caa502dc4869a150676a80d2abc6f1c..351899c3fa254e7851d20d67734f0f037a60477f 100644
--- a/tests/unit/headings.test.ts
+++ b/tests/unit/headings.test.ts
@@ -213,6 +213,27 @@ it("reads a returning city's day-nested places in every consumer", () => {
     expect(guideBackfill(returned, [prater], names))
       .toEqual([{ id: 'prater', patch: { guide: { anchor: 'Wheel' } } }]);
   }
+  const route = '## Route\n### Coffee House';
+  const otherSection = '## Cultural insight moments\n### Day 9\n#### Imagined place';
+  const prefix = plan.slice(0, plan.indexOf('### Day 1'));
+  for (const day of ['## Day 2\n### Prater', '## Day 2\n### Day 3\n#### Prater']) {
+    for (const parts of [[route, day], [day, route]]) {
+      const returned = prefix + parts.map((part) =>
+        part === day ? `${part}\nAnchor: Wheel` : part,
+      ).join('\n') + `\n${otherSection}`;
+      const expected = parts.map((part) => part === day ? 'Prater' : 'Coffee House');
+      expect(read(returned)).toEqual([
+        ['Belvedere', 'Vienna'], ['Fortress', 'Salzburg'], ...expected.map((place) => [place, 'Vienna']),
+      ]);
+      expect(read(returned.replace('Prater', 'Augarten')).slice(2)).toEqual(
+        expected.map((place) => [place === 'Prater' ? 'Augarten' : place, 'Vienna']),
+      );
+      expect(newStopCandidates(returned, [], names).map((candidate) => candidate.name).slice(2))
+        .toEqual(expected);
+      expect(guideBackfill(returned, [{ id: 'prater', name: 'Prater', cityId: null } as Stop], names))
+        .toEqual([{ id: 'prater', patch: { guide: { anchor: 'Wheel' } } }]);
+    }
+  }
 });
 
 describe('a one-city write changes only its own block, or refuses', () => {
diff --git a/tests/unit/options.test.ts b/tests/unit/options.test.ts
index cb55b9edcc7d90712b0af6cce778eb5f3652adda..a17579655b088bb540caffaa620bf034a9254ffd 100644
--- a/tests/unit/options.test.ts
+++ b/tests/unit/options.test.ts
@@ -1010,6 +1010,14 @@ it('reads a finder copy with a row number and tab before each comma line', () =>
   // cut short are refused, never stored or dropped unseen.
   const refuse = (text: string, why = /Pick the \.csv file the search saved/) =>
     expect(() => parseFinderCsv(text)).toThrow(why);
+  const innerHeader = cells(header).join('\t');
+  const innerRow = [...cells(first).slice(0, -1), 'Inner note'].join('\t').replace('Testhaven', 'Wronghaven');
+  for (const outerHeader of [header, header.replace(/^City,Country/, '"City","Country"')]) {
+    const embedded = [outerHeader, `${first}"Outer note`, innerHeader, `${innerRow}"`];
+    refuse(embedded.join('\n'), /tab inside a cell/);
+    const [head, ...body] = embedded;
+    refuse([`\t${head}`, ...body.map((row, i) => `${i + 1}\t${row}`)].join('\n'), /tab inside a cell/);
+  }
   refuse(copy.replace('Testhaven,Portugal', 'Testhaven\tTown,Portugal'), /tab inside a cell/);
   refuse(copy.replace(',OK,', ',O\tK,'), /tab inside a cell/);
   refuse(`${copy}5\tTruncated city\n`, /Line 6.*cells/);
@@ -1019,8 +1027,13 @@ it('reads a finder copy with a row number and tab before each comma line', () =>
   const clipCsv = (line: string) => cells(line).slice(0, throughBack).join(',');
   refuse(
     `\t${clipCsv(header)}\n1\t${clipCsv(first)}\n`,
-    /no “Back flights”, “Back £pp”, “Out link”, “Back link”, “Checked”, “Notes” columns/,
+    /Line 1.*no “Back flights”, “Back £pp”, “Out link”, “Back link”, “Checked”, “Notes” columns.*\.csv/,
   );
+  for (const column of ['Out flights', 'Out date']) {
+    const width = cells(header).indexOf(column) + 1;
+    const clipped = (row: string) => cells(row).slice(0, width).join(',');
+    refuse(`\n\t${clipped(header)}\n1\t${clipped(first)}`, /Line 2.*\.csv/);
+  }
   const outbound = cells(header).findIndex((c) => c === 'Out');
   for (const width of [3, outbound + 1, cells(header).indexOf('Back') + 1])
     refuse(`${copy}5\t${first.split(',').slice(0, width).join(',')}\n`, /Line 6.*cells/);
```

**Paths the rework touched:**

- `.prismatica/flows/proposals/consider-destinations-and-choose-trip.md`
- `.prismatica/flows/proposals/follow-stops-and-record-visits.md`
- `.prismatica/flows/proposals/research-and-revise-trip-plan.md`
- `README.md`
- `docs/iphone-mac-acceptance.md`
- `src/lib/options.ts`
- `src/lib/plan-revision.ts`
- `src/lib/stops.ts`
- `tests/e2e/opportunities.spec.ts`
- `tests/e2e/plan-capture-revision.spec.ts`
- `tests/unit/headings.test.ts`
- `tests/unit/options.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
30d7f45 Keep sibling day Stops and bind Finder parsing to the opening header

Review 10 follows 4f69c46. The previous mixed-place tests nested Day
under Route or supplied no Route. A standalone Day is a peer of Route,
so the shared extractor keeps both in document order, whether the day
comes before or after, without promoting days nested in unrelated
sections. "reads a returning city's day-nested places in every
consumer" covers nested days, presence and backfill. "both paste
routes honour explicit scope and keep the plan structure" proves
initial import, Plan, prompt, plan needs and real route review on the
same repeated-city trips in both orders.

The prior Finder tests recognised a decoded header but still let a
wrong-delimiter parse search notes for a replacement header. Choose
the format once from the opening header and treat all later logical
records as rows under it. The exact AC4 test covers a full TSV table
inside a CSV note, a quoted outer header, the numbered copy of the
same payload and clipped numbered headers before Back. "a Finder
preview preserves literal quotes and refuses an unmarked clipboard
line" exercises the shared parser through both file and paste.

Update the acceptance guide and the two lane Flow proposals. The
separate one-city cross-link restriction is waiting for the owner's
contract amendment.

6ecb365 Record the approved one-city link boundary and refresh the brief

f73ffc0 Require whole-trip review for links into the city being revised

The preceding rendered-plan test in 4f69c46 checked a link whose
retained target disappeared. It missed a link whose generated ID
survived after the replacement reassigned it to another heading.
The browser probe reproduced that swap and showed that Markdown
provides no stable identity for targets inside a replaced block.

Apply the owner's amended AC2 at the shared preview and write
boundary. A jump from the overview or another block into the
selected block requires explicit whole-trip review, even if the
target would first appear after editing. Continue to compare
targets in retained content and let the app regenerate its TOC.

"one-city Apply preserves other rendered plans and refuses
ambiguous headings" covers the colliding headings, a still-valid
cross-city link, and an encoded absolute reference that would gain
a target. It observes the live in-page target before and after the
refusal and exercises the write boundary with valid candidates.
AC2's "both paste routes honour explicit scope and keep the plan
structure" covers Research preview, draft retention and the
whole-trip fallback. The named isolation and recovery journeys
still pass across all three browser projects.

The separate Stop and Finder rework in 30d7f45 is included in the
final Check. Refresh the Plan Flow proposal and acceptance guide.

1926f55 Record passing Check for the amended three-family rework
```

**Findings from the previous review:**

```json
[
  {
    "family": "Scoped plan text agrees with the reviewed scope and saved base",
    "summary": "P1. One-city preview and Apply allow a link in an untouched city to point to a different heading inside the replacement city.",
    "counterexample": "Save # Verona with ## Route, ### Gate #2 then ### Gate 2. In # Tirana put [Jump](#gate-2-1). Both headings share the same generated slug; the link opens Gate 2. Paste a Verona revision swapping the two headings. prepareCityRevision and savePlanRevision accept and persist it, and the same Tirana link now opens Gate #2. src/lib/plan-revision.ts:75 assigns both targets the same revised city identity. Plan-tab paste and Research city paste share the guard. Extend the named rendered-plan test to follow the link before and after Apply."
  },
  {
    "family": "Repeated-city plans remain readable and complete in every consumer",
    "summary": "P2. A Route section suppresses Stops under sibling day sections in the same legacy city block. The same omission lets a route edit take the formatting-only path.",
    "counterexample": "On Vienna–Salzburg–Vienna, use # Vienna2027 with ### Belvedere, # Salzburg with ### Fortress, then # VIENNAWEEKEND with ## Route / ### Coffee House and sibling ## Day 2 / ### Prater / Anchor: See the wheel. Move the day before Route for the same result. Plan, city prompt and the plan need see the saved block. Review Stops, the new-Stop offer, Extract and guide backfill omit Prater. Renaming it to Augarten still returns true from samePlanPlaces. Nesting Day 2 within Route restores extraction and backfill. Cover both orders through the shared extractor and the named route-review test. See src/lib/stops.ts:475 and :496."
  },
  {
    "family": "Finder copies preserve fields and refuse stray tabs",
    "summary": "P2. Finder can treat the contents of a quoted CSV Notes cell as a second table and preview the wrong destination. A clipped numbered results header can also be refused without its required line number.",
    "counterexample": "Start with the saved Finder results fixture header and Testhaven row. In the final quoted Notes cell add an intro line, then a plain TSV copy of the full header and a full TSV Testhaven row renamed Wronghaven. Give the inner row a note and close the outer CSV quote there. Finder previews only Wronghaven via src/lib/options.ts:382–391, rather than refusing tabs inside the CSV cell. The numbered Tab view refuses the same input, and both paste and file preview share the vulnerable dispatch. A genuine numbered Tab-view header and row clipped after Out flights are refused without saying line 1. Extend the exact AC4 test and shared preview proof."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.

## Check against the contract

- [ ] **ac-1** — At the savePlanRevision boundary, exercised through Playwright, apply an explicit one-city revision on a three-city trip with manual order, a hand-added place mid-route, a personal note, a ticked item, an off-route place, a returned place and a visited place with a Moment outside scope. The saved preamble and out-of-scope Markdown are exact. Unaffected Stops keep every field and route state and their relative order, with only order numbers allowed to change. No other city's Stop is offered or accepted as a match, including a legacy unassigned Stop whose plan source identifies that city. On Vienna–Salzburg–Vienna, revising Salzburg preserves every Vienna place, including unassigned examples, and both saved Vienna blocks in their original positions. A stale base or changed Stops/legs refuses Apply atomically and leaves the draft available. In-scope reconciliation retains matching, personal data and visit history. _(proof: manual:Playwright journeys gate "an explicitly scoped revision preserves every other city's plan and Stops" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-2** — On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. Also refuse a one-city Apply when an authored in-page link in the preamble or any other block points into the city being revised before or after the proposed change, even if the link and target heading look unchanged. Keep the draft and offer explicit whole-trip review. A link that keeps its target in unaffected content and the app-generated contents list can still work during a successful one-city replacement. _(proof: manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-3** — Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops. _(proof: manual:Playwright journeys gate "re-pasting a lost city brings its kept-off-route places back with their visits" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-4** — Compare the same saved Finder CSV with its numbered JupyterLab Tab view copy. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells and requires a complete numbered row and the complete results header before caption filtering or unfinished-search skipping, so a numbered caption, a row clipped after a valid date or flight, or a header clipped with its rows is refused with its line and the saved CSV fallback. A structurally complete unfinished-search row still counts as skipped. A stray tab in a comma cell is refused before import. A TAB-led copy of cells (JupyterLab's Comma view, or pandas to_clipboard) is refused whole, naming the Tab view and the saved CSV, because a TAB inside a cell cannot be told from a cell boundary. Preserve existing price-map and old-format refusals. _(proof: reads a finder copy with a row number and tab before each comma line)_
- [ ] **ac-5** — Seed two numbered Nantes, France destinations with different research and option notes, overlapping option IDs, a numbered Nantes in another country, and an unrelated control. Home lists the three originals under Earlier Finder imports with clean labels and known countries. Each destination opens separately and retains research viewing and editing, option comparison, editing and choosing. Choosing a legacy option creates a new trip with a clean city name and the original destination and option IDs. Previously saved trips retain their data. The research prompt claims a previous visit only for a destination with no country, from a completed trip to its city chosen from it or from no destination; a destination with a country claims none, because no trip records a country and an older device can add one after the trip was chosen. Chosen indicators, removal warnings and trip research links use the original destination and option pair; legacy destination-only links still open the original research. Opening the disclosure and records makes no data writes to destinations, options, trips or backup/sync records. A fresh import where only numbered records match creates one clean destination; re-importing the same results refreshes that clean destination and preserves its option IDs and notes. The numbered destinations, their contents and links stay as stored through new imports; the other country and control stay separate. Prove this at the normal Finder preview and import entry point with synthetic data. _(proof: manual:Playwright journeys gate "earlier Finder destinations stay usable and repeat imports refresh the clean destination" in tests/e2e/opportunities.spec.ts)_
- [ ] **ac-6** — More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. A suggestion, delayed save or orphan recovery cannot discard unrelated typed words or close a newer editor. A save may temporarily prevent overlap instead of maintaining multiple pending edits; an unsubmitted draft survives a suggestion and a failed save. _(proof: manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts)_
- [ ] **ac-7** — With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group. In the seven-day preparation window, Getting ready defaults open before the recorded start day even when no departure time is known. A ride that readiness identifies as suspect, including one that reaches the hub inside the configured buffer, does not advance the trip or leg fold. A plausible recorded ride can advance it; explicit fold choices remain authoritative. _(proof: manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts)_
- [ ] **ac-8** — Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing. _(proof: manual:Playwright journeys gate "returning to the app pulls another device leg change into an open prompt" in tests/e2e/sync.spec.ts)_
- [ ] **ac-9** — A saved exact app default for a party of 2 follows the trip when it is changed to 3. Every non-default saved answer is honoured. On an open editor, an actively typed companions value, even text identical to app-default wording for another party size, appears literally in the preview, city copy, whole-trip copy and download, including after using a copy action. Use the existing compatibility rule when reading default-shaped saved values and retain the current storage shape. _(proof: manual:Playwright journeys gate "every prompt on an open screen describes the party from the trip size now" in tests/e2e/research.spec.ts)_
- [ ] **ac-10** — About 5 minutes on the existing disposable preview (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the NAS, so foreground sync rests on the automated fake-NAS check. (1) On the Mac, open today's Finder results .csv in JupyterLab, choose the Tab delimiter view, copy the header and a few rows, and paste them into the preview's Home > Add a finder search. Import, then repeat the same paste: expect one destination per city, no numbers, and the second import reported as refreshed. Paste a copy of the Comma view once: expect it refused, naming the Tab view and the saved CSV. (2) On the iPhone's installed preview with the walkthrough trip: fold a city in Stops, open a Stop, tap Go to Google Maps, return, and the city is still folded. Fold and unfold Tickets and documents. In Before you go, add a line with the iPhone keyboard and reword it. Stop at any unexpected loss or duplicate. _(proof: manual:OWNER)_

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

## prepare-bookings-and-departures — truth-proposed

Rule actions read the stored legs. Reword and recovery editors retain their draft until saved or cancelled. Preparation and documents use a recorded start or a timely, confirmed ride.

## follow-stops-and-record-visits — truth-proposed

Extraction, saved-plan Review Stops, new-place detection and guide backfill share the ordered Stop candidates. An independent Day section contributes places before or after Route; a day under an unrelated section does not.

## consider-destinations-and-choose-trip — truth-proposed

Paste and file selection use the opening header to select one format. Notes cannot start a second table. A truncated numbered header reports its physical line with the saved CSV fallback. Destination and option identities stay as stored.

Steps: 1

## research-and-revise-trip-plan — truth-proposed

Plan and Research share the same preview and Apply guard. A written jump from retained content into the selected city requires whole-trip review whether it already resolves there or the edit would create that target. Other plan links and the generated contents list remain usable. A refusal keeps the draft and leaves the saved plan and Stops untouched.

Steps: 2, 3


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
+   Shows: The opening header determines the table format for both file selection and paste. The saved CSV keeps quoted multiline notes and refuses stray tabs, even when a note contains a whole tab-separated table. A numbered JupyterLab Tab copy preserves the same fields, needs the complete results header, and reports the physical line of a truncated header or row. JupyterLab Comma-view and pandas copies with a leading blank index heading are refused, even with quoted column names. A plain tab-separated table keeps quoted multiline notes. Existing clean options are marked.
+   Changes: Import files selected rows under the clean destination with the same city and country, a blank country being its own. Row order never changes where rows go, and no destination gains or lends a country. Repeating a search refreshes matching options and keeps their IDs and notes.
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
+   Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. A link written in the overview or another city that would jump into the revised block before or after the edit also requires whole-trip review. Links with stable targets in retained content still work. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
+   Changes: A city paste replaces only that city's one level-1 block, or adds a missing one, and keeps every other city's text as it was; an added block may get a blank line before it. Edit plan keeps the submitted text. Formatting that yields the same places leaves Stops as saved. Route changes require whole-trip review.
+ Traveller Decide each ambiguous place, review the other matches and apply the plan.
+   Shows: Apply checks the saved plan, Stops and legs, validates the reviewed matches and applies the same rendering checks as preview. A refusal keeps the draft.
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
