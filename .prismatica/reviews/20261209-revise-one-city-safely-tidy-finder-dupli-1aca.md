---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
patchId: 0f95a2b11b0359e4cb1cbf2c0eacfca3c112519d
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: Scoped plan text agrees with the reviewed scope and saved base
    summary: P1. A route Stop can be misclassified as the start of another city's
      block. A scoped Apply can then delete the first city's Markdown.
    counterexample: "On Verona–Tirana, save # Verona, ## Route, ### Tirana – Café
      and ### Arena with notes, all within Verona's route, and no Tirana block.
      Paste # Tirana with a Pyramid Stop and review only Tirana. The current
      save removes the two Verona headings and notes while keeping both Verona
      Stop records. The previous reviewed head extracted both as Verona Stops
      and inserted Tirana after them."
  - family: Repeated-city plans remain readable and complete in every consumer
    summary: P1. The shared reader loses city ownership for legacy all-capital
      attached qualifiers and the lower-level fallback can omit Stops under a
      day heading.
    counterexample: "On Vienna–Salzburg–Vienna, use # Vienna2027 then #
      VIENNAWEEKEND for the return. The Vienna filter and city prompt omit the
      return and the extractor tags Prater VIENNAWEEKEND rather than Vienna.
      With # TIRANAWEEKEND as Tirana's only block, the plan need stays open and
      re-pasting after that block is lost proposes a new Pyramid when the
      original visited unassigned Stop has that provenance. A recognised ##
      Tirana block with ### Day 1 and #### Pyramid also produces zero Stop
      candidates."
  - family: Finder copies preserve fields and refuse stray tabs
    summary: P2. Numbered Comma view can accept a stray tab when empty Notes is
      omitted. Both numbered views accept a Finder header and data rows clipped
      to the same incomplete width.
    counterexample: Use the Testhaven fixture, omit empty trailing Notes and put a
      tab between the date and time in Checked in a numbered Comma copy. Preview
      accepts Checked as 2026-11-18 and Notes as 00:46. A tab inside Back link
      can also truncate the stored URL and shift Checked into Notes. In either
      numbered view, cut both the fixture header and row just after Back. The
      row remains importable without the return service number, fare, links or
      checked date.
  - family: Earlier Finder imports retain distinguishable records and genuine visit
      attribution
    summary: P2. A countryless result can inherit a known country, row order can
      change the destination split, and a supported older writer can still give
      a completed trip retroactive country credit through sync.
    counterexample: Keep a clean Valencia, Spain and a numbered Valencia, Venezuela.
      Import a countryless Valencia result with the Venezuelan services. Add
      files them under Spain. Starting empty, Spain followed by an otherwise
      identical countryless row produces one destination and a refresh.
      Reversing the rows produces two destinations. Separately, a completed
      Valencia trip links to a countryless destination. Import Valencia, Spain
      on the baseline client and merge its snapshot. The destination now has
      Spain, the completed trip and leg are byte-for-byte unchanged, and the
      Spanish entry's research prompt treats the merged country as former visit
      evidence.
createdAt: 2026-12-11T15:48:01.296Z
sealedAt: 2026-12-11T15:58:10.867Z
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
- **Diff patch-id:** `0f95a2b11b0359e4cb1cbf2c0eacfca3c112519d`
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

