---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
contractHash: ac18cf22606bc510e68e2dfe8a8e92fb4d3e770f22b080d3e50e8542efe3cb1e
createdAt: 2026-12-12T00:34:58.476Z
skills:
  - ui-work
  - build
  - simplify
---

# Build brief: Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling

> This brief is scoped and self-contained. A fresh session can resume from it
> alone. Prismatica will check your work deterministically — it never reads this
> chat, only Git and your tests.

- **Linked issue:** https://github.com/ethan-ghoreishi/systema/issues/33
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Work in the lane:** /Users/Ehsan/workspace/active/systema-lanes/20261209-revise-one-city-safely-tidy-finder-dupli-1aca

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

## The plan the owner approved

This is the complete approved proposal, verbatim. `assumptions` and
`possibleConflicts` are the Planner's advisory reading — treat them as leads to
verify against the code, never as established fact.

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

## The approved Delta this change must deliver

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


## Flows near this scope (understand before you change them)

Compact cards — read a Flow's canonical file when your change touches it.

- **Capture a Moment** (`capture-moments-and-photos`) — Keep an encounter or event with optional time, place, Stop link and photographs.
  touchpoints: `src/components/MomentCapture.svelte`, `src/components/tabs/StopsTab.svelte`, `src/components/PhotoGallery.svelte`, `src/lib/moments.ts`, `src/lib/photos.ts`, `src/lib/exif.ts`, `src/lib/tz.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/capture-moments-and-photos.md`
- **Compare recorded travel costs** (`compare-travel-costs`) — Compare saved city costs and travel patterns with the evidence limits visible.
  touchpoints: `src/routes/Insights.svelte`, `src/routes/Home.svelte`, `src/lib/insights.ts`, `src/lib/csv.ts`, `src/lib/download.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/compare-travel-costs.md`
- **Compare options and choose a trip** (`consider-destinations-and-choose-trip`) — Turn destination research and travel options into a trip while retaining alternatives.
  touchpoints: `src/routes/Home.svelte`, `src/routes/Opportunity.svelte`, `src/components/FinderImport.svelte`, `src/components/OptionEditor.svelte`, `src/lib/options.ts`, `src/lib/opportunities.ts`, `src/lib/insights.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/consider-destinations-and-choose-trip.md`
- **Create and edit a trip** (`create-and-edit-trip`) — Keep a trip, its city legs, dates and departure details on the device.
  touchpoints: `src/routes/NewTrip.svelte`, `src/routes/TripEdit.svelte`, `src/routes/Trip.svelte`, `src/components/DepartureEditor.svelte`, `src/lib/trips.ts`, `src/lib/presets.ts`, `src/lib/trip-shape.ts`, `src/lib/tz.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/create-and-edit-trip.md`
- **Export a trip and save its journal** (`export-trip-and-save-journal`) — Take records out of Systema and keep a finished journal with the trip.
  touchpoints: `src/components/tabs/ExportTab.svelte`, `src/components/tabs/PlanTab.svelte`, `src/components/JournalView.svelte`, `src/lib/export.ts`, `src/lib/csv.ts`, `src/lib/journal.ts`, `src/lib/markdown.ts`, `src/lib/download.ts`, `src/lib/copy.svelte.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/export-trip-and-save-journal.md`
- **Follow Stops and record visits** (`follow-stops-and-record-visits`) — Use the planned route while keeping a separate record of actual visits.
  touchpoints: `src/components/tabs/StopsTab.svelte`, `src/components/StopsMap.svelte`, `src/components/PhotoGallery.svelte`, `src/components/PhotoPicker.svelte`, `src/lib/stops.ts`, `src/lib/maps.ts`, `src/lib/photos.ts`, `src/lib/moments.ts`, `src/lib/tz.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/follow-stops-and-record-visits.md`
- **Prepare bookings and departures** (`prepare-bookings-and-departures`) — See what remains to arrange, keep reservation and payment facts, and prepare to leave.
  touchpoints: `src/components/tabs/PlanTab.svelte`, `src/components/BeforeYouGo.svelte`, `src/components/BookNeed.svelte`, `src/components/PersonalPrep.svelte`, `src/components/NextDeparture.svelte`, `src/components/TripDocuments.svelte`, `src/components/AttachmentViewer.svelte`, `src/lib/needs.ts`, `src/lib/prep.ts`, `src/lib/readiness.ts`, `src/lib/quotes.ts`, `src/lib/attachments.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/prepare-bookings-and-departures.md`
