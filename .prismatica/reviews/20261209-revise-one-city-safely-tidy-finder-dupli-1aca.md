---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
patchId: b255d2d92072533556615152964b02237deeb66b
reviewer: codex
state: sealed
verdict: request_changes
findings:
  - family: Scoped plan text agrees with the reviewed scope and saved base
    summary: P1. One-city preview and Apply allow a link in an untouched city to
      point to a different heading inside the replacement city.
    counterexample: "Save # Verona with ## Route, ### Gate #2 then ### Gate 2. In #
      Tirana put [Jump](#gate-2-1). Both headings share the same generated slug;
      the link opens Gate 2. Paste a Verona revision swapping the two headings.
      prepareCityRevision and savePlanRevision accept and persist it, and the
      same Tirana link now opens Gate #2. src/lib/plan-revision.ts:75 assigns
      both targets the same revised city identity. Plan-tab paste and Research
      city paste share the guard. Extend the named rendered-plan test to follow
      the link before and after Apply."
  - family: Repeated-city plans remain readable and complete in every consumer
    summary: P2. A Route section suppresses Stops under sibling day sections in the
      same legacy city block. The same omission lets a route edit take the
      formatting-only path.
    counterexample: "On Vienna–Salzburg–Vienna, use # Vienna2027 with ### Belvedere,
      # Salzburg with ### Fortress, then # VIENNAWEEKEND with ## Route / ###
      Coffee House and sibling ## Day 2 / ### Prater / Anchor: See the wheel.
      Move the day before Route for the same result. Plan, city prompt and the
      plan need see the saved block. Review Stops, the new-Stop offer, Extract
      and guide backfill omit Prater. Renaming it to Augarten still returns true
      from samePlanPlaces. Nesting Day 2 within Route restores extraction and
      backfill. Cover both orders through the shared extractor and the named
      route-review test. See src/lib/stops.ts:475 and :496."
  - family: Finder copies preserve fields and refuse stray tabs
    summary: P2. Finder can treat the contents of a quoted CSV Notes cell as a
      second table and preview the wrong destination. A clipped numbered results
      header can also be refused without its required line number.
    counterexample: Start with the saved Finder results fixture header and Testhaven
      row. In the final quoted Notes cell add an intro line, then a plain TSV
      copy of the full header and a full TSV Testhaven row renamed Wronghaven.
      Give the inner row a note and close the outer CSV quote there. Finder
      previews only Wronghaven via src/lib/options.ts:382–391, rather than
      refusing tabs inside the CSV cell. The numbered Tab view refuses the same
      input, and both paste and file preview share the vulnerable dispatch. A
      genuine numbered Tab-view header and row clipped after Out flights are
      refused without saying line 1. Extend the exact AC4 test and shared
      preview proof.
createdAt: 2026-12-11T20:07:31.730Z
sealedAt: 2026-12-11T20:18:49.938Z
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
- **Diff patch-id:** `b255d2d92072533556615152964b02237deeb66b`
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

## The plan the owner approved

Verbatim. `assumptions` and `possibleConflicts` are the Planner's advisory
reading — check them against the diff rather than accepting them.

````yaml
# Approved intent: Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling

The owner imported this plan and confirmed the change. Its approved meaning is
recorded here verbatim; the transport snapshot is deliberately omitted.

- **Kind:** existing-flow
- **Risk tier:** heavy
- **Builder:** claude

## What the owner asked for

This is the wording the owner and the planning agent settled on together, taken
from the plan itself — not a description reconstructed afterwards.

> Investigate and plan the next Systema change, prioritising genuine everyday usefulness, effortless iPhone interaction and preservation of existing personal data.
> 
> 1. Trip preparation. Before you go in the Plan tab should support adding and editing entries: personal to-dos. Assess its relationship with Getting ready and determine the simplest coherent experience without duplicating functionality or compromising genuine booking and payment records.
> 
> 2. Research prompt freshness. After changing Verona's arrival time, the Research prompt still reflected the old time. Changing Museums at most and changing it back corrected it. Establish the root cause and ensure all prompt outputs reflect current saved trip facts without manual refresh. (Refined in planning: "I am not sure. I might have edited on one device and read on another. If you are certain that this is not a big bug and won't cause serious issue for a single user app, the fix requires significant effort which is not worth the effort, disregard this. I am happy to stick to one device when creating the research prompt.")
> 
> 3. Safe plan revisions. Pasting a revised plan for one city through Paste revised plan caused the second city's Stops to disappear. Pasting through the city-specific Research prompt action appeared to work correctly. Unify the underlying behaviour where appropriate. Make the intended revision scope intuitive and safe, preserving unaffected cities, personal records, visit history, checklists, photographs, bookings and Moments. Investigate recovery of previously affected records.
> 
> 4. Usability during travel. Tickets and documents should be collapsible so that the itinerary is readily accessible. Similarly, make earlier cities' Stop lists easy to collapse when visiting later cities. Determine optimal defaults, remembered choices and navigation behaviour without unnecessary settings or a separate travel mode unless genuinely justified.
> 
> 5. Finder imports. Repeated Cheap-Trip Finder clipboard imports create numbered duplicate destinations such as "31 Nantes" and "33 Nantes". Tab-delimited copying works better than comma-delimited copying. Investigate the actual input formats, parsing, destination identity and repeated-import behaviour. Provide a safe, effortless way to resolve existing affected destinations without losing their research or options. (Copy source, given in planning: "Copied from the tab delimeter csv file output generated by cheap-fligh finder notebook", with a sample whose header line starts with a tab and whose rows start with "1<TAB>", "2<TAB>"…)
> 
> Treat these symptoms as starting points; investigate related failure families, establish root causes and shared correctness guarantees, and choose the simplest effective solutions. Before you go entries are personal to-dos.

## Why

Root causes, reproduced in isolated Chromium and WebKit contexts with synthetic data:
- Plan revisions: the Plan tab's Paste revised plan hands the paste to PlanRevision as the WHOLE plan, so on a Bologna+Barcelona trip a "# Bologna"-only paste left no Barcelona block and every Barcelona Stop off the route. Composition alone does not isolate either: the city action, which composes with replaceCityBlock first, rewrote every Barcelona Stop on a Bologna paste and reset its manual order (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner), because savePlanRevision revises, retires and renumbers every extracted Stop. Isolation therefore belongs in savePlanRevision. Nothing was deleted: re-pasting Barcelona through the city action put the same Stop ids back on the route with visits intact.
- Finder: the owner opens results in JupyterLab's CSV viewer. Its Tab-delimiter view copies "<n>TAB<comma row>" under a TAB-led header; finderTable's comma split then reads City as "<n>\t<city>" (today's file: "1\tMadrid"), and destinationFor files each row number as a new destination. Its Comma view copies TAB-separated cells with row numbers and already parses correctly. The owner's pasted sample came from a June file in the older Pattern/In format, which stays refused; current results (8-9 December) use the current format.
- Personal preparation: every prep.ts write builds the new state from the trip object the screen holds. Two ticks written from one stale trip kept only the second; rewording onto an existing line merged the two and overwrote a group; a save on a deleted trip reported nothing.
- Prompt freshness: on one device the prompt is live (edit-then-back, updateCity and a sync-style bulkPut all re-render, in both engines). NAS sync pulls only at launch, on 'online' and after a local write, and copying a prompt writes promptPrefs, which fits the Museums "fix" if the edit came from another device. A saved default companions line also freezes the party size.

Build order, proving data guarantees before anything depends on them: (1) failing tests for the scope boundary (AC1) and the Plan-tab symptom (AC2), then the scoped savePlanRevision; (2) Finder parse, then tidy; (3) prep writes, then the merged Before you go card; (4) folding; (5) foreground sync and companions. Before requesting review, run the full configured npx playwright test (all three projects) and the unit suite.

Reassess rather than patch if: isolation needs per-case repairs once the scope boundary exists; the Finder fix needs more than the two JupyterLab shapes; the merged card seems to need needs.ts; or the same failure family recurs in review. Request an owner amendment when scope must grow.

## Today

- Plan revisions: as diagnosed in the rationale, for both paste paths and for Edit plan.
- Finder: numbered destinations carry their own research, options (with notes) and trips' opportunityId/optionId; two trips may point at equivalent options in different numbered records.
- Personal preparation writes rebuild Trip.prep from the screen's copy of the trip, and their failures are not shown.
- Saved prompt answers freeze the default companions wording. Another device's edits arrive only at launch, on reconnect or after a local write.
- Before you go lists only derived needs with Book it / Price it / Edit / Checked in. Getting ready is a separate card, folded until a week before, holding rules, own lines, ticks and put-aside items in Trip.prep.
- Tickets and documents is an always-open card above the itinerary. Stops sit under plain city headings with nothing folded.

## Instead

Plan revisions (one guarantee, at one boundary):
- savePlanRevision takes an explicit scope: the cities a change speaks for, or the whole trip. Within scope, today's matching, retention, checklist and Kept off the route rules apply unchanged.
- Outside scope, Stops are not matched, revised, retired or moved. Each keeps every field, its on- or off-route state and its relative order; only its `order` number may change. As in addStop, only rows that changed are written.
- A place with no leg belongs to the city its planSource names. It is in scope only when that city is, and only that city's candidates may match it. A hand-added place with no leg and no plan source may still be matched, but a scoped revision never retires it.
- Each revised leg's places take that leg's position in the route, so a city the trip returns to keeps each leg's position. In-scope places with no leg go after the city's first leg, and off-route places stay after the route. Review offers only in-scope records as matches.

Where the scope comes from:
- The prompt screen's city action: its own city, whatever headings the answer carries.
- A paste on the Plan tab: each level-1 heading that names exactly one trip city; several such headings give several cities. A paste with no such heading, or with any level-1 heading naming no trip city or more than one, waits until the traveller explicitly chooses a city or the whole trip.
- Edit plan: the cities whose blocks it changed.
- The whole trip, and plans without city headings, behave as today.
- Pasted blocks are composed into the plan with replaceCityBlock. After apply, every level-1 heading resolves to exactly one trip city (a mislabelled answer's heading must not name a second city, as "# Verona — Tirana" would), each city has one block, and no pasted text is lost.
- Review states the scope ("Replaces Verona's plan; Tirana stays as it is").
- Recovery needs no new code: pasting a lost city's plan again (from the AI chat, a ZIP backup or an older NAS snapshot) brings its kept-off-route places back with their history.

Finder:
- finderTable reads both JupyterLab copy shapes as it reads the saved .csv, dropping the row numbers. Any other TAB left inside a comma-split cell refuses the table with the existing "pick the .csv" guidance, never storing it.
- Home offers one confirmed tidy when a destination's city starts with digits then a TAB, or when a trip's opportunityId names no destination but its optionId exists in one. In one transaction over opportunities and trips:
  - Numbered records join destinations with the same clean city and the same country (case-insensitive). A blank or different country is renamed, never merged. The oldest record of a group survives under the clean name.
  - Every option moves with its id and note, so every trip's optionId stays valid. An option is dropped only when it is identical to a kept one in every field except its id and no trip points at it.
  - Each distinct research text is kept, appended once.
  - Every trip pointing at a removed record, or whose option now lives in the survivor, gets the survivor's opportunityId.
- Running the tidy again changes nothing. A numbered record that sync brings back merges again, and its option with an id already present is added under a new id only if it differs. Ordinary sync carries the result. No new fields.

Before you go:
- One card: the derived lines first and unchanged, then the personal list in the same card. The personal list is today's Getting ready rules and own lines, with tick, reword, delete, skip and add. Add is visible whenever the card shows, including before the week-before window. The card shows whenever either part shows today.
- Personal-list writes read and modify the stored trip inside the update, as stops.ts checklist writes do. Quick taps and an intervening sync therefore cannot undo each other.
- Adding or rewording onto a line that already exists is refused with a message, never merged. A failed save, including on a trip deleted elsewhere, says so and keeps what was typed.
- A personal line never settles or changes a derived need, an expense or a booking. Trip.prep keeps its shape (extra stays a list of strings).

Travel folding: native disclosure, defaults derived from trip state, no settings and no travel mode.
- From the trip's start, Tickets and documents and the personal list start folded. The next departure's documents stay on Next departure, and the derived lines stay visible.
- In Stops, a leg starts folded once its departure has passed and a later leg exists. Untimed legs never auto-fold. A folded heading shows its stop and visited counts.
- An explicit fold or unfold beats the derived default for the session, in ui-memory keyed by trip and leg id, across opening a stop and returning.
- Reordering shows every group (moveStop uses flat indices). Map and Visited views are unchanged.

Freshness, best-effort:
- When the app returns to the foreground, nas.svelte.ts calls the existing debounced schedule if NAS sync is configured and the last attempt is over about a minute old. No new sync state, retries or freshness promises: another device's edits arrive once that sync reaches the NAS.
- A saved companions value is re-derived from the trip's current party size only when it exactly matches the app's own default wording for some party size. Every other saved prompt answer is used as saved, and prompt templates are otherwise unchanged.

## Advisory — the planning agent's reading, not established fact

The two lists below are the planning agent's interpretation. Deterministic code
checked that this plan is complete, in scope, correctly bound, and correctly
tiered; it did not and cannot check whether this reading of the app is right.
Verify them against the code.

**Assumptions**

- Digits then a TAB at the start of a stored city name occurs only through this import bug: no Finder destination name starts with a digit, and the importer only trims the ends of the city cell. The owner's installed data was not read.
- The single-device prompt staleness was not reproduced; cross-device delay is the likely cause. visibilitychange fires on iOS standalone resume (NextDeparture already relies on it), but automation cannot establish real iOS background resume or the live NAS.
- A city's lost plan text is recoverable only from the AI conversation, a ZIP backup or an older NAS snapshot (the receiver keeps 60 recent plus one a day for 90 days); restore is add-only and will not overwrite planText.
- Rollback for the tidy: an add-only restore from a ZIP or NAS snapshot brings removed numbered records back beside the merged destination, without loss.
- A trip chosen on another device from a numbered destination before that device syncs the tidy keeps a dangling opportunityId until the next tidy, which re-links it by option id; meanwhile its Plan tab simply shows no research link.

**Possible conflicts**

- The lane touches several Flows: report truth-proposed for prepare-bookings-and-departures, follow-stops-and-record-visits, consider-destinations-and-choose-trip and sync-devices-and-resolve-conflicts; expect mechanics-updated for export-trip-and-save-journal (PlanTab), compare-travel-costs (Home) and create-and-edit-trip if trip-shape.ts changes.
- Existing specs that address these cards or headings must change with them: opportunities.spec.ts ('getting ready appears close to the day, and a tick sticks', Before you go), booking-workflow.spec.ts, mobile.spec.ts, production-readiness.spec.ts, moments.spec.ts (.stop-city-head ordering), plan-capture-revision.spec.ts and tests/pwa/update.spec.ts (Tickets and documents region).
- The existing whole-plan review test in plan-capture-revision.spec.ts names both cities, so its scope is both and its outcome should not change; cross-leg matching to an out-of-scope record is no longer offered in a scoped review.
- docs/iphone-mac-acceptance.md step 2 opens Tickets and documents; on dates inside the walkthrough trip it now needs one extra tap.

## The complete approved plan

```json
{
  "format": "prismatica/start@1",
  "request": "Investigate and plan the next Systema change, prioritising genuine everyday usefulness, effortless iPhone interaction and preservation of existing personal data.\n\n1. Trip preparation. Before you go in the Plan tab should support adding and editing entries: personal to-dos. Assess its relationship with Getting ready and determine the simplest coherent experience without duplicating functionality or compromising genuine booking and payment records.\n\n2. Research prompt freshness. After changing Verona's arrival time, the Research prompt still reflected the old time. Changing Museums at most and changing it back corrected it. Establish the root cause and ensure all prompt outputs reflect current saved trip facts without manual refresh. (Refined in planning: \"I am not sure. I might have edited on one device and read on another. If you are certain that this is not a big bug and won't cause serious issue for a single user app, the fix requires significant effort which is not worth the effort, disregard this. I am happy to stick to one device when creating the research prompt.\")\n\n3. Safe plan revisions. Pasting a revised plan for one city through Paste revised plan caused the second city's Stops to disappear. Pasting through the city-specific Research prompt action appeared to work correctly. Unify the underlying behaviour where appropriate. Make the intended revision scope intuitive and safe, preserving unaffected cities, personal records, visit history, checklists, photographs, bookings and Moments. Investigate recovery of previously affected records.\n\n4. Usability during travel. Tickets and documents should be collapsible so that the itinerary is readily accessible. Similarly, make earlier cities' Stop lists easy to collapse when visiting later cities. Determine optimal defaults, remembered choices and navigation behaviour without unnecessary settings or a separate travel mode unless genuinely justified.\n\n5. Finder imports. Repeated Cheap-Trip Finder clipboard imports create numbered duplicate destinations such as \"31 Nantes\" and \"33 Nantes\". Tab-delimited copying works better than comma-delimited copying. Investigate the actual input formats, parsing, destination identity and repeated-import behaviour. Provide a safe, effortless way to resolve existing affected destinations without losing their research or options. (Copy source, given in planning: \"Copied from the tab delimeter csv file output generated by cheap-fligh finder notebook\", with a sample whose header line starts with a tab and whose rows start with \"1<TAB>\", \"2<TAB>\"…)\n\nTreat these symptoms as starting points; investigate related failure families, establish root causes and shared correctness guarantees, and choose the simplest effective solutions. Before you go entries are personal to-dos.",
  "builder": "claude",
  "summary": "Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling",
  "rationale": "Root causes, reproduced in isolated Chromium and WebKit contexts with synthetic data:\n- Plan revisions: the Plan tab's Paste revised plan hands the paste to PlanRevision as the WHOLE plan, so on a Bologna+Barcelona trip a \"# Bologna\"-only paste left no Barcelona block and every Barcelona Stop off the route. Composition alone does not isolate either: the city action, which composes with replaceCityBlock first, rewrote every Barcelona Stop on a Bologna paste and reset its manual order (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner), because savePlanRevision revises, retires and renumbers every extracted Stop. Isolation therefore belongs in savePlanRevision. Nothing was deleted: re-pasting Barcelona through the city action put the same Stop ids back on the route with visits intact.\n- Finder: the owner opens results in JupyterLab's CSV viewer. Its Tab-delimiter view copies \"<n>TAB<comma row>\" under a TAB-led header; finderTable's comma split then reads City as \"<n>\\t<city>\" (today's file: \"1\\tMadrid\"), and destinationFor files each row number as a new destination. Its Comma view copies TAB-separated cells with row numbers and already parses correctly. The owner's pasted sample came from a June file in the older Pattern/In format, which stays refused; current results (8-9 December) use the current format.\n- Personal preparation: every prep.ts write builds the new state from the trip object the screen holds. Two ticks written from one stale trip kept only the second; rewording onto an existing line merged the two and overwrote a group; a save on a deleted trip reported nothing.\n- Prompt freshness: on one device the prompt is live (edit-then-back, updateCity and a sync-style bulkPut all re-render, in both engines). NAS sync pulls only at launch, on 'online' and after a local write, and copying a prompt writes promptPrefs, which fits the Museums \"fix\" if the edit came from another device. A saved default companions line also freezes the party size.\n\nBuild order, proving data guarantees before anything depends on them: (1) failing tests for the scope boundary (AC1) and the Plan-tab symptom (AC2), then the scoped savePlanRevision; (2) Finder parse, then tidy; (3) prep writes, then the merged Before you go card; (4) folding; (5) foreground sync and companions. Before requesting review, run the full configured npx playwright test (all three projects) and the unit suite.\n\nReassess rather than patch if: isolation needs per-case repairs once the scope boundary exists; the Finder fix needs more than the two JupyterLab shapes; the merged card seems to need needs.ts; or the same failure family recurs in review. Request an owner amendment when scope must grow.",
  "kind": "existing-flow",
  "flowId": "research-and-revise-trip-plan",
  "currentBehaviour": "- Plan revisions: as diagnosed in the rationale, for both paste paths and for Edit plan.\n- Finder: numbered destinations carry their own research, options (with notes) and trips' opportunityId/optionId; two trips may point at equivalent options in different numbered records.\n- Personal preparation writes rebuild Trip.prep from the screen's copy of the trip, and their failures are not shown.\n- Saved prompt answers freeze the default companions wording. Another device's edits arrive only at launch, on reconnect or after a local write.\n- Before you go lists only derived needs with Book it / Price it / Edit / Checked in. Getting ready is a separate card, folded until a week before, holding rules, own lines, ticks and put-aside items in Trip.prep.\n- Tickets and documents is an always-open card above the itinerary. Stops sit under plain city headings with nothing folded.",
  "desiredBehaviour": "Plan revisions (one guarantee, at one boundary):\n- savePlanRevision takes an explicit scope: the cities a change speaks for, or the whole trip. Within scope, today's matching, retention, checklist and Kept off the route rules apply unchanged.\n- Outside scope, Stops are not matched, revised, retired or moved. Each keeps every field, its on- or off-route state and its relative order; only its `order` number may change. As in addStop, only rows that changed are written.\n- A place with no leg belongs to the city its planSource names. It is in scope only when that city is, and only that city's candidates may match it. A hand-added place with no leg and no plan source may still be matched, but a scoped revision never retires it.\n- Each revised leg's places take that leg's position in the route, so a city the trip returns to keeps each leg's position. In-scope places with no leg go after the city's first leg, and off-route places stay after the route. Review offers only in-scope records as matches.\n\nWhere the scope comes from:\n- The prompt screen's city action: its own city, whatever headings the answer carries.\n- A paste on the Plan tab: each level-1 heading that names exactly one trip city; several such headings give several cities. A paste with no such heading, or with any level-1 heading naming no trip city or more than one, waits until the traveller explicitly chooses a city or the whole trip.\n- Edit plan: the cities whose blocks it changed.\n- The whole trip, and plans without city headings, behave as today.\n- Pasted blocks are composed into the plan with replaceCityBlock. After apply, every level-1 heading resolves to exactly one trip city (a mislabelled answer's heading must not name a second city, as \"# Verona — Tirana\" would), each city has one block, and no pasted text is lost.\n- Review states the scope (\"Replaces Verona's plan; Tirana stays as it is\").\n- Recovery needs no new code: pasting a lost city's plan again (from the AI chat, a ZIP backup or an older NAS snapshot) brings its kept-off-route places back with their history.\n\nFinder:\n- finderTable reads both JupyterLab copy shapes as it reads the saved .csv, dropping the row numbers. Any other TAB left inside a comma-split cell refuses the table with the existing \"pick the .csv\" guidance, never storing it.\n- Home offers one confirmed tidy when a destination's city starts with digits then a TAB, or when a trip's opportunityId names no destination but its optionId exists in one. In one transaction over opportunities and trips:\n  - Numbered records join destinations with the same clean city and the same country (case-insensitive). A blank or different country is renamed, never merged. The oldest record of a group survives under the clean name.\n  - Every option moves with its id and note, so every trip's optionId stays valid. An option is dropped only when it is identical to a kept one in every field except its id and no trip points at it.\n  - Each distinct research text is kept, appended once.\n  - Every trip pointing at a removed record, or whose option now lives in the survivor, gets the survivor's opportunityId.\n- Running the tidy again changes nothing. A numbered record that sync brings back merges again, and its option with an id already present is added under a new id only if it differs. Ordinary sync carries the result. No new fields.\n\nBefore you go:\n- One card: the derived lines first and unchanged, then the personal list in the same card. The personal list is today's Getting ready rules and own lines, with tick, reword, delete, skip and add. Add is visible whenever the card shows, including before the week-before window. The card shows whenever either part shows today.\n- Personal-list writes read and modify the stored trip inside the update, as stops.ts checklist writes do. Quick taps and an intervening sync therefore cannot undo each other.\n- Adding or rewording onto a line that already exists is refused with a message, never merged. A failed save, including on a trip deleted elsewhere, says so and keeps what was typed.\n- A personal line never settles or changes a derived need, an expense or a booking. Trip.prep keeps its shape (extra stays a list of strings).\n\nTravel folding: native disclosure, defaults derived from trip state, no settings and no travel mode.\n- From the trip's start, Tickets and documents and the personal list start folded. The next departure's documents stay on Next departure, and the derived lines stay visible.\n- In Stops, a leg starts folded once its departure has passed and a later leg exists. Untimed legs never auto-fold. A folded heading shows its stop and visited counts.\n- An explicit fold or unfold beats the derived default for the session, in ui-memory keyed by trip and leg id, across opening a stop and returning.\n- Reordering shows every group (moveStop uses flat indices). Map and Visited views are unchanged.\n\nFreshness, best-effort:\n- When the app returns to the foreground, nas.svelte.ts calls the existing debounced schedule if NAS sync is configured and the last attempt is over about a minute old. No new sync state, retries or freshness promises: another device's edits arrive once that sync reaches the NAS.\n- A saved companions value is re-derived from the trip's current party size only when it exactly matches the app's own default wording for some party size. Every other saved prompt answer is used as saved, and prompt templates are otherwise unchanged.",
  "mustNotChange": [
    "No schema, Dexie version or new stored field or enum; Trip.prep, Opportunity and TripOption keep their shapes (older iPhone builds must keep syncing).",
    "Before you go's derived needs, states, counts and Book it / Price it / Edit / Checked in actions are unchanged; the personal list never writes an expense, quote or booking reference.",
    "Within a revision's scope, matching, ambiguity decisions, personal-place retention, checklist retirement, visit history, bookings, photos and Moment links behave exactly as today.",
    "The saved Finder .csv, a plain TAB copy with row numbers, the price map refusal and the older-format refusal parse exactly as today.",
    "Saved prompt answers other than a default-worded companions line, and explicit fold choices, are honoured as given.",
    "Sync, backup, restore and NAS receiver formats and merge rules are unchanged."
  ],
  "assumptions": [
    "Digits then a TAB at the start of a stored city name occurs only through this import bug: no Finder destination name starts with a digit, and the importer only trims the ends of the city cell. The owner's installed data was not read.",
    "The single-device prompt staleness was not reproduced; cross-device delay is the likely cause. visibilitychange fires on iOS standalone resume (NextDeparture already relies on it), but automation cannot establish real iOS background resume or the live NAS.",
    "A city's lost plan text is recoverable only from the AI conversation, a ZIP backup or an older NAS snapshot (the receiver keeps 60 recent plus one a day for 90 days); restore is add-only and will not overwrite planText.",
    "Rollback for the tidy: an add-only restore from a ZIP or NAS snapshot brings removed numbered records back beside the merged destination, without loss.",
    "A trip chosen on another device from a numbered destination before that device syncs the tidy keeps a dangling opportunityId until the next tidy, which re-links it by option id; meanwhile its Plan tab simply shows no research link."
  ],
  "possibleConflicts": [
    "The lane touches several Flows: report truth-proposed for prepare-bookings-and-departures, follow-stops-and-record-visits, consider-destinations-and-choose-trip and sync-devices-and-resolve-conflicts; expect mechanics-updated for export-trip-and-save-journal (PlanTab), compare-travel-costs (Home) and create-and-edit-trip if trip-shape.ts changes.",
    "Existing specs that address these cards or headings must change with them: opportunities.spec.ts ('getting ready appears close to the day, and a tick sticks', Before you go), booking-workflow.spec.ts, mobile.spec.ts, production-readiness.spec.ts, moments.spec.ts (.stop-city-head ordering), plan-capture-revision.spec.ts and tests/pwa/update.spec.ts (Tickets and documents region).",
    "The existing whole-plan review test in plan-capture-revision.spec.ts names both cities, so its scope is both and its outcome should not change; cross-leg matching to an out-of-scope record is no longer offered in a scoped review.",
    "docs/iphone-mac-acceptance.md step 2 opens Tickets and documents; on dates inside the walkthrough trip it now needs one extra tap."
  ],
  "scope": {
    "allow": [
      "src/lib/plan-revision.ts",
      "src/lib/headings.ts",
      "src/components/PlanRevision.svelte",
      "src/components/PastePlanDialog.svelte",
      "src/components/tabs/PlanTab.svelte",
      "src/routes/PromptBuilder.svelte",
      "src/lib/prompt.ts",
      "src/lib/options.ts",
      "src/lib/opportunities.ts",
      "src/components/FinderImport.svelte",
      "src/routes/Home.svelte",
      "src/components/BeforeYouGo.svelte",
      "src/components/PersonalPrep.svelte",
      "src/lib/prep.ts",
      "src/components/tabs/StopsTab.svelte",
      "src/lib/stops.ts",
      "src/lib/trip-shape.ts",
      "src/lib/nas.svelte.ts",
      "src/app.css",
      "tests/unit/plan-revision.test.ts",
      "tests/unit/headings.test.ts",
      "tests/unit/options.test.ts",
      "tests/unit/prompt.test.ts",
      "tests/unit/prep.test.ts",
      "tests/unit/stops.test.ts",
      "tests/unit/trip-shape.test.ts",
      "tests/e2e/plan-capture-revision.spec.ts",
      "tests/e2e/research.spec.ts",
      "tests/e2e/opportunities.spec.ts",
      "tests/e2e/booking-workflow.spec.ts",
      "tests/e2e/stops-travel.spec.ts",
      "tests/e2e/sync.spec.ts",
      "tests/e2e/mobile.spec.ts",
      "tests/e2e/moments.spec.ts",
      "tests/e2e/production-readiness.spec.ts",
      "tests/e2e/travel-reliability.spec.ts",
      "tests/e2e/fixtures.ts",
      "tests/e2e/nas-fake.ts",
      "tests/pwa/update.spec.ts",
      "tests/fixtures/reliability/finder-results.csv",
      "tests/fixtures/reliability/finder-copy.txt",
      "README.md",
      "docs/iphone-mac-acceptance.md"
    ],
    "forbid": [
      "src/lib/db.ts",
      "src/lib/sync.ts",
      "src/lib/needs.ts",
      "src/lib/expenses.ts",
      "src/lib/backup-validation.ts",
      "src/lib/export.ts",
      "src/lib/photos.ts",
      "nas/systema-backup.php",
      "tests/unit/fixtures/old-*.ts",
      "tests/e2e/systema-backup-v1*.php"
    ]
  },
  "exclusions": [
    "A separate travel mode, new settings, or a default city filter on the Plan tab.",
    "A new stored booking type for hand-added entries; editing or dismissing derived Before you go lines.",
    "Support for the older Finder format (Pattern/In columns); silent merges at start-up; merging across countries or any name without the digits-then-TAB signature; de-duplicating options that are not exact copies.",
    "A dedicated recovery tool or bulk Return to route for lost plan text; re-pasting through the scoped paste is the recovery.",
    "Prompt template wording, research preferences beyond the default companions line, and sync engine or NAS receiver changes beyond the foreground trigger."
  ],
  "acceptance": [
    {
      "description": "At the savePlanRevision boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip whose unaffected cities hold a manual order, a hand-added place mid-route, a personal note, a ticked plan item, an off-route place, a place returned to the route and a visited place with a Moment: a revision scoped to one city, then one scoped to two pasted cities, leaves every out-of-scope Stop with the same fields and on/off-route state (order number excepted) and the same relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg (as new places on a returning city start): revising Salzburg leaves every Vienna place untouched and never matches one; revising Vienna keeps each leg's places in that leg's position and can retire a stale Vienna place with no leg. A level-1 heading naming no trip city or two yields no scope, a mislabelled city-action answer still yields only its city, and Edit plan changing one block scopes to that city. Fails today: the city action reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner).",
      "test": "a scoped revision changes only the cities it names"
    },
    {
      "description": "On a two-city trip whose other city has a visited Stop with a booking reference, a personal note and a linked Moment: Plan tab > Paste revised plan with only a \"# Verona\" answer preceded by a line of chatter shows a review naming Verona and saying Tirana stays as it is. After Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route state are unchanged, Verona is revised under exactly one heading, and the same paste through the prompt screen's city action from the same start stores the same plan and Stops. An answer with no city heading cannot be reviewed until a city or the whole trip is chosen, and the whole trip behaves as today. Fails today: Tirana's block is gone and its Stops are off the route.",
      "test": "a one-city paste on the Plan tab revises only that city and matches the city action"
    },
    {
      "description": "Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops.",
      "test": "re-pasting a lost city brings its kept-off-route places back with their visits"
    },
    {
      "description": "From a current-format Finder results file, both JupyterLab copy shapes (the Tab view: \"<n>TAB<comma row>\" under a TAB-led header; the Comma view: TAB-separated cells with row numbers) yield cities without numbers and every field equal to parsing the saved .csv, except the fresh option ids. A TAB left inside a comma-split cell anywhere else refuses the table instead of storing it. Fails today: the Tab view gives \"1\\tMadrid\".",
      "test": "reads a finder copy with a row number and tab before each comma line"
    },
    {
      "description": "With \"31\\tNantes\" (research; an option with a note chosen by a trip still in planning), \"33\\tNantes\" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), \"32\\tNantes\" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it, and the unreferenced exact copy is gone. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered without the signature. Importing the same copy twice afterwards adds no destination. After a sync, a second device on the fake NAS shows the same destinations with both trips linked.",
      "test": "tidying numbered duplicates keeps research, options and the chosen trip in one destination"
    },
    {
      "description": "More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword merges two lines, and the failed save is silent.",
      "test": "a personal line in Before you go can be edited and never settles a booking"
    },
    {
      "description": "With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group.",
      "test": "while travelling, finished cities and documents start folded and a choice survives opening a stop"
    },
    {
      "description": "Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing.",
      "test": "returning to the app pulls another device leg change into an open prompt"
    },
    {
      "description": "Saved prompt answers holding the default \"travelling as a party of 2\" on a trip now sized 3 describe a party of 3; companions the traveller typed, and every other saved answer, are used as saved.",
      "test": "describes the party from the current party size, not one saved with the answers"
    },
    {
      "description": "About 5 minutes on the existing disposable preview (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the NAS, so foreground sync rests on the automated fake-NAS check. (1) On the Mac, open today's Finder results .csv in JupyterLab, choose the Tab delimiter view, copy the header and a few rows, and paste them into the preview's Home > Add a finder search. Import, then repeat the same paste: expect one destination per city, no numbers, and the second import reported as refreshed. Repeat once from the Comma view. (2) On the iPhone's installed preview with the walkthrough trip: fold a city in Stops, open a Stop, tap Go to Google Maps, return, and the city is still folded. Fold and unfold Tickets and documents. In Before you go, add a line with the iPhone keyboard and reword it. Stop at any unexpected loss or duplicate.",
      "test": "manual:OWNER"
    }
  ],
  "risk": {
    "touchesAuth": false,
    "touchesPayments": false,
    "touchesSavedData": true,
    "copyOnly": false,
    "rationale": "Writes plan text and Stops through a scoped revision, merges and deletes destination records and re-points trips' opportunityId, changes how personal-preparation writes read the stored trip, changes when sync runs, and restructures cards beside booking records. No payment logic, expense or schema change (needs.ts, expenses.ts, db.ts and sync.ts are forbidden)."
  },
  "delta": {
    "step": 2,
    "today": "Pasting or editing a plan runs the revision over every extracted Stop. A Plan-tab paste of one city on a multi-city trip drops the other cities' plan text and moves their Stops to Kept off the route. The city action keeps the text but still resets the other cities' manual order.",
    "instead": "A revision speaks only for the cities in its scope: the cities a paste names, the one the traveller chooses for an unlabelled answer, or the blocks Edit plan changed. Stops of every other city keep their content, route state and relative order. Review states the scope. Re-pasting a city returns its kept-off-route places with their history.",
    "keep": [
      "The plan stays a draft until review is applied; a failed save keeps the draft.",
      "Within scope, ambiguous places must be decided before Apply, and matching, personal-place retention, checklist retirement and Kept off the route behave as today.",
      "Edit plan remains a whole-text edit with staged review.",
      "Choosing the whole trip, and plans without city headings, behave as today."
    ],
    "assumptions": [
      "A Stop belongs to a revision's scope by its leg, or with no leg by the city its planSource names; a hand-added place with no leg can be matched but is never retired by a scoped revision."
    ],
    "showMe": "On a two-city trip whose Tirana Stops are hand-ordered, Plan tab > Paste revised plan with only a \"# Verona\" answer: review says Tirana stays as it is; after Apply, Tirana's plan section, Stops and their order are exactly as before and Verona is revised."
  },
  "desiredRules": [],
  "docsDelta": [
    "README.md",
    "docs/iphone-mac-acceptance.md"
  ]
}
```
````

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



## Findings from the previous review

```json
[
  {
    "family": "Scoped plan text agrees with the reviewed scope and saved base",
    "summary": "P1. One-city Apply can change another city's rendered Plan or accept a heading that visibly names another city. The empty-Stops extract action also allows an obsolete saved plan to write Stops.",
    "counterexample": "On Verona–Tirana, give both cities a ## Route and add [Jump to route](#route-1) in Tirana. Replacing Verona's ## Route with ## Walk passes review and changes Tirana's rendered target from route-1 to route, breaking its link. On Verona–Tirana–Oslo, save only Tirana and Oslo and put a [map] reference definition in the preamble used by Tirana. Adding missing Verona first passes review but removes the overview and breaks the link in the Tirana filter. A heading such as ## Ti­ra­na in a Verona answer also passes, even though its soft hyphens are invisible without a line break. In the empty-list Extract action, pass the rendered Old Market plan after sync has committed Pyramid as the current plan. importStopsFromPlan writes Old Market alongside the saved Pyramid plan. Review Stops from plan itself rejects that stale base."
  },
  {
    "family": "Repeated-city plans remain readable and complete in every consumer",
    "summary": "P2. A qualified return-city block can still lose Stops when flat places and day-grouped places coexist. Edit plan can then treat a change to the missing Stop as formatting.",
    "counterexample": "On Vienna–Salzburg–Vienna, use # Vienna2027 with ## Route and ### Belvedere, # Salzburg with ### Fortress, then # VIENNAWEEKEND with ### Coffee House, ### Day 1 and #### Prater. The Vienna filter and city prompt include Prater and the plan need is settled. Extract, Review Stops, route-change detection and guide backfill omit Prater. Renaming it to Augarten leaves the candidate list identical. Putting both return places under ## Route reverses the omission and drops Coffee House. Using ## Day 1 / ### Museum and ### Day 2 / #### Prater in the same fallback block also drops Prater."
  },
  {
    "family": "Finder copies preserve fields and refuse stray tabs",
    "summary": "P2. Finder identifies the removed TAB-led format by scanning raw physical lines, before decoding quoted cells. This accepts the removed format with quoted headers and rejects a supported plain TAB copy.",
    "counterexample": "Take the Testhaven result, quote City and Out date in the TAB-separated header, and retain the leading TAB for the blank row-number heading. Put a TAB and GMT after the valid Checked time where Notes was empty. Preview accepts GMT as Notes. Conversely, with a normal plain TAB header and a numbered Testhaven row, put a quoted multiline Notes cell containing a line consisting of TAB, City, TAB, Out date. The baseline preserves those words and tabs. HEAD misclassifies that note line as the unsupported header and refuses the whole copy. File and paste preview share the parser."
  }
]
```

Use committed evidence to identify the invariant and which consumers were fixed or checked clean.
Follow references to earlier committed evidence when needed.
Verify each prior finding's FAMILY across every consumer in the repository.
Review the whole current patch, including behaviour outside those findings.

## Files in this diff

- README.md
- docs/iphone-mac-acceptance.md
- src/app.css
- src/components/BeforeYouGo.svelte
- src/components/FinderImport.svelte
- src/components/PersonalPrep.svelte
- src/components/PlanRevision.svelte
- src/components/tabs/PlanTab.svelte
- src/components/tabs/StopsTab.svelte
- src/lib/headings.ts
- src/lib/nas.svelte.ts
- src/lib/opportunities.ts
- src/lib/options.ts
- src/lib/plan-revision.ts
- src/lib/prep.ts
- src/lib/prompt.ts
- src/lib/stops.ts
- src/lib/trip-shape.ts
- src/routes/Home.svelte
- src/routes/Opportunity.svelte
- src/routes/PromptBuilder.svelte
- tests/e2e/booking-workflow.spec.ts
- tests/e2e/opportunities.spec.ts
- tests/e2e/plan-capture-revision.spec.ts
- tests/e2e/research.spec.ts
- tests/e2e/stops-travel.spec.ts
- tests/e2e/sync.spec.ts
- tests/e2e/travel-reliability.spec.ts
- tests/fixtures/reliability/finder-copy.txt
- tests/unit/headings.test.ts
- tests/unit/options.test.ts
- tests/unit/prep.test.ts
- tests/unit/prompt.test.ts

## Check against the contract

- [ ] **ac-1** — At the savePlanRevision boundary, exercised through Playwright, apply an explicit one-city revision on a three-city trip with manual order, a hand-added place mid-route, a personal note, a ticked item, an off-route place, a returned place and a visited place with a Moment outside scope. The saved preamble and out-of-scope Markdown are exact. Unaffected Stops keep every field and route state and their relative order, with only order numbers allowed to change. No other city's Stop is offered or accepted as a match, including a legacy unassigned Stop whose plan source identifies that city. On Vienna–Salzburg–Vienna, revising Salzburg preserves every Vienna place, including unassigned examples, and both saved Vienna blocks in their original positions. A stale base or changed Stops/legs refuses Apply atomically and leaves the draft available. In-scope reconciliation retains matching, personal data and visit history. _(proof: manual:Playwright journeys gate "an explicitly scoped revision preserves every other city's plan and Stops" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-2** — On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. _(proof: manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts)_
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

## research-and-revise-trip-plan — truth-proposed

Preview and Apply check the actual all-cities rendering, existing fragment targets and other city filters. Displayed headings are checked for names joined by invisible characters. The reviewed draft and existing scope remain available on refusal.

Steps: 2, 3

## follow-stops-and-record-visits — truth-proposed

Extraction reads flat places alongside places under their own day headings, including return visits. Direct Extract checks the saved plan in its write transaction before adding places or filling guides. The proposal retains travel folding for timely booked rides.

## consider-destinations-and-choose-trip — truth-proposed

Paste and file preview classify the decoded header. Quoted column names still identify the unsupported TAB-led copy, and quoted multiline notes remain data. Earlier imports, destination identity and visit recognition remain described in the proposal.

Steps: 1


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
+   Shows: The preview shows supported CSV and clipboard fields with literal quotes. JupyterLab's numbered Tab view needs the complete results header, rejects clipped records, preserves quoted multiline Notes and names the physical line with invalid quoting. A TAB-led copy of cells (JupyterLab's Comma view, or pandas to_clipboard) is refused whole even when the column names are quoted. Choose the Tab view or the saved CSV, since a TAB inside a cell cannot be told from a boundary. A plain TAB table with no extra header cell keeps quoted multiline notes, including text that looks like a header. The file picker and paste use the same parser. Existing clean options are marked.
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
+   Shows: A Plan-tab paste for a multi-city trip asks for one city or the whole trip. The Research city action supplies its city. The review names the scope. A city's plan is every level-1 heading that contains its name, read the same way by the Plan filter, city prompts, plan needs, Stop extraction and revision scope; a returning city's blocks are read together, and a lower heading naming a city stays in its level-1 block. The one-city review refuses and keeps the draft, offering whole-trip review, when a heading at any level in the answer or the replaced block names another city, in the Markdown or as displayed, including names containing invisible characters, when either holds raw HTML, when the rendered page shows a level-1 heading the plan is not read by or any other part of the all-cities view or another city filter would render differently, or an existing plan link would lose or change its destination, or when the city has several blocks or visits. Reopening Edit plan after a saved-plan change, a city paste included, brings back the draft against its original base and offers to load the new saved plan.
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
