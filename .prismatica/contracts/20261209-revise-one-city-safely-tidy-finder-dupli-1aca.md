---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
title: Revise one city safely, tidy Finder duplicates, and keep the itinerary
  close while travelling
issue: https://github.com/ethan-ghoreishi/systema/issues/33
intent: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
tier: heavy
stage: review
baseline:
  commit: cfe3ec535ae6d5afd9556cbb4520cb9c10313e0d
  branch: main
branch: change/20261209-revise-one-city-safely-tidy-finder-dupli-1aca
worktree: /Users/Ehsan/workspace/active/systema-lanes/20261209-revise-one-city-safely-tidy-finder-dupli-1aca
builder: codex
planHash: 386118567b39d397d7ac5bec8fa18d5d87ae81942c3bd409ce31c01737ba27d4
allowedPaths:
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
forbiddenPaths:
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
nonGoals:
  - No schema, Dexie version or new stored field or enum; Trip.prep, Opportunity
    and TripOption keep their shapes (older iPhone builds must keep syncing).
  - Before you go's derived needs, states, counts and Book it / Price it / Edit
    / Checked in actions are unchanged; the personal list never writes an
    expense, quote or booking reference.
  - Within a revision's scope, matching, ambiguity decisions, personal-place
    retention, checklist retirement, visit history, bookings, photos and Moment
    links behave exactly as today.
  - The saved Finder .csv, a plain TAB copy with row numbers, the price map
    refusal and the older-format refusal parse exactly as today.
  - Saved prompt answers other than a default-worded companions line, and
    explicit fold choices, are honoured as given.
  - Sync, backup, restore and NAS receiver formats and merge rules are unchanged.
  - A separate travel mode, new settings, or a default city filter on the Plan
    tab.
  - A new stored booking type for hand-added entries; editing or dismissing
    derived Before you go lines.
  - Support for the older Finder format (Pattern/In columns); silent merges at
    start-up; merging across countries or any name without the digits-then-TAB
    signature; de-duplicating options that are not exact copies.
  - A dedicated recovery tool or bulk Return to route for lost plan text;
    re-pasting through the scoped paste is the recovery.
  - Prompt template wording, research preferences beyond the default companions
    line, and sync engine or NAS receiver changes beyond the foreground trigger.