- **Research and revise a plan** (`research-and-revise-trip-plan`) — Bring external research into a trip and reconcile Stops while retaining personal history.
  touchpoints: `src/routes/PromptBuilder.svelte`, `src/components/tabs/PlanTab.svelte`, `src/components/PastePlanDialog.svelte`, `src/components/PlanRevision.svelte`, `src/lib/prompt.ts`, `src/lib/plan-revision.ts`, `src/lib/stops.ts`, `src/lib/headings.ts`, `src/lib/copy.svelte.ts`, `src/lib/db.ts` · canonical: `.prismatica/flows/research-and-revise-trip-plan.md`
- **Sync devices and review conflicts** (`sync-devices-and-resolve-conflicts`) — Share changes through the configured NAS and retain conflicting edits for review.
  touchpoints: `src/routes/Settings.svelte`, `src/components/ConflictList.svelte`, `src/lib/nas.svelte.ts`, `src/lib/sync.ts`, `src/lib/conflicts.ts`, `src/lib/backup-validation.ts`, `src/lib/settings.ts`, `src/lib/export.ts`, `src/lib/db.ts`, `nas/systema-backup.php` · canonical: `.prismatica/flows/sync-devices-and-resolve-conflicts.md`

## App rules

- **r-external-ai-by-handoff** — Research and journaling use copied prompts and pasted answers; Systema must not call an AI API or require a paid backend.
- **r-honest-money-and-time** — Keep estimates separate from actual payments, expose unpriced expenses and preserve explicit uncertainty in recorded event times.
- **r-local-first-records** — Keep travel records on the device and support core capture and reading offline; NAS sync is optional.
- **r-preserve-personal-history** — Plan revisions must retain personal edits, visit history, photographs and linked Moments rather than deleting them when the route changes.
- **r-restore-preserves-existing-work** — Validate backups before writes and add missing records without replacing existing records; filling blank fields requires a separate explicit choice.
- **r-private-documents** — Tickets, receipts and other trip documents stay private: never in a journal, cover, trip pack or shared photo set unless chosen.


## The goal

Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling

## Stay in scope — you may ONLY change

- src/lib/plan-revision.ts
- src/lib/headings.ts
- src/components/PlanRevision.svelte
- src/components/PastePlanDialog.svelte
- src/components/tabs/PlanTab.svelte
- src/routes/PromptBuilder.svelte
- src/lib/prompt.ts
- src/lib/options.ts
- src/lib/opportunities.ts
- src/components/FinderImport.svelte
- src/routes/Home.svelte
- src/components/BeforeYouGo.svelte
- src/components/PersonalPrep.svelte
- src/lib/prep.ts
- src/components/tabs/StopsTab.svelte
- src/lib/stops.ts
- src/lib/trip-shape.ts
- src/lib/nas.svelte.ts
- src/app.css
- tests/unit/plan-revision.test.ts
- tests/unit/headings.test.ts
- tests/unit/options.test.ts
- tests/unit/prompt.test.ts
- tests/unit/prep.test.ts
- tests/unit/stops.test.ts
- tests/unit/trip-shape.test.ts
- tests/e2e/plan-capture-revision.spec.ts
- tests/e2e/research.spec.ts
- tests/e2e/opportunities.spec.ts
- tests/e2e/booking-workflow.spec.ts
- tests/e2e/stops-travel.spec.ts
- tests/e2e/sync.spec.ts
- tests/e2e/mobile.spec.ts
- tests/e2e/moments.spec.ts
- tests/e2e/production-readiness.spec.ts
- tests/e2e/travel-reliability.spec.ts
- tests/e2e/fixtures.ts
- tests/e2e/nas-fake.ts
- tests/pwa/update.spec.ts
- tests/fixtures/reliability/finder-results.csv
- tests/fixtures/reliability/finder-copy.txt
- README.md
- docs/iphone-mac-acceptance.md
- src/routes/Opportunity.svelte

Never touch:

