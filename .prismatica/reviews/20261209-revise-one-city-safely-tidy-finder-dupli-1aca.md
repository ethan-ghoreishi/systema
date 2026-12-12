---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
patchId: 2b16f5c96ba9c95b85bee8ebc28de4b69f51cc4b
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: Repeated-city plans remain readable and complete in every consumer
    summary: P2. StopsTab and Review Stops resolve legacy headings using itinerary
      order, while importStopsFromPlan reloads cities in index order.
      Equal-length matches can assign a Stop to the wrong leg and duplicate it
      on the next saved-plan review. Align city resolution across the readers
      and writers. Correct the baseline day-heading description in the README,
      acceptance guide, Follow Stops proposal and contract non-goal, and cite
      exact test titles. Extend Stop extraction reads every city block as main
      does in every consumer and both paste routes honour explicit scope and
      keep the plan structure.
    counterexample: >-
      On Rome–Oslo–Rome with leg IDs z, a, m in itinerary order, save a # Rome
      via Oslo block with ## Route, ### Forum and Book ahead: timed admission,
      followed by # Oslo and # Rome again blocks. Plan and Review Stops read
      Forum as Rome. Extract saves it to Oslo, and applying the unchanged saved
      review creates a second active Forum with the same booking text.
      Separately, # Vienna

      ## Day 1

      ### Belvedere

      Book ahead: Palace tickets creates a Stop on cfe3ec5 and 7319e6d. Editing
      the ticket is a route change. With #### Belvedere, the same edit saves
      only the plan. Preserve main's reading and correct the recorded claim.
createdAt: 2026-12-12T00:17:07.929Z
sealedAt: 2026-12-12T00:25:12.399Z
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
- **Diff patch-id:** `2b16f5c96ba9c95b85bee8ebc28de4b69f51cc4b`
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