acceptanceChecks:
  - id: ac-1
    description: "At the savePlanRevision boundary (Playwright, since Vitest has no
      IndexedDB), on a three-city trip whose unaffected cities hold a manual
      order, a hand-added place mid-route, a personal note, a ticked plan item,
      an off-route place, a place returned to the route and a visited place with
      a Moment: a revision scoped to one city, then one scoped to two pasted
      cities, leaves every out-of-scope Stop with the same fields and
      on/off-route state (order number excepted) and the same relative order. On
      Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg
      (as new places on a returning city start): revising Salzburg leaves every
      Vienna place untouched and never matches one; revising Vienna keeps each
      leg's places in that leg's position and can retire a stale Vienna place
      with no leg. A level-1 heading naming no trip city or two yields no scope,
      a mislabelled city-action answer still yields only its city, and Edit plan
      changing one block scopes to that city. Fails today: the city action
      reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park,
      Born, Dinner)."
    test: manual:Playwright journeys gate "a scoped revision changes only the cities
      it names" in tests/e2e/plan-capture-revision.spec.ts
  - id: ac-2
    description: "On a two-city trip whose other city has a visited Stop with a
      booking reference, a personal note and a linked Moment: Plan tab > Paste
      revised plan with only a \"# Verona\" answer preceded by a line of chatter
      shows a review naming Verona and saying Tirana stays as it is. After
      Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and
      on-route state are unchanged, Verona is revised under exactly one heading,
      and the same paste through the prompt screen's city action from the same
      start stores the same plan and Stops. An answer with no city heading
      cannot be reviewed until a city or the whole trip is chosen, and the whole
      trip behaves as today. Fails today: Tirana's block is gone and its Stops
      are off the route."
    test: manual:Playwright journeys gate "a one-city paste on the Plan tab revises
      only that city and matches the city action" in
      tests/e2e/plan-capture-revision.spec.ts
  - id: ac-3
    description: "Recovery: from the affected state (planText missing Tirana; Tirana
      Stops off the route, one visited with a Moment), pasting Tirana's plan
      through the scoped paste puts the same Stop ids back on the route with
      visits, notes and the Moment link intact, and creates no duplicate Stops."
    test: manual:Playwright journeys gate "re-pasting a lost city brings its
      kept-off-route places back with their visits" in
      tests/e2e/plan-capture-revision.spec.ts
  - id: ac-4
    description: Compare the saved Finder CSV with the numbered JupyterLab Tab and
      Comma clipboard views. All supported rows match field for field except
      generated option IDs, including literal quotes. The Tab view preserves
      numbered physical lines of quoted multiline cells. The Comma view refuses
      a non-caption line whose boundary cannot be proved, naming the line and
      offering the saved CSV or Tab view. A stray tab in a comma cell is refused
      before import.
    test: reads a finder copy with a row number and tab before each comma line
  - id: ac-5
    description: "With \"31\\tNantes\" (research; an option with a note chosen by a
      trip still in planning), \"33\\tNantes\" (other research; an equivalent
      option chosen by a second trip; an option identical to the first except
      its id), \"32\\tNantes\" with a different country, and a control: one
      confirmed tidy leaves one Nantes, France holding both research texts and
      both trips' options with their ids and notes. Each trip's research link
      opens it. The exact copy keeps its original option ID and note, even
      though no trip on the Mac points to it before tidy. The other-country
      record is renamed, not merged, and the control is untouched. A second tidy
      changes nothing, and no tidy is offered when neither numbered destinations
      nor repairable trip links remain. Importing the same copy twice afterwards
      adds no destination. On the fake NAS, start the phone from the pre-tidy
      snapshot. While offline, choose the exact copy on the phone. Confirm the
      tidy on the Mac and sync the Mac before reconnecting the phone. Confirm
      the repair when offered on the phone. After sync, both devices show the
      same destinations, all three trips open the survivor’s research, and the
      offline trip still has its original optionId on both devices. Repeating
      the tidy makes no further changes."
    test: manual:Playwright journeys gate "tidying numbered duplicates keeps
      research, options and the chosen trip in one destination" in
      tests/e2e/opportunities.spec.ts
  - id: ac-6
    description: "More than a week before departure, Before you go offers Add. A
      personal line can be added, reworded, ticked and deleted, and the derived
      lines' outstanding count and states never change. Two ticks written from
      the same stale trip both persist. Rewording onto an existing line is
      refused with a message and changes nothing. A save on a trip deleted
      elsewhere says so and keeps the typed text. Trip.prep keeps its shape.
      Fails today: one of two ticks is lost, a reword merges two lines, and the
      failed save is silent."
    test: manual:Playwright journeys gate "a personal line in Before you go can be
      edited and never settles a booking" in tests/e2e/opportunities.spec.ts
  - id: ac-7
    description: "With a fixed clock and explicit zones (CI runs in UTC on Chromium
      and WebKit): during the second leg, the first city's Stops start folded
      and show their counts, the current leg is open, an untimed leg is not
      folded, and Tickets and documents is folded; before the trip it is open.
      Unfolding the first city or folding the current one, then opening a Stop
      and returning, keeps that choice. Reordering shows every group."
    test: manual:Playwright journeys gate "while travelling, finished cities and
      documents start folded and a choice survives opening a stop" in
      tests/e2e/stops-travel.spec.ts
  - id: ac-8
    description: "Two devices on the fake NAS: the phone has the research prompt
      open; the Mac changes Verona's arrival and syncs. The phone's prompt shows
      the old time until a visibilitychange to visible, then the new time with
      no other action. device() stubs schedule, so the test re-wires it and
      moves the phone's last attempt (or a fixed clock) past the minimum
      interval first; a second return within the interval schedules nothing."
    test: manual:Playwright journeys gate "returning to the app pulls another device
      leg change into an open prompt" in tests/e2e/sync.spec.ts
  - id: ac-9
    description: Saved prompt answers holding the default "travelling as a party of
      2" on a trip now sized 3 describe a party of 3; companions the traveller
      typed, and every other saved answer, are used as saved.
    test: describes the party from the current party size, not one saved with the
      answers
  - id: ac-10
    description: "About 5 minutes on the existing disposable preview
      (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the
      NAS, so foreground sync rests on the automated fake-NAS check. (1) On the
      Mac, open today's Finder results .csv in JupyterLab, choose the Tab
      delimiter view, copy the header and a few rows, and paste them into the
      preview's Home > Add a finder search. Import, then repeat the same paste:
      expect one destination per city, no numbers, and the second import
      reported as refreshed. Repeat once from the Comma view. (2) On the
      iPhone's installed preview with the walkthrough trip: fold a city in
      Stops, open a Stop, tap Go to Google Maps, return, and the city is still
      folded. Fold and unfold Tickets and documents. In Before you go, add a
      line with the iPhone keyboard and reword it. Stop at any unexpected loss
      or duplicate."
    test: manual:OWNER
docsDelta:
  - README.md
  - docs/iphone-mac-acceptance.md
createdAt: 2026-12-09T23:56:39.869Z
amendments:
  - at: 2026-12-10T03:16:30.160Z
    reason: Checks ac-1, ac-2, ac-3, ac-5, ac-6, ac-7 and ac-8 are proved by named
      Playwright tests (Vitest has no IndexedDB). Check traces test names only
      from the Vitest JSON report and runs Playwright as the pass/fail journeys
      gate, so these name their Playwright test and file and are attested by the
      owner at accept. Descriptions and test titles are unchanged.
    description: "checks: +ac-1|At the savePlanRevision boundary (Playwright, since
      Vitest has no IndexedDB), on a three-city trip whose unaffected cities
      hold a manual order, a hand-added place mid-route, a personal note, a
      ticked plan item, an off-route place, a place returned to the route and a
      visited place with a Moment: a revision scoped to one city, then one
      scoped to two pasted cities, leaves every out-of-scope Stop with the same
      fields and on/off-route state (order number excepted) and the same
      relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs
      and with no leg (as new places on a returning city start): revising
      Salzburg leaves every Vienna place untouched and never matches one;
      revising Vienna keeps each leg's places in that leg's position and can
      retire a stale Vienna place with no leg. A level-1 heading naming no trip
      city or two yields no scope, a mislabelled city-action answer still yields
      only its city, and Edit plan changing one block scopes to that city. Fails
      today: the city action reorders the other city (Born, Dinner, Sagrada,
      Park became Sagrada, Park, Born, Dinner).|manual:Playwright journeys gate
      \"a scoped revision changes only the cities it names\" in
      tests/e2e/plan-capture-revision.spec.ts, ac-2|On a two-city trip whose
      other city has a visited Stop with a booking reference, a personal note
      and a linked Moment: Plan tab > Paste revised plan with only a \"#
      Verona\" answer preceded by a line of chatter shows a review naming Verona
      and saying Tirana stays as it is. After Apply, Tirana's block
      (cityBlock(...).trim()) and its Stops' content and on-route state are
      unchanged, Verona is revised under exactly one heading, and the same paste
      through the prompt screen's city action from the same start stores the
      same plan and Stops. An answer with no city heading cannot be reviewed
      until a city or the whole trip is chosen, and the whole trip behaves as
      today. Fails today: Tirana's block is gone and its Stops are off the
      route.|manual:Playwright journeys gate \"a one-city paste on the Plan tab
      revises only that city and matches the city action\" in
      tests/e2e/plan-capture-revision.spec.ts, ac-3|Recovery: from the affected
      state (planText missing Tirana; Tirana Stops off the route, one visited
      with a Moment), pasting Tirana's plan through the scoped paste puts the
      same Stop ids back on the route with visits, notes and the Moment link
      intact, and creates no duplicate Stops.|manual:Playwright journeys gate
      \"re-pasting a lost city brings its kept-off-route places back with their
      visits\" in tests/e2e/plan-capture-revision.spec.ts, ac-5|With
      \"31\\tNantes\" (research; an option with a note chosen by a trip still in
      planning), \"33\\tNantes\" (other research; an equivalent option chosen by
      a second trip; an option identical to the first except its id),
      \"32\\tNantes\" with a different country, and a control: one confirmed
      tidy leaves one Nantes, France holding both research texts and both trips'
      options with their ids and notes. Each trip's research link opens it, and
      the unreferenced exact copy is gone. The other-country record is renamed,
      not merged, and the control is untouched. A second tidy changes nothing,
      and no tidy is offered without the signature. Importing the same copy
      twice afterwards adds no destination. After a sync, a second device on the
      fake NAS shows the same destinations with both trips
      linked.|manual:Playwright journeys gate \"tidying numbered duplicates
      keeps research, options and the chosen trip in one destination\" in
      tests/e2e/opportunities.spec.ts, ac-6|More than a week before departure,
      Before you go offers Add. A personal line can be added, reworded, ticked
      and deleted, and the derived lines' outstanding count and states never
      change. Two ticks written from the same stale trip both persist. Rewording
      onto an existing line is refused with a message and changes nothing. A
      save on a trip deleted elsewhere says so and keeps the typed text.
      Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword
      merges two lines, and the failed save is silent.|manual:Playwright
      journeys gate \"a personal line in Before you go can be edited and never
      settles a booking\" in tests/e2e/opportunities.spec.ts, ac-7|With a fixed
      clock and explicit zones (CI runs in UTC on Chromium and WebKit): during
      the second leg, the first city's Stops start folded and show their counts,
      the current leg is open, an untimed leg is not folded, and Tickets and
      documents is folded; before the trip it is open. Unfolding the first city
      or folding the current one, then opening a Stop and returning, keeps that
      choice. Reordering shows every group.|manual:Playwright journeys gate
      \"while travelling, finished cities and documents start folded and a
      choice survives opening a stop\" in tests/e2e/stops-travel.spec.ts,
      ac-8|Two devices on the fake NAS: the phone has the research prompt open;
      the Mac changes Verona's arrival and syncs. The phone's prompt shows the
      old time until a visibilitychange to visible, then the new time with no
      other action. device() stubs schedule, so the test re-wires it and moves
      the phone's last attempt (or a fixed clock) past the minimum interval
      first; a second return within the interval schedules
      nothing.|manual:Playwright journeys gate \"returning to the app pulls
      another device leg change into an open prompt\" in tests/e2e/sync.spec.ts
      -ac-1|At the savePlanRevision boundary (Playwright, since Vitest has no
      IndexedDB), on a three-city trip whose unaffected cities hold a manual
      order, a hand-added place mid-route, a personal note, a ticked plan item,
      an off-route place, a place returned to the route and a visited place with
      a Moment: a revision scoped to one city, then one scoped to two pasted
      cities, leaves every out-of-scope Stop with the same fields and
      on/off-route state (order number excepted) and the same relative order. On
      Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg
      (as new places on a returning city start): revising Salzburg leaves every
      Vienna place untouched and never matches one; revising Vienna keeps each
      leg's places in that leg's position and can retire a stale Vienna place
      with no leg. A level-1 heading naming no trip city or two yields no scope,
      a mislabelled city-action answer still yields only its city, and Edit plan
      changing one block scopes to that city. Fails today: the city action
      reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park,
      Born, Dinner).|a scoped revision changes only the cities it names, ac-2|On
      a two-city trip whose other city has a visited Stop with a booking
      reference, a personal note and a linked Moment: Plan tab > Paste revised
      plan with only a \"# Verona\" answer preceded by a line of chatter shows a
      review naming Verona and saying Tirana stays as it is. After Apply,
      Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route
      state are unchanged, Verona is revised under exactly one heading, and the
      same paste through the prompt screen's city action from the same start
      stores the same plan and Stops. An answer with no city heading cannot be
      reviewed until a city or the whole trip is chosen, and the whole trip
      behaves as today. Fails today: Tirana's block is gone and its Stops are
      off the route.|a one-city paste on the Plan tab revises only that city and
      matches the city action, ac-3|Recovery: from the affected state (planText
      missing Tirana; Tirana Stops off the route, one visited with a Moment),
      pasting Tirana's plan through the scoped paste puts the same Stop ids back
      on the route with visits, notes and the Moment link intact, and creates no
      duplicate Stops.|re-pasting a lost city brings its kept-off-route places
      back with their visits, ac-5|With \"31\\tNantes\" (research; an option
      with a note chosen by a trip still in planning), \"33\\tNantes\" (other
      research; an equivalent option chosen by a second trip; an option
      identical to the first except its id), \"32\\tNantes\" with a different
      country, and a control: one confirmed tidy leaves one Nantes, France
      holding both research texts and both trips' options with their ids and
      notes. Each trip's research link opens it, and the unreferenced exact copy
      is gone. The other-country record is renamed, not merged, and the control
      is untouched. A second tidy changes nothing, and no tidy is offered
      without the signature. Importing the same copy twice afterwards adds no
      destination. After a sync, a second device on the fake NAS shows the same
      destinations with both trips linked.|tidying numbered duplicates keeps
      research, options and the chosen trip in one destination, ac-6|More than a
      week before departure, Before you go offers Add. A personal line can be
      added, reworded, ticked and deleted, and the derived lines' outstanding
      count and states never change. Two ticks written from the same stale trip
      both persist. Rewording onto an existing line is refused with a message
      and changes nothing. A save on a trip deleted elsewhere says so and keeps
      the typed text. Trip.prep keeps its shape. Fails today: one of two ticks
      is lost, a reword merges two lines, and the failed save is silent.|a
      personal line in Before you go can be edited and never settles a booking,
      ac-7|With a fixed clock and explicit zones (CI runs in UTC on Chromium and
      WebKit): during the second leg, the first city's Stops start folded and
      show their counts, the current leg is open, an untimed leg is not folded,
      and Tickets and documents is folded; before the trip it is open. Unfolding
      the first city or folding the current one, then opening a Stop and
      returning, keeps that choice. Reordering shows every group.|while
      travelling, finished cities and documents start folded and a choice
      survives opening a stop, ac-8|Two devices on the fake NAS: the phone has
      the research prompt open; the Mac changes Verona's arrival and syncs. The
      phone's prompt shows the old time until a visibilitychange to visible,
      then the new time with no other action. device() stubs schedule, so the
      test re-wires it and moves the phone's last attempt (or a fixed clock)
      past the minimum interval first; a second return within the interval
      schedules nothing.|returning to the app pulls another device leg change
      into an open prompt"
  - at: 2026-12-10T04:00:36.289Z
    reason: The Mac cannot know whether an offline device has chosen an identical
      option. Removing its ID leaves a trip that the existing repair cannot
      relink.
    description: "checks: +ac-5|With \"31\\tNantes\" (research; an option with a
      note chosen by a trip still in planning), \"33\\tNantes\" (other research;
      an equivalent option chosen by a second trip; an option identical to the
      first except its id), \"32\\tNantes\" with a different country, and a
      control: one confirmed tidy leaves one Nantes, France holding both
      research texts and both trips' options with their ids and notes. Each
      trip's research link opens it. The exact copy keeps its original option ID
      and note, even though no trip on the Mac points to it before tidy. The
      other-country record is renamed, not merged, and the control is untouched.
      A second tidy changes nothing, and no tidy is offered when neither
      numbered destinations nor repairable trip links remain. Importing the same
      copy twice afterwards adds no destination. On the fake NAS, start the
      phone from the pre-tidy snapshot. While offline, choose the exact copy on
      the phone. Confirm the tidy on the Mac and sync the Mac before
      reconnecting the phone. Confirm the repair when offered on the phone.
      After sync, both devices show the same destinations, all three trips open
      the survivor’s research, and the offline trip still has its original
      optionId on both devices. Repeating the tidy makes no further
      changes.|manual:Playwright journeys gate \"tidying numbered duplicates
      keeps research, options and the chosen trip in one destination\" in
      tests/e2e/opportunities.spec.ts -ac-5|With \"31\\tNantes\" (research; an
      option with a note chosen by a trip still in planning), \"33\\tNantes\"
      (other research; an equivalent option chosen by a second trip; an option
      identical to the first except its id), \"32\\tNantes\" with a different
      country, and a control: one confirmed tidy leaves one Nantes, France
      holding both research texts and both trips' options with their ids and
      notes. Each trip's research link opens it, and the unreferenced exact copy
      is gone. The other-country record is renamed, not merged, and the control
      is untouched. A second tidy changes nothing, and no tidy is offered
      without the signature. Importing the same copy twice afterwards adds no
      destination. After a sync, a second device on the fake NAS shows the same
      destinations with both trips linked.|manual:Playwright journeys gate
      \"tidying numbered duplicates keeps research, options and the chosen trip
      in one destination\" in tests/e2e/opportunities.spec.ts; intent revised"
    intentRevision: For Finder destination tidy, replace the exception that permits
      dropping an exact copy with a different ID. Retain every distinct option
      ID and its note, even when its content is identical and no local trip
      points to it. Repair a late offline choice by relinking its destination
      while preserving its optionId.
  - at: 2026-12-10T19:52:18.563Z
    reason: The selected-option badge and removal warning must use the destination
      and option together. A bare line in a JupyterLab Comma-view copy could be
      either part of a note or an incomplete row, with no way to tell from the
      clipboard text.
    description: 'allow: +src/routes/Opportunity.svelte; checks: +ac-4|Compare the
      saved Finder CSV with the numbered JupyterLab Tab and Comma clipboard
      views. All supported rows match field for field except generated option
      IDs, including literal quotes. The Tab view preserves numbered physical
      lines of quoted multiline cells. The Comma view refuses a non-caption line
      whose boundary cannot be proved, naming the line and offering the saved
      CSV or Tab view. A stray tab in a comma cell is refused before
      import.|reads a finder copy with a row number and tab before each comma
      line -ac-4|From a current-format Finder results file, both JupyterLab copy
      shapes (the Tab view: "<n>TAB<comma row>" under a TAB-led header; the
      Comma view: TAB-separated cells with row numbers) yield cities without
      numbers and every field equal to parsing the saved .csv, except the fresh
      option ids. A TAB left inside a comma-split cell anywhere else refuses the
      table instead of storing it. Fails today: the Tab view gives
      "1\tMadrid".|reads a finder copy with a row number and tab before each
      comma line; intent revised'
    intentRevision: JupyterLab Comma-view copies preserve literal quotes and are
      accepted when each record is on one numbered line. If an unmarked line
      could be part of a cell or a damaged row, refuse the copy and ask for the
      saved CSV or the JupyterLab Tab view. The saved CSV and numbered Tab-view
      copies still support multiline cells and preserve the same fields.