- src/lib/db.ts
- src/lib/sync.ts
- src/lib/needs.ts
- src/lib/expenses.ts
- src/lib/backup-validation.ts
- src/lib/export.ts
- src/lib/photos.ts
- nas/systema-backup.php
- tests/unit/fixtures/old-*.ts
- tests/e2e/systema-backup-v1*.php
- No schema, Dexie version or new stored field or enum; Trip.prep, Opportunity and TripOption keep their shapes (older iPhone builds must keep syncing).
- Before you go's derived needs, states, counts and Book it / Price it / Edit / Checked in actions are unchanged; the personal list never writes an expense, quote or booking reference.
- Within a revision's scope, matching, ambiguity decisions, personal-place retention, checklist retirement, visit history, bookings, photos and Moment links behave exactly as today.
- The saved Finder .csv, a plain TAB copy with row numbers and no TAB before its header, the price map refusal and the older-format refusal parse exactly as today.
- Saved prompt answers other than a default-worded companions line, and explicit fold choices, are honoured as given.
- Sync, backup, restore and NAS receiver formats and merge rules are unchanged.
- A separate travel mode, new settings, or a default city filter on the Plan tab.
- A new stored booking type for hand-added entries; editing or dismissing derived Before you go lines.
- Support for the older Finder format (Pattern/In columns). Finder cleanup does not rename stored city names, merge or delete destinations or options, move research, rewrite trip links, create tidy receipts, or recover or migrate records from an earlier preview.
- Automatic revision scope, partial multi-city batches, or a separate visit-by-visit plan editor. Existing Markdown remains readable and deliberate whole-trip review remains available. No new Markdown format.
- A dedicated recovery tool or bulk Return to route for lost plan text; re-pasting through the scoped paste is the recovery.
- Prompt template wording, research preferences beyond the default companions line, and sync engine or NAS receiver changes beyond the foreground trigger.
- Changing which headings inside one city block Stop extraction reads as places. Within a block it stays exactly as on main (cfe3ec5), including layouts main reads incompletely or misreads: outside Route, the usual fallback can read a ### under ## Day 1 and leaves a #### place there as plan text; in a Route with days only the level below the shallowest day is read, so a Route-level place beside a day, or a place whose details contain a day, can be dropped while that day's child is read; a Route holding only a list can itself be read as a place. Such places are added by hand, and Edit plan saves a change to an unread place as formatting with no Stop writes. A wider reading is a separate change.

## Before dependent work

Family proof plan for subtle work. If an uncertain assumption could invalidate the approach, identify the smallest real operation that could disprove it, the expected observable result and a route that can observe it. Exercise it before building anything that depends on it. Reuse an existing test where it reaches that boundary. Cover each invariant across its consumers, input classes and interactions using independently derived results on a reproducible route. If the configured suite reaches that boundary, bind the guarantee to the exact named acceptance test. Identify separately run or manual evidence and what the configured Check can establish. Keep the proof and its limits easy to find in committed material. Reuse existing evidence and point to it when needed. Routine work needs none of this.

## Definition of done

