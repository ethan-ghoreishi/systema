---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
patchId: 12842fb352a35f83e5d3fb79e5014842cb4638d8
reviewer: claude
state: sealed
verdict: request_changes
findings:
  - family: Repeated-city plans remain readable and complete in every consumer
    summary: "P2. Rework 1b1da4d switches a block into route mode whenever it has
      any Route-ish heading (stops.ts:647, sections.some(isRoute)), even one
      with no heading under it. A block whose Route, Stops or Walk heading holds
      only an overview paragraph or a list, with its places as sibling headings,
      now yields no places at all. The review-11 head and main both read those
      places through the flat fallback (the old routePlaces.size check). A
      substantive edit there then counts as formatting-only. Invariant: every
      place an existing plan's Markdown holds is extracted, in every consumer,
      and a changed place is never text-only."
    counterexample: "extractStopsFromPlan('# Vienna\\n## The route at a
      glance\\nBelvedere, Naschmarkt, Prater.\\n## Places\\n###
      Belvedere\\nUpper palace\\n### Naschmarkt\\nMarket\\n###
      Prater\\nWheel\\nBook ahead: Wheel tickets', ['Vienna']) returns [] at
      HEAD, but [Belvedere, Naschmarkt, Prater] at 2ddc52c and on main. The same
      holds for '# Vienna\\n## Route\\n1. Belvedere\\n2. Prater\\n##
      Belvedere\\n…\\n## Prater\\n…' and for a plan without city headings ('##
      Route\\n<prose>\\n## Belvedere\\n## Prater'). samePlanPlaces(plan, plan
      with Prater→Prater Park and Wheel tickets→Night tickets) is true. PlanTab
      therefore offers 'Review Stops', and Edit plan saves with no Stop writes.
      StopsTab Extract offers nothing on an empty list. Whole-trip Apply treats
      the city's Stops as personal, and a one-city revision of that city changes
      no Stop. Every consumer reads through extractStopsFromPlan: StopsTab
      extractable and importStopsFromPlan (newStopCandidates, guideBackfill),
      PlanRevision preview and textOnly, the PlanTab button label, and
      savePlanRevision (listed, previous, planMatches, planRetained). An
      exhaustive old-versus-new sweep of generated layouts of up to four
      headings found 9,891 layouts that lose a real place against 2ddc52c. 7,971
      of them are a Route-ish heading with no place under it. The other 1,920
      come from the intended skipped-level reading under Route and follow the
      existing route-mode rule. No test covers this: the stops.test fallback
      cases have no Route heading. README and the follow-stops-and-record-visits
      Flow say plain headings read 'as before' only 'with neither' a Route nor a
      day, so an empty Route silently takes away the fallback. Fall back to the
      flat reading when no Route-ish heading or standalone day yields a place,
      and align that wording. Add these layouts to the named 'reads a returning
      city's day-nested places in every consumer' proof, through candidates,
      samePlanPlaces, newStopCandidates and guideBackfill."
  - family: Finder copies preserve fields and refuse stray tabs
    summary: "P3. README, the acceptance guide and the consider-destinations Flow
      now claim that every refusal the header decides (Comma view, price map,
      older format, missing or repeated columns) comes before any row is read.
      That holds for the Comma view and for plain copies. It does not hold for
      the numbered JupyterLab Tab view: fromTabView (options.ts:216-229) checks
      every line's row number and TABs before finderTable reads the header. For
      those inputs the price-map and older-format refusals that main gave are
      replaced by a row-level message."
    counterexample: "parseFinderCsv('\\tCity,Country,Out date,Back
      date,Fits,Price\\n1\\tA,B,2026-01-01,2026-01-02,1,20\\nA,B,2026-01-01,202\
      6-01-02,1,20\\n') gives 'Line 3 of that copy has no row number…' at HEAD,
      where main gives the price-map refusal. '\\t<same
      header>\\n1\\tA,B\\t,2026-01-01,2026-01-02,1,20\\n' gives 'a tab inside a
      cell' instead of the price map. An older-format (Out/In) Tab view and a
      clipped Tab-view header ('Line 1: no Back flights…') behave the same with
      such a line. Five Comma-view variants probed at HEAD are clean: a literal
      opening quote on row 1, the same on row 2, BOM with CRLF, leading blank
      and whitespace lines, and a '\"\"' index. Each refuses with the Tab-view
      and saved-CSV message, so AC4's Comma-view requirement holds. Either
      decide the header's refusals before fromTabView's per-line checks, or
      narrow the claim in the three documents, and add the two inputs to 'reads
      a finder copy with a row number and tab before each comma line'."
createdAt: 2026-12-11T21:39:28.337Z
sealedAt: 2026-12-11T21:59:02.033Z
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
- **Diff patch-id:** `12842fb352a35f83e5d3fb79e5014842cb4638d8`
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
index 98d61011996922a3f5b6428068c1666a5437644f..431e604222cb4eb6aff7e974996b608994f257fa 100644
--- a/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
+++ b/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
@@ -1,10 +1,9 @@
 ---
 id: consider-destinations-and-choose-trip
 proposalType: update
-reason: Use the opening header to establish one parse mode for both Finder entry
-  points.
+reason: Every refusal the opening header decides comes before any row is read.
 proposedBy: agent
-createdAt: 2026-12-11T20:34:08.275Z
+createdAt: 2026-12-11T21:25:21.550Z
 status: works
 presentation:
   title: Compare options and choose a trip
@@ -20,14 +19,15 @@ truth:
       action: Add a destination manually, or pick or paste Finder results with
         optional search settings, and select rows.
       shows: The opening header determines the table format for both file selection
-        and paste. The saved CSV keeps quoted multiline notes and refuses stray
-        tabs, even when a note contains a whole tab-separated table. A numbered
-        JupyterLab Tab copy preserves the same fields, needs the complete
-        results header, and reports the physical line of a truncated header or
-        row. JupyterLab Comma-view and pandas copies with a leading blank index
-        heading are refused, even with quoted column names. A plain
-        tab-separated table keeps quoted multiline notes. Existing clean options
-        are marked.
+        and paste, and every refusal it decides (Comma view, price map, older
+        format, missing or repeated columns) comes before any row is read. The
+        saved CSV keeps quoted multiline notes and refuses stray tabs, even when
+        a note contains a whole tab-separated table. A numbered JupyterLab Tab
+        copy preserves the same fields, needs the complete results header, and
+        reports the physical line of a truncated header or row. JupyterLab
+        Comma-view and pandas copies with a leading blank index heading are
+        refused, even with quoted column names. A plain tab-separated table
+        keeps quoted multiline notes. Existing clean options are marked.
       changes: Import files selected rows under the clean destination with the same
         city and country, a blank country being its own. Row order never changes
         where rows go, and no destination gains or lends a country. Repeating a
@@ -35,7 +35,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T20:29:55.890Z
+        at: 2026-12-11T21:25:21.550Z
     - actor: Traveller
       action: Open a destination, edit research or options (a link alone is enough to
         start one) and compare by fare or by estimate.
@@ -50,7 +50,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T20:29:55.890Z
+        at: 2026-12-11T21:25:21.550Z
     - actor: Traveller
       action: Choose an option.
       shows: A linked trip appears with known facts and a list of details still to
@@ -61,7 +61,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T20:29:55.890Z
+        at: 2026-12-11T21:25:21.550Z
   endsWith: A linked trip is available for planning without losing the research
     behind the choice.
   variations:
@@ -113,7 +113,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Use the opening header to establish one parse mode for both Finder entry points.
+**Reason:** Every refusal the opening header decides comes before any row is read.
 
 ## Goal
 
@@ -130,7 +130,7 @@ _nothing extra required_
 ## Steps
 
 1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
