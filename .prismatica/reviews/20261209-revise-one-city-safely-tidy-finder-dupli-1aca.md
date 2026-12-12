---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
patchId: d2bc79e923687e29f343b4fb30f1b8bbf4277648
reviewer: claude
state: sealed
verdict: approve
createdAt: 2026-12-12T00:47:08.247Z
sealedAt: 2026-12-12T01:03:47.763Z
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
- **Diff patch-id:** `d2bc79e923687e29f343b4fb30f1b8bbf4277648`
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
index 3e5b0ba18dff55b91a32d2c7f9eab1276e44500f..c44a949046ff2d4e213f8c44735dbd973a3c6795 100644
--- a/.prismatica/flows/proposals/follow-stops-and-record-visits.md
+++ b/.prismatica/flows/proposals/follow-stops-and-record-visits.md
@@ -1,10 +1,10 @@
 ---
 id: follow-stops-and-record-visits
 proposalType: update
-reason: Within a city block, Stop extraction reads places exactly as before; the
-  wider day-heading reading is withdrawn.
+reason: Extract uses itinerary order for saved headings, as Review Stops does.
+  The description reflects the existing Route and fallback rules.
 proposedBy: agent
-createdAt: 2026-12-11T23:40:41.365Z
+createdAt: 2026-12-12T00:41:53.091Z
 status: works
 presentation:
   title: Follow Stops and record visits
@@ -29,7 +29,7 @@ truth:
       assumes: []
       evidence:
         method: inferred
-        at: 2026-12-11T21:25:21.550Z
+        at: 2026-12-12T00:40:56.666Z
     - actor: Traveller
       action: Open directions for a Stop with a pin.
       shows: Google Maps opens for the destination.
@@ -60,17 +60,19 @@ truth:
         With several legs and no route it stays unassigned until chosen.
       status: works
     - name: Extract or review Stops from the saved plan
-      differs: "Stop extraction reads qualified city headings and both visits to a
-        returning city, each block tagged with its city. Within a block it reads
-        places exactly as before: the headings directly inside Route (or the
-        level below its days), each with everything nested under it, such as a
-        Visit details heading with its anchor, booking, location and tasks, and
-        otherwise each ### (else ##) heading that is not a day or a plan
-        section. A place written only under a day outside Route stays plan text.
-        Extract checks the current saved plan before adding places or filling
-        guides, and asks the traveller to try again after a change. Re-pasting a
-        missing city can restore an unassigned Stop with its original visit and
-        Moment link when the saved heading identifies its city."
+      differs: "Extract reads each saved city block, including both visits to a
+        returning city. Extract and Review Stops use trip order when a saved
+        heading matches equal-length city names. Applying the same plan again
+        keeps the existing Stop and its booking instruction in that case. Within
+        a block, the existing Route and fallback rules decide which headings are
+        places. In the fallback, a ### place under ## Day 1 can become a Stop,
+        while a #### place in that layout stays in the plan. A place read inside
+        Route keeps its nested details, including the anchor, booking, location
+        and tasks. Extract checks the current saved plan before adding places or
+        filling guides, and asks the traveller to try again after a change.
+        Re-pasting a missing city can restore an unassigned Stop with its
+        original visit and Moment link when the saved heading identifies its
+        city."
       status: works
   rules: []
   involves: []
@@ -120,7 +122,7 @@ mechanics:
 
 _Proposed by agent · Works now_
 
-**Reason:** Within a city block, Stop extraction reads places exactly as before; the wider day-heading reading is withdrawn.
+**Reason:** Extract uses itinerary order for saved headings, as Review Stops does. The description reflects the existing Route and fallback rules.
 
 ## Goal
 