```diff
diff --git a/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md b/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
index 9601475768af84fbc70ad4767810d8b996622c99..cd7118d7a75f376178f4350e4b494fc543203697 100644
--- a/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
+++ b/.prismatica/flows/proposals/consider-destinations-and-choose-trip.md
@@ -1,10 +1,10 @@
 ---
 id: consider-destinations-and-choose-trip
 proposalType: update
-reason: Validate both numbered copies. Distinguish earlier entries and recognise
-  completed visits to the same known city and country.
+reason: Validate CSV quoting before the numbered Tab preview. Keep city and
+  country identity stable for linked trips.
 proposedBy: agent
-createdAt: 2026-12-11T11:13:24.495Z
+createdAt: 2026-12-11T15:33:03.144Z
 status: works
 presentation:
   title: Compare options and choose a trip
@@ -19,18 +19,19 @@ truth:
     - actor: Traveller
       action: Add a destination manually, or pick or paste Finder results with
         optional search settings, and select rows.
-      shows: The preview shows the supported CSV or clipboard fields with literal
-        quotes. A damaged numbered Comma-view row names the line and offers the
-        saved CSV or Tab view. Existing clean options are marked. Both numbered
-        views reject clipped records before preview. Quoted multiline Notes
-        remain readable in the saved CSV and Tab view.
+      shows: The preview shows supported CSV and clipboard fields with literal quotes.
+        Both numbered views reject clipped records. Numbered Tab view preserves
+        quoted multiline Notes and names the physical line with invalid quoting.
+        The Comma view offers the saved CSV or Tab view for damaged rows.
+        Existing clean options are marked.
       changes: Import files selected rows under the clean city and recorded country.
         Repeating a search refreshes matching options and keeps their IDs and
-        notes.
+        notes. A result with a known country goes to a separate clean
+        destination when the existing destination has no country.
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T11:13:24.275Z
+        at: 2026-12-11T12:02:44.224Z
     - actor: Traveller
       action: Open a destination, edit research or options (a link alone is enough to
         start one) and compare by fare or by estimate.
@@ -65,7 +66,9 @@ truth:
         original destination for research, comparison and choosing. Opening the
         list keeps destinations and trips as saved. Import numbers distinguish
         identical source rows. A completed linked trip with a matching city leg
-        confirms a visit across entries for the same known city and country.
+        confirms a visit across entries for the same known city and country. A
+        later import supplies no new country evidence for a completed trip
+        linked to a countryless destination.
       status: works
   rules: []
   involves: []
@@ -105,7 +108,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Validate both numbered copies. Distinguish earlier entries and recognise completed visits to the same known city and country.
+**Reason:** Validate CSV quoting before the numbered Tab preview. Keep city and country identity stable for linked trips.
 
 ## Goal
 
@@ -122,8 +125,8 @@ _nothing extra required_
 ## Steps
 
 1. **Traveller** Add a destination manually, or pick or paste Finder results with optional search settings, and select rows.
-   - Shows: The preview shows the supported CSV or clipboard fields with literal quotes. A damaged numbered Comma-view row names the line and offers the saved CSV or Tab view. Existing clean options are marked. Both numbered views reject clipped records before preview. Quoted multiline Notes remain readable in the saved CSV and Tab view.
-   - Changes: Import files selected rows under the clean city and recorded country. Repeating a search refreshes matching options and keeps their IDs and notes.
+   - Shows: The preview shows supported CSV and clipboard fields with literal quotes. Both numbered views reject clipped records. Numbered Tab view preserves quoted multiline Notes and names the physical line with invalid quoting. The Comma view offers the saved CSV or Tab view for damaged rows. Existing clean options are marked.
+   - Changes: Import files selected rows under the clean city and recorded country. Repeating a search refreshes matching options and keeps their IDs and notes. A result with a known country goes to a separate clean destination when the existing destination has no country.
 
 2. **Traveller** Open a destination, edit research or options (a link alone is enough to start one) and compare by fare or by estimate.
    - Shows: Each option shows its fare per person as quoted, then a separately labelled estimate built from recorded history and allowances; incomplete, stale, tied and blocked options and changed assumptions are said plainly, and the figures behind a fare/estimate reversal are available. Chosen badges and removal warnings apply to the exact destination and option pair.
@@ -139,7 +142,7 @@ A linked trip is available for planning without losing the research behind the c
 
 ## Variations
 
-- **Open earlier Finder imports** — Home shows clean labels and recorded countries. Each link opens the original destination for research, comparison and choosing. Opening the list keeps destinations and trips as saved. Import numbers distinguish identical source rows. A completed linked trip with a matching city leg confirms a visit across entries for the same known city and country. _(Works now)_
+- **Open earlier Finder imports** — Home shows clean labels and recorded countries. Each link opens the original destination for research, comparison and choosing. Opening the list keeps destinations and trips as saved. Import numbers distinguish identical source rows. A completed linked trip with a matching city leg confirms a visit across entries for the same known city and country. A later import supplies no new country evidence for a completed trip linked to a countryless destination. _(Works now)_
 
 ## Rules
 
@@ -149,7 +152,7 @@ _none stated_
 
 _not specified_
 
-**Kept as the current Flow has it (not mentioned by this proposal):** presentation
+**Kept as the current Flow has it (not mentioned by this proposal):** nothing
 
 **Removes from the current Flow:** nothing
 
diff --git a/.prismatica/flows/proposals/follow-stops-and-record-visits.md b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
index d990e444028f927204e2c0d5f5cedc794fa01fcd..56b017d69e0ac99f616638df042be5ca8726953a 100644
--- a/.prismatica/flows/proposals/follow-stops-and-record-visits.md
+++ b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
@@ -1,10 +1,10 @@
 ---
 id: follow-stops-and-record-visits
 proposalType: update
-reason: Fold a leg early only when the ride is held or paid and its timing meets
-  the departure buffer.
+reason: Keep both visits in Stop extraction and recovery. Fold legs using held
+  or paid rides that meet the departure buffer.
 proposedBy: agent
-createdAt: 2026-12-11T11:13:24.495Z
+createdAt: 2026-12-11T15:33:03.144Z
 status: works
 presentation:
   title: Follow Stops and record visits
@@ -59,6 +59,13 @@ truth:
         repeated cities are labelled by leg — and sits with that leg's places.
         With several legs and no route it stays unassigned until chosen.
       status: works
+    - name: Extract or review Stops from the saved plan
+      differs: Stop extraction uses the same city headings as the Plan filter and city
+        prompts, including supported lower-level headings and both visits to a
+        returning city. Re-pasting a missing city can restore an unassigned Stop
+        with its original visit and Moment link when the saved heading
+        identifies its city.
+      status: works
   rules: []
   involves: []
 mechanics:
@@ -74,6 +81,7 @@ mechanics:
     - src/lib/tz.ts
     - src/lib/db.ts
     - src/lib/trip-shape.ts
+    - src/lib/headings.ts
   routes:
     - "#/trip/:id/stops"
     - "#/trip/:id/stops/:stopId"
@@ -98,13 +106,15 @@ mechanics:
     - file: tests/unit/prep.test.ts
       steps:
         - 1
+    - file: tests/e2e/plan-capture-revision.spec.ts
+      steps: []
 ---
 
 # Proposed update: Follow Stops and record visits
 
 _Proposed by agent · Works now_
 
-**Reason:** Fold a leg early only when the ride is held or paid and its timing meets the departure buffer.
+**Reason:** Keep both visits in Stop extraction and recovery. Fold legs using held or paid rides that meet the departure buffer.
 
 ## Goal
 
@@ -139,6 +149,7 @@ Actual visits are recorded while the planned order remains distinct.
 ## Variations
 
 - **Add a place by hand** — The new place joins the leg the planned route ends in (places kept off the route don't count), the only leg, or a leg chosen beside the box — repeated cities are labelled by leg — and sits with that leg's places. With several legs and no route it stays unassigned until chosen. _(Works now)_
+- **Extract or review Stops from the saved plan** — Stop extraction uses the same city headings as the Plan filter and city prompts, including supported lower-level headings and both visits to a returning city. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
 
 ## Rules
 
@@ -148,7 +159,7 @@ _none stated_
 
 _not specified_
 
-**Kept as the current Flow has it (not mentioned by this proposal):** presentation
+**Kept as the current Flow has it (not mentioned by this proposal):** nothing
 
 **Removes from the current Flow:** nothing
 
diff --git a/.prismatica/flows/proposals/research-and-revise-trip-plan.md b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
index f6060dd1dc6a70acc3c6b7850091a873f496a918..1ecb30f30ae5bc335469afe54a801cf9ea26ac4d 100644
--- a/.prismatica/flows/proposals/research-and-revise-trip-plan.md
+++ b/.prismatica/flows/proposals/research-and-revise-trip-plan.md
@@ -1,10 +1,10 @@
 ---
 id: research-and-revise-trip-plan
 proposalType: update
-reason: Use rendered Markdown boundaries and the recorded city of an unassigned
-  Stop at review and Apply.
+reason: Share the rendered city layout across review, plan reading and Stop
+  extraction. Keep stale editor drafts linked to their original base.
 proposedBy: agent
-createdAt: 2026-12-11T11:13:24.495Z
+createdAt: 2026-12-11T15:33:03.144Z
 status: works
 presentation:
   title: Research and revise a plan
@@ -34,20 +34,20 @@ truth:
         tab.
       shows: A Plan-tab paste for a multi-city trip asks for one city or the whole
         trip. The Research city action supplies its city. The review names the
-        scope. Multiple visits or conflicting headings require corrected text or
-        a deliberate whole-trip review. The draft stays available. The Plan
-        filter and city prompts include every block for a returning city and
-        recognise legacy headings. Review Stops from plan reads the saved text.
-        Underlined and indented city headings use the same Markdown
-        interpretation as the Plan. Uncertain boundaries require whole-trip
-        review.
+        scope. City ownership can be expressed by top-level, lower-level or
+        underlined headings. Conflicting headings, uncertain boundaries and
+        repeated visits require corrected text or whole-trip review. The Plan
+        filter and city prompts read both visits under qualified headings
+        including attached years or capitalised qualifiers. Reopening Edit plan
+        after a saved-plan change brings back the draft against its original
+        base and offers to load the new saved plan.
       changes: A city paste replaces only its existing block, or adds a missing one.
         Edit plan keeps the submitted text. Formatting that yields the same
         places leaves Stops as saved. Route changes require whole-trip review.
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T11:13:24.262Z
+        at: 2026-12-11T12:02:44.224Z
     - actor: Traveller
       action: Decide each ambiguous place, review the other matches and apply the plan.
       shows: Apply checks the saved plan, Stops and legs and validates the reviewed
@@ -79,6 +79,7 @@ mechanics:
     - src/lib/headings.ts
     - src/lib/copy.svelte.ts
     - src/lib/db.ts
+    - src/lib/needs.ts
   routes:
     - "#/trip/:id/prompt"
     - "#/trip/:id/plan"
@@ -117,7 +118,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Use rendered Markdown boundaries and the recorded city of an unassigned Stop at review and Apply.
+**Reason:** Share the rendered city layout across review, plan reading and Stop extraction. Keep stale editor drafts linked to their original base.
 
 ## Goal
 
@@ -138,7 +139,7 @@ _nothing extra required_
    - Changes: Copy saves only the answers changed on this screen over the currently stored trip. The app makes no AI request.
 
 2. **Traveller** Run the prompt outside Systema. Paste the answer through the Research prompt’s city action or the Plan tab’s Paste revised plan. You can also use Edit plan on the Plan tab or Review Stops from plan on the Stops tab.
-   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. Multiple visits or conflicting headings require corrected text or a deliberate whole-trip review. The draft stays available. The Plan filter and city prompts include every block for a returning city and recognise legacy headings. Review Stops from plan reads the saved text. Underlined and indented city headings use the same Markdown interpretation as the Plan. Uncertain boundaries require whole-trip review.
+   - Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. City ownership can be expressed by top-level, lower-level or underlined headings. Conflicting headings, uncertain boundaries and repeated visits require corrected text or whole-trip review. The Plan filter and city prompts read both visits under qualified headings including attached years or capitalised qualifiers. Reopening Edit plan after a saved-plan change brings back the draft against its original base and offers to load the new saved plan.
    - Changes: A city paste replaces only its existing block, or adds a missing one. Edit plan keeps the submitted text. Formatting that yields the same places leaves Stops as saved. Route changes require whole-trip review.
 
 3. **Traveller** Decide each ambiguous place, review the other matches and apply the plan.
@@ -161,7 +162,7 @@ _none_
 
 _not specified_
 
-**Kept as the current Flow has it (not mentioned by this proposal):** presentation
+**Kept as the current Flow has it (not mentioned by this proposal):** nothing
 
 **Removes from the current Flow:** nothing
 
diff --git a/README.md b/README.md
index e85da531baa63629a20d92fbd30c6dbba8f37f95..062598750bcdfe9b5e85f76c8eeffb450532f61d 100644
--- a/README.md
+++ b/README.md
@@ -82,7 +82,8 @@ subscription.**
   a line break, use the saved CSV or JupyterLab's Tab view. The Comma view
   cannot tell an unnumbered continuation from a damaged row, so the preview
   names the line and asks for the CSV or Tab view. A stray tab in a comma cell
-  or a truncated numbered row is refused before import. Complete rows from an
+  or malformed quoting in a numbered Tab-view row is refused before import.
+  Both views refuse truncated numbered rows. Complete rows from an
   unfinished search still count towards the preview's skipped rows.
 
   On Home, **Earlier Finder imports** opens destinations whose names once
@@ -93,7 +94,9 @@ subscription.**
   IDs and notes. Each earlier entry has its own link and import number, even
   when two source rows had the same number. A completed trip linked to an
   earlier entry counts as a visit for another entry with the same city and
-  known country. Choosing an option still belongs to its original entry.
+  known country. A known-country import keeps a countryless destination
+  separate, so it cannot give a country to earlier linked trips. Choosing an
+  option still belongs to its original entry.
   A table that can't be
   lined up is refused — as is one with two headings for one column (`Out date`
   and `Out Date`) or a time no clock shows. A blank return day stays unknown. The search's price map and its older calendar exports
@@ -312,15 +315,18 @@ subscription.**
      trip returns to the selected city, keep the draft and correct it or choose
      whole-trip review. All visits remain visible in the Plan filter and city
      prompt, including older headings such as **A morning in Verona** or
-     **Verona2027**. City boundaries follow rendered Markdown headings,
-     including underlined titles. If the boundary is uncertain, use whole-trip
+     **Verona2027** or **VeronaWeekend**. City boundaries follow rendered Markdown
+     headings at any level, including underlined titles. If a heading could
+     belong to another city or the boundary is uncertain, use whole-trip
      review. A recovered Stop can keep its visit and Moment link even when
      its original city heading was recorded before the trip had legs.
      **Edit plan** saves formatting verbatim when the extracted places are
      the same. For changes to the route, use **Review Stops for whole trip**.
      **Review Stops from plan** on the Stops tab uses the saved text. Apply
      checks that the saved plan, legs and Stops still match the review. If
-     they changed, the draft stays available. Re-paste a missing city's plan
+     they changed, the draft stays available. If the saved plan changed while
+     you were away from **Edit plan**, reopening shows your draft for copying
+     and offers to load the saved plan. Re-paste a missing city's plan
      to bring back its places and history from **Kept off the route**.
      When two of your places could be the same plan entry (a city the trip
      returns to, or a renamed place), the review asks which one it is, or
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index b38068443b1d09af6259cf150086366f822cd0a2..890849248eb0bfbde9600bec2cfba96ac5b0aea3 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -178,10 +178,12 @@ not establish native iPhone or live NAS behaviour.
 | Guarantee | Named evidence |
 | --- | --- |
 | Plan and Research use explicit scope. Apply preserves other cities and refuses a stale review. Legacy headings and every repeated visit remain readable. | `an explicitly scoped revision preserves every other city's plan and Stops`, `both paste routes honour explicit scope and keep the plan structure`, `the city paste keeps its target and saved base through concurrent edits` |