---

# Revise one city safely, tidy Finder duplicates, and keep the itinerary close while travelling

- **Issue:** https://github.com/ethan-ghoreishi/systema/issues/33
- **Risk tier:** heavy — auth, payments, saved data, schema/migrations — full checks, sealed review, a signed owner decision, and a tested rollback route
- **Baseline:** cfe3ec535ae6d5afd9556cbb4520cb9c10313e0d on main _(never re-baselined)_
- **Intent:** 20261209-revise-one-city-safely-tidy-finder-dupli-1aca

## Intent revisions — supersedes the original request only where it conflicts

- **2026-12-10T04:00:36.289Z** _(The Mac cannot know whether an offline device has chosen an identical option. Removing its ID leaves a trip that the existing repair cannot relink.)_

  For Finder destination tidy, replace the exception that permits dropping an exact copy with a different ID. Retain every distinct option ID and its note, even when its content is identical and no local trip points to it. Repair a late offline choice by relinking its destination while preserving its optionId.

- **2026-12-10T19:52:18.563Z** _(The selected-option badge and removal warning must use the destination and option together. A bare line in a JupyterLab Comma-view copy could be either part of a note or an incomplete row, with no way to tell from the clipboard text.)_

  JupyterLab Comma-view copies preserve literal quotes and are accepted when each record is on one numbered line. If an unmarked line could be part of a cell or a damaged row, refuse the copy and ask for the saved CSV or the JupyterLab Tab view. The saved CSV and numbered Tab-view copies still support multiline cells and preserve the same fields.