- **ac-1** — At the savePlanRevision boundary, exercised through Playwright, apply an explicit one-city revision on a three-city trip with manual order, a hand-added place mid-route, a personal note, a ticked item, an off-route place, a returned place and a visited place with a Moment outside scope. The saved preamble and out-of-scope Markdown are exact. Unaffected Stops keep every field and route state and their relative order, with only order numbers allowed to change. No other city's Stop is offered or accepted as a match, including a legacy unassigned Stop whose plan source identifies that city. On Vienna–Salzburg–Vienna, revising Salzburg preserves every Vienna place, including unassigned examples, and both saved Vienna blocks in their original positions. A stale base or changed Stops/legs refuses Apply atomically and leaves the draft available. In-scope reconciliation retains matching, personal data and visit history. → proven by `manual:Playwright journeys gate "an explicitly scoped revision preserves every other city's plan and Stops" in tests/e2e/plan-capture-revision.spec.ts`
- **ac-2** — On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings, one Vienna visit written as flat place headings and the other under a Route section, the Plan filter and city prompt include both Vienna visits. Stop extraction reads every city block, tags each visit's places Vienna, and within each block extracts exactly the places main (cfe3ec5) extracts; derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same, including a change to text main's extraction does not read as a place, saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. Also refuse a one-city Apply when an authored in-page link in the preamble or any other block points into the city being revised before or after the proposed change, even if the link and target heading look unchanged. Keep the draft and offer explicit whole-trip review. A link that keeps its target in unaffected content and the app-generated contents list can still work during a successful one-city replacement. → proven by `manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts`
- **ac-3** — Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops. → proven by `manual:Playwright journeys gate "re-pasting a lost city brings its kept-off-route places back with their visits" in tests/e2e/plan-capture-revision.spec.ts`
- **ac-4** — Compare the same saved Finder CSV with its numbered JupyterLab Tab view copy. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells and requires a complete numbered row and the complete results header before caption filtering or unfinished-search skipping, so a numbered caption, a row clipped after a valid date or flight, or a header clipped with its rows is refused with its line and the saved CSV fallback. A structurally complete unfinished-search row still counts as skipped. A stray tab in a comma cell is refused before import. A TAB-led copy of cells (JupyterLab's Comma view, or pandas to_clipboard) is refused whole, naming the Tab view and the saved CSV, because a TAB inside a cell cannot be told from a cell boundary. Preserve existing price-map and old-format refusals. → proven by `reads a finder copy with a row number and tab before each comma line`
- **ac-5** — Seed two numbered Nantes, France destinations with different research and option notes, overlapping option IDs, a numbered Nantes in another country, and an unrelated control. Home lists the three originals under Earlier Finder imports with clean labels and known countries. Each destination opens separately and retains research viewing and editing, option comparison, editing and choosing. Choosing a legacy option creates a new trip with a clean city name and the original destination and option IDs. Previously saved trips retain their data. The research prompt claims a previous visit only for a destination with no country, from a completed trip to its city chosen from it or from no destination; a destination with a country claims none, because no trip records a country and an older device can add one after the trip was chosen. Chosen indicators, removal warnings and trip research links use the original destination and option pair; legacy destination-only links still open the original research. Opening the disclosure and records makes no data writes to destinations, options, trips or backup/sync records. A fresh import where only numbered records match creates one clean destination; re-importing the same results refreshes that clean destination and preserves its option IDs and notes. The numbered destinations, their contents and links stay as stored through new imports; the other country and control stay separate. Prove this at the normal Finder preview and import entry point with synthetic data. → proven by `manual:Playwright journeys gate "earlier Finder destinations stay usable and repeat imports refresh the clean destination" in tests/e2e/opportunities.spec.ts`
- **ac-6** — More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. A suggestion, delayed save or orphan recovery cannot discard unrelated typed words or close a newer editor. A save may temporarily prevent overlap instead of maintaining multiple pending edits; an unsubmitted draft survives a suggestion and a failed save. → proven by `manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts`
- **ac-7** — With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group. In the seven-day preparation window, Getting ready defaults open before the recorded start day even when no departure time is known. A ride that readiness identifies as suspect, including one that reaches the hub inside the configured buffer, does not advance the trip or leg fold. A plausible recorded ride can advance it; explicit fold choices remain authoritative. → proven by `manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts`
- **ac-8** — Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing. → proven by `manual:Playwright journeys gate "returning to the app pulls another device leg change into an open prompt" in tests/e2e/sync.spec.ts`
- **ac-9** — A saved exact app default for a party of 2 follows the trip when it is changed to 3. Every non-default saved answer is honoured. On an open editor, an actively typed companions value, even text identical to app-default wording for another party size, appears literally in the preview, city copy, whole-trip copy and download, including after using a copy action. Use the existing compatibility rule when reading default-shaped saved values and retain the current storage shape. → proven by `manual:Playwright journeys gate "every prompt on an open screen describes the party from the trip size now" in tests/e2e/research.spec.ts`
- **ac-10** — About 5 minutes on the existing disposable preview (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the NAS, so foreground sync rests on the automated fake-NAS check. (1) On the Mac, open today's Finder results .csv in JupyterLab, choose the Tab delimiter view, copy the header and a few rows, and paste them into the preview's Home > Add a finder search. Import, then repeat the same paste: expect one destination per city, no numbers, and the second import reported as refreshed. Paste a copy of the Comma view once: expect it refused, naming the Tab view and the saved CSV. (2) On the iPhone's installed preview with the walkthrough trip: fold a city in Stops, open a Stop, tap Go to Google Maps, return, and the city is still folded. Fold and unfold Tickets and documents. In Before you go, add a line with the iPhone keyboard and reword it. Stop at any unexpected loss or duplicate. → proven by `manual:OWNER`

## Docs to update as part of this change

- README.md
- docs/iphone-mac-acceptance.md

## Recommended skills (quality only — never gates)

- **ui-work** — visual / front-end work — layout, styling, interaction — _(use your agent’s equivalent)_
- **build** — implementing the change against the contract — _(use your agent’s equivalent)_
- **simplify** — reducing risk by simplifying the change — _(use your agent’s equivalent)_

## Current progress

Last checks passed (2026-12-12T00:16:51.635Z). Rework loops so far: 6.

## Before you finish

Run `prismatica flow report --auto`. It records the flows your diff provably
touched, and then prints the exact command for every flow it will not decide
for you — a merely possible hit, or a flow nothing maps to files. Answer those
yourself: `--auto` never claims a test passed and never claims behaviour is
unchanged, because no file list can establish either.

File it BEFORE `check` and commit it WITH your work — a report sitting
uncommitted proves nothing, and `check` refuses an uncommitted proof input.

## How your work will be judged

Deterministic checks run on every push and at the merge gate: the diff must stay
inside the allowed files, every acceptance check must trace to a passing test,
docs must be updated, a sealed review must match your exact diff, and the owner must sign a decision over your diff. Nothing merges until they all pass. Default is "not ready".

Current policy: acceptance evidence is the exact NAMED test, never a whole test file. After a rejection, rework is judged by the invariant FAMILY a finding named, not by matching its exact wording. A Check already bound to the reviewed head is proof — it is not to be rerun wholesale. Use the stored rejection findings from the sealed review record, verbatim, rather than re-deriving them from memory. A finding names an invariant: sweep the repository for every instance of it and list each one found plus the consumers checked clean, in one round — not one counterexample at a time.