-| Underlined and indented headings delimit cities. Fenced examples stay literal. An uncertain boundary leaves the draft available. | `uses rendered city boundaries and preserves the original neighbouring Markdown`, `both paste routes honour explicit scope and keep the plan structure` |
+| Plan filter, city prompt, derived plan needs and Stop extraction agree on qualified headings and both visits to a returning city. City boundaries include lower-level and underlined headings. Fenced examples stay literal. Ambiguous boundaries require whole-trip review. | `uses rendered city boundaries and preserves the original neighbouring Markdown`, `uses city ownership at every heading level while leaving route headings inside the city`, `both paste routes honour explicit scope and keep the plan structure` |
+| Reopening Edit plan after a saved-plan change restores the draft against its original base and blocks review. Loading the newer saved text requires an explicit choice. | `the city paste keeps its target and saved base through concurrent edits` |
 | Re-pasting a missing city restores its Stops and links, including a visit recorded under a qualified heading before legs existed. | `re-pasting a lost city brings its kept-off-route places back with their visits` |
-| Finder copies preserve quotes and supported multiline cells. Truncated rows in either numbered view and unmarked rows are refused before preview. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
+| Finder copies preserve quotes and supported multiline cells. Both numbered views reject truncated rows. The Tab view rejects malformed quotes before they can absorb a following destination. | `reads a finder copy with a row number and tab before each comma line`, `a Finder preview preserves literal quotes and refuses an unmarked clipboard line` |
 | Earlier imports with identical row numbers open separately. Visit evidence follows a recorded city and country across entries. Each option stays with its original destination. New imports refresh the clean destination on repetition. | `earlier Finder destinations stay usable and repeat imports refresh the clean destination`, `Finder chosen badges, removal warnings and research links use the destination and option pair` |
+| A known-country import files quotes separately from an existing countryless destination. Its linked completed trip stays recognisable on the original entry and gains no country-specific visit claim. | `Finder imports cannot supply country evidence for an earlier completed trip` |
 | Preparation writes keep bookings separate and protect drafts, including a reword orphaned by sync. Rules are checked against the current legs on every tick, skip and restore. | `a personal line in Before you go can be edited and never settles a booking`, `a personal line is changed only while its words are on the list` |
 | Travel folds follow recorded dates and use booked or paid rides that satisfy the departure buffer. A planned coach or a lone return supplies no earlier start. Explicit choices survive navigation. | `while travelling, finished cities and documents start folded and a choice survives opening a stop`, `a fold follows the trip start and the time now, and only your choice overrides it` |
 | Prompt outputs use current saved facts and literal active answers. Foreground sync updates the open prompt. | `every prompt on an open screen describes the party from the trip size now`, `returning to the app pulls another device leg change into an open prompt` |
diff --git a/src/components/tabs/PlanTab.svelte b/src/components/tabs/PlanTab.svelte
index 9976612703646e3090f21fc204c97c2b6604c6dd..1e4c1c2192f039c761f8e60e91fa3cb0586ff733 100644
--- a/src/components/tabs/PlanTab.svelte
+++ b/src/components/tabs/PlanTab.svelte
@@ -104,8 +104,6 @@
   // itself has to survive leaving this tab (device-local, this session).
   const draftKey = untrack(() => `plan:${trip.id}:draft`);
   $effect(() => {
-    // The saved text it was started from: a draft never comes back over a plan
-    // that has changed since (a sync, or a city pasted on the prompt screen).
     if (editing === 'planText') remember(draftKey, { base: original, draft });
   });
   let saveError = $state('');
@@ -127,6 +125,9 @@
   // The text when this edit began: autosave is per keystroke, so this is the
   // way back from an accidental select-all-and-paste.
   let original = $state('');