## You may only change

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

## Never touch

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

## Non-goals

- No schema, Dexie version or new stored field or enum; Trip.prep, Opportunity and TripOption keep their shapes (older iPhone builds must keep syncing).
- Before you go's derived needs, states, counts and Book it / Price it / Edit / Checked in actions are unchanged; the personal list never writes an expense, quote or booking reference.
- Within a revision's scope, matching, ambiguity decisions, personal-place retention, checklist retirement, visit history, bookings, photos and Moment links behave exactly as today.
- The saved Finder .csv, a plain TAB copy with row numbers, the price map refusal and the older-format refusal parse exactly as today.
- Saved prompt answers other than a default-worded companions line, and explicit fold choices, are honoured as given.
- Sync, backup, restore and NAS receiver formats and merge rules are unchanged.
- A separate travel mode, new settings, or a default city filter on the Plan tab.
- A new stored booking type for hand-added entries; editing or dismissing derived Before you go lines.
- Support for the older Finder format (Pattern/In columns); silent merges at start-up; merging across countries or any name without the digits-then-TAB signature; de-duplicating options that are not exact copies.
- A dedicated recovery tool or bulk Return to route for lost plan text; re-pasting through the scoped paste is the recovery.
- Prompt template wording, research preferences beyond the default companions line, and sync engine or NAS receiver changes beyond the foreground trigger.