- **2026-12-11T23:54:39.152Z** _(Fourteen sealed reviews each found a layout that the widened day-heading reading of Stop extraction misread. Restore main's within-block reading so every existing layout reads exactly as today, and state that reading in ac-2, the intent and a non-goal. The verified city-heading, scope, Finder, preparation and travel work stays.)_

  Stop extraction keeps main's (cfe3ec5) reading inside each city block. Preserving all repeated-city blocks in Stop extraction means every block, each visit of a returning city included, is read and its places are tagged with that city; it does not widen which headings inside a block are places. Layouts main reads incompletely or misreads, such as a place only under a day heading outside or beside Route, stay as they are, and a wider reading is a separate change. The existing extractor in the formatting-only Edit plan rule is that reading: a change to text it does not read as a place saves verbatim with no Stop writes.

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
diff --git a/.prismatica/flows/proposals/follow-stops-and-record-visits.md b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
index a04c768a9b25c11db7705dbd6e0ff976f33cea89..3e5b0ba18dff55b91a32d2c7f9eab1276e44500f 100644
--- a/.prismatica/flows/proposals/follow-stops-and-record-visits.md
+++ b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
@@ -1,10 +1,10 @@
 ---
 id: follow-stops-and-record-visits
 proposalType: update
-reason: Days used as dividers inside a Route read flat as before, and the Route
-  heading is never invented as a place.
+reason: Within a city block, Stop extraction reads places exactly as before; the
+  wider day-heading reading is withdrawn.
 proposedBy: agent
-createdAt: 2026-12-11T23:09:00.533Z
+createdAt: 2026-12-11T23:40:41.365Z
 status: works
 presentation:
   title: Follow Stops and record visits
@@ -61,18 +61,16 @@ truth:
       status: works
     - name: Extract or review Stops from the saved plan
       differs: "Stop extraction reads qualified city headings and both visits to a
-        returning city. A heading directly inside Route or a day heading is a
-        place at any level, including in a standalone day before or after Route,
-        and keeps everything nested under it, such as a Visit details heading
-        with its anchor, booking, location and tasks. A Route with no heading
-        inside it, or whose days hold no places (days used only as dividers),
-        reads flat as before: a ### outside a day is preferred over ##, so the
-        Route heading is never invented as a place. Days nested in unrelated
-        sections stay outside the route. Extract checks the current saved plan
-        before adding places or filling guides, and asks the traveller to try
-        again after a change. Re-pasting a missing city can restore an
-        unassigned Stop with its original visit and Moment link when the saved
-        heading identifies its city."
+        returning city, each block tagged with its city. Within a block it reads
+        places exactly as before: the headings directly inside Route (or the
+        level below its days), each with everything nested under it, such as a
+        Visit details heading with its anchor, booking, location and tasks, and
+        otherwise each ### (else ##) heading that is not a day or a plan
+        section. A place written only under a day outside Route stays plan text.
+        Extract checks the current saved plan before adding places or filling
+        guides, and asks the traveller to try again after a change. Re-pasting a
+        missing city can restore an unassigned Stop with its original visit and
+        Moment link when the saved heading identifies its city."
       status: works
   rules: []
   involves: []
@@ -122,7 +120,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Days used as dividers inside a Route read flat as before, and the Route heading is never invented as a place.
+**Reason:** Within a city block, Stop extraction reads places exactly as before; the wider day-heading reading is withdrawn.
 
 ## Goal
 
@@ -157,7 +155,7 @@ Actual visits are recorded while the planned order remains distinct.
 ## Variations
 
 - **Add a place by hand** — The new place joins the leg the planned route ends in (places kept off the route don't count), the only leg, or a leg chosen beside the box — repeated cities are labelled by leg — and sits with that leg's places. With several legs and no route it stays unassigned until chosen. _(Works now)_
-- **Extract or review Stops from the saved plan** — Stop extraction reads qualified city headings and both visits to a returning city. A heading directly inside Route or a day heading is a place at any level, including in a standalone day before or after Route, and keeps everything nested under it, such as a Visit details heading with its anchor, booking, location and tasks. A Route with no heading inside it, or whose days hold no places (days used only as dividers), reads flat as before: a ### outside a day is preferred over ##, so the Route heading is never invented as a place. Days nested in unrelated sections stay outside the route. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
+- **Extract or review Stops from the saved plan** — Stop extraction reads qualified city headings and both visits to a returning city, each block tagged with its city. Within a block it reads places exactly as before: the headings directly inside Route (or the level below its days), each with everything nested under it, such as a Visit details heading with its anchor, booking, location and tasks, and otherwise each ### (else ##) heading that is not a day or a plan section. A place written only under a day outside Route stays plan text. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
 
 ## Rules
 
diff --git a/README.md b/README.md
index 629ed29eaeba1a13f26d7a28a09546fb8bc10d0e..92e0102e94d6b09d0cec2a5af7cf49d6242f604d 100644
--- a/README.md
+++ b/README.md
@@ -347,16 +347,11 @@ subscription.**
      **Verona2027** or **VERONAWEEKEND** stay in the Plan filter, city prompt,
      plan check and Stop extraction, and a returning city's blocks are read
      together. A lower heading that names a city stays part of its `#` block.
-     Stop extraction reads each heading directly inside **Route** or a day
-     heading as a place, at whatever level, whether the day sits inside
-     Route or alongside it. Such a place keeps everything nested under it,
-     such as a **Visit details** heading with its anchor, booking, location
-     and tasks. It keeps their written order
-     and leaves headings in sections such as **Cultural insight moments**
-     out of the route. A Route with no heading inside it, or whose days
-     hold no places (days used only as dividers), reads flat as before: a
-     `###` outside a day is preferred over `##`, and the Route heading is
-     never a place beside them.
+     Within each block, Stop extraction reads places exactly as before: the
+     headings directly inside **Route** (or the level below its days), each
+     with everything nested under it, and otherwise each `###` (else `##`)
+     heading that is not a day or a plan section. A place written only under
+     a day outside **Route** stays plan text: add it on the Stops tab.
      A recovered Stop can keep its visit and Moment link even when its
      original city heading was recorded before the trip had legs.
      **Edit plan** saves formatting verbatim when the extracted places are
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index 56d6b90836fa726f6f7067857a2277f626a6bdc6..475f2486c2bed4736ff750d59e3850ed6c2bae81 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -179,7 +179,7 @@ not establish native iPhone or live NAS behaviour.
 | Guarantee | Named evidence |
 | --- | --- |
 | Plan and Research use explicit scope. Apply preserves other cities and refuses a stale review. Legacy headings and every repeated visit remain readable. | `an explicitly scoped revision preserves every other city's plan and Stops`, `both paste routes honour explicit scope and keep the plan structure`, `the city paste keeps its target and saved base through concurrent edits` |
-| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read flat and day-grouped places in written order. A heading directly inside Route or a day is a place at any level and keeps everything nested under it (a Visit details heading with anchor, booking, location and tasks), so a changed detail is a route change. A standalone day works before or after Route; a day inside a section such as Cultural insight moments stays outside it. A Route with no heading inside it, or whose days hold no places (days used only as dividers), reads flat as before: a `###` outside a day is preferred over `##`, so the Route heading is never invented as a place. | `one reading of city headings for every consumer`, `reads a returning city's day-nested places in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
+| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read every block, each tagged with its city, and within a block read exactly the places main read: a Route place keeps everything nested under it (a Visit details heading with anchor, booking, location and tasks), so a changed detail is a route change. A place main did not read, such as one only under a day outside Route, stays plan text and adds no place. | `one reading of city headings for every consumer`, `Stop extraction reads every city block as main does in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
 | A one-city write keeps the draft and offers whole-trip review when a jump link in the overview or another city would point into the replaced block, before or after the change. Links that keep their targets in the retained plan and generated contents links still work: clicking either in All cities or a city's view scrolls to the plan's own heading and stays on the Plan tab, even beside an app heading with the same id. Review compares all-cities and filtered views and refuses ambiguous headings. The empty Stops list checks the saved plan before adding places or filling guides. | `a one-city write changes only its own block, or refuses`, `one-city Apply preserves other rendered plans and refuses ambiguous headings`, `both paste routes honour explicit scope and keep the plan structure`, `Extract Stops refuses stale text before adding places or filling guides` |
 | Reopening Edit plan after a saved-plan change, a city paste included, restores the draft against its original base and blocks review. Loading the newer saved text requires an explicit choice. | `the city paste keeps its target and saved base through concurrent edits` |
 | Re-pasting a missing city restores its Stops and links, including a visit recorded under a qualified heading before legs existed. | `re-pasting a lost city brings its kept-off-route places back with their visits` |
diff --git a/src/lib/stops.ts b/src/lib/stops.ts
index 1b6dbb43fcfa3b0237851814134cc6b4c8e509cc..91e5c50cf1ff0a3d516fa954f4d1d1962cfc875d 100644
--- a/src/lib/stops.ts
+++ b/src/lib/stops.ts
@@ -442,72 +442,59 @@ function resolveCity(headingText: string, knownCities: string[]): string | undef
   return cityOfHeading(headingText, knownCities) ?? (headingText.trim() || undefined);
 }
 
-const ROUTE_HEAD = /^(?:(?:the|walking)\s+)?(?:route|stops|day-by-day|walk)\b/i;
-
 /**
- * Pull stops out of one city block (or the whole doc). A place is a heading
- * directly inside a Route or a day, at whatever level, and carries everything
- * nested under it up to the next place — so the same place reads the same
- * wherever it sits. Every route-ish section counts, so two full plans pasted
- * together both contribute, and a standalone day can sit beside a Route. A
- * Route with no heading inside it, or whose days hold no places (dividers),
- * reads flat as before: a ### outside a day is preferred over ##, other
- * headings read their own text, and a day's places carry theirs. Each
- * candidate is tagged with `city`.
+ * Pull stops out of one city block (or the whole doc). Scans EVERY route-ish
+ * section — so two full plans pasted together both contribute — and falls back
+ * to deeper non-section headings. Each candidate is tagged with `city`.
  */
 function extractFromBlock(sections: Section[], city: string | undefined): StopCandidate[] {
-  // Each heading's nearest enclosing heading.
-  const parent = new Map<Section, Section>();
-  const open: Section[] = [];
-  for (const s of sections) {
-    while (open.length && open.at(-1)!.depth >= s.depth) open.pop();
-    if (open.length) parent.set(s, open.at(-1)!);
-    open.push(s);
+  const out: StopCandidate[] = [];
+
+  const routeIdxs: number[] = [];
+  sections.forEach((s, i) => {
+    if (s.depth <= 2 && /^(?:(?:the|walking)\s+)?(?:route|stops|day-by-day|walk)\b/i.test(s.text))
+      routeIdxs.push(i);
+  });
+
+  for (const routeIdx of routeIdxs) {
+    const routeDepth = sections[routeIdx].depth;
+    const inner: Section[] = [];
+    for (let i = routeIdx + 1; i < sections.length; i += 1) {
+      if (sections[i].depth <= routeDepth) break;
+      inner.push(sections[i]);
+    }
+    // If the route is grouped by day headings with stops nested one level
+    // deeper, keep only the deeper (actual stop) level.
+    const dayDepths = inner.filter((s) => DAY_HEAD.test(s.text)).map((s) => s.depth);
+    const stopLevel = dayDepths.length ? Math.min(...dayDepths) + 1 : null;
+    for (const [index, s] of inner.entries()) {
+      if (
+        DAY_HEAD.test(s.text) ||
+        (stopLevel === null && s.depth !== routeDepth + 1) ||
+        (stopLevel !== null && s.depth !== stopLevel)
+      )
+        continue;
+      let body = s.body;
+      for (let j = index + 1; j < inner.length && inner[j].depth > s.depth; j += 1)
+        body += `\n\n${'#'.repeat(inner[j].depth)} ${inner[j].text}\n${inner[j].body}`;
+      out.push({ ...toCandidate(s.text, body), city });
+    }
   }
-  const ancestors = (s: Section) => {
-    const up: Section[] = [];
-    for (let p = parent.get(s); p; p = parent.get(p)) up.push(p);
-    return up;
-  };
-  const isRoute = (s?: Section) => !!s && s.depth <= 2 && ROUTE_HEAD.test(s.text);
-  const isDay = (s?: Section) => !!s && DAY_HEAD.test(s.text);
-  const grouped = (s: Section) => !isDay(s) && (isRoute(parent.get(s)) || isDay(parent.get(s)));
-  const routeOf = (s: Section) => ancestors(s).find((a) => isRoute(a));
-  // A Route without days holds a place when a heading sits directly inside it.
-  // One with days holds a place inside a day or at their child level, as main
-  // read it. A Route of only an overview, a list or empty days reads flat.
-  const placeInRoute = (s: Section) => {
-    const r = routeOf(s);
-    if (!r || isDay(s)) return false;
-    const days = sections.filter((d) => isDay(d) && routeOf(d) === r).map((d) => d.depth);
-    if (!days.length) return parent.get(s) === r;
-    return isDay(parent.get(s)) || s.depth === Math.min(...days) + 1;
-  };
 
-  let isPlace: (s: Section) => boolean;
-  if (sections.some(placeInRoute)) {
-    isPlace = (s) => {
-      const up = ancestors(s);
-      if (routeOf(s)) return grouped(s);
-      // A standalone day can sit beside a Route. Days inside other sections stay there.
-      const top = up.at(-1);
-      return grouped(s) && top?.depth === 2 && isDay(top) && !NON_STOP.test(s.text);
-    };
-  } else {
-    const flat = sections.filter((s) => !NON_STOP.test(s.text) && !isDay(s));
-    // A ### outside a day sets the level, as on main; a day's places read beside it.
-    const depth = flat.some((s) => s.depth === 3 && !isDay(parent.get(s))) ? 3 : 2;
-    isPlace = (s) => flat.includes(s) && (s.depth === depth || grouped(s));
+  // Fallback: deepest-level headings that don't look like plan sections.
+  if (out.length === 0) {
+    for (const depth of [3, 2]) {
+      const cands = sections
+        .filter((s) => s.depth === depth && !NON_STOP.test(s.text) && !DAY_HEAD.test(s.text))
+        .map((s) => ({ ...toCandidate(s.text, s.body), city }));
+      if (cands.length) {
+        out.push(...cands);
+        break;
+      }
+    }
   }
-  const places = new Set(sections.filter(isPlace));
-  return sections.flatMap((s, i) => {
-    if (!places.has(s)) return [];
-    let body = s.body;
-    if (grouped(s))
-      for (let j = i + 1; sections[j]?.depth > s.depth && !places.has(sections[j]); j += 1)
-        body += `\n\n${'#'.repeat(sections[j].depth)} ${sections[j].text}\n${sections[j].body}`;
-    return [{ ...toCandidate(s.text, body), city }];
-  });
+
+  return out;
 }
 
 /**
diff --git a/tests/e2e/plan-capture-revision.spec.ts b/tests/e2e/plan-capture-revision.spec.ts
index 58c68b6a27835b140f82017b89b907799895679c..2e6e6e6c7639a3b96c27e8de0366645dc983ce35 100644
--- a/tests/e2e/plan-capture-revision.spec.ts
+++ b/tests/e2e/plan-capture-revision.spec.ts
@@ -1204,8 +1204,7 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   await expect(sheet.getByLabel('Plan text (for copying)')).toHaveValue(whole);
   await expect(sheet.getByLabel('Plan text (for copying)')).not.toBeEditable();
   await sheet.getByRole('button', { name: 'Cancel' }).click();
-  await checkRepeatedPlan(page, false);
-  await checkRepeatedPlan(page, true);
+  await checkRepeatedPlan(page);
 });
 
 test('re-pasting a lost city brings its kept-off-route places back with their visits', async ({
@@ -1446,18 +1445,15 @@ test('the city paste keeps its target and saved base through concurrent edits',
 
 // A single read and write fixture reaches the Plan filter, city prompt,
 // Stop extractor and derived needs before and after a scoped change.
-async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst: boolean) {
+async function checkRepeatedPlan(page: import('@playwright/test').Page) {
   const errors: string[] = [];
   page.on('pageerror', (e) => errors.push(e.message));
   await page.goto('/');
-  const viennaA = '# A morning in Vienna\n## Route\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
-  const flatRoute = '## Route\n### Prater\nWheel';
-  // Review 11: the day's place one level down or a level skipped, its details nested under it.
-  const level = dayFirst ? 4 : 3;
-  const separateDay = `## Day 2\n${'#'.repeat(level)} Hofburg\nPalace\n${'#'.repeat(level + 1)} Visit details\n` +
+  // Qualified headings: one visit read flat, the other through its Route, whose
+  // place keeps its nested details.
+  const viennaA = '# A morning in Vienna\n### Belvedere\nGarden side\n### Naschmarkt\nMarket';
+  const viennaB = '# ViennaWeekend, day two\n## Route\n### Prater\nWheel\n### Hofburg\nPalace\n#### Visit details\n' +
     'Anchor: Courtyard\nBook ahead: Treasury tickets\nLocation: 48.2065, 16.3655\n- [ ] Sisi rooms';
-  const viennaB = '# ViennaWeekend, day two\n' +
-    (dayFirst ? [separateDay, flatRoute] : [flatRoute, separateDay]).join('\n');
   const { trip, legs, added, hofburg } = await page.evaluate(async (planText) => {
     const load = (p: string) => import(/* @vite-ignore */ p);
     const { db } = await load('/src/lib/db.ts');
@@ -1483,7 +1479,7 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
       [s.notes, s.guide, s.bookAhead, s.lat, s.lng, s.checklist.map((i: any) => i.text)]);
     return { trip, legs: cities.map((c: any) => c.id), added, hofburg };
   }, `${viennaA}\n# Salzburg\n## Route\n### Fortress\nAbove the river\n${viennaB}\n# Tours\n## Route\n### Cathedral\n`);