-   - Shows: The opening header determines the table format for both file selection and paste. The saved CSV keeps quoted multiline notes and refuses stray tabs, even when a note contains a whole tab-separated table. A numbered JupyterLab Tab copy preserves the same fields, needs the complete results header, and reports the physical line of a truncated header or row. JupyterLab Comma-view and pandas copies with a leading blank index heading are refused, even with quoted column names. A plain tab-separated table keeps quoted multiline notes. Existing clean options are marked.
+   - Shows: The opening header determines the table format for both file selection and paste, and every refusal it decides (Comma view, price map, older format, missing or repeated columns) comes before any row is read. The saved CSV keeps quoted multiline notes and refuses stray tabs, even when a note contains a whole tab-separated table. A numbered JupyterLab Tab copy preserves the same fields, needs the complete results header, and reports the physical line of a truncated header or row. JupyterLab Comma-view and pandas copies with a leading blank index heading are refused, even with quoted column names. A plain tab-separated table keeps quoted multiline notes. Existing clean options are marked.
    - Changes: Import files selected rows under the clean destination with the same city and country, a blank country being its own. Row order never changes where rows go, and no destination gains or lends a country. Repeating a search refreshes matching options and keeps their IDs and notes.
 
 2. **Traveller** Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
diff --git a/.prismatica/flows/proposals/follow-stops-and-record-visits.md b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
index 57103da307d7396da07a42cd9f6e2d55f71bdbd1..6136d34f3917cddaed989eff9c52bfc202cddd18 100644
--- a/.prismatica/flows/proposals/follow-stops-and-record-visits.md
+++ b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
@@ -1,10 +1,10 @@
 ---
 id: follow-stops-and-record-visits
 proposalType: update
-reason: Keep day sections alongside a Route in the extracted itinerary and all
-  saved-plan review paths.
+reason: A heading directly inside Route or a day is a place at any level and
+  keeps everything nested under it.
 proposedBy: agent
-createdAt: 2026-12-11T20:34:08.275Z
+createdAt: 2026-12-11T21:25:21.550Z
 status: works
 presentation:
   title: Follow Stops and record visits
@@ -29,7 +29,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T20:29:55.890Z
+        at: 2026-12-11T21:25:21.550Z
     - actor: Traveller
       action: Open directions for a Stop with a pin.
       shows: Google Maps opens for the destination.
@@ -61,13 +61,16 @@ truth:
       status: works
     - name: Extract or review Stops from the saved plan
       differs: Stop extraction reads qualified city headings and both visits to a
-        returning city. It reads flat places alongside places one level below
-        their own day headings, including a standalone day before or after
-        Route. Days nested in unrelated sections stay outside the route. Extract
-        checks the current saved plan before adding places or filling guides,
-        and asks the traveller to try again after a change. Re-pasting a missing
-        city can restore an unassigned Stop with its original visit and Moment
-        link when the saved heading identifies its city.
+        returning city. A heading directly inside Route or a day heading is a
+        place at any level, including in a standalone day before or after Route,
+        and keeps everything nested under it, such as a Visit details heading
+        with its anchor, booking, location and tasks. With neither, plain
+        headings read their own text as before. Days nested in unrelated
+        sections stay outside the route. Extract checks the current saved plan
+        before adding places or filling guides, and asks the traveller to try
+        again after a change. Re-pasting a missing city can restore an
+        unassigned Stop with its original visit and Moment link when the saved
+        heading identifies its city.
       status: works
   rules: []
   involves: []
@@ -117,7 +120,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Keep day sections alongside a Route in the extracted itinerary and all saved-plan review paths.
+**Reason:** A heading directly inside Route or a day is a place at any level and keeps everything nested under it.
 
 ## Goal
 