## Acceptance checks (definition of done)

- [ ] **ac-1** — At the savePlanRevision boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip whose unaffected cities hold a manual order, a hand-added place mid-route, a personal note, a ticked plan item, an off-route place, a place returned to the route and a visited place with a Moment: a revision scoped to one city, then one scoped to two pasted cities, leaves every out-of-scope Stop with the same fields and on/off-route state (order number excepted) and the same relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg (as new places on a returning city start): revising Salzburg leaves every Vienna place untouched and never matches one; revising Vienna keeps each leg's places in that leg's position and can retire a stale Vienna place with no leg. A level-1 heading naming no trip city or two yields no scope, a mislabelled city-action answer still yields only its city, and Edit plan changing one block scopes to that city. Fails today: the city action reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner). _(proof: manual:Playwright journeys gate "a scoped revision changes only the cities it names" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-2** — On a two-city trip whose other city has a visited Stop with a booking reference, a personal note and a linked Moment: Plan tab > Paste revised plan with only a "# Verona" answer preceded by a line of chatter shows a review naming Verona and saying Tirana stays as it is. After Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route state are unchanged, Verona is revised under exactly one heading, and the same paste through the prompt screen's city action from the same start stores the same plan and Stops. An answer with no city heading cannot be reviewed until a city or the whole trip is chosen, and the whole trip behaves as today. Fails today: Tirana's block is gone and its Stops are off the route. _(proof: manual:Playwright journeys gate "a one-city paste on the Plan tab revises only that city and matches the city action" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-3** — Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops. _(proof: manual:Playwright journeys gate "re-pasting a lost city brings its kept-off-route places back with their visits" in tests/e2e/plan-capture-revision.spec.ts)_
- [ ] **ac-4** — Compare the saved Finder CSV with the numbered JupyterLab Tab and Comma clipboard views. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells. The Comma view refuses a non-caption line whose boundary cannot be proved, naming the line and offering the saved CSV or Tab view. A stray tab in a comma cell is refused before import. _(proof: reads a finder copy with a row number and tab before each comma line)_
- [ ] **ac-5** — With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it. The exact copy keeps its original option ID and note, even though no trip on the Mac points to it before tidy. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered when neither numbered destinations nor repairable trip links remain. Importing the same copy twice afterwards adds no destination. On the fake NAS, start the phone from the pre-tidy snapshot. While offline, choose the exact copy on the phone. Confirm the tidy on the Mac and sync the Mac before reconnecting the phone. Confirm the repair when offered on the phone. After sync, both devices show the same destinations, all three trips open the survivor’s research, and the offline trip still has its original optionId on both devices. Repeating the tidy makes no further changes. _(proof: manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts)_
- [ ] **ac-6** — More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword merges two lines, and the failed save is silent. _(proof: manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts)_
- [ ] **ac-7** — With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group. _(proof: manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts)_
- [ ] **ac-8** — Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing. _(proof: manual:Playwright journeys gate "returning to the app pulls another device leg change into an open prompt" in tests/e2e/sync.spec.ts)_
- [ ] **ac-9** — Saved prompt answers holding the default "travelling as a party of 2" on a trip now sized 3 describe a party of 3; companions the traveller typed, and every other saved answer, are used as saved. _(proof: describes the party from the current party size, not one saved with the answers)_
- [ ] **ac-10** — About 5 minutes on the existing disposable preview (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the NAS, so foreground sync rests on the automated fake-NAS check. (1) On the Mac, open today's Finder results .csv in JupyterLab, choose the Tab delimiter view, copy the header and a few rows, and paste them into the preview's Home > Add a finder search. Import, then repeat the same paste: expect one destination per city, no numbers, and the second import reported as refreshed. Repeat once from the Comma view. (2) On the iPhone's installed preview with the walkthrough trip: fold a city in Stops, open a Stop, tap Go to Google Maps, return, and the city is still folded. Fold and unfold Tickets and documents. In Before you go, add a line with the iPhone keyboard and reword it. Stop at any unexpected loss or duplicate. _(proof: manual:OWNER)_

## Docs to update

- README.md
- docs/iphone-mac-acceptance.md

## Amendments

- 2026-12-10T03:16:30.160Z — Checks ac-1, ac-2, ac-3, ac-5, ac-6, ac-7 and ac-8 are proved by named Playwright tests (Vitest has no IndexedDB). Check traces test names only from the Vitest JSON report and runs Playwright as the pass/fail journeys gate, so these name their Playwright test and file and are attested by the owner at accept. Descriptions and test titles are unchanged.: checks: +ac-1|At the savePlanRevision boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip whose unaffected cities hold a manual order, a hand-added place mid-route, a personal note, a ticked plan item, an off-route place, a place returned to the route and a visited place with a Moment: a revision scoped to one city, then one scoped to two pasted cities, leaves every out-of-scope Stop with the same fields and on/off-route state (order number excepted) and the same relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg (as new places on a returning city start): revising Salzburg leaves every Vienna place untouched and never matches one; revising Vienna keeps each leg's places in that leg's position and can retire a stale Vienna place with no leg. A level-1 heading naming no trip city or two yields no scope, a mislabelled city-action answer still yields only its city, and Edit plan changing one block scopes to that city. Fails today: the city action reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner).|manual:Playwright journeys gate "a scoped revision changes only the cities it names" in tests/e2e/plan-capture-revision.spec.ts, ac-2|On a two-city trip whose other city has a visited Stop with a booking reference, a personal note and a linked Moment: Plan tab > Paste revised plan with only a "# Verona" answer preceded by a line of chatter shows a review naming Verona and saying Tirana stays as it is. After Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route state are unchanged, Verona is revised under exactly one heading, and the same paste through the prompt screen's city action from the same start stores the same plan and Stops. An answer with no city heading cannot be reviewed until a city or the whole trip is chosen, and the whole trip behaves as today. Fails today: Tirana's block is gone and its Stops are off the route.|manual:Playwright journeys gate "a one-city paste on the Plan tab revises only that city and matches the city action" in tests/e2e/plan-capture-revision.spec.ts, ac-3|Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops.|manual:Playwright journeys gate "re-pasting a lost city brings its kept-off-route places back with their visits" in tests/e2e/plan-capture-revision.spec.ts, ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it, and the unreferenced exact copy is gone. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered without the signature. Importing the same copy twice afterwards adds no destination. After a sync, a second device on the fake NAS shows the same destinations with both trips linked.|manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts, ac-6|More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword merges two lines, and the failed save is silent.|manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts, ac-7|With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group.|manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts, ac-8|Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing.|manual:Playwright journeys gate "returning to the app pulls another device leg change into an open prompt" in tests/e2e/sync.spec.ts -ac-1|At the savePlanRevision boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip whose unaffected cities hold a manual order, a hand-added place mid-route, a personal note, a ticked plan item, an off-route place, a place returned to the route and a visited place with a Moment: a revision scoped to one city, then one scoped to two pasted cities, leaves every out-of-scope Stop with the same fields and on/off-route state (order number excepted) and the same relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg (as new places on a returning city start): revising Salzburg leaves every Vienna place untouched and never matches one; revising Vienna keeps each leg's places in that leg's position and can retire a stale Vienna place with no leg. A level-1 heading naming no trip city or two yields no scope, a mislabelled city-action answer still yields only its city, and Edit plan changing one block scopes to that city. Fails today: the city action reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner).|a scoped revision changes only the cities it names, ac-2|On a two-city trip whose other city has a visited Stop with a booking reference, a personal note and a linked Moment: Plan tab > Paste revised plan with only a "# Verona" answer preceded by a line of chatter shows a review naming Verona and saying Tirana stays as it is. After Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route state are unchanged, Verona is revised under exactly one heading, and the same paste through the prompt screen's city action from the same start stores the same plan and Stops. An answer with no city heading cannot be reviewed until a city or the whole trip is chosen, and the whole trip behaves as today. Fails today: Tirana's block is gone and its Stops are off the route.|a one-city paste on the Plan tab revises only that city and matches the city action, ac-3|Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops.|re-pasting a lost city brings its kept-off-route places back with their visits, ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it, and the unreferenced exact copy is gone. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered without the signature. Importing the same copy twice afterwards adds no destination. After a sync, a second device on the fake NAS shows the same destinations with both trips linked.|tidying numbered duplicates keeps research, options and the chosen trip in one destination, ac-6|More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword merges two lines, and the failed save is silent.|a personal line in Before you go can be edited and never settles a booking, ac-7|With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group.|while travelling, finished cities and documents start folded and a choice survives opening a stop, ac-8|Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing.|returning to the app pulls another device leg change into an open prompt
- 2026-12-10T04:00:36.289Z — The Mac cannot know whether an offline device has chosen an identical option. Removing its ID leaves a trip that the existing repair cannot relink.: checks: +ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it. The exact copy keeps its original option ID and note, even though no trip on the Mac points to it before tidy. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered when neither numbered destinations nor repairable trip links remain. Importing the same copy twice afterwards adds no destination. On the fake NAS, start the phone from the pre-tidy snapshot. While offline, choose the exact copy on the phone. Confirm the tidy on the Mac and sync the Mac before reconnecting the phone. Confirm the repair when offered on the phone. After sync, both devices show the same destinations, all three trips open the survivor’s research, and the offline trip still has its original optionId on both devices. Repeating the tidy makes no further changes.|manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts -ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it, and the unreferenced exact copy is gone. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered without the signature. Importing the same copy twice afterwards adds no destination. After a sync, a second device on the fake NAS shows the same destinations with both trips linked.|manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts; intent revised
- 2026-12-10T19:52:18.563Z — The selected-option badge and removal warning must use the destination and option together. A bare line in a JupyterLab Comma-view copy could be either part of a note or an incomplete row, with no way to tell from the clipboard text.: allow: +src/routes/Opportunity.svelte; checks: +ac-4|Compare the saved Finder CSV with the numbered JupyterLab Tab and Comma clipboard views. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells. The Comma view refuses a non-caption line whose boundary cannot be proved, naming the line and offering the saved CSV or Tab view. A stray tab in a comma cell is refused before import.|reads a finder copy with a row number and tab before each comma line -ac-4|From a current-format Finder results file, both JupyterLab copy shapes (the Tab view: "<n>TAB<comma row>" under a TAB-led header; the Comma view: TAB-separated cells with row numbers) yield cities without numbers and every field equal to parsing the saved .csv, except the fresh option ids. A TAB left inside a comma-split cell anywhere else refuses the table instead of storing it. Fails today: the Tab view gives "1\tMadrid".|reads a finder copy with a row number and tab before each comma line; intent revised