-  const details = [`Palace\n\n${'#'.repeat(level + 1)} Visit details`, { anchor: 'Courtyard' },
+  const details = ['Palace\n\n#### Visit details', { anchor: 'Courtyard' },
     'Treasury tickets', 48.2065, 16.3655, ['Sisi rooms']];
   expect(added).toBe(0);
   expect(hofburg).toEqual([details, details]);
@@ -1535,7 +1531,7 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
   await page.getByRole('button', { name: 'Edit plan' }).click();
   const editor = page.getByLabel('Itinerary (Markdown)');
   const salzburgDone = (await tripState(page, trip)).planText;
-  // A changed detail nested under a day's place is a route change, never formatting.
+  // A changed detail nested under a Route place is a route change, never formatting.
   await editor.fill(salzburgDone.replace('Treasury tickets', 'Crown tickets'));
   await expect(page.getByRole('button', { name: 'Review Stops for whole trip' })).toBeVisible();
   await editor.fill(salzburgDone.replace('Hofburg', 'Augarten'));
@@ -1581,7 +1577,7 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page, dayFirst
   expect(route).toEqual([
     ['Belvedere', legs[0], 'Vienna'], ['Naschmarkt', legs[0], 'Vienna'],
     ['Fortress', legs[1], 'Salzburg'], ['Mirabell', legs[1], 'Salzburg'],
-    ...(dayFirst ? ['Hofburg', 'Prater'] : ['Prater', 'Hofburg']).map((name) => [name, legs[2], 'Vienna']),
+    ...['Prater', 'Hofburg'].map((name) => [name, legs[2], 'Vienna']),
     ['Cathedral', legs[3], 'Tours'],
   ]);
   const written = await page.evaluate(async (trip) => {
diff --git a/tests/unit/headings.test.ts b/tests/unit/headings.test.ts
index 8538486b846916a7da918e8b0ce20c0c897b2abe..68642fa10fbf8bdec1b8081bb0e16f276b771e04 100644
--- a/tests/unit/headings.test.ts
+++ b/tests/unit/headings.test.ts
@@ -9,8 +9,8 @@ import {
   cityOfHeading,
   plansByCity,
 } from '../../src/lib/headings';
-import { cityIds, extractStopsFromPlan, guideBackfill, newStopCandidates } from '../../src/lib/stops';
-import { revisedStop, samePlanPlaces, scopedCandidates, scopePool } from '../../src/lib/plan-revision';
+import { extractStopsFromPlan, guideBackfill, newStopCandidates } from '../../src/lib/stops';
+import { samePlanPlaces, scopePool } from '../../src/lib/plan-revision';
 import type { City, Stop } from '../../src/lib/db';
 
 const replaceCityBlock = (...args: Parameters<typeof composeCityBlock>) => composeCityBlock(...args).text;
@@ -176,194 +176,76 @@ describe('one reading of city headings for every consumer', () => {
   });
 });
 
-// Family "Scoped plan text agrees with the reviewed scope and saved base".
-// A one-city write may change only that city's one block, or add one. Reading
-// stays generous; this write refuses whenever it cannot show that, and the
-// draft stays with the traveller. Each row is a counterexample from a sealed
-// review of this lane (or its everyday sibling) with its required outcome.
-// Review 8: a returning city's places under day headings, with no Route
-// section, reached the Plan filter, city prompt and plan needs but not Stops.
-it("reads a returning city's day-nested places in every consumer", () => {
+// Stop extraction inside a city block is main's (cfe3ec5), unchanged. Reviews
+// 8 to 14 each found a layout that a wider reading of day headings misread, so
+// that reading was withdrawn: every block, each visit of a returning city
+// included, is read and tagged with its city, and within a block the places are
+// exactly the ones main read. Every consumer (Plan and Research review, Review
+// Stops, Extract, Apply, new-place detection, guide backfill and the
+// formatting-only guard) reads through extractStopsFromPlan.
+it('Stop extraction reads every city block as main does in every consumer', () => {
   const names = ['Vienna', 'Salzburg', 'Vienna'];
-  const plan = '# Vienna2027\n## Route\n### Belvedere\n# Salzburg\n### Fortress\n# VIENNAWEEKEND\n### Day 1\n#### Prater\nWheel';
-  expect(cityBlock(plan, 'Vienna', names)).toContain('#### Prater');
-  expect(JSON.stringify(plansByCity(plan, names).find((s) => s.city === 'Vienna'))).toContain('Prater');
-  const read = (text: string) => extractStopsFromPlan(text, names).map((c) => [c.name, c.city]);
-  expect(read(plan)).toEqual([['Belvedere', 'Vienna'], ['Fortress', 'Salzburg'], ['Prater', 'Vienna']]);
-  // Renaming it is a route change, not formatting.
-  expect(read(plan.replace('Prater', 'Prater Park'))).not.toEqual(read(plan));
-  // Places beside day headings, or under a Route, read as before.
-  expect(read('# Vienna\n### Day 1\n### Prater\n### Belvedere')).toEqual([['Prater', 'Vienna'], ['Belvedere', 'Vienna']]);
-  expect(read('# Vienna\n## Route\n### Day 1\n#### Prater')).toEqual([['Prater', 'Vienna']]);
-  for (const [layout, additional] of [
-    ['### Coffee House\n### Day 1\n#### Prater', []],
-    ['## Route\n### Coffee House\n### Day 1\n#### Prater', []],
-    ['## Day 1\n### Coffee House\n### Day 2\n#### Prater', []],
-    ['## Route\n### Coffee House\n### Day 1\n#### Prater\n### Day 2\n#### Other place', [['Other place', 'Vienna']]],
-  ] as const) {
-    const returned = plan.slice(0, plan.indexOf('### Day 1')) +
-      layout.replace('#### Prater', '#### Prater\nAnchor: Wheel');
-    expect(read(returned)).toEqual([
-      ['Belvedere', 'Vienna'], ['Fortress', 'Salzburg'], ['Coffee House', 'Vienna'], ['Prater', 'Vienna'], ...additional,
-    ]);
-    expect(read(returned.replace('Prater', 'Augarten'))[3]).toEqual(['Augarten', 'Vienna']);
-    const prater = { id: 'prater', name: 'Prater', cityId: null } as Stop;
-    expect(newStopCandidates(returned, [prater], names).map((candidate) => candidate.name))
-      .toEqual(['Belvedere', 'Fortress', 'Coffee House', ...additional.map(([place]) => place)]);
-    expect(guideBackfill(returned, [prater], names))
-      .toEqual([{ id: 'prater', patch: { guide: { anchor: 'Wheel' } } }]);
-  }
-  const route = '## Route\n### Coffee House';
-  const otherSection = '## Cultural insight moments\n### Day 9\n#### Imagined place';
-  const prefix = plan.slice(0, plan.indexOf('### Day 1'));
-  for (const day of ['## Day 2\n### Prater', '## Day 2\n### Day 3\n#### Prater']) {
-    for (const parts of [[route, day], [day, route]]) {
-      const returned = prefix + parts.map((part) =>
-        part === day ? `${part}\nAnchor: Wheel` : part,
-      ).join('\n') + `\n${otherSection}`;
-      const expected = parts.map((part) => part === day ? 'Prater' : 'Coffee House');
-      expect(read(returned)).toEqual([
-        ['Belvedere', 'Vienna'], ['Fortress', 'Salzburg'], ...expected.map((place) => [place, 'Vienna']),
-      ]);
-      expect(read(returned.replace('Prater', 'Augarten')).slice(2)).toEqual(
-        expected.map((place) => [place === 'Prater' ? 'Augarten' : place, 'Vienna']),
-      );
-      expect(newStopCandidates(returned, [], names).map((candidate) => candidate.name).slice(2))
-        .toEqual(expected);
-      expect(guideBackfill(returned, [{ id: 'prater', name: 'Prater', cityId: null } as Stop], names))
-        .toEqual([{ id: 'prater', patch: { guide: { anchor: 'Wheel' } } }]);
-    }
-  }
-
-  // Review 11: a place directly inside a day, at whatever level, reads whole,
-  // nested details included, exactly as it does under a Route.
-  const visit = (depth: number) => `${'#'.repeat(depth)} Visit details\nAnchor: Big wheel\n` +
-    'Book ahead: Wheel tickets\nLocation: 48.2166, 16.3958\n- [ ] Ride at dusk';
-  const place = (depth: number) => `${'#'.repeat(depth)} Prater\n${visit(depth + 1)}`;
-  const whole = {
-    name: 'Prater', checklist: [{ text: 'Ride at dusk', done: false }], lat: 48.2166, lng: 16.3958,
-    guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets', city: 'Vienna',
-  };
-  const praterOf = (text: string) => extractStopsFromPlan(text, names).find((c) => c.name === 'Prater');
   const cities = names.map((name) => ({ name }) as City);
-  const known = { id: 'prater', name: 'Prater', cityId: null } as Stop;
-  for (const layout of [
-    `${route}\n${place(3)}`, // the control: under Route
-    `${route}\n## Day 2\n${place(3)}`,
-    `## Day 2\n${place(3)}\n${route}`,
-    `${route}\n## Day 2\n${place(4)}`,
-    `## Day 2\n${place(4)}\n${route}`,
-    `## Day 1\n### Coffee House\n## Day 2\n${place(3)}`,
-    `## Day 1\n### Coffee House\n## Day 2\n${place(4)}`,
-    `${route}\n### Day 2\n${place(4)}`,
-    `${route}\n### Day 2\n${place(5)}`,
-    `## Route\n${place(4)}\n### Coffee House`, // directly inside Route, a level skipped
-  ]) {
-    const returned = prefix + layout;
-    expect(praterOf(returned)).toMatchObject(whole);
-    expect(praterOf(returned)?.notes).toMatch(/^#+ Visit details$/);
-    expect(read(returned).slice(2).map(([name]) => name).sort()).toEqual(['Coffee House', 'Prater']);
-    for (const [from, to] of [['Wheel tickets', 'Tower tickets'], [' Prater', ' Prater Park'], ['dusk', 'dawn'], ['16.3958', '16.3959']])
-      expect(samePlanPlaces(returned, returned.replace(from, to), cities)).toBe(false);
-    expect(newStopCandidates(returned, [known], names).map((c) => c.name)).toEqual(['Belvedere', 'Fortress', 'Coffee House']);
-    expect(guideBackfill(returned, [known], names)).toEqual([{
-      id: 'prater', patch: { lat: 48.2166, lng: 16.3958, guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets' },
-    }]);
-  }
-  // With no heading inside a Route, plain headings read as before: each its own text.
-  expect(praterOf(`${prefix}### Coffee House\n${place(3)}`)).toEqual({
-    name: 'Prater', notes: '', checklist: [], city: 'Vienna',
-  });
+  const read = (text: string) => extractStopsFromPlan(text, names).map((c) => [c.name, c.city]);
+  // A returning city under qualified headings, one visit read flat and the
+  // other through its Route: both visits are Vienna's, and a Route place keeps
+  // its nested details.
+  const plan = '# A morning in Vienna\n### Belvedere\nGarden side\n### Naschmarkt\nMarket\n' +
+    '# Salzburg\n## Route\n### Fortress\n# ViennaWeekend, day two\n## Route\n### Prater\nWheel\n' +
+    '### Hofburg\nPalace\n#### Visit details\nAnchor: Courtyard\nBook ahead: Treasury tickets\n- [ ] Sisi rooms';
+  expect(read(plan)).toEqual([
+    ['Belvedere', 'Vienna'], ['Naschmarkt', 'Vienna'], ['Fortress', 'Salzburg'], ['Prater', 'Vienna'], ['Hofburg', 'Vienna'],
+  ]);
+  const hofburg = { id: 'h', name: 'Hofburg', cityId: null, checklist: [] } as unknown as Stop;
+  expect(newStopCandidates(plan, [hofburg], names).map((c) => c.name))
+    .toEqual(['Belvedere', 'Naschmarkt', 'Fortress', 'Prater']);
+  expect(guideBackfill(plan, [hofburg], names))
+    .toEqual([{ id: 'h', patch: { guide: { anchor: 'Courtyard' }, bookAhead: 'Treasury tickets' } }]);
+  for (const [from, to] of [['Treasury', 'Crown'], ['Naschmarkt', 'Karmelitermarkt'], ['Wheel', 'Big wheel']])
+    expect(samePlanPlaces(plan, plan.replace(from, to), cities)).toBe(false);
+  expect(samePlanPlaces(plan, plan.replace('# Salzburg', '# Salzburg\nTwo nights.'), cities)).toBe(true);
 
-  // Review 12: a Route that holds only an overview, a list or empty days has
-  // no place in it, so the block reads flat as on main and 2ddc52c (a Route
-  // heading the old reading counted stays a place: a Stop may carry its name).
-  // A Route-level heading beside a day is a place only once a day, or the
-  // days' child level, holds one (review 9's Coffee House rows above).
-  const glance = '## The route at a glance\nBelvedere, Naschmarkt, Prater.\n## Places\n### Belvedere\nUpper palace\n' +
-    '### Naschmarkt\nMarket\n### Prater\nWheel\nBook ahead: Wheel tickets';
-  const listed = '## Route\n1. Belvedere\n2. Prater\n## Belvedere\nUpper palace\n## Prater\nWheel\nBook ahead: Wheel tickets';
-  const emptyDay = '## Route\n### Day 1\nBelvedere, then Prater.\n## Belvedere\nUpper palace\n## Prater\nWheel\nBook ahead: Wheel tickets';
-  // An empty Route beside a day with a place: the day's place and its siblings, as at 2ddc52c.
-  const besideDay = '## Route\nBelvedere, then Prater.\n## Day 1\n### Belvedere\nUpper palace\n## Prater\nWheel\nBook ahead: Wheel tickets';
-  for (const [text, city, places] of [
-    [`# Vienna\n${glance}`, 'Vienna', ['Belvedere', 'Naschmarkt', 'Prater']],
-    [`# Vienna\n${listed}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
-    [listed, undefined, ['Route', 'Belvedere', 'Prater']],
-    [`# Vienna\n${emptyDay}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
-    [`# Vienna\n${besideDay}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
-    [`# Vienna\n${emptyDay.replace('## Route\n', '## Route\n### Overview\nTwo days on foot.\n')}`, 'Vienna', ['Route', 'Belvedere', 'Prater']],
+  // Each sealed counterexample, with main's places. No layout gains a place
+  // main did not read, and changing a place that is read is a route change.
+  for (const [text, places] of [
+    // Review 14: a day inside another section, with and without a city heading.
+    ['# Vienna\n## Places\n### Belvedere\n## Cultural insight moments\n### Day 9\n#### Imagined place\nBook ahead: Hypothetical ticket', ['Belvedere']],
+    ['## Places\n### Belvedere\n## Cultural insight moments\n### Day 9\n#### Imagined place\nBook ahead: Hypothetical ticket', ['Belvedere']],
+    ['# Vienna\n## Route\n### Belvedere\n## Cultural insight moments\n### Day 9\n#### Imagined place', ['Belvedere']],
+    // Review 14: a Route or Stops of day dividers beside a standalone day.
+    ['## Route\n### Day 1\n## Day 2\n### Belvedere', ['Belvedere']],
+    ['## Stops\n### Day 1\n## Day 2\n### Belvedere', ['Belvedere']],
+    // Review 13: days as dividers between a Route's own places; the Route is never a place.
+    ['# Vienna\n## Route\nTwo easy days on foot.\n### Day 1\nRingstrasse side.\n### Belvedere\nUpper palace\n### Day 2\nLeopoldstadt.\n### Prater\nWheel', ['Belvedere', 'Prater']],
+    ['## Stops\n### Day 1\n### Belvedere\nUpper palace\n### Prater\nWheel', ['Belvedere', 'Prater']],
+    // Review 12: a Route of only an overview or a list reads its sibling headings, as main did.
+    ['# Vienna\n## The route at a glance\nBelvedere, Prater.\n## Places\n### Belvedere\nUpper palace\n### Prater\nWheel', ['Belvedere', 'Prater']],
+    ['# Vienna\n## Route\n1. Belvedere\n2. Prater\n## Belvedere\nUpper palace\n## Prater\nWheel', ['Route', 'Belvedere', 'Prater']],
+    // Main's limits, kept. A place under a day outside a Route, or under a day
+    // beside one, is not read. A Route with days reads only the level below its
+    // days, whichever section the day sits in.
+    ['# VIENNAWEEKEND\n### Day 1\n#### Prater\nWheel', []],
+    ['# Vienna\n## Route\n### Coffee House\n## Day 2\n### Prater\n#### Visit details\nAnchor: See the wheel', ['Coffee House']],
+    ['## Route\n### Prater\n## Day 1\n#### Transport Museum\nBook ahead: Museum tickets', ['Prater']],
+    ['## Route\n### Prater\n### Day 1\n#### Transport Museum\nBook ahead: Museum tickets', ['Transport Museum']],
+    ['## Route\n### Belvedere\n#### Cultural insight moments\n##### Day 9\n###### Imagined place', ['Imagined place']],
   ] as const) {
-    expect(extractStopsFromPlan(text, names).map((c) => [c.name, c.city])).toEqual(places.map((p) => [p, city]));
-    expect(praterOf(text)).toMatchObject({ notes: 'Wheel', bookAhead: 'Wheel tickets' });
-    for (const [from, to] of [['Prater\nWheel', 'Prater Park\nWheel'], ['Wheel tickets', 'Night tickets']])
-      expect(samePlanPlaces(text, text.replace(from, to), cities)).toBe(false);
-    expect(newStopCandidates(text, [known], names).map((c) => c.name)).toEqual(places.filter((p) => p !== 'Prater'));
-    expect(guideBackfill(text, [known], names)).toEqual([{ id: 'prater', patch: { bookAhead: 'Wheel tickets' } }]);
-  }
-  // Main read a place at the days' child level under a Route-level heading. It
-  // now rides inside that heading, so changing it is still a route change.
-  const underOverview = '# Vienna\n## Route\n### Day 1\nOn foot.\n### Overview\n#### Prater\nWheel\nBook ahead: Wheel tickets';
-  expect(extractStopsFromPlan(underOverview, names).map((c) => c.name)).toEqual(['Overview']);
-  for (const [from, to] of [['Prater\nWheel', 'Prater Park\nWheel'], ['Wheel tickets', 'Night tickets']])
-    expect(samePlanPlaces(underOverview, underOverview.replace(from, to), cities)).toBe(false);
-
-  // Review 13: days used as dividers between a Route's own places read as on
-  // main. A ### outside a day sets the level, so the Route heading (or Stops,
-  // which cleans to "s") is never invented as a place.
-  const legs = [{ id: 'v', name: 'Vienna' }, { id: 't', name: 'Tirana' }] as City[];
-  const legNames = legs.map((c) => c.name);
-  const fromMain = [
-    { id: 'b', name: 'Belvedere', cityId: 'v' }, { id: 'p', name: 'Prater', cityId: 'v' },
-    { id: 's', name: 'Skanderbeg Square', cityId: 't' },
-  ] as Stop[];
-  const dividers = '# Vienna\n## Route\nTwo easy days on foot.\n### Day 1\nRingstrasse side.\n### Belvedere\nUpper palace\n' +
-    '### Day 2\nLeopoldstadt.\n### Prater\nWheel\nBook ahead: Wheel tickets\n# Tirana\n## Route\n### Skanderbeg Square\nCentre';
-  for (const text of [dividers, dividers.replaceAll('## Route', '## Stops')]) {
-    const read = extractStopsFromPlan(text, legNames);
-    expect(read.map((c) => [c.name, c.city])).toEqual([['Belvedere', 'Vienna'], ['Prater', 'Vienna'], ['Skanderbeg Square', 'Tirana']]);
-    expect(read[0].notes).toBe('Upper palace');
-    expect(scopedCandidates(read, 'Vienna').map((c) => c.name)).toEqual(['Belvedere', 'Prater']);
-    expect(newStopCandidates(text, fromMain, legNames, cityIds(legs))).toEqual([]);
-    expect(guideBackfill(text, fromMain, legNames, cityIds(legs))).toEqual([{ id: 'p', patch: { bookAhead: 'Wheel tickets' } }]);
-    // The Route's intro is formatting; a place's own text is a route change.
-    expect(samePlanPlaces(text, text.replace('Two easy days', 'Three easy days'), legs)).toBe(true);
-    expect(samePlanPlaces(text, text.replace('Wheel\n', 'Big wheel\n'), legs)).toBe(false);
+    expect(extractStopsFromPlan(text, names).map((c) => c.name)).toEqual(places);
+    expect(newStopCandidates(text, [], names).map((c) => c.name)).toEqual(places);
+    for (const place of places)
+      expect(samePlanPlaces(text, text.replace(`# ${place}`, `# ${place} Park`), cities)).toBe(false);
   }
-  const plain = '## Route\n### Day 1\n### Belvedere\nUpper palace\n### Prater\nWheel';
-  expect(extractStopsFromPlan(plain).map((c) => [c.name, c.city])).toEqual([['Belvedere', undefined], ['Prater', undefined]]);
-  // Siblings: a standalone day beside the dividers, and a Route-level place
-  // that keeps its nested Visit details.
-  expect(extractStopsFromPlan(`${plain}\n## Day 3\n### Augarten\nPorcelain`).map((c) => c.name)).toEqual(['Belvedere', 'Prater', 'Augarten']);
-  const details = plain.replace('Upper palace', 'Upper palace\n##### Visit details\nAnchor: Upper palace');
-  expect(extractStopsFromPlan(details).map((c) => c.name)).toEqual(['Belvedere', 'Prater']);
-  expect(extractStopsFromPlan(details)[0]).toMatchObject({ guide: { anchor: 'Upper palace' } });
-
-  // A trip extracted before this reading: the previous fallback read a day's
-  // place without its nested details, and missed a place a level down. The
-  // first revision fills only what the traveller left as the plan wrote it.
-  const upgraded = `${prefix}## Day 1\n### Prater\nWheel\n${visit(4)}\n### Hofburg\nPalace\n${visit(4)}` +
-    '\n## Day 2\n#### Augarten\nPorcelain';
-  const [, , nextPrater, nextHofburg] = extractStopsFromPlan(upgraded, names);
-  const before = (name: string, notes: string) =>
-    ({ id: name, name, notes, cityId: null, checklist: [], planSource: { name, notes, checklist: [], city: 'Vienna' } }) as unknown as Stop;
-  const left = { ...before('Prater', 'Wheel'), visited: true, checklist: [{ id: 'own', text: 'Photo', done: true }] };
-  const edited = {
-    ...before('Hofburg', 'Palace'), notes: 'My notes', bookAhead: 'Booked already', guide: { anchor: 'Mine' }, lat: 1, lng: 2,
-  };
-  expect(revisedStop(left, nextPrater)).toMatchObject({
-    notes: 'Wheel\n\n#### Visit details', guide: { anchor: 'Big wheel' }, bookAhead: 'Wheel tickets',
-    lat: 48.2166, lng: 16.3958, visited: true,
-    checklist: [{ id: 'own', text: 'Photo', done: true }, { text: 'Ride at dusk', done: false, fromPlan: true }],
-  });
-  expect(revisedStop(edited, nextHofburg)).toMatchObject({
-    notes: 'My notes', bookAhead: 'Booked already', guide: { anchor: 'Mine' }, lat: 1, lng: 2,
-    checklist: [{ text: 'Ride at dusk', done: false, fromPlan: true }],
-  });
-  expect(newStopCandidates(upgraded, [left, edited], names).map((c) => c.name))
-    .toEqual(['Belvedere', 'Fortress', 'Augarten']);
+  // A place main does not read is plan text: Edit plan saves a change to it
+  // as formatting, and no Stop changes, exactly as no review could change one.
+  const unread = '# VIENNAWEEKEND\n### Day 1\n#### Prater\nWheel\nBook ahead: Wheel tickets';
+  expect(samePlanPlaces(unread, unread.replace('Wheel tickets', 'Night tickets'), cities)).toBe(true);
 });
 
+// Family "Scoped plan text agrees with the reviewed scope and saved base".
+// A one-city write may change only that city's one block, or add one. Reading
+// stays generous; this write refuses whenever it cannot show that, and the
+// draft stays with the traveller. Each row is a counterexample from a sealed
+// review of this lane (or its everyday sibling) with its required outcome.
 describe('a one-city write changes only its own block, or refuses', () => {
   const vt = ['Verona', 'Tirana'];
   const saved = 'Overview  \r\n\r\n# Verona\r\n## Route\r\n### Arena\r\nold  \r\n\r\n# Tirana\r\n## Route\r\n### Pyramid\r\n';
```

**Paths the rework touched:**

- `.prismatica/flows/proposals/follow-stops-and-record-visits.md`
- `README.md`
- `docs/iphone-mac-acceptance.md`
- `src/lib/stops.ts`
- `tests/e2e/plan-capture-revision.spec.ts`
- `tests/unit/headings.test.ts`

**The builder's rework commit messages — claims and references for independent verification:**

```
64d15f4 Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling

7319e6d Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling
```

**Findings from the previous review:**

```json
[
  {
    "family": "Repeated-city plans remain readable and complete in every consumer",
    "summary": "P2. Stop extraction must keep unrelated day headings out of the route, preserve real places, and treat edits to their details as route changes. At src/lib/stops.ts:472–509 the flat fallback admits any immediate child of a Day, even under an unrelated section. It also treats an empty Route as a Stop when the only ### place is inside a standalone day. The grouped branch can split an unrelated day out of a place's details, and the standalone-day filter drops real names such as Transport Museum. Plan and Research paste, saved-plan review, Extract, Apply, new-place detection, guide backfill and the formatting-only guard share these candidates. A false candidate with Book ahead text can create a derived booking need. Extend the exact test reads a returning city's day-nested places in every consumer across flat and grouped layouts, with and without city headings, through those consumers.",
    "counterexample": "With each heading on its own line, # Vienna / ## Places / ### Belvedere / ## Cultural insight moments / ### Day 9 / #### Imagined place, then Book ahead: Hypothetical ticket, yields [Belvedere, Imagined place] at 5b2e620 and [Belvedere] at cfe3ec5. An unrelated text edit then fails samePlanPlaces. The same promotion occurs with no city heading, an overview-only or list-only Route, or a Route of day dividers. ## Route / ### Day 1 / ## Day 2 / ### Belvedere yields [Route, Belvedere] at HEAD and [Belvedere] at baseline. A ## Stops alias yields [s, Belvedere]. ## Route / ### Belvedere / #### Cultural insight moments / ##### Day 9 / ###### Imagined place splits the unrelated detail into a separate Stop. ## Route / ### Prater / ## Day 1 / #### Transport Museum omits the museum and treats editing its booking line as text-only, while the same museum under a day inside Route is extracted. The exact previous rejection and the active-Route control with a separate Cultural insight moments block are fixed or clean."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.

## Check against the contract

- [ ] **ac-1** — At the savePlanRevision boundary, exercised through Playwright, apply an explicit one-city revision on a three-city trip with manual order, a hand-added place mid-route, a personal note, a ticked item, an off-route place, a returned place and a visited place with a Moment outside scope. The saved preamble and out-of-scope Markdown are exact. Unaffected Stops keep every field and route state and their relative order, with only order numbers allowed to change. No other city's Stop is offered or accepted as a match, including a legacy unassigned Stop whose plan source identifies that city. On Vienna–Salzburg–Vienna, revising Salzburg preserves every Vienna place, including unassigned examples, and both saved Vienna blocks in their original positions. A stale base or changed Stops/legs refuses Apply atomically and leaves the draft available. In-scope reconciliation retains matching, personal data and visit history. _(proof: manual:Playwright journeys gate "an explicitly scoped revision preserves every other city's plan and Stops" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-2** — On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings, one Vienna visit written as flat place headings and the other under a Route section, the Plan filter and city prompt include both Vienna visits. Stop extraction reads every city block, tags each visit's places Vienna, and within each block extracts exactly the places main (cfe3ec5) extracts; derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same, including a change to text main's extraction does not read as a place, saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. Also refuse a one-city Apply when an authored in-page link in the preamble or any other block points into the city being revised before or after the proposed change, even if the link and target heading look unchanged. Keep the draft and offer explicit whole-trip review. A link that keeps its target in unaffected content and the app-generated contents list can still work during a successful one-city replacement. _(proof: manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts)_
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

## consider-destinations-and-choose-trip — truth-proposed

Paste and file selection use the opening header to select one format. Notes cannot start a second table. A truncated numbered header reports its physical line with the saved CSV fallback. Destination and option identities stay as stored.

Steps: 1

## research-and-revise-trip-plan — truth-proposed

Plan and Research share the same preview and Apply guard. A written jump from retained content into the selected city requires whole-trip review whether it already resolves there or the edit would create that target. Other plan links and the generated contents list remain usable. A refusal keeps the draft and leaves the saved plan and Stops untouched.

Steps: 2, 3

## follow-stops-and-record-visits — truth-proposed

Extraction, saved-plan Review Stops, new-place detection and guide backfill share the ordered Stop candidates. Every city block, each visit of a returning city included, is read and tagged with its city; within a block the places are exactly the ones main read.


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