@@ -152,7 +155,7 @@ Actual visits are recorded while the planned order remains distinct.
 ## Variations
 
 - **Add a place by hand** — The new place joins the leg the planned route ends in (places kept off the route don't count), the only leg, or a leg chosen beside the box — repeated cities are labelled by leg — and sits with that leg's places. With several legs and no route it stays unassigned until chosen. _(Works now)_
-- **Extract or review Stops from the saved plan** — Stop extraction reads qualified city headings and both visits to a returning city. It reads flat places alongside places one level below their own day headings, including a standalone day before or after Route. Days nested in unrelated sections stay outside the route. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
+- **Extract or review Stops from the saved plan** — Stop extraction reads qualified city headings and both visits to a returning city. A heading directly inside Route or a day heading is a place at any level, including in a standalone day before or after Route, and keeps everything nested under it, such as a Visit details heading with its anchor, booking, location and tasks. With neither, plain headings read their own text as before. Days nested in unrelated sections stay outside the route. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
 
 ## Rules
 
diff --git a/.prismatica/flows/proposals/research-and-revise-trip-plan.md b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
index 7d3d4b196b50def8353a581a7260778216734acb..d419c3dd9071d2c43d7d0fc358e3b50d9f34dc3c 100644
--- a/.prismatica/flows/proposals/research-and-revise-trip-plan.md
+++ b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
@@ -1,11 +1,10 @@
 ---
 id: research-and-revise-trip-plan
 proposalType: update
-reason: A written link from retained content into the city being revised
-  requires whole-trip review. Generated heading IDs cannot establish which
-  heading was intended.
+reason: A jump written in the plan and the generated contents stay on the Plan
+  tab and reach the plan’s own heading.
 proposedBy: agent
-createdAt: 2026-12-11T20:42:16.546Z
+createdAt: 2026-12-11T21:25:21.550Z
 status: works
 presentation:
   title: Research and revise a plan
@@ -27,13 +26,13 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T20:41:17.091Z
+        at: 2026-12-11T21:25:21.550Z
     - actor: Traveller
       action: Run the prompt outside Systema. Paste the answer through the Research
         prompt’s city action or the Plan tab’s Paste revised plan. You can also
         use Edit plan on the Plan tab or Review Stops from plan on the Stops
         tab.
-      shows: A Plan-tab paste for a multi-city trip asks for one city or the whole
+      shows: "A Plan-tab paste for a multi-city trip asks for one city or the whole
         trip. The Research city action supplies its city. The review names the
         scope. A city's plan is every level-1 heading that contains its name,
         read the same way by the Plan filter, city prompts, plan needs, Stop
@@ -49,9 +48,12 @@ truth:
         destination, or when the city has several blocks or visits. A link
         written in the overview or another city that would jump into the revised
         block before or after the edit also requires whole-trip review. Links
-        with stable targets in retained content still work. Reopening Edit plan
-        after a saved-plan change, a city paste included, brings back the draft
-        against its original base and offers to load the new saved plan.
+        with stable targets in retained content still work: a jump written in
+        the plan or journal, and the generated contents, scroll to that heading
+        in the view being read and never leave the Plan tab, even when an app
+        heading shares its id. Reopening Edit plan after a saved-plan change, a
+        city paste included, brings back the draft against its original base and
+        offers to load the new saved plan."
       changes: A city paste replaces only that city's one level-1 block, or adds a
         missing one, and keeps every other city's text as it was; an added block
         may get a blank line before it. Edit plan keeps the submitted text.
@@ -60,7 +62,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T20:41:17.091Z
+        at: 2026-12-11T21:25:21.550Z
     - actor: Traveller
       action: Decide each ambiguous place, review the other matches and apply the plan.
       shows: Apply checks the saved plan, Stops and legs, validates the reviewed
@@ -75,7 +77,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T20:41:17.091Z
+        at: 2026-12-11T21:25:21.550Z
   endsWith: The revised plan and Stops are saved together with personal records retained.
   variations: []
   rules:
@@ -133,7 +135,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** A written link from retained content into the city being revised requires whole-trip review. Generated heading IDs cannot establish which heading was intended.
+**Reason:** A jump written in the plan and the generated contents stay on the Plan tab and reach the plan’s own heading.
 
 ## Goal
 
@@ -154,7 +156,7 @@ _nothing extra required_
    - Changes: Copy saves only the answers changed on this screen over the currently stored trip. The app makes no AI request.
 
 2. **Traveller** Run the prompt outside Systema. Paste the answer through the Research prompt’s city action or the Plan tab’s Paste revised plan. You can also use Edit plan on the Plan tab or Review Stops from plan on the Stops tab.
-   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. A link written in the overview or another city that would jump into the revised block before or after the edit also requires whole-trip review. Links with stable targets in retained content still work. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
+   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. A link written in the overview or another city that would jump into the revised block before or after the edit also requires whole-trip review. Links with stable targets in retained content still work: a jump written in the plan or journal, and the generated contents, scroll to that heading in the view being read and never leave the Plan tab, even when an app heading shares its id. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
    - Changes: A city paste replaces only that city's one level-1 block, or adds a missing one, and keeps every other city's text as it was; an added block may get a blank line before it. Edit plan keeps the submitted text. Formatting that yields the same places leaves Stops as saved. Route changes require whole-trip review.
 
 3. **Traveller** Decide each ambiguous place, review the other matches and apply the plan.
diff --git a/README.md b/README.md
index d1ead16485c57c1e49b7abfa48dc244aef52f4a0..71512ba496fd195acd43b5acbe61527069bcf014 100644
--- a/README.md
+++ b/README.md
@@ -84,9 +84,11 @@ subscription.**
   and the copy needs the complete results header (City through Notes), so a
   header and rows clipped to the same width are refused with the header's line
   number. Start a paste with the table header. The preview uses that header
-  to choose the format. A copied table inside a note never becomes a new
+  to choose the format, and every refusal the header decides comes before any
+  row is read. A copied table inside a note never becomes a new
   import, and a stray tab in CSV fails before preview. The **Comma** view
-  is refused whole, including when its column names are quoted. Its cells
+  is refused whole, including when its column names are quoted or a note
+  opens with a quotation mark. Its cells
   cannot show whether a TAB belongs to a cell. A pandas `to_clipboard` copy has
   the same shape. Plain TAB copies without the extra blank header cell can
   still carry quoted multiline notes. Complete rows from an unfinished search
@@ -334,7 +336,10 @@ subscription.**
      filter. A link written in the overview or another city that jumps into
      the block being replaced or added also requires whole-trip review. Links that
      still reach the same place in the retained plan can stay, and the
-     automatic contents list keeps working.
+     automatic contents list keeps working. A jump written in the plan or
+     journal scrolls to that heading in the view you are reading and never
+     leaves the Plan tab; the contents list scrolls to the plan's own
+     heading even when it shares a name with one of the app's.
      Applying a paste leaves an Edit plan
      draft in place, to reopen against the plan it was written on.
      Reading is unchanged: a city's plan is every `# heading` that contains
@@ -342,11 +347,14 @@ subscription.**
      **Verona2027** or **VERONAWEEKEND** stay in the Plan filter, city prompt,
      plan check and Stop extraction, and a returning city's blocks are read
      together. A lower heading that names a city stays part of its `#` block.
-     Stop extraction reads places one level under their day headings, inside
-     **Route** or in a day section alongside it. It keeps their written order
+     Stop extraction reads each heading directly inside **Route** or a day
+     heading as a place, at whatever level, whether the day sits inside
+     Route or alongside it. Such a place keeps everything nested under it,
+     such as a **Visit details** heading with its anchor, booking, location
+     and tasks. It keeps their written order
      and leaves headings in sections such as **Cultural insight moments**
-     out of the route. When a block has no Route places, the flat fallback
-     prefers `###` over `##`.
+     out of the route. When a block has neither, the flat fallback
+     prefers `###` over `##` and reads each place's own text, as before.
      A recovered Stop can keep its visit and Moment link even when its
      original city heading was recorded before the trip had legs.
      **Edit plan** saves formatting verbatim when the extracted places are
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index dcae232fae9e1c8155aaace289b31e761ca7039c..3e5102f71592f0f4d125a98fa100cca99baa8b05 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -179,11 +179,11 @@ not establish native iPhone or live NAS behaviour.
 | Guarantee | Named evidence |
 | --- | --- |
 | Plan and Research use explicit scope. Apply preserves other cities and refuses a stale review. Legacy headings and every repeated visit remain readable. | `an explicitly scoped revision preserves every other city's plan and Stops`, `both paste routes honour explicit scope and keep the plan structure`, `the city paste keeps its target and saved base through concurrent edits` |
-| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read flat and day-grouped places in written order. A standalone day works before or after Route; a day inside a section such as Cultural insight moments stays outside it. | `one reading of city headings for every consumer`, `reads a returning city's day-nested places in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
-| A one-city write keeps the draft and offers whole-trip review when a jump link in the overview or another city would point into the replaced block, before or after the change. Links that keep their targets in the retained plan and generated contents links still work. Review compares all-cities and filtered views and refuses ambiguous headings. The empty Stops list checks the saved plan before adding places or filling guides. | `a one-city write changes only its own block, or refuses`, `one-city Apply preserves other rendered plans and refuses ambiguous headings`, `both paste routes honour explicit scope and keep the plan structure`, `Extract Stops refuses stale text before adding places or filling guides` |
+| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read flat and day-grouped places in written order. A heading directly inside Route or a day is a place at any level and keeps everything nested under it (a Visit details heading with anchor, booking, location and tasks), so a changed detail is a route change. A standalone day works before or after Route; a day inside a section such as Cultural insight moments stays outside it. With neither, plain headings read their own text as before. | `one reading of city headings for every consumer`, `reads a returning city's day-nested places in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
+| A one-city write keeps the draft and offers whole-trip review when a jump link in the overview or another city would point into the replaced block, before or after the change. Links that keep their targets in the retained plan and generated contents links still work: clicking either in All cities or a city's view scrolls to the plan's own heading and stays on the Plan tab, even beside an app heading with the same id. Review compares all-cities and filtered views and refuses ambiguous headings. The empty Stops list checks the saved plan before adding places or filling guides. | `a one-city write changes only its own block, or refuses`, `one-city Apply preserves other rendered plans and refuses ambiguous headings`, `both paste routes honour explicit scope and keep the plan structure`, `Extract Stops refuses stale text before adding places or filling guides` |
 | Reopening Edit plan after a saved-plan change, a city paste included, restores the draft against its original base and blocks review. Loading the newer saved text requires an explicit choice. | `the city paste keeps its target and saved base through concurrent edits` |
 | Re-pasting a missing city restores its Stops and links, including a visit recorded under a qualified heading before legs existed. | `re-pasting a lost city brings its kept-off-route places back with their visits` |
-| Both Finder entry points choose the table format from its opening header. A complete tab-separated table hidden inside a quoted CSV note cannot become the preview. The saved CSV and numbered Tab view preserve valid quotes and multiline cells. Truncated numbered headers and rows give the physical line and the saved CSV fallback. Plain TAB copies still preserve quoted multiline notes, and TAB-led copies of cells are refused. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
+| Both Finder entry points choose the table format from its opening header. A complete tab-separated table hidden inside a quoted CSV note cannot become the preview. The saved CSV and numbered Tab view preserve valid quotes and multiline cells. Truncated numbered headers and rows give the physical line and the saved CSV fallback. Plain TAB copies still preserve quoted multiline notes, and TAB-led copies of cells are refused. Every refusal the header decides (Comma view, price map, older format, missing or repeated columns) comes before a row is read, so a note opening with a literal quote cannot replace it. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
 | Earlier imports with identical row numbers open separately. A research prompt claims a previous visit only for a destination with no country, from a completed trip to its city chosen from it or from none; a destination with a country claims none, since nothing records its country when the trip was chosen. Each option stays with its original destination. New imports file under the same city and country (a blank country is its own), whatever the row order, and refresh that clean destination on repetition. | `earlier Finder destinations stay usable and repeat imports refresh the clean destination`, `Finder chosen badges, removal warnings and research links use the destination and option pair` |
 | A known-country import files quotes separately from an existing countryless destination. When an older device gives that destination a country and sync brings it here, no entry claims its completed trip, that destination included. A planned trip is never a claimed visit. | `Finder imports cannot supply country evidence for an earlier completed trip`, `a planned destination never becomes an asserted previous visit in the research prompt` |
 | Preparation writes keep bookings separate and protect drafts, including a reword orphaned by sync. Rules are checked against the current legs on every tick, skip and restore. | `a personal line in Before you go can be edited and never settles a booking`, `a personal line is changed only while its words are on the list` |
diff --git a/src/components/tabs/PlanTab.svelte b/src/components/tabs/PlanTab.svelte
index 77fab46df3bae5560ab5ff0f00a01f24b2488dfd..4986e9acf0c06e01eb0501ebcde5d7b3008c7d3f 100644
--- a/src/components/tabs/PlanTab.svelte
+++ b/src/components/tabs/PlanTab.svelte
@@ -12,7 +12,7 @@
   import NextDeparture from '../NextDeparture.svelte';
   import BeforeYouGo from '../BeforeYouGo.svelte';
   import PlanRevision from '../PlanRevision.svelte';
-  import { samePlanPlaces } from '../../lib/plan-revision';
+  import { fragmentId, samePlanPlaces } from '../../lib/plan-revision';
   import TripDocuments from '../TripDocuments.svelte';
   import { tripNeeds } from '../../lib/needs';
   import { bookedRide, tripUnderway, watchClock } from '../../lib/prep';
@@ -188,16 +188,37 @@
     remember(docsKey, o);
   }
 