+  const staleDraft = $derived(
+    editing === 'planText' && draft !== original && trip.planText !== original,
+  );
   async function undoEdits() {
     const what = editing === 'journalText' ? 'journal' : 'plan';
     if (confirm(`Undo every change made since you started editing this ${what}?`)) {
@@ -142,7 +143,10 @@
     if (field === 'planText') {
       view = 'plan';
       const kept = recall<{ base: string; draft: string } | null>(draftKey, null);
-      if (kept && kept.base === text && kept.draft !== text) draft = kept.draft;
+      if (kept && kept.draft !== kept.base) {
+        original = kept.base;
+        draft = kept.draft;
+      }
     }
     editing = field;
   }
@@ -154,6 +158,7 @@
     )
       return;
     if (editing === 'planText') {
+      if (staleDraft) return;
       if (draft !== original) revising = true;
       else {
         remember(draftKey, null);
@@ -267,13 +272,25 @@
       </p>
     {/if}
     {#if saveError}<p role="alert" class="hint hint--warn">{saveError}</p>{/if}
+    {#if staleDraft}
+      <p role="alert" class="hint hint--warn">
+        The saved plan changed. Copy any text you want to keep before loading the saved plan.
+      </p>
+    {/if}
     <div class="save-bar">
-      <button class="btn btn--primary" onclick={done}
+      <button class="btn btn--primary" disabled={staleDraft} onclick={done}
         >{editing !== 'planText' || draft === original
           ? 'Done'
           : samePlanPlaces(original, draft, cities) ? 'Review Stops' : 'Review Stops for whole trip'}</button
       >
-      {#if draft !== original}
+      {#if staleDraft}
+        <button class="btn btn--ghost" onclick={() => {
+          original = trip.planText;
+          draft = original;
+        }}>
+          Discard draft and load saved plan
+        </button>
+      {:else if draft !== original}
         <button class="btn btn--ghost" onclick={undoEdits}>Undo changes</button>
       {/if}
       <span class="hint"
diff --git a/src/lib/headings.ts b/src/lib/headings.ts
index 0873ec5dd8bb8cbc793a2a3286ed3df3a4586d7c..992c76c9f7ad7c5f0c6846a5e4737cfeaa844dd5 100644
--- a/src/lib/headings.ts
+++ b/src/lib/headings.ts
@@ -1,4 +1,4 @@
-import { marked } from 'marked';
+import { marked, type Token } from 'marked';
 
 export interface Heading {
   depth: number; // 1–6
@@ -30,13 +30,24 @@ export function slugify(text: string, used: Set<string>): string {
 export interface Section extends Heading {
   /** Text between this heading and the next heading (any depth), trimmed. */
   body: string;
+  cityHeading: string | undefined;
 }
 
 /** Use the renderer's block grammar, retaining offsets into the original (possibly CRLF) paste. */
-function readHeadings(markdown: string) {
+function readHeadings(markdown: string, cityNames: string[] = []) {
   const tokens = marked.lexer(markdown);
   const starts = [0, ...Array.from(markdown.matchAll(/\r\n?|\n/g), (m) => m.index + m[0].length)];
-  const headings: (Heading & { start: number; bodyStart: number })[] = [];
+  const headings: (Heading & {
+    start: number;
+    bodyStart: number;
+    label: string;
+    cityBoundary: boolean;
+    plain: boolean;
+  })[] = [];
+  const parser = new marked.Parser();
+  const renderer = new marked.TextRenderer();
+  const labelOf = (text: string, inline?: Token[]) =>
+    (inline ? parser.parseInline(inline, renderer) : text).trim();
   const used = new Set<string>();
   let line = 0;
   let openFence = false;
@@ -51,13 +62,11 @@ function readHeadings(markdown: string) {
         slug: slugify(text, used),
         start: starts[line],
         bodyStart: starts[line + token.raw.trimEnd().split('\n').length] ?? markdown.length,
+        label: labelOf(text, token.tokens),
+        cityBoundary: false,
+        plain: !token.tokens?.some((t) => t.type !== 'text'),
       });
-      // A link target, for example, can name a different city from its visible label.
-      if (
-        token.depth === 1 &&
-        (token.tokens?.some((t) => t.type !== 'text') || /&[#\w]+;/.test(text))
-      )
-        uncertain = true;
+      if (/&[#\w]+;/.test(text)) uncertain = true;
     }
     if (token.type === 'code') {
       const fence = /^ {0,3}(`{3,}|~{3,})/.exec(lines[0])?.[1];
@@ -73,12 +82,37 @@ function readHeadings(markdown: string) {
       if (
         child.type === 'html' ||
         child.type === 'def' ||
-        (child !== token && child.type === 'heading' && child.depth === 1)
+        (child !== token &&
+          child.type === 'heading' &&
+          (child.depth === 1 ||
+            citiesNamed(labelOf(child.text, child.tokens), cityNames).length > 0 ||
+            /&[#\w]+;/.test(child.text)))
       )
         uncertain = true;
     });
     line += lines.length - 1;
   }
+  let currentCity: string | undefined;
+  for (const [i, h] of headings.entries()) {
+    const named = citiesNamed(h.label, cityNames);
+    // Lower headings can label a city too. Leave ordinary place and route
+    // headings inside their block unless they label a city or head a subsection.
+    const label = h.label.replace(/^[^\p{L}\p{N}]+/u, '');
+    h.cityBoundary =
+      h.depth === 1 ||
+      named.some((city) => {
+        const suffix = label.slice(city.length);
+        return (
+          (city !== currentCity && headings[i + 1]?.depth > h.depth) ||
+          (label.toLowerCase().startsWith(city.toLowerCase()) &&
+            (!suffix || /^[\s]*[^\s\p{L}\p{M}]/u.test(suffix) || camelSuffix(label, city.length)))
+        );
+      });
+    if (h.cityBoundary) {
+      currentCity = headingCity(h.label, cityNames);
+      if (!h.plain) uncertain = true;
+    }
+  }
   return { headings, openFence, uncertain };
 }
 
@@ -86,12 +120,13 @@ export function extractHeadings(markdown: string): Heading[] {
   return readHeadings(markdown).headings.map(({ depth, text, slug }) => ({ depth, text, slug }));
 }
 
-export function extractSections(markdown: string): Section[] {
-  const { headings } = readHeadings(markdown);
-  return headings.map(({ depth, text, slug, bodyStart }, i) => ({
+export function extractSections(markdown: string, cityNames: string[] = []): Section[] {
+  const { headings } = readHeadings(markdown, cityNames);
+  return headings.map(({ depth, text, slug, bodyStart, cityBoundary, label }, i) => ({
     depth,
     text,
     slug,
+    cityHeading: cityBoundary ? label : undefined,
     body: markdown
       .slice(bodyStart, headings[i + 1]?.start)
       .trim()
@@ -104,29 +139,33 @@ export interface PlanSegment {
   text: string;
 }
 
-function splitByH1(markdown: string) {
-  const { headings, openFence, uncertain } = readHeadings(markdown);
-  const cities = headings.filter((h) => h.depth === 1);
+function splitByCity(markdown: string, cityNames: string[]) {
+  const { headings, openFence, uncertain } = readHeadings(markdown, cityNames);
+  const cities = headings.flatMap((h, i) => (h.cityBoundary ? [i] : []));
   return {
-    pre: markdown.slice(0, cities[0]?.start),
-    segments: cities.map((h, i) => ({
-      city: h.text,
-      text: markdown.slice(h.start, cities[i + 1]?.start),
-      headerLength: h.bodyStart - h.start,
-    })),
+    pre: markdown.slice(0, headings[cities[0]]?.start),
+    preHeadings: headings.slice(0, cities[0]),
+    segments: cities.map((at, i) => {
+      const h = headings[at];
+      const next = cities[i + 1];
+      return {
+        city: h.label,
+        text: markdown.slice(h.start, headings[next]?.start),
+        headerLength: h.bodyStart - h.start,
+        nested: headings.slice(at + 1, next),
+      };
+    }),
     openFence,
     uncertain,
   };
 }
 
 /**
- * Split a plan into per-city segments on level-1 (`# City`) headings — the
- * shape the multi-city research prompt asks for (one self-contained plan per
- * city). Fenced code is ignored. Returns [] when there are no `#` headings, so
- * single-city plans render whole and unchanged.
+ * Split at city boundaries in document order. Without known city names,
+ * level-1 headings provide the boundaries for legacy plans.
  */
-export function splitPlanByCity(markdown: string): PlanSegment[] {
-  const { pre, segments } = splitByH1(markdown);
+export function splitPlanByCity(markdown: string, cityNames: string[] = []): PlanSegment[] {
+  const { pre, segments } = splitByCity(markdown, cityNames);
   if (segments.length === 0) return [];
   // Don't lose any content that appeared before the first city heading.
   if (pre.trim()) segments[0].text = pre + segments[0].text;
@@ -134,6 +173,9 @@ export function splitPlanByCity(markdown: string): PlanSegment[] {
 }
 
 const nameCharacter = /[\p{L}\p{M}]/u;
+const camelSuffix = (label: string, at: number) =>
+  /\p{Lu}/u.test(label.charAt(at)) &&
+  (/\p{Ll}/u.test(label.charAt(at - 1)) || /\p{Ll}/u.test(label.charAt(at + 1)));
 const namesByLength = (cities: string[]) =>
   [...new Set(cities.map((city) => city.trim()).filter(Boolean))].sort(
     (a, b) => b.length - a.length,
@@ -147,7 +189,10 @@ export function citiesNamed(heading: string, cityNames: string[], matchCase = fa
     const word = matchCase ? city : city.toLowerCase();
     for (let at = remaining.indexOf(word); at >= 0; at = remaining.indexOf(word, at + 1)) {
       const end = at + word.length;
-      if (nameCharacter.test(remaining.charAt(at - 1)) || nameCharacter.test(remaining.charAt(end)))
+      if (
+        nameCharacter.test(remaining.charAt(at - 1)) ||
+        (nameCharacter.test(remaining.charAt(end)) && !camelSuffix(heading, end))
+      )
         continue;
       if (!out.includes(city)) out.push(city);
       remaining = remaining.slice(0, at) + ' '.repeat(word.length) + remaining.slice(end);
@@ -167,7 +212,8 @@ export function headingCity(heading: string, cityNames: string[]): string | unde
   const names = namesByLength(cityNames);
   const city = names.find(
     (name) =>
-      lower.startsWith(name.toLowerCase()) && !nameCharacter.test(label.charAt(name.length)),
+      lower.startsWith(name.toLowerCase()) &&
+      (!nameCharacter.test(label.charAt(name.length)) || camelSuffix(label, name.length)),
   );
   // Older saved plans can name the city later in a heading.
   if (!city) {
@@ -182,12 +228,12 @@ export function headingCity(heading: string, cityNames: string[]): string | unde
 }
 
 /**
- * A city's plan: every `# City` block for `city` — a trip that returns to a
+ * A city's plan: every block for `city` — a trip that returns to a
  * city may have a block per visit — joined in plan order; undefined if none.
  */
 export function cityBlock(planText: string, city: string, cityNames: string[]): string | undefined {
   const k = city.trim().toLowerCase();
-  const blocks = splitByH1(planText).segments.filter(
+  const blocks = splitByCity(planText, cityNames).segments.filter(
     (s) => headingCity(s.city, cityNames)?.toLowerCase() === k,
   );
   return blocks.length ? blocks.map((s) => s.text.trimEnd()).join('\n\n') : undefined;
@@ -200,7 +246,7 @@ export function cityBlock(planText: string, city: string, cityNames: string[]):
  */
 export function plansByCity(planText: string, cityNames: string[]): PlanSegment[] {
   const out: PlanSegment[] = [];
-  for (const s of splitPlanByCity(planText)) {
+  for (const s of splitPlanByCity(planText, cityNames)) {
     const city = headingCity(s.city, cityNames) ?? s.city;
     const had = out.find((o) => o.city.toLowerCase() === city.toLowerCase());
     if (had) had.text = `${had.text.trimEnd()}\n\n${s.text}`;
@@ -227,8 +273,8 @@ export function replaceCityBlock(
         : 'This city is no longer on the trip',
     );
 
-  const plan = splitByH1(planText);
-  const answer = splitByH1(pasted);
+  const plan = splitByCity(planText, order);
+  const answer = splitByCity(pasted, order);
   const owns = (heading: string) => citiesNamed(heading, order).map(key);
   const existing = plan.segments.filter((s) => owns(s.city).includes(mine));
   if (plan.uncertain || answer.uncertain)
@@ -241,8 +287,22 @@ export function replaceCityBlock(
   const [first] = answer.segments;
   if (answer.segments.length > 1 || (first && owns(first.city).join() !== mine))
     throw new Error(`Use one heading for ${city}, or review the whole trip`);
+  const possiblyOther = [
+    ...answer.preHeadings,
+    ...(first?.nested ?? []),
+    ...(existing[0]?.nested ?? []),
+  ];
+  if (possiblyOther.some((h) => owns(h.label).some((name) => name !== mine)))
+    throw new Error(`A heading could belong to another city. Review the whole trip`);
+  if (
+    !existing.length &&
+    [...plan.preHeadings, ...plan.segments.flatMap((s) => s.nested)].some((h) =>
+      owns(h.label).includes(mine),
+    )
+  )
+    throw new Error(`A heading could already belong to ${city}. Review the whole trip`);
 
-  const nl = (planText || pasted).includes('\r\n') ? '\r\n' : '\n';
+  const nl = /\r\n?|\n/.exec(planText || pasted)?.[0] ?? '\n';
   let block: string;
   if (first) {
     const headerLength = first.headerLength;
@@ -252,7 +312,8 @@ export function replaceCityBlock(
   } else {
     block = `# ${city}${nl}${nl}${answer.pre}`;
   }
-  block = block.replace(/(?:\r?\n[ \t]*)+$/, '');
+  const ending = /(?:(?:\r\n?|\n)[ \t]*)+$/;
+  block = block.replace(ending, '');
 
   // Record the intended raw blocks first. Re-lexing the join catches interactions
   // across a splice, such as the previous paragraph becoming part of a Setext heading.
@@ -260,7 +321,7 @@ export function replaceCityBlock(
   let pre = plan.pre;
   const old = existing[0];
   if (old) {
-    const separator = old.text.match(/(?:\r?\n[ \t]*)+$/)?.[0] ?? '';
+    const separator = old.text.match(ending)?.[0] ?? '';
     parts[plan.segments.indexOf(old)] = { city: first?.city ?? city, text: block + separator };
   } else {
     const later = order.slice(order.findIndex((name) => key(name) === mine) + 1).map(key);
@@ -275,7 +336,7 @@ export function replaceCityBlock(
     parts.splice(at, 0, { city: first?.city ?? city, text: block + (next < 0 ? nl : nl + nl) });
   }
   const result = pre + parts.map((s) => s.text).join('');
-  const read = splitByH1(result);
+  const read = splitByCity(result, order);
   if (
     read.uncertain ||
     read.openFence ||
diff --git a/src/lib/opportunities.ts b/src/lib/opportunities.ts
index 9773643544d21289cc788c2dcbb898d25fed339d..f102683bfd679aeebc573dc0d04876259d81d2d6 100644
--- a/src/lib/opportunities.ts
+++ b/src/lib/opportunities.ts
@@ -124,14 +124,15 @@ function destinationFor(
   const candidates = opps.filter((o) => !NUMBERED.test(o.city) && destinationName(o.city) === city);
   const country = destinationName(row.country);
   const exact = candidates.find((o) => destinationName(o.country) === country);
-  if (exact) return exact;
+  // Filling a blank country would reinterpret every trip linked to that destination.
+  if (exact || country) return exact;
   const countries = new Set(
     [...candidates, ...context.filter((r) => destinationName(r.city) === city)]
       .map((r) => destinationName(r.country))
       .filter(Boolean),
   );
   if (countries.size !== 1) return undefined;
-  return country ? candidates.find((o) => !destinationName(o.country)) : candidates[0];
+  return candidates[0];
 }
 
 /** A newer quote refreshes the same services, leaving alternatives side by side. */
@@ -209,7 +210,6 @@ export async function addFinderRows(rows: ParsedRow[]): Promise<AddResult> {
         }
       }
       opp.options = options;
-      if (!opp.country && group[0].country?.trim()) opp.country = group[0].country.trim();
       await db.opportunities.put({ ...opp, updatedAt: Date.now() });
     }
   });
diff --git a/src/lib/options.ts b/src/lib/options.ts
index 3815d8a8fed1d00e14e968b89daf8d1d2d9844b0..43c1b8ada2d1bbc8119378aa7b5661fd3ab93a59 100644
--- a/src/lib/options.ts
+++ b/src/lib/options.ts
@@ -234,16 +234,22 @@ function fromTabView(src: string): string | null {
  * Read a saved delimited table, including cells framed by quotes. The raw
  * numbered clipboard view has its own row boundary and bypasses quoting.
  */
-function tableRows(src: string, delimiter: string, numberedCsv = false): { rows: string[][]; tabs: number } {
+function tableRows(
+  src: string,
+  delimiter: string,
+  numberedCsv = false,
+): { rows: string[][]; tabs: number } {
   const rows: string[][] = [];
   let row: string[] = [];
   let cell = '';
   let quoted = false;
+  let closedQuote = false;
   let fresh = true; // nothing of this cell read yet
   let tabs = 0;
   const endCell = () => {
     row.push(cell.trim());
     cell = '';
+    closedQuote = false;
     fresh = true;
   };
   let line = 1;
@@ -268,8 +274,10 @@ function tableRows(src: string, delimiter: string, numberedCsv = false): { rows:
       if (ch === '"' && src[i + 1] === '"') {
         cell += '"';
         i += 1;
-      } else if (ch === '"') quoted = false;
-      else cell += ch;
+      } else if (ch === '"') {
+        quoted = false;
+        closedQuote = true;
+      } else cell += ch;
     } else if (ch === '"' && fresh) {
       quoted = true;
       fresh = false;
@@ -277,15 +285,21 @@ function tableRows(src: string, delimiter: string, numberedCsv = false): { rows:
     else if (ch === '\n') {
       endRow();
     } else {
+      if (numberedCsv && (closedQuote || ch === '"'))
+        throw new OptionParseError(
+          `Line ${line} of that copy has an invalid quoted cell. Pick the .csv file the search saved.`,
+        );
       cell += ch;
       fresh = false;
     }
     if (ch === '\n') line += 1;
   }
-  if (quoted)
-    throw new OptionParseError(
-      'A quotation mark in that table is never closed, so its rows cannot be told apart. Pick the .csv file the search saved instead.',
-    );
+  if (quoted) {
+    const reason = numberedCsv
+      ? `Line ${start} of that copy starts a quoted cell that never closes.`
+      : 'A quotation mark in that table is never closed, so its rows cannot be told apart.';
+    throw new OptionParseError(`${reason} Pick the .csv file the search saved instead.`);
+  }
   if (cell || row.length || !src.endsWith('\n')) endRow();
   return { rows: numberedCsv ? rows : rows.filter((r) => r.some((c) => c)), tabs };
 }
diff --git a/src/lib/stops.ts b/src/lib/stops.ts
index f6940e357e298ac07e29210b0084471ff042f5ae..6d6557f06a2c6107385be690623c28ddce02101d 100644
--- a/src/lib/stops.ts
+++ b/src/lib/stops.ts
@@ -447,12 +447,19 @@ function resolveCity(headingText: string, knownCities: string[]): string | undef
  * section — so two full plans pasted together both contribute — and falls back
  * to deeper non-section headings. Each candidate is tagged with `city`.
  */
-function extractFromBlock(sections: Section[], city: string | undefined): StopCandidate[] {
+function extractFromBlock(
+  sections: Section[],
+  city: string | undefined,
+  cityDepth: number,
+): StopCandidate[] {
   const out: StopCandidate[] = [];
 
   const routeIdxs: number[] = [];
   sections.forEach((s, i) => {
-    if (s.depth <= 2 && /^(?:(?:the|walking)\s+)?(?:route|stops|day-by-day|walk)\b/i.test(s.text))
+    if (
+      s.depth <= Math.max(2, cityDepth + 1) &&
+      /^(?:(?:the|walking)\s+)?(?:route|stops|day-by-day|walk)\b/i.test(s.text)
+    )
       routeIdxs.push(i);
   });
 
@@ -483,7 +490,7 @@ function extractFromBlock(sections: Section[], city: string | undefined): StopCa
 
   // Fallback: deepest-level headings that don't look like plan sections.
   if (out.length === 0) {
-    for (const depth of [3, 2]) {
+    for (const depth of cityDepth > 1 ? [cityDepth + 1] : [3, 2]) {
       const cands = sections
         .filter((s) => s.depth === depth && !NON_STOP.test(s.text) && !DAY_HEAD.test(s.text))
         .map((s) => ({ ...toCandidate(s.text, s.body), city }));
@@ -502,41 +509,29 @@ function extractFromBlock(sections: Section[], city: string | undefined): StopCa
  *
  * Preferred shape (what the research-prompt builder asks Claude for): a
  * `## Route` section where every stop is a `###` heading with its notes below.
- * For multi-city trips the plan is split into `# <City>` blocks (one per city,
- * possibly generated in separate phases and pasted together) and every block is
- * scanned, so no city is ever dropped. Falls back to deeper headings that don't
- * look like plan sections. Misreads are edited by hand.
+ * Every city block is scanned, including returning visits and older headings.
+ * Falls back to deeper headings that don't look like plan sections.
  */
 export function extractStopsFromPlan(
   planText: string,
   knownCities: string[] = [],
 ): StopCandidate[] {
-  const sections = extractSections(planText);
-  if (sections.length === 0) return [];
-
+  const sections = extractSections(planText, knownCities);
   const candidates: StopCandidate[] = [];
-
-  if (sections.some((s) => s.depth === 1)) {
-    // Split into `# <City>` blocks; content before the first h1 is city-less.
-    let currentCity: string | undefined;
-    let block: Section[] = [];
-    const flush = () => {
-      if (block.length) candidates.push(...extractFromBlock(block, currentCity));
+  let city: string | undefined;
+  let cityDepth = 0;
+  let block: Section[] = [];
+  for (const section of sections) {
+    if (section.cityHeading !== undefined) {
+      candidates.push(...extractFromBlock(block, city, cityDepth));
+      city = resolveCity(section.cityHeading, knownCities);
+      cityDepth = section.depth;
       block = [];
-    };
-    for (const s of sections) {
-      if (s.depth === 1) {
-        flush();
-        currentCity = resolveCity(s.text, knownCities);
-      } else {
-        block.push(s);
-      }
+    } else {
+      block.push(section);
     }
-    flush();
-  } else {
-    candidates.push(...extractFromBlock(sections, undefined));
   }
-
+  candidates.push(...extractFromBlock(block, city, cityDepth));
   return candidates.filter((c) => c.name.length > 0);
 }
 
diff --git a/tests/e2e/opportunities.spec.ts b/tests/e2e/opportunities.spec.ts
index e9f89b23219e7a717274e4b4c2b499431ea50d35..c8bb075b5a53851d033d5d93b6b0d652f3782704 100644
--- a/tests/e2e/opportunities.spec.ts
+++ b/tests/e2e/opportunities.spec.ts
@@ -340,6 +340,11 @@ test('a Finder preview preserves literal quotes and refuses an unmarked clipboar
   await read.click();
   await expect(sheet.getByRole('alert')).toContainText(/Line 3.*cells/);
   await expect(sheet.locator('.finder-row')).toHaveCount(0);
+  const other = row.replace('Testhaven', 'Another city');
+  await table.fill(`\t${header}\n1\t${row}"clipped note\n2\t${other}"valid note"`);
+  await read.click();
+  await expect(sheet.getByRole('alert')).toContainText(/Line 3.*invalid quoted cell/);
+  await expect(sheet.locator('.finder-row')).toHaveCount(0);
   await table.fill(copy);
   await read.click();
   await expect(sheet.locator('.finder-row')).toContainText('Testhaven');
@@ -2058,3 +2063,63 @@ test('earlier Finder destinations stay usable and repeat imports refresh the cle
   expect(after.trips).toEqual(afterChoice.trips);
   expect(after.settings).toEqual(afterChoice.settings);
 });
+
+test('Finder imports cannot supply country evidence for an earlier completed trip', async ({ page }) => {
+  await page.addInitScript(() =>
+    Object.defineProperty(navigator, 'clipboard', {
+      value: { writeText: async (text: string) => { (window as any).copiedPrompt = text; } },
+    }),
+  );
+  await page.goto('/');
+  const known = ROWS.split('\n')[2].replace('Nantes,France,', 'Valencia,Spain,');
+  const copy = `\t${HEAD}\n1\t${known}`;
+  const before = await page.evaluate(async (copy) => {
+    const { db } = await import('/src/lib/db.ts');
+    const { parseFinderCsv } = await import('/src/lib/options.ts');
+    const { chooseOption } = await import('/src/lib/opportunities.ts');
+    const option = parseFinderCsv(copy).rows[0].option;
+    const source = { id: 'old', city: 'Valencia', options: [option], createdAt: 1 };
+    await db.opportunities.bulkPut([
+      source,
+      { ...source, id: 'es', city: '1\tValencia', country: 'Spain' },
+      { ...source, id: 've', city: '2\tValencia', country: 'Venezuela' },
+    ]);
+    const { tripId } = await chooseOption(source, option);
+    const leg = (await db.cities.where('tripId').equals(tripId).toArray())[0];
+    await db.cities.update(leg.id, { tz: 'America/Caracas', currency: 'VES' });
+    await db.trips.update(tripId, { status: 'done' });
+    return await db.opportunities.get(source.id);
+  }, copy);
+
+  const prompt = async (id: string, wording: string) => {
+    await page.goto(`/#/opp/${id}`);
+    await page.getByRole('button', { name: 'Copy a prompt' }).click();
+    expect(await page.evaluate(() => (window as any).copiedPrompt)).toContain(wording);
+  };
+  const unconfirmed = 'There is no confirmed previous visit to Valencia';
+  await prompt('old', 'I have been to Valencia before');
+  await prompt('es', unconfirmed);
+
+  await page.goto('/');
+  await page.getByRole('button', { name: 'Add a finder search' }).click();
+  const sheet = page.locator('dialog[open]');
+  await sheet.locator('summary', { hasText: 'Or paste the table' }).click();
+  await sheet.getByLabel('Finder table').fill(copy);
+  await sheet.getByRole('button', { name: 'Read the table' }).click();
+  await expect(sheet.locator('.finder-row')).toContainText('Valencia');
+  await expect(sheet.getByText(/Already listed/)).toHaveCount(0);
+  await sheet.getByRole('button', { name: 'Add 1', exact: true }).click();
+  await expect(sheet).toHaveCount(0);
+
+  await prompt('es', unconfirmed);
+  await prompt('ve', unconfirmed);
+  await prompt('old', 'I have been to Valencia before');
+  const after = await page.evaluate(async () => {
+    const { db } = await import('/src/lib/db.ts');
+    const destinations = await db.opportunities.toArray();
+    return { original: destinations.find((o) => o.id === 'old'), fresh: destinations.find((o) => o.city === 'Valencia' && o.country === 'Spain') };
+  });
+  expect(after.original).toEqual(before);
+  expect(after.fresh?.id).toBeTruthy();
+  await prompt(after.fresh!.id, unconfirmed);
+});
diff --git a/tests/e2e/plan-capture-revision.spec.ts b/tests/e2e/plan-capture-revision.spec.ts
index 11ab35ff4ce1e080901e981fe913a20b79b1d407..7ef4d876e8ec811a98308b0f31fd899784266b4b 100644
--- a/tests/e2e/plan-capture-revision.spec.ts
+++ b/tests/e2e/plan-capture-revision.spec.ts
@@ -778,22 +778,23 @@ test("an explicitly scoped revision preserves every other city's plan and Stops"
 });
 
 /** Verona then Tirana; Tirana hand-ordered, with a visit, a booking reference, a note and a Moment. */
-async function seedVeronaTirana(page: import('@playwright/test').Page) {
-  return page.evaluate(async () => {
+async function seedVeronaTirana(page: import('@playwright/test').Page, tiranaDepth = 1) {
+  return page.evaluate(async (tiranaDepth) => {
     const load = (p: string) => import(/* @vite-ignore */ p);
     const { db } = await load('/src/lib/db.ts');
     const { createTrip, addCity } = await load('/src/lib/trips.ts');
     const st = await load('/src/lib/stops.ts');
     const { addMoment } = await load('/src/lib/moments.ts');
-    const planText =
+    const canonical =
       '# Verona\n## Route\n### Arena\nRoman arena\n### Castelvecchio\nBridge\n' +
       "# Tirana\n## Route\n### Pyramid\nConcrete\n### Bunk'Art\nBunker\n### Skanderbeg Square\nCentre";
+    const planText = tiranaDepth === 1 ? canonical : canonical.replace('# Tirana\n## Route', '## Tirana');
     const trip = await createTrip('custom');
     await addCity(trip, 'Verona', 'EUR');
     const tirana = await addCity(trip, 'Tirana', 'ALL');
     await db.trips.update(trip, { planText });
     const legs = await db.cities.where('tripId').equals(trip).sortBy('order');
-    await st.importStopsFromPlan(trip, planText, [], legs);
+    await st.importStopsFromPlan(trip, canonical, [], legs);
     const rows = await db.stops.where('tripId').equals(trip).sortBy('order');
     const at = (n: string) => rows.find((s: any) => s.name === n);
     await st.updateStop(at('Pyramid').id, {
@@ -814,7 +815,7 @@ async function seedVeronaTirana(page: import('@playwright/test').Page) {
       ['Arena', 'Castelvecchio', 'Skanderbeg Square', 'Pyramid', "Bunk'Art"].map(at),
     );
     return { trip, tirana, moment, pyramid: at('Pyramid').id, planText };
-  });
+  }, tiranaDepth);
 }
 
 /** A trip's plan text, and its Stops in order with everything but ids and stamps. */
@@ -842,8 +843,8 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   page,
 }) => {
   await page.goto('/');
-  const viaPlan = await seedVeronaTirana(page);
-  const viaPrompt = await seedVeronaTirana(page);
+  const viaPlan = await seedVeronaTirana(page, 2);
+  const viaPrompt = await seedVeronaTirana(page, 2);
   const before = await tripState(page, viaPlan.trip);
   const paste =
     'Here is the revised Verona plan.\n# Verona\n## Route\n### Castelvecchio\nBridge at dusk\n### Arena\nRoman arena\n### San Zeno\nBasilica';
@@ -873,7 +874,9 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
       },
       [plan, city] as const,
     );
-  expect(await block(after.planText, 'Tirana')).toBe(await block(before.planText, 'Tirana'));
+  const tiranaText = before.planText.slice(before.planText.indexOf('## Tirana'));
+  expect(after.planText.endsWith(tiranaText)).toBe(true);
+  expect(await block(after.planText, 'Tirana')).toBe(tiranaText);
   const tirana = (s: { city: string | null }) => s.city === 'Tirana';
   expect(after.stops.filter(tirana)).toEqual(before.stops.filter(tirana));
   expect(after.stops.filter(tirana).map((s) => s.name)).toEqual([
@@ -882,7 +885,7 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
     "Bunk'Art",
   ]);
   const headings = after.planText.split('\n').filter((l) => /^#\s/.test(l));
-  expect(headings).toEqual(['# Verona', '# Tirana']);
+  expect(headings).toEqual(['# Verona']);
   expect(after.planText).toContain('Here is the revised Verona plan.');
   expect(after.stops.filter((s) => s.city === 'Verona').map((s) => [s.name, s.offPlan])).toEqual([
     ['Castelvecchio', false],
@@ -916,6 +919,7 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   await selection.selectOption({ label: "Verona's plan" });
   for (const answer of [
     '# Tirana\n## Route\n### Pyramid',
+    '## Tirana\n### Pyramid',
     '   # Tirana\n## Route\n### Market',
     'Tirana\n=====\n## Route\n### Market',
     '# VERONA / tirana\n## Route\n### Arena',
@@ -995,7 +999,7 @@ test('re-pasting a lost city brings its kept-off-route places back with their vi
   await page.evaluate(async (id) => {
     const { db } = await import('/src/lib/db.ts');
     const stop = (await db.stops.get(id))!;
-    await db.stops.update(id, { cityId: null, planSource: { ...stop.planSource!, city: 'Day 1 in Tirana' } });
+    await db.stops.update(id, { cityId: null, planSource: { ...stop.planSource!, city: 'Day 1 in TiranaWeekend' } });
   }, ids.pyramid);
   const lost = await tripState(page, ids.trip);
   expect(lost.planText).not.toContain('# Tirana');
@@ -1100,6 +1104,27 @@ test('the city paste keeps its target and saved base through concurrent edits',
   expect((await tripState(page, stale.trip)).planText).toBe(updated);
   await sheet.getByRole('button', { name: 'Cancel' }).click();
 
+  await page.goto(`/#/trip/${stale.trip}/plan`);
+  await page.getByRole('button', { name: 'Edit plan' }).click();
+  const editor = page.getByLabel('Itinerary (Markdown)');
+  const draft = updated.replace('New on the other device', 'My unsaved draft');
+  await editor.fill(draft);
+  await page.goto(`/#/trip/${stale.trip}/stops`);
+  const newest = updated.replace('New on the other device', 'A second sync');
+  await page.evaluate(async ([id, planText]) => {
+    const { db } = await import('/src/lib/db.ts');
+    await db.trips.update(id, { planText });
+  }, [stale.trip, newest] as const);
+  const afterSync = await tripState(page, stale.trip);
+  await page.goto(`/#/trip/${stale.trip}/plan`);
+  await page.getByRole('button', { name: 'Edit plan' }).click();
+  await expect(editor).toHaveValue(draft);
+  await expect(page.getByRole('alert')).toContainText('The saved plan changed');
+  await expect(page.getByRole('button', { name: /^Review Stops/ })).toBeDisabled();
+  await page.getByRole('button', { name: 'Discard draft and load saved plan' }).click();
+  await expect(editor).toHaveValue(newest);
+  expect(await tripState(page, stale.trip)).toEqual(afterSync);
+
   // Places imported before the trip had legs, from a plan with no city
   // heading, keep no leg and no city: a named answer keeps the visited one.
   const legacy = (legs: string[]) =>
@@ -1169,7 +1194,7 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page) {
   page.on('pageerror', (e) => errors.push(e.message));
   await page.goto('/');
   const viennaA = '# A morning in Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
-  const viennaB = '# Vienna2027, day two\n## Prater\nWheel\n## Hofburg\nPalace';
+  const viennaB = '# ViennaWeekend, day two\n## Prater\nWheel\n## Hofburg\nPalace';
   const { trip, legs } = await page.evaluate(async (planText) => {
     const load = (p: string) => import(/* @vite-ignore */ p);
     const { db } = await load('/src/lib/db.ts');
@@ -1252,12 +1277,12 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page) {
   const route = await page.evaluate(async (trip) => {
     const { db } = await import(/* @vite-ignore */ '/src/lib/db.ts');
     const stops = await db.stops.where('tripId').equals(trip).sortBy('order');
-    return stops.filter((s: any) => !s.offPlan).map((s: any) => [s.name, s.cityId]);
+    return stops.filter((s: any) => !s.offPlan).map((s: any) => [s.name, s.cityId, s.planSource?.city]);
   }, trip);
   expect(route).toEqual([
-    ['Belvedere', legs[0]], ['Naschmarkt', legs[0]],
-    ['Fortress', legs[1]], ['Mirabell', legs[1]],
-    ['Prater', legs[2]], ['Hofburg', legs[2]], ['Cathedral', legs[3]],
+    ['Belvedere', legs[0], 'Vienna'], ['Naschmarkt', legs[0], 'Vienna'],
+    ['Fortress', legs[1], 'Salzburg'], ['Mirabell', legs[1], 'Salzburg'],
+    ['Prater', legs[2], 'Vienna'], ['Hofburg', legs[2], 'Vienna'], ['Cathedral', legs[3], 'Tours'],
   ]);
   const written = await page.evaluate(async (trip) => {
     const { db } = await import('/src/lib/db.ts');
diff --git a/tests/unit/headings.test.ts b/tests/unit/headings.test.ts
index 4e352325c6043db2de3aa72b24648c42a579bd3d..1282cb2ef8c58c5b9f74154ae95f9d409d452f08 100644
--- a/tests/unit/headings.test.ts
+++ b/tests/unit/headings.test.ts
@@ -167,6 +167,26 @@ describe('replaceCityBlock — paste one city at a time', () => {
     expect(() => replaceCityBlock('# Verona / Tirana2027\nPyramid', 'Verona', 'new', names)).toThrow();
   });
 
+  it('uses city ownership at every heading level while leaving route headings inside the city', () => {
+    const names = ['Verona', 'Tirana'];
+    const answer = '# Verona\n## Route\n### Verona Arena\nNew';
+    for (const heading of ['## Tirana', 'Tirana\n------', '### A day in Tirana', '#### TiranaWeekend']) {
+      const other = `${heading}\n##### Pyramid\nKeep this  \n`;
+      const base = `Overview\n\n# Verona\nOld\n\n${other}`;
+      const saved = replaceCityBlock(base, 'Verona', answer, names);
+      expect(saved).toBe(`Overview\n\n${answer}\n\n${other}`);
+      expect(cityBlock(saved, 'Tirana', names)).toBe(other.trimEnd());
+      expect(cityBlock(saved, 'Verona', names)).toBe(answer);
+      expect(() => replaceCityBlock(base, 'Verona', other, names)).toThrow(/Use one heading/);
+    }
+    for (const heading of ['## **Tirana**', '> ### Tirana', '## Verona / tiranaWeekend'])
+      expect(() => replaceCityBlock('# Verona\nOld', 'Verona', `${heading}\n### Pyramid`, names)).toThrow();
+    const ambiguous = '## Another morning in Tirana\nA walk by the river';
+    expect(() => replaceCityBlock(`# Verona\nOld\n${ambiguous}`, 'Verona', answer, names)).toThrow(/could belong/);
+    expect(() => replaceCityBlock('# Verona\nOld', 'Verona', `${answer}\n${ambiguous}`, names)).toThrow(/could belong/);
+    expect(() => replaceCityBlock(`# Verona\nOld\n${ambiguous}`, 'Tirana', 'Pyramid', names)).toThrow(/could already belong/);
+  });
+
   it('counts a city inside a longer one it names once', () => {
     expect(citiesNamed('Bologna Centrale at dawn', ['Bologna', 'Bologna Centrale'])).toEqual([
       'Bologna Centrale',
diff --git a/tests/unit/options.test.ts b/tests/unit/options.test.ts
index 9edba7fd6117266b1018cd54baa1984ec2653b04..160ec48b35dc872513302cfcb4032c045d598076 100644
--- a/tests/unit/options.test.ts
+++ b/tests/unit/options.test.ts
@@ -1018,6 +1018,11 @@ it('reads a finder copy with a row number and tab before each comma line', () =>
     .replace('"lands MXP, returns from MXP"', '"""Check"""');
   const quotedFile = [header, quotedFirst, commaCity].join('\n');
   const quotedTabView = `\t${header}\n1\t${quotedFirst}\n2\t${commaCity}\n`;
+  const clippedNote = `${first}"clipped note`;
+  const validNote = second.replace('"lands MXP, returns from MXP"', '"valid note"');
+  refuse(`\t${header}\n1\t${clippedNote}\n2\t${validNote}`, /Line 3.*quot.*Pick the \.csv/i);
+  refuse(`\t${header}\n1\t${first}"valid" extra`, /Line 2.*quot.*Pick the \.csv/i);
+  refuse(`\t${header}\n1\t${first}bare"quote`, /Line 2.*quot.*Pick the \.csv/i);
   const quotedCommaView = [
     ['', ...cells(header)],
     ['1', ...cells(quotedFirst)],
```

**Paths the rework touched:**

- `.prismatica/flows/proposals/consider-destinations-and-choose-trip.md`
- `.prismatica/flows/proposals/follow-stops-and-record-visits.md`
- `.prismatica/flows/proposals/research-and-revise-trip-plan.md`
- `README.md`
- `docs/iphone-mac-acceptance.md`
- `src/components/tabs/PlanTab.svelte`
- `src/lib/headings.ts`
- `src/lib/opportunities.ts`
- `src/lib/options.ts`
- `src/lib/stops.ts`
- `tests/e2e/opportunities.spec.ts`
- `tests/e2e/plan-capture-revision.spec.ts`
- `tests/unit/headings.test.ts`
- `tests/unit/options.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
2cc8770 Rework the four sealed plan and Finder findings

099a375 checked top-level ATX and Setext boundaries and tested a stale review that remained open. Share the rendered city layout across replacement, filters, prompts, needs and Stop extraction. Probe lower-level ATX and Setext, nested and formatted headings, and headings left ambiguous at the splice. Keep an Edit plan draft and its base together when reopening after sync. The named scoped revision and concurrent-edit journeys prove exact neighbouring text, preserved Stops and a blocked stale draft.

The earlier repeated-city test used a separated title and a numeric suffix. Recognise an attached capitalised qualifier in the same owner lookup used for old Stop sources. The named paste and recovery journeys check the filter, prompt, route provenance, plan needs and the original visited Stop and Moment. Yorktown and a longer recorded city name exercise the other side of the match.

The previous numbered Tab proof measured widths after tolerant CSV lexing. Require legal CSV quote transitions there before the row width check. The AC4 named test and Finder preview probe bare and trailing quotes, quoted multiline Notes and a clipped note followed by a valid destination.

The previous visit proof used an already known country. File a known-country result separately from a countryless destination, keeping exact matches on the ordinary refresh path. The named import and earlier-import journeys prove the old trip and original entries remain usable without retroactive country attribution. The preview, repeat refresh, option pair and destination-only links use their existing entry points.

The acceptance guide indexes the family and consumer tests.

46d43fa Record Plan, Stops and Finder rework in the Flow Report

6f156aa Refresh Plan, Stops and Finder Flow proposals

b33c0c6 Record final Prismatica Check for the Plan and Finder rework

The first run hit an IndexedDB error in the WebKit backup journey recovering deleted bytes from an older file leaves a newer unlink in place. It passed three isolated WebKit runs. Check passed all gates on the same implementation with the repository CI browser settings.
```

**Findings from the previous review:**

```json
[
  {
    "family": "Scoped plan text agrees with the reviewed scope and saved base",
    "summary": "P1. One-city Apply can delete a neighbouring city's saved Markdown under a level-two heading. The same review also accepts a level-two heading naming the wrong city in the pasted answer. A stale editor draft is discarded when Edit plan is reopened after the saved base changes.",
    "counterexample": "On Verona–Tirana, save # Verona with Arena, followed by ## Tirana and ### Pyramid. Review and apply Verona alone with a replacement Arena. The saved text loses the Tirana section while its leg-bound Stop remains. Paste ## Tirana and its route as the Verona answer to see Pyramid attributed to Verona. Separately, type an Edit plan draft, leave the tab, sync a different saved plan, then reopen Edit plan. The editor opens the new saved text and overwrites the old draft in session memory."
  },
  {
    "family": "Repeated-city plans remain readable and complete in every consumer",
    "summary": "P1. The revised heading matcher still drops headings the baseline recognised and excludes unassigned Stops carrying those labels from scoped recovery.",
    "counterexample": "On Vienna–Salzburg–Vienna, use # Vienna2027 for the first visit and # ViennaWeekend for the second. The current Plan filter and city prompt omit the second block from Vienna, and extraction assigns its Stop to ViennaWeekend. On Verona–Tirana with # TiranaWeekend as the only Tirana heading, the plan need is open and an unassigned visited Pyramid with that saved provenance is excluded when re-pasting Tirana, allowing a duplicate."
  },
  {
    "family": "Finder copies preserve fields and refuse stray tabs",
    "summary": "P2. Numbered Tab-view validation checks column count after CSV parsing, which still accepts text after a closing quote and can swallow a complete following destination into Notes.",
    "counterexample": "Number the header and first two data lines in tests/fixtures/reliability/finder-results.csv as a Tab-view copy. Append an opening quote and clipped note to Testhaven's empty Notes field, and set Examplia's Notes to the valid quoted value \"valid note\". Preview returns Testhaven only, with the Examplia line in its Notes and skipped equal to zero."
  },
  {
    "family": "Earlier Finder imports retain distinguishable records and genuine visit attribution",
    "summary": "P2. A later import can supply a formerly unknown country on a linked destination, which the research prompt retroactively treats as confirmed country evidence for completed trips.",
    "counterexample": "A completed Valencia trip has an America/Caracas leg and links to a clean Valencia destination with unknown country. Keep separate numbered Valencia entries for Spain and Venezuela. Import Valencia, Spain. The clean destination gains Spain, and the original Spanish entry's research prompt now claims a previous visit while the Venezuelan entry does not. No trip evidence changed."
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

## prepare-bookings-and-departures — truth-proposed

Rule actions read the stored legs. Reword and recovery editors retain their draft until saved or cancelled. Preparation and documents use a recorded start or a timely, confirmed ride.

## research-and-revise-trip-plan — truth-proposed

Plan review uses the rendered headings and checks the reassembled document. The Plan filter, city prompts, derived plan needs and Stop extraction share city ownership for lower-level and qualified headings. Reopening Edit plan after sync restores the draft and original base.

## consider-destinations-and-choose-trip — truth-proposed

Numbered Tab view validates quote boundaries and record width before preview. A known-country search files separately from a countryless destination so its linked visits keep their original evidence. The proposal also covers access to earlier imports and original option identity.

## follow-stops-and-record-visits — truth-proposed

Stop extraction and recovery recognise the same city blocks as the Plan filter, including return visits with older headings. The proposal retains the travel folding behaviour for planned rides and booked rides that meet the departure buffer.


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
+   Shows: The preview shows supported CSV and clipboard fields with literal quotes. Both numbered views reject clipped records. Numbered Tab view preserves quoted multiline Notes and names the physical line with invalid quoting. The Comma view offers the saved CSV or Tab view for damaged rows. Existing clean options are marked.
+   Changes: Import files selected rows under the clean city and recorded country. Repeating a search refreshes matching options and keeps their IDs and notes. A result with a known country goes to a separate clean destination when the existing destination has no country.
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
+   Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. City ownership can be expressed by top-level, lower-level or underlined headings. Conflicting headings, uncertain boundaries and repeated visits require corrected text or whole-trip review. The Plan filter and city prompts read both visits under qualified headings including attached years or capitalised qualifiers. Reopening Edit plan after a saved-plan change brings back the draft against its original base and offers to load the new saved plan.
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