@@ -155,7 +157,7 @@ Actual visits are recorded while the planned order remains distinct.
 ## Variations
 
 - **Add a place by hand** — The new place joins the leg the planned route ends in (places kept off the route don't count), the only leg, or a leg chosen beside the box — repeated cities are labelled by leg — and sits with that leg's places. With several legs and no route it stays unassigned until chosen. _(Works now)_
-- **Extract or review Stops from the saved plan** — Stop extraction reads qualified city headings and both visits to a returning city, each block tagged with its city. Within a block it reads places exactly as before: the headings directly inside Route (or the level below its days), each with everything nested under it, such as a Visit details heading with its anchor, booking, location and tasks, and otherwise each ### (else ##) heading that is not a day or a plan section. A place written only under a day outside Route stays plan text. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
+- **Extract or review Stops from the saved plan** — Extract reads each saved city block, including both visits to a returning city. Extract and Review Stops use trip order when a saved heading matches equal-length city names. Applying the same plan again keeps the existing Stop and its booking instruction in that case. Within a block, the existing Route and fallback rules decide which headings are places. In the fallback, a ### place under ## Day 1 can become a Stop, while a #### place in that layout stays in the plan. A place read inside Route keeps its nested details, including the anchor, booking, location and tasks. Extract checks the current saved plan before adding places or filling guides, and asks the traveller to try again after a change. Re-pasting a missing city can restore an unassigned Stop with its original visit and Moment link when the saved heading identifies its city. _(Works now)_
 
 ## Rules
 
diff --git a/README.md b/README.md
index 92e0102e94d6b09d0cec2a5af7cf49d6242f604d..eb5dba21d57aee4dce43f4ba2ca2304eedcab136 100644
--- a/README.md
+++ b/README.md
@@ -347,11 +347,11 @@ subscription.**
      **Verona2027** or **VERONAWEEKEND** stay in the Plan filter, city prompt,
      plan check and Stop extraction, and a returning city's blocks are read
      together. A lower heading that names a city stays part of its `#` block.
-     Within each block, Stop extraction reads places exactly as before: the
-     headings directly inside **Route** (or the level below its days), each
-     with everything nested under it, and otherwise each `###` (else `##`)
-     heading that is not a day or a plan section. A place written only under
-     a day outside **Route** stays plan text: add it on the Stops tab.
+     Extract and Review Stops use the trip's city order when a saved heading
+     matches equal-length city names. Within each block, extraction keeps its
+     existing Route and fallback rules. For example, with only `## Day 1` and
+     `### Belvedere`, it reads Belvedere. At `#### Belvedere` the place stays
+     in the plan and can be added by hand.
      A recovered Stop can keep its visit and Moment link even when its
      original city heading was recorded before the trip had legs.
      **Edit plan** saves formatting verbatim when the extracted places are
diff --git a/docs/iphone-mac-acceptance.md b/docs/iphone-mac-acceptance.md
index 475f2486c2bed4736ff750d59e3850ed6c2bae81..3a572cb5cee912c8ead9ca2a851cf9d9ebf582c4 100644
--- a/docs/iphone-mac-acceptance.md
+++ b/docs/iphone-mac-acceptance.md
@@ -179,7 +179,7 @@ not establish native iPhone or live NAS behaviour.
 | Guarantee | Named evidence |
 | --- | --- |
 | Plan and Research use explicit scope. Apply preserves other cities and refuses a stale review. Legacy headings and every repeated visit remain readable. | `an explicitly scoped revision preserves every other city's plan and Stops`, `both paste routes honour explicit scope and keep the plan structure`, `the city paste keeps its target and saved base through concurrent edits` |
-| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read every block, each tagged with its city, and within a block read exactly the places main read: a Route place keeps everything nested under it (a Visit details heading with anchor, booking, location and tasks), so a changed detail is a route change. A place main did not read, such as one only under a day outside Route, stays plan text and adds no place. | `one reading of city headings for every consumer`, `Stop extraction reads every city block as main does in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
+| The Plan filter, city prompt and plan needs read both visits of a returning city. Extract, Review Stops, new-Stop detection, route-change detection and guide backfill read every block, each tagged with its city, and within a block read exactly the places main read: a Route place keeps everything nested under it (a Visit details heading with anchor, booking, location and tasks), so a changed detail is a route change. Without Route, `### Belvedere` under `## Day 1` can become a Stop, while `#### Belvedere` stays in the plan. Editing an unread place saves the Markdown without Stop writes. When a saved heading matches equal-length city names, Extract and Review Stops use itinerary order and reapplying the saved plan keeps one copy of the Stop and its booking instruction. | `reads a returning city's plan from every block, once per city`, `Stop extraction reads every city block as main does in every consumer`, `both paste routes honour explicit scope and keep the plan structure` |
 | A one-city write keeps the draft and offers whole-trip review when a jump link in the overview or another city would point into the replaced block, before or after the change. Links that keep their targets in the retained plan and generated contents links still work: clicking either in All cities or a city's view scrolls to the plan's own heading and stays on the Plan tab, even beside an app heading with the same id. Review compares all-cities and filtered views and refuses ambiguous headings. The empty Stops list checks the saved plan before adding places or filling guides. | `a one-city write changes only its own block, or refuses`, `one-city Apply preserves other rendered plans and refuses ambiguous headings`, `both paste routes honour explicit scope and keep the plan structure`, `Extract Stops refuses stale text before adding places or filling guides` |
 | Reopening Edit plan after a saved-plan change, a city paste included, restores the draft against its original base and blocks review. Loading the newer saved text requires an explicit choice. | `the city paste keeps its target and saved base through concurrent edits` |
 | Re-pasting a missing city restores its Stops and links, including a visit recorded under a qualified heading before legs existed. | `re-pasting a lost city brings its kept-off-route places back with their visits` |
diff --git a/src/lib/stops.ts b/src/lib/stops.ts
index 91e5c50cf1ff0a3d516fa954f4d1d1962cfc875d..c038328d797befdeb37289e45150749964b33cca 100644
--- a/src/lib/stops.ts
+++ b/src/lib/stops.ts
@@ -654,7 +654,7 @@ export async function importStopsFromPlan(
     const trip = await requireTrip(tripId);
     if (trip.planText !== planText)
       throw new Error('The saved plan changed. Check the updated plan and try again');
-    cities = await db.cities.where('tripId').equals(tripId).toArray();
+    cities = await db.cities.where('tripId').equals(tripId).sortBy('order');
     existing = await db.stops.where('tripId').equals(tripId).toArray();
     const names = cities.map((c) => c.name);
     const cityIdByName = cityIds(cities);
diff --git a/tests/e2e/plan-capture-revision.spec.ts b/tests/e2e/plan-capture-revision.spec.ts
index 2e6e6e6c7639a3b96c27e8de0366645dc983ce35..4c5a51dd334b0fa882e8aaa1e85640d00511c6f5 100644
--- a/tests/e2e/plan-capture-revision.spec.ts
+++ b/tests/e2e/plan-capture-revision.spec.ts
@@ -1169,13 +1169,18 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
     await expect(review).toBeDisabled();
     await expect(text).toHaveValue(answer);
   }
-  await text.fill('## History\nFirst paragraph.\n\nSecond paragraph.\n\n## Route\n### Arena\nRoman arena\n### San Zeno\nBasilica');
+  await text.fill(
+    '## History\nFirst paragraph.\n\nSecond paragraph.\n\n## Day 1\n#### Garden Walk\nWalk west.\n\n' +
+      '## Route\n### Arena\nRoman arena\n### San Zeno\nBasilica',
+  );
   await review.click();
   await sheet.getByRole('button', { name: 'Apply plan' }).click();
   await expect(sheet).toHaveCount(0);
   const layoutBefore = await tripState(page, revised.trip);
   expect(layoutBefore.planText).toContain('# Verona\n\n## History');
-  const layout = layoutBefore.planText.replace('paragraph.\n\nSecond', 'paragraph.\nSecond');
+  const layout = layoutBefore.planText
+    .replace('paragraph.\n\nSecond', 'paragraph.\nSecond')
+    .replace('Walk west.', 'Walk east.');
   const editor = page.getByLabel('Itinerary (Markdown)');
   await page.getByRole('button', { name: 'Edit plan' }).click();
   await editor.fill(layout);
@@ -1205,6 +1210,7 @@ test('both paste routes honour explicit scope and keep the plan structure', asyn
   await expect(sheet.getByLabel('Plan text (for copying)')).not.toBeEditable();
   await sheet.getByRole('button', { name: 'Cancel' }).click();
   await checkRepeatedPlan(page);
+  await checkTiedHeading(page);
 });
 
 test('re-pasting a lost city brings its kept-off-route places back with their visits', async ({
@@ -1592,3 +1598,35 @@ async function checkRepeatedPlan(page: import('@playwright/test').Page) {
   ]);
   expect(errors).toEqual([]);
 }
+
+async function checkTiedHeading(page: import('@playwright/test').Page) {
+  const trip = await page.evaluate(async () => {
+    const { db } = await import('/src/lib/db.ts');
+    const { createTrip } = await import('/src/lib/trips.ts');
+    const tripId = await createTrip('custom');
+    // The index puts Oslo first. The itinerary puts Rome first.
+    await db.cities.bulkAdd([
+      { id: 'z', tripId, name: 'Rome', currency: 'EUR', order: 0 },
+      { id: 'a', tripId, name: 'Oslo', currency: 'EUR', order: 1 },
+      { id: 'm', tripId, name: 'Rome', currency: 'EUR', order: 2 },
+    ]);
+    const planText =
+      '# Rome via Oslo\n## Route\n### Forum\nBook ahead: Timed admission\n' +
+      '# Oslo\n### Opera\n# Rome again\n### Pantheon';
+    await db.trips.update(tripId, { planText });
+    return tripId;
+  });
+  await page.goto(`/#/trip/${trip}/stops`);
+  await page.getByRole('button', { name: 'Extract 3 stops from the plan' }).click();
+  await page.getByRole('button', { name: 'Review Stops from plan' }).click();
+  const original = await tripState(page, trip);
+  const sheet = page.locator('dialog[open]');
+  await sheet.getByRole('button', { name: 'Apply plan' }).click();
+  await expect(sheet).toHaveCount(0);
+
+  const applied = await tripState(page, trip);
+  expect(applied.raw.map((stop: any) => stop.id)).toEqual(original.raw.map((stop: any) => stop.id));
+  expect(applied.raw.filter((stop: any) => stop.bookAhead)).toMatchObject([
+    { name: 'Forum', cityId: null, planSource: { city: 'Rome' }, bookAhead: 'Timed admission' },
+  ]);
+}
diff --git a/tests/unit/headings.test.ts b/tests/unit/headings.test.ts
index 68642fa10fbf8bdec1b8081bb0e16f276b771e04..7d6869ca70345a7d6111d42f2f63c8e6112147e4 100644
--- a/tests/unit/headings.test.ts
+++ b/tests/unit/headings.test.ts
@@ -221,9 +221,8 @@ it('Stop extraction reads every city block as main does in every consumer', () =
     // Review 12: a Route of only an overview or a list reads its sibling headings, as main did.
     ['# Vienna\n## The route at a glance\nBelvedere, Prater.\n## Places\n### Belvedere\nUpper palace\n### Prater\nWheel', ['Belvedere', 'Prater']],
     ['# Vienna\n## Route\n1. Belvedere\n2. Prater\n## Belvedere\nUpper palace\n## Prater\nWheel', ['Route', 'Belvedere', 'Prater']],
-    // Main's limits, kept. A place under a day outside a Route, or under a day
-    // beside one, is not read. A Route with days reads only the level below its
-    // days, whichever section the day sits in.
+    // Main's limits, kept. The fallback ignores headings below ###.
+    // Within Route, days determine the heading depth used for places.
     ['# VIENNAWEEKEND\n### Day 1\n#### Prater\nWheel', []],
     ['# Vienna\n## Route\n### Coffee House\n## Day 2\n### Prater\n#### Visit details\nAnchor: See the wheel', ['Coffee House']],
     ['## Route\n### Prater\n## Day 1\n#### Transport Museum\nBook ahead: Museum tickets', ['Prater']],
@@ -235,10 +234,12 @@ it('Stop extraction reads every city block as main does in every consumer', () =
     for (const place of places)
       expect(samePlanPlaces(text, text.replace(`# ${place}`, `# ${place} Park`), cities)).toBe(false);
   }
-  // A place main does not read is plan text: Edit plan saves a change to it
-  // as formatting, and no Stop changes, exactly as no review could change one.
-  const unread = '# VIENNAWEEKEND\n### Day 1\n#### Prater\nWheel\nBook ahead: Wheel tickets';
-  expect(samePlanPlaces(unread, unread.replace('Wheel tickets', 'Night tickets'), cities)).toBe(true);
+  const shallowDay = '# VIENNAWEEKEND\n## Day 1\n### Prater\nWheel\nBook ahead: Wheel tickets';
+  const deepDay = shallowDay.replace('### Prater', '#### Prater');
+  expect(read(shallowDay)).toEqual([['Prater', 'Vienna']]);
+  expect(read(deepDay)).toEqual([]);
+  expect(samePlanPlaces(shallowDay, shallowDay.replace('Wheel tickets', 'Night tickets'), cities)).toBe(false);
+  expect(samePlanPlaces(deepDay, deepDay.replace('Wheel tickets', 'Night tickets'), cities)).toBe(true);
 });
 
 // Family "Scoped plan text agrees with the reviewed scope and saved base".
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
afe3bac Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling

aa235a7 Clarify baseline Stop extraction in the contract

bef6a8c Read saved Stop cities in itinerary order

Extract now uses the same stored leg order as the Plan filter, city prompt, plan needs, new-place detection and saved-plan review. New Stop creation and guide backfill share the ordered query. The within-block reader stays byte-identical to main.

The named browser journey both paste routes honour explicit scope and keep the plan structure failed before the repair because reviewing the same text after Extract created another Forum. It passes on desktop Chromium, mobile Chromium and WebKit after the repair, as does Extract Stops refuses stale text before adding places or filling guides. The named unit test Stop extraction reads every city block as main does in every consumer covers the shallow and deep day-heading fallback.

d16ee8c Describe the verified Stop extraction in the Flow proposal
```

**Findings from the previous review:**

```json
[
  {
    "family": "Repeated-city plans remain readable and complete in every consumer",
    "summary": "P2. StopsTab and Review Stops resolve legacy headings using itinerary order, while importStopsFromPlan reloads cities in index order. Equal-length matches can assign a Stop to the wrong leg and duplicate it on the next saved-plan review. Align city resolution across the readers and writers. Correct the baseline day-heading description in the README, acceptance guide, Follow Stops proposal and contract non-goal, and cite exact test titles. Extend Stop extraction reads every city block as main does in every consumer and both paste routes honour explicit scope and keep the plan structure.",
    "counterexample": "On Rome–Oslo–Rome with leg IDs z, a, m in itinerary order, save a # Rome via Oslo block with ## Route, ### Forum and Book ahead: timed admission, followed by # Oslo and # Rome again blocks. Plan and Review Stops read Forum as Rome. Extract saves it to Oslo, and applying the unchanged saved review creates a second active Forum with the same booking text. Separately, # Vienna\n## Day 1\n### Belvedere\nBook ahead: Palace tickets creates a Stop on cfe3ec5 and 7319e6d. Editing the ticket is a route change. With #### Belvedere, the same edit saves only the plan. Preserve main's reading and correct the recorded claim."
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

Extract and saved-plan Review Stops use itinerary order for saved headings that match equal-length city names. New-place detection and guide backfill use the same candidates. The proposal documents which headings the existing within-block fallback reads.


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