-  function scrollTo(slug: string) {
-    document.getElementById(slug)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
+  // The plan's or journal's own heading, never an app element that shares its id.
+  let planView = $state<HTMLElement>();
+  function scrollTo(id: string) {
+    [...(planView?.querySelectorAll('article.prose [id]') ?? [])]
+      .find((el) => el.id === id)
+      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
   }
+  // A jump written in the plan stays in it: the address's # belongs to the app's router.
+  $effect(() => {
+    const view = planView;
+    if (!view) return;
+    const jump = (e: MouseEvent) => {
+      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
+        return;
+      const link = (e.target as Element).closest('article.prose a[href]');
+      const id = link ? fragmentId(link.getAttribute('href')!, document.URL.split('#')[0]) : undefined;
+      if (id === undefined || id.startsWith('/')) return;
+      e.preventDefault();
+      if (id) scrollTo(id);
+    };
+    view.addEventListener('click', jump);
+    return () => view.removeEventListener('click', jump);
+  });
 </script>
 
 {#snippet documents()}
-  <section class="card" aria-labelledby="docs-title">
+  <!-- An id with a capital, which no plan heading's generated id can be. -->
+  <section class="card" aria-labelledby="docsTitle">
     <details class="docs-fold" open={docsOpen} ontoggle={docsToggled}>
       <summary class="card-head prep-summary">
-        <h2 class="section-title" id="docs-title">Tickets and documents</h2>
+        <h2 class="section-title" id="docsTitle">Tickets and documents</h2>
         <span class="prep-count" aria-hidden="true">{docsOpen ? 'Hide' : 'Show'}</span>
       </summary>
       <p class="hint">
@@ -209,7 +230,7 @@
   </section>
 {/snippet}
 
-<div class="plan">
+<div class="plan" bind:this={planView}>
   {#if isDraft}
     <section class="card" aria-label="What you know so far">
       <span class="section-title">So far</span>
diff --git a/src/lib/options.ts b/src/lib/options.ts
index d5cc77f786bd61ff7ab5bff5037bef9563d31150..4b4734efb2f92dfe14d7a7314d31032a8e739852 100644
--- a/src/lib/options.ts
+++ b/src/lib/options.ts
@@ -385,9 +385,9 @@ function finderTable(text: string): { head: string[]; body: string[][] } {
   const file = fromTabView(lines, headerLine);
   // The header chooses the format once. Quoted notes can contain a whole table.
   const delimiter = file == null && lines[headerLine]?.includes('\t') ? '\t' : ',';
-  const { rows, tabs } = tableRows(file ?? pasted, delimiter, file != null);
-  if (tabs) throw new OptionParseError(TAB_IN_CELL);
-  const [written, ...records] = rows;
+  // Every refusal the header decides comes before a row is read: a cell's
+  // literal quote must never stand in for it.
+  const [written] = tableRows((file ?? pasted).split('\n')[headerLine] ?? '', delimiter).rows;
   const line = file == null ? '' : `Line ${headerLine + 1}: `;
   if (!written || !isHeader(written))
     throw new OptionParseError(
@@ -416,6 +416,21 @@ function finderTable(text: string): { head: string[]; body: string[][] } {
         `${line}That copy has no ${missing.map((c) => `“${c}”`).join(', ')} column${missing.length > 1 ? 's' : ''}, so its rows may be cut short. Pick the .csv file the search saved, or copy the whole table.`,
       );
   }
+  if (!head.includes('Out'))
+    throw new OptionParseError(
+      isFinderPriceMap(head)
+        ? 'That is the search’s price map — the fares it found while looking, not the trips it worked out. Pick the file of the same name without "_price_map", which has the flights and times in it.'
+        : 'That table has no flights in it, so there is nothing to compare. Pick the search’s own results .csv (its header runs "…Out,Out flights,Out £pp,Back…").',
+    );
+  if (!head.includes('Back'))
+    throw new OptionParseError(
+      isOlderFinder(head)
+        ? 'That is an older search format, from before the results table settled. Run the search again to get a table this can read.'
+        : 'That table has no “Back” column, so there is no way home in it. Pick the search’s own results .csv.',
+    );
+  const { rows, tabs } = tableRows(file ?? pasted, delimiter, file != null);
+  if (tabs) throw new OptionParseError(TAB_IN_CELL);
+  const records = rows.slice(1);
   // A notebook's caption under the table ("3 rows × 24 columns") is not a
   // row of it. Anything else is, and has to line up (see parseFinderCsv).
   let body = file == null
@@ -513,19 +528,7 @@ export interface ParsedSearch {
  */
 export function parseFinderCsv(text: string): ParsedSearch {
   const { head, body } = finderTable(text);
-  if (!head.includes('Out'))
-    throw new OptionParseError(
-      isFinderPriceMap(head)
-        ? 'That is the search’s price map — the fares it found while looking, not the trips it worked out. Pick the file of the same name without "_price_map", which has the flights and times in it.'
-        : 'That table has no flights in it, so there is nothing to compare. Pick the search’s own results .csv (its header runs "…Out,Out flights,Out £pp,Back…").',
-    );
-  if (!head.includes('Back'))
-    throw new OptionParseError(
-      isOlderFinder(head)
-        ? 'That is an older search format, from before the results table settled. Run the search again to get a table this can read.'
-        : 'That table has no “Back” column, so there is no way home in it. Pick the search’s own results .csv.',
-    );
-  const at = (r: string[], name: string) => {
+  const at =(r: string[], name: string) => {
     const i = head.indexOf(name);
     return i < 0 ? undefined : blankCell(r[i]);
   };
diff --git a/src/lib/plan-revision.ts b/src/lib/plan-revision.ts
index 910d846e3fa88a2dbd8db9e94e2a54f961ae850f..3720d4f10a40e3163b24fad5eed0f0906ac19b84 100644
--- a/src/lib/plan-revision.ts
+++ b/src/lib/plan-revision.ts
@@ -85,14 +85,15 @@ function fragmentTargets(blocks: HTMLTemplateElement[], revised?: HTMLTemplateEl
   return targets;
 }
 
-function fragmentId(href: string, page: string): string | undefined {
+/** The element an in-page link on `page` jumps to: '' for a bare #, undefined for any other link. */
+export function fragmentId(href: string, page: string): string | undefined {
   let url: URL;
   try {
     url = new URL(href, document.baseURI);
   } catch {
     return;
   }
-  if (!url.hash || url.href.split('#')[0] !== page) return;
+  if (!url.href.includes('#') || url.href.split('#')[0] !== page) return;
   const id = url.hash.slice(1);
   try {
     return decodeURIComponent(id);
diff --git a/src/lib/stops.ts b/src/lib/stops.ts
index e49d8fe9f8a5d21f7543598d4e32249b0a8da3c8..2f9b22adb50f8a8a858c8e2fca667b451c942860 100644
--- a/src/lib/stops.ts
+++ b/src/lib/stops.ts
@@ -442,70 +442,58 @@ function resolveCity(headingText: string, knownCities: string[]): string | undef
   return cityOfHeading(headingText, knownCities) ?? (headingText.trim() || undefined);
 }
 
-function dayPlaceRoots(sections: Section[]): Map<Section, Section> {
-  const parents: Section[] = [];
-  const places = new Map<Section, Section>();
-  for (const section of sections) {
-    while (parents.length && parents.at(-1)!.depth >= section.depth) parents.pop();
-    const parent = parents.at(-1);
-    if (
-      parent && DAY_HEAD.test(parent.text) && section.depth === parent.depth + 1 &&
-      !DAY_HEAD.test(section.text)
-    )
-      places.set(section, parents[0]);
-    parents.push(section);
-  }
-  return places;
-}
+const ROUTE_HEAD = /^(?:(?:the|walking)\s+)?(?:route|stops|day-by-day|walk)\b/i;
 
 /**
- * Pull stops out of one city block (or the whole doc). Scans EVERY route-ish
- * section — so two full plans pasted together both contribute — and falls back
- * to deeper non-section headings. Each candidate is tagged with `city`.
+ * Pull stops out of one city block (or the whole doc). A place is a heading
+ * directly inside a Route or a day, at whatever level, and carries everything
+ * nested under it up to the next place — so the same place reads the same
+ * wherever it sits. Every route-ish section counts, so two full plans pasted
+ * together both contribute, and a standalone day can sit beside a Route. With
+ * neither, deeper non-section headings are places, each with its own text.
+ * Each candidate is tagged with `city`.
  */
 function extractFromBlock(sections: Section[], city: string | undefined): StopCandidate[] {
-  const routePlaces = new Map<Section, string>();
-  const grouped = dayPlaceRoots(sections);
-
-  const routeIdxs: number[] = [];
-  sections.forEach((s, i) => {
-    if (s.depth <= 2 && /^(?:(?:the|walking)\s+)?(?:route|stops|day-by-day|walk)\b/i.test(s.text))
-      routeIdxs.push(i);
-  });
-
-  for (const routeIdx of routeIdxs) {
-    const routeDepth = sections[routeIdx].depth;
-    const inner: Section[] = [];
-    for (let i = routeIdx + 1; i < sections.length; i += 1) {
-      if (sections[i].depth <= routeDepth) break;
-      inner.push(sections[i]);
-    }
-    for (let index = 0; index < inner.length; index += 1) {
-      const s = inner[index];
-      if (DAY_HEAD.test(s.text) || (s.depth !== routeDepth + 1 && !grouped.has(s))) continue;
-      let body = s.body;
-      while (inner[index + 1]?.depth > s.depth) {
-        const nested = inner[++index];
-        body += `\n\n${'#'.repeat(nested.depth)} ${nested.text}\n${nested.body}`;
-      }
-      routePlaces.set(s, body);
-    }
+  // Each heading's nearest enclosing heading.
+  const parent = new Map<Section, Section>();
+  const open: Section[] = [];
+  for (const s of sections) {
+    while (open.length && open.at(-1)!.depth >= s.depth) open.pop();
+    if (open.length) parent.set(s, open.at(-1)!);
+    open.push(s);
   }
-
-  let places: Section[];
-  if (routePlaces.size) {
-    // A standalone day can sit beside a Route. Days inside other sections stay there.
-    places = sections.filter((s) => {
-      if (routePlaces.has(s)) return true;
-      const root = grouped.get(s);
-      return root?.depth === 2 && DAY_HEAD.test(root.text) && !NON_STOP.test(s.text);
-    });
+  const ancestors = (s: Section) => {
+    const up: Section[] = [];
+    for (let p = parent.get(s); p; p = parent.get(p)) up.push(p);
+    return up;
+  };
+  const isRoute = (s?: Section) => !!s && s.depth <= 2 && ROUTE_HEAD.test(s.text);
+  const isDay = (s?: Section) => !!s && DAY_HEAD.test(s.text);
+  const grouped = (s: Section) => !isDay(s) && (isRoute(parent.get(s)) || isDay(parent.get(s)));
+
+  let isPlace: (s: Section) => boolean;
+  if (sections.some((s) => isRoute(s))) {
+    isPlace = (s) => {
+      const up = ancestors(s);
+      if (up.some((a) => isRoute(a))) return grouped(s);
+      // A standalone day can sit beside a Route. Days inside other sections stay there.
+      const top = up.at(-1);
+      return grouped(s) && top?.depth === 2 && isDay(top) && !NON_STOP.test(s.text);
+    };
   } else {
-    const flat = sections.filter((s) => !NON_STOP.test(s.text) && !DAY_HEAD.test(s.text));
-    const depth = flat.some((s) => s.depth === 3 && !grouped.has(s)) ? 3 : 2;
-    places = flat.filter((s) => s.depth === depth || grouped.has(s));
+    const flat = sections.filter((s) => !NON_STOP.test(s.text) && !isDay(s));
+    const depth = flat.some((s) => s.depth === 3 && !grouped(s)) ? 3 : 2;
+    isPlace = (s) => flat.includes(s) && (s.depth === depth || grouped(s));
   }
-  return places.map((s) => ({ ...toCandidate(s.text, routePlaces.get(s) ?? s.body), city }));
+  const places = new Set(sections.filter(isPlace));
+  return sections.flatMap((s, i) => {
+    if (!places.has(s)) return [];
+    let body = s.body;
+    if (grouped(s))
+      for (let j = i + 1; sections[j]?.depth > s.depth && !places.has(sections[j]); j += 1)
+        body += `\n\n${'#'.repeat(sections[j].depth)} ${sections[j].text}\n${sections[j].body}`;
+    return [{ ...toCandidate(s.text, body), city }];
+  });
 }
 
 /**
diff --git a/tests/e2e/opportunities.spec.ts b/tests/e2e/opportunities.spec.ts
index 8ddad4e889d8741c1c8d1326a87a769c6817adc3..1f89996114388fc81322b76a4a3e1ede7e2cd577 100644
--- a/tests/e2e/opportunities.spec.ts
+++ b/tests/e2e/opportunities.spec.ts
@@ -336,19 +336,27 @@ test('a Finder preview preserves literal quotes and refuses an unmarked clipboar
   const table = sheet.getByLabel('Finder table');
   const read = sheet.getByRole('button', { name: 'Read the table' });
   const quotedHeader = commaView.replace('\tCity\t', '\t"City"\t').replace('\tOut date\t', '\t"Out date"\t');
-  for (const unsupported of [commaView, quotedHeader]) {
+  // Review 11: a note opening with a literal quote is never read before the header refuses the copy.
+  const literalQuote = commaView.replace(/"Check"$/, '"Gate');
+  for (const unsupported of [commaView, quotedHeader, literalQuote]) {
     await table.fill(unsupported);
     await read.click();
     await expect(sheet.getByRole('alert')).toContainText(/Comma view.*Tab view/);
     await expect(sheet.locator('.finder-row')).toHaveCount(0);
   }
-  await sheet.locator('input[type=file]').setInputFiles({
-    name: 'finder-copy.csv', mimeType: 'text/csv', buffer: Buffer.from(quotedHeader),
-  });
-  await expect(sheet.getByRole('alert')).toContainText(/Comma view.*Tab view/);
-  await expect(sheet.locator('.finder-row')).toHaveCount(0);
   const embedded = `${header}\n${row}"Outer note\n${header.replaceAll(',', '\t')}\n` +
     row.replaceAll(',', '\t').replace('Testhaven', 'Wronghaven') + 'Inner note"';
+  for (const unsupported of [quotedHeader, literalQuote]) {
+    // A different refusal first, so the file's own message is the one seen.
+    await table.fill(embedded);
+    await read.click();
+    await expect(sheet.getByRole('alert')).toContainText(/tab inside a cell/);
+    await sheet.locator('input[type=file]').setInputFiles({
+      name: 'finder-copy.csv', mimeType: 'text/csv', buffer: Buffer.from(unsupported),
+    });
+    await expect(sheet.getByRole('alert')).toContainText(/Comma view.*Tab view/);
+    await expect(sheet.locator('.finder-row')).toHaveCount(0);
+  }
   await table.fill(embedded);
   await read.click();
   await expect(sheet.getByRole('alert')).toContainText(/tab inside a cell/);
diff --git a/tests/e2e/plan-capture-revision.spec.ts b/tests/e2e/plan-capture-revision.spec.ts
index 7b07e07c90f613ef0ca04d17d467ae802dcd2943..58c68b6a27835b140f82017b89b907799895679c 100644
--- a/tests/e2e/plan-capture-revision.spec.ts
+++ b/tests/e2e/plan-capture-revision.spec.ts
@@ -1081,6 +1081,40 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   expect(prompted.planText).toBe(after.planText);
   expect(prompted.stops).toEqual(after.stops);
 
+  // Review 11: after a Verona-only Apply, a jump written in Tirana and the
+  // generated contents stay on the itinerary and reach the plan's own heading,
+  // never an app heading with the same id, in All cities and Tirana's view.
+  const jumps = await seedVeronaTirana(page);
+  const jumpPlan = `${jumps.planText}\n\n[Back to Pyramid](#pyramid)\n\n## Docs title\nPassport copies`;
+  await page.evaluate(async ({ trip, planText }) => {
+    const { updateTrip } = await import(/* @vite-ignore */ '/src/lib/trips.ts');
+    await updateTrip(trip, { planText });
+  }, { trip: jumps.trip, planText: jumpPlan });
+  const size = page.viewportSize()!;
+  await page.setViewportSize({ width: size.width, height: 480 });
+  await page.goto(`/#/trip/${jumps.trip}/plan`);
+  await page.getByRole('button', { name: 'Paste revised plan' }).click();
+  await sheet.getByLabel('Plan text', { exact: true }).fill(paste);
+  await selection.selectOption({ label: "Verona's plan" });
+  await review.click();
+  await sheet.getByRole('button', { name: 'Apply plan' }).click();
+  await expect(sheet).toHaveCount(0);
+  expect((await tripState(page, jumps.trip)).planText).toContain('[Back to Pyramid](#pyramid)');
+  const planUrl = page.url();
+  const prose = page.locator('article.prose');
+  for (const view of ['All cities', 'Tirana']) {
+    await page.locator('.city-filter').getByRole('button', { name: view, exact: true }).click();
+    await prose.getByRole('link', { name: 'Back to Pyramid' }).click();
+    await expect(prose.locator('#pyramid')).toBeInViewport();
+    await page.getByRole('navigation', { name: 'Contents' }).getByRole('button', { name: 'Docs title' }).click();
+    await expect(prose.locator('#docs-title')).toBeInViewport();
+    await expect(page.getByRole('heading', { name: 'Tickets and documents' })).not.toBeInViewport();
+    expect(page.url()).toBe(planUrl);
+    await expect(page.getByText("That screen doesn't exist")).toHaveCount(0);
+  }
+  await page.setViewportSize(size);
+  await page.goto(`/#/trip/${viaPrompt.trip}/prompt`);
+
   const linkedPlan = prompted.planText.replace('# Tirana\n', '# Tirana\n[Jump to Arena](#arena)\n\n');
   await page.evaluate(async ({ trip, planText }) => {
     const { updateTrip } = await import('/src/lib/trips.ts');
@@ -1418,10 +1452,13 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
   await page.goto('/');
   const viennaA = '# A morning in Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
   const flatRoute = '## Route\n### Prater\nWheel';
-  const separateDay = '## Day 2\n### Hofburg\nPalace\nAnchor: Courtyard';
+  // Review 11: the day's place one level down or a level skipped, its details nested under it.
+  const level = dayFirst ? 4 : 3;
+  const separateDay = `## Day 2\n${'#'.repeat(level)} Hofburg\nPalace\n${'#'.repeat(level + 1)} Visit details\n` +
+    'Anchor: Courtyard\nBook ahead: Treasury tickets\nLocation: 48.2065, 16.3655\n- [ ] Sisi rooms';
   const viennaB = '# ViennaWeekend, day two\n' +
     (dayFirst ? [separateDay, flatRoute] : [flatRoute, separateDay]).join('\n');
-  const { trip, legs } = await page.evaluate(async (planText) => {
+  const { trip, legs, added, hofburg } = await page.evaluate(async (planText) => {
     const load = (p: string) => import(/* @vite-ignore */ p);
     const { db } = await load('/src/lib/db.ts');
     const { createTrip, addCity } = await load('/src/lib/trips.ts');
@@ -1437,8 +1474,19 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
         await db.stops.update(s.id, {
           cityId: cities[['Prater', 'Hofburg'].includes(s.name) ? 2 : 0].id,
         });
-    return { trip, legs: cities.map((c: any) => c.id) };
+    // Extract stored the nested details; emptied, the same Extract fills them back.
+    const read = async () => (await db.stops.where('tripId').equals(trip).toArray()).find((s: any) => s.name === 'Hofburg');
+    const extracted = await read();
+    await db.stops.update(extracted.id, { guide: undefined, bookAhead: undefined, lat: undefined, lng: undefined });
+    const added = await st.importStopsFromPlan(trip, planText, [], cities);
+    const hofburg = [extracted, await read()].map((s: any) =>
+      [s.notes, s.guide, s.bookAhead, s.lat, s.lng, s.checklist.map((i: any) => i.text)]);
+    return { trip, legs: cities.map((c: any) => c.id), added, hofburg };
   }, `${viennaA}\n# Salzburg\n## Route\n### Fortress\nAbove the river\n${viennaB}\n# Tours\n## Route\n### Cathedral\n`);
+  const details = [`Palace\n\n${'#'.repeat(level + 1)} Visit details`, { anchor: 'Courtyard' },
+    'Treasury tickets', 48.2065, 16.3655, ['Sisi rooms']];
+  expect(added).toBe(0);
+  expect(hofburg).toEqual([details, details]);
   const sheet = page.locator('dialog[open]');
   const chips = page.locator('.city-filter .chip');
   const prose = page.locator('article.prose');
@@ -1486,7 +1534,11 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
   expect(await prompt()).toContain('### Prater');
   await page.getByRole('button', { name: 'Edit plan' }).click();
   const editor = page.getByLabel('Itinerary (Markdown)');
-  await editor.fill((await tripState(page, trip)).planText.replace('### Hofburg', '### Augarten'));
+  const salzburgDone = (await tripState(page, trip)).planText;
+  // A changed detail nested under a day's place is a route change, never formatting.
+  await editor.fill(salzburgDone.replace('Treasury tickets', 'Crown tickets'));
+  await expect(page.getByRole('button', { name: 'Review Stops for whole trip' })).toBeVisible();
+  await editor.fill(salzburgDone.replace('Hofburg', 'Augarten'));
   await expect(page.getByRole('button', { name: 'Review Stops for whole trip' })).toBeVisible();
   await page.getByRole('button', { name: 'Review Stops for whole trip' }).click();
   await expect(sheet.getByRole('button', { name: /match an existing place for .*Augarten/i })).toBeVisible();
@@ -1495,7 +1547,7 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
   const before = await tripState(page, trip);
   await page.goto(`/#/trip/${trip}/prompt`);
   await page.getByRole('button', { name: 'Paste Vienna plan' }).click();
-  const answer = before.planText.replace('Wheel', 'Wheel at night');
+  const answer = before.planText.replace('Wheel', 'Wheel at night').replace('Treasury tickets', 'Crown tickets');
   await sheet.getByLabel('Plan text').fill(answer);
   await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
   await expect(sheet.getByRole('alert')).toContainText('This city has several visits');
@@ -1504,7 +1556,21 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
   await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
   await sheet.getByRole('button', { name: 'Apply plan' }).click();
   await expect(sheet).toHaveCount(0);
-  expect((await tripState(page, trip)).planText).toBe(answer);
+  const applied = await tripState(page, trip);
+  expect(applied.planText).toBe(answer);
+  expect(applied.raw.find((s: any) => s.name === 'Hofburg')).toMatchObject({
+    bookAhead: 'Crown tickets', guide: { anchor: 'Courtyard' }, lat: 48.2065,
+  });
+  // The same whole plan applied again changes no Stop's content (whole-trip Apply rewrites every row, as before).
+  await page.goto(`/#/trip/${trip}/plan`);
+  await page.getByRole('button', { name: 'Paste revised plan' }).click();
+  await sheet.getByLabel('Plan text', { exact: true }).fill(answer);
+  await sheet.getByLabel('Which plan does this answer replace?').selectOption({ label: "The whole trip's plan" });
+  await sheet.getByRole('button', { name: 'Review Stops', exact: true }).click();
+  await sheet.getByRole('button', { name: 'Apply plan' }).click();
+  await expect(sheet).toHaveCount(0);
+  const content = (rows: any[]) => rows.map(({ updatedAt: _, ...row }) => row);
+  expect(content((await tripState(page, trip)).raw)).toEqual(content(applied.raw));
   await planTab(['Belvedere', 'Wheel at night'], ['Mirabell']);
   expect(await prompt()).toContain('Wheel at night');
   const route = await page.evaluate(async (trip) => {
diff --git a/tests/unit/headings.test.ts b/tests/unit/headings.test.ts
index 351899c3fa254e7851d20d67734f0f037a60477f..b297619d2340e3ff517fd5ee55a2cf7e63285ad2 100644
--- a/tests/unit/headings.test.ts
+++ b/tests/unit/headings.test.ts
@@ -10,8 +10,8 @@ import {
   plansByCity,
 } from '../../src/lib/headings';
 import { extractStopsFromPlan, guideBackfill, newStopCandidates } from '../../src/lib/stops';
-import { scopePool } from '../../src/lib/plan-revision';
-import type { Stop } from '../../src/lib/db';
+import { revisedStop, samePlanPlaces, scopePool } from '../../src/lib/plan-revision';
+import type { City, Stop } from '../../src/lib/db';
 
 const replaceCityBlock = (...args: Parameters<typeof composeCityBlock>) => composeCityBlock(...args).text;
 
@@ -234,6 +234,70 @@ it("reads a returning city's day-nested places in every consumer", () => {
         .toEqual([{ id: 'prater', patch: { guide: { anchor: 'Wheel' } } }]);
     }
   }
+
+  // Review 11: a place directly inside a day, at whatever level, reads whole,
+  // nested details included, exactly as it does under a Route.
+  const visit = (depth: number) => `${'#'.repeat(depth)} Visit details\nAnchor: Big wheel\n` +
+    'Book ahead: Wheel tickets\nLocation: 48.2166, 16.3958\n- [ ] Ride at dusk';
+  const place = (depth: number) => `${'#'.repeat(depth)} Prater\n${visit(depth + 1)}`;
+  const whole = {
+    name: 'Prater', checklist: [{ text: 'Ride at dusk', done: false }], lat: 48.2166, lng: 16.3958,
+    guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets', city: 'Vienna',
+  };
+  const praterOf = (text: string) => extractStopsFromPlan(text, names).find((c) => c.name === 'Prater');
+  const cities = names.map((name) => ({ name }) as City);
+  const known = { id: 'prater', name: 'Prater', cityId: null } as Stop;
+  for (const layout of [
+    `${route}\n${place(3)}`, // the control: under Route
+    `${route}\n## Day 2\n${place(3)}`,
+    `## Day 2\n${place(3)}\n${route}`,
+    `${route}\n## Day 2\n${place(4)}`,
+    `## Day 2\n${place(4)}\n${route}`,
+    `## Day 1\n### Coffee House\n## Day 2\n${place(3)}`,
+    `## Day 1\n### Coffee House\n## Day 2\n${place(4)}`,
+    `${route}\n### Day 2\n${place(4)}`,
+    `${route}\n### Day 2\n${place(5)}`,
+    `## Route\n${place(4)}\n### Coffee House`, // directly inside Route, a level skipped
+  ]) {
+    const returned = prefix + layout;
+    expect(praterOf(returned)).toMatchObject(whole);
+    expect(praterOf(returned)?.notes).toMatch(/^#+ Visit details$/);
+    expect(read(returned).slice(2).map(([name]) => name).sort()).toEqual(['Coffee House', 'Prater']);
+    for (const [from, to] of [['Wheel tickets', 'Tower tickets'], [' Prater', ' Prater Park'], ['dusk', 'dawn'], ['16.3958', '16.3959']])
+      expect(samePlanPlaces(returned, returned.replace(from, to), cities)).toBe(false);
+    expect(newStopCandidates(returned, [known], names).map((c) => c.name)).toEqual(['Belvedere', 'Fortress', 'Coffee House']);
+    expect(guideBackfill(returned, [known], names)).toEqual([{
+      id: 'prater', patch: { lat: 48.2166, lng: 16.3958, guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets' },
+    }]);
+  }
+  // With neither a Route nor a day, plain headings read as before: each its own text.
+  expect(praterOf(`${prefix}### Coffee House\n${place(3)}`)).toEqual({
+    name: 'Prater', notes: '', checklist: [], city: 'Vienna',
+  });
+
+  // A trip extracted before this reading: the previous fallback read a day's
+  // place without its nested details, and missed a place a level down. The
+  // first revision fills only what the traveller left as the plan wrote it.
+  const upgraded = `${prefix}## Day 1\n### Prater\nWheel\n${visit(4)}\n### Hofburg\nPalace\n${visit(4)}` +
+    '\n## Day 2\n#### Augarten\nPorcelain';
+  const [, , nextPrater, nextHofburg] = extractStopsFromPlan(upgraded, names);
+  const before = (name: string, notes: string) =>
+    ({ id: name, name, notes, cityId: null, checklist: [], planSource: { name, notes, checklist: [], city: 'Vienna' } }) as unknown as Stop;
+  const left = { ...before('Prater', 'Wheel'), visited: true, checklist: [{ id: 'own', text: 'Photo', done: true }] };
+  const edited = {
+    ...before('Hofburg', 'Palace'), notes: 'My notes', bookAhead: 'Booked already', guide: { anchor: 'Mine' }, lat: 1, lng: 2,
+  };
+  expect(revisedStop(left, nextPrater)).toMatchObject({
+    notes: 'Wheel\n\n#### Visit details', guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets',
+    lat: 48.2166, lng: 16.3958, visited: true,
+    checklist: [{ id: 'own', text: 'Photo', done: true }, { text: 'Ride at dusk', done: false, fromPlan: true }],
+  });
+  expect(revisedStop(edited, nextHofburg)).toMatchObject({
+    notes: 'My notes', bookAhead: 'Booked already', guide: { anchor: 'Mine' }, lat: 1, lng: 2,
+    checklist: [{ text: 'Ride at dusk', done: false, fromPlan: true }],
+  });
+  expect(newStopCandidates(upgraded, [left, edited], names).map((c) => c.name))
+    .toEqual(['Belvedere', 'Fortress', 'Augarten']);
 });
 
 describe('a one-city write changes only its own block, or refuses', () => {
diff --git a/tests/unit/options.test.ts b/tests/unit/options.test.ts
index a17579655b088bb540caffaa620bf034a9254ffd..87340e698fb449efafe5fb104fdf135a57b7eb73 100644
--- a/tests/unit/options.test.ts
+++ b/tests/unit/options.test.ts
@@ -1084,6 +1084,35 @@ it('reads a finder copy with a row number and tab before each comma line', () =>
   refuse(`${header}\n${second.replace('"lands MXP', '"\tlands MXP')}`);
   refuse(`${header}\n31\t${first}`);
   refuse(`\t${header}\n1\t${first}\n${second}\n`, /Line 3 of that copy has no row number/);
+
+  // Review 11: the header decides the Comma view before any cell is read. A
+  // note that opens with a literal quote is still "Gate in every supported copy.
+  const gate = '"Gate';
+  const gateLine = `${first}${csvLine([gate])}`;
+  const gateFile = `${header}\n${gateLine}\n`;
+  expect(fields(gateFile)).toEqual([{ ...saved[0], notes: gate }]);
+  expect(fields(`\t${header}\n1\t${gateLine}\n`)).toEqual(fields(gateFile));
+  const tsvCell = (c: string) => (/["\t\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
+  const plainTab = [cells(header), cells(gateLine)].map((r) => r.map(tsvCell).join('\t')).join('\n');
+  expect(fields(plainTab)).toEqual(fields(gateFile));
+  const gateRow = ['1', ...cells(gateLine)].join('\t');
+  for (const index of ['', '""'])
+    for (const head of [cells(header), cells(header).map((c) => `"${c}"`)])
+      expect(() => fields(`${index}\t${head.join('\t')}\n${gateRow}`)).toThrow(commaViewRefused);
+  // Every other refusal the header decides also comes before an unreadable row.
+  const unclosed = `${first}"unclosed`;
+  const priceMap = 'City,Country,Out date,Back date,Fits,Price\n';
+  for (const [head, why] of [
+    [priceMap, /price map/],
+    ['City,Country,Out date,Back date,Out,In\n', /older search format/],
+    ['City,Country,Out date,Back date,Trip\n', /no flights in it/],
+    ['City,Country,Out date,Back date,Out,Trip\n', /no “Back” column/],
+    ['Town,Country\n', /does not look like a Cheap-Trip Finder table/],
+    [header.replace(',Notes', ',…') + '\n', /left columns out/],
+    [`${header},notes\n`, /two columns called “Notes”/],
+    [`\t${clipCsv(header)}\n`, /Line 1.*no “Back flights”/],
+  ] as const)
+    refuse(head.startsWith('\t') ? `${head}1\t${unclosed}` : `${head}${unclosed}`, why);
 });
 
 // ---- A fare is a quote; an estimate is arithmetic on top of one ----
```

**Paths the rework touched:**

- `.prismatica/flows/proposals/consider-destinations-and-choose-trip.md`
- `.prismatica/flows/proposals/follow-stops-and-record-visits.md`
- `.prismatica/flows/proposals/research-and-revise-trip-plan.md`
- `README.md`
- `docs/iphone-mac-acceptance.md`
- `src/components/tabs/PlanTab.svelte`
- `src/lib/options.ts`
- `src/lib/plan-revision.ts`
- `src/lib/stops.ts`
- `tests/e2e/opportunities.spec.ts`
- `tests/e2e/plan-capture-revision.spec.ts`
- `tests/unit/headings.test.ts`
- `tests/unit/options.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
1b1da4d Close review 11's plan-link, nested-place and Finder header families

Review 11 follows 30d7f45 and f73ffc0. Each family came back, so each
fix moves to the shared choke point and each named test now exercises
the real boundary the last one stopped short of. Every new test row
fails on the previous code.

Plan links (scoped plan text agrees with what the page does)
Invariant: a link that the one-city review counts as keeping its
target must reach that target when clicked, in every view. An in-page
lookup only resolves inside the rendered plan. The last test checked
href and getElementById and never clicked: the hash router turned
#pyramid into /pyramid (NotFound), and Contents used a document-wide
lookup that found the Tickets heading.
Fixed: one delegated listener on the Plan tab keeps same-page jumps in
the rendered plan or journal. Contents uses the same scoped lookup.
fragmentId is shared with the review check, and a bare # stays put.
The Tickets card id is moved out of the slug space, so a done trip's
aria-labelledby cannot name a plan heading.
Checked clean: before-title (renders before the plan, absent on done
trips), plan-text (only while editing, with no article), doc-for-<uuid>,
PlanRevision and PastePlanDialog (no rendered Markdown), Opportunity
research and Stop notes (no HTML), and #/ app routes (left to the
router).
Proof: "both paste routes honour explicit scope and keep the plan
structure" clicks a Tirana jump and a colliding Contents entry after a
Verona-only Apply, in All cities and in Tirana's view.

Nested places (repeated-city plans read whole in every consumer)
Invariant: a heading directly inside Route or a day heading is a place
at any level. It carries everything nested under it, up to the next
place. The last test kept the details in the place body and every day
child exactly one level down.
Fixed: in extractFromBlock, the place rule and the body rule are each
written once. Every consumer reads through extractStopsFromPlan:
Review c
… (truncated)

d273a8b Record passing Check for the review-11 rework

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

8f7e0ca Prove the Route-level claim and the first revision of pre-upgrade Stops

Two verification gaps from 1b1da4d, closed in "reads a returning
city's day-nested places in every consumer". Neither found a defect,
so the code is unchanged.

- A heading directly inside Route, a level skipped (## Route then
  #### Prater), is a place with its nested details. This now joins the
  layout matrix, as the README and acceptance guide already said.
- Stops written by the earlier reading (a day's place without its nested
  details, and a place a level down never extracted). revisedStop, which
  savePlanRevision applies to every matched Stop, fills notes, guide,
  Book ahead and pin only where they still read as the plan wrote them.
  It keeps the traveller's notes, Book ahead, anchor and pin, the visit
  and a hand-ticked item. It adds the nested task. The place that was
  missed is offered as new rather than matched.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

acadaa5 Record passing Check for the verification-gap proofs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

**Findings from the previous review:**

```json
[
  {
    "family": "Scoped plan text agrees with the reviewed scope and saved base",
    "summary": "P2. A retained authored Plan jump leaves the itinerary, and generated Contents can jump to an app heading with the same ID.",
    "counterexample": "On an active Verona–Tirana trip, keep ### Pyramid and [Jump to Pyramid](#pyramid) in Tirana. Apply a Verona-only edit that leaves that target intact. Clicking Jump changes the hash to #pyramid. The router turns it into /pyramid and App.svelte renders NotFound. Also add ### Docs title in Tirana. PlanTab.svelte:191 uses a document-wide ID lookup, so Contents scrolls to Tickets and documents above the itinerary. The named rendered-plan test checks href and ID lookup without clicking. Exercise actual activation in the all-cities and Tirana views after Apply."
  },
  {
    "family": "Repeated-city plans remain readable and complete in every consumer",
    "summary": "P2. A standalone Day beside Route can drop a Stop or its nested details and make a substantive edit look text-only.",
    "counterexample": "On Vienna–Salzburg–Vienna, put ## Route / ### Coffee House and ## Day 2 / ### Prater / #### Visit details in the return block. Under Visit details add Anchor, Book ahead, Location and a task. In either section order, Prater is extracted without those fields, guideBackfill emits no patch and samePlanPlaces treats a changed booking line as text-only. Moving the same Stop and details under Route preserves them. If Prater is #### directly under ## Day 2, it is omitted and renaming it is text-only. See stops.ts:452 and :508. Extend the named mixed-day proof through candidates, Review, Extract and backfill."
  },
  {
    "family": "Finder copies preserve fields and refuse stray tabs",
    "summary": "P2. A TAB-led Comma-view copy can miss the required Tab-view fallback because the body is parsed before the format refusal.",
    "counterexample": "Take the complete Testhaven fixture in Comma view with a leading TAB above the row numbers. Set the decoded Notes cell to a literal opening double quote followed by Gate. In options.ts:387–399, tableRows interprets the literal quote as TSV syntax and raises the generic unclosed-quote error before the Comma-view refusal. Both file and paste preview reject the row but omit the Tab-view instruction required by AC4. The correctly quoted saved CSV, numbered Tab view and supported plain TAB copy preserve the same note. Extend the exact AC4 test with these controls."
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
+   Shows: The opening header determines the table format for both file selection and paste, and every refusal it decides (Comma view, price map, older format, missing or repeated columns) comes before any row is read. The saved CSV keeps quoted multiline notes and refuses stray tabs, even when a note contains a whole tab-separated table. A numbered JupyterLab Tab copy preserves the same fields, needs the complete results header, and reports the physical line of a truncated header or row. JupyterLab Comma-view and pandas copies with a leading blank index heading are refused, even with quoted column names. A plain tab-separated table keeps quoted multiline notes. Existing clean options are marked.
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
+   Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. A link written in the overview or another city that would jump into the revised block before or after the edit also requires whole-trip review. Links with stable targets in retained content still work: a jump written in the plan or journal, and the generated contents, scroll to that heading in the view being read and never leave the Plan tab, even when an app heading shares its id. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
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

If your verdict is `DO NOT SEAL`, make the hand-off self-contained: save your findings as ONE JSON array to EXACTLY this reserved file — if you are a Claude Code session, this lane's own scope hook allows writing only this one path outside the lane, so it is also the only place you CAN write it (a reviewer on a different provider's own sandbox is not covered by this):

`/var/folders/js/7jld3v1s7nq3fb8rnh6fl3h80000gn/T/prismatica-review-608b4096977fee1d-20261209-revise-one-city-safely-tidy-finder-dupli-1aca/findings.json`

with each entry shaped exactly `{ "family": "...", "summary": "...", "counterexample": "..." }`. Then report two things verbatim: the exact temporary file path, and the exact command, using this change's own contract id (shown above as **Contract**): `prismatica seal <id> --request-changes --findings <that path>`. The owner should never have to reconstruct that JSON from your prose by hand.

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.
