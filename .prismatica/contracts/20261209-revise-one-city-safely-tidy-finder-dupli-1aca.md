---
id: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
title: Revise one city safely, tidy Finder duplicates, and keep the itinerary
  close while travelling
issue: https://github.com/ethan-ghoreishi/systema/issues/33
intent: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
tier: heavy
stage: accept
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
  - The saved Finder .csv, a plain TAB copy with row numbers and no TAB before
    its header, the price map refusal and the older-format refusal parse exactly
    as today.
  - Saved prompt answers other than a default-worded companions line, and
    explicit fold choices, are honoured as given.
  - Sync, backup, restore and NAS receiver formats and merge rules are unchanged.
  - A separate travel mode, new settings, or a default city filter on the Plan
    tab.
  - A new stored booking type for hand-added entries; editing or dismissing
    derived Before you go lines.
  - Support for the older Finder format (Pattern/In columns). Finder cleanup
    does not rename stored city names, merge or delete destinations or options,
    move research, rewrite trip links, create tidy receipts, or recover or
    migrate records from an earlier preview.
  - Automatic revision scope, partial multi-city batches, or a separate
    visit-by-visit plan editor. Existing Markdown remains readable and
    deliberate whole-trip review remains available. No new Markdown format.
  - A dedicated recovery tool or bulk Return to route for lost plan text;
    re-pasting through the scoped paste is the recovery.
  - Prompt template wording, research preferences beyond the default companions
    line, and sync engine or NAS receiver changes beyond the foreground trigger.
  - "Changing which headings inside one city block Stop extraction reads as
    places. Within a block it stays exactly as on main (cfe3ec5), including
    layouts main reads incompletely or misreads: outside Route, the usual
    fallback can read a ### under ## Day 1 and leaves a #### place there as plan
    text; in a Route with days only the level below the shallowest day is read,
    so a Route-level place beside a day, or a place whose details contain a day,
    can be dropped while that day's child is read; a Route holding only a list
    can itself be read as a place. Such places are added by hand, and Edit plan
    saves a change to an unread place as formatting with no Stop writes. A wider
    reading is a separate change."
acceptanceChecks:
  - id: ac-1
    description: At the savePlanRevision boundary, exercised through Playwright,
      apply an explicit one-city revision on a three-city trip with manual
      order, a hand-added place mid-route, a personal note, a ticked item, an
      off-route place, a returned place and a visited place with a Moment
      outside scope. The saved preamble and out-of-scope Markdown are exact.
      Unaffected Stops keep every field and route state and their relative
      order, with only order numbers allowed to change. No other city's Stop is
      offered or accepted as a match, including a legacy unassigned Stop whose
      plan source identifies that city. On Vienna–Salzburg–Vienna, revising
      Salzburg preserves every Vienna place, including unassigned examples, and
      both saved Vienna blocks in their original positions. A stale base or
      changed Stops/legs refuses Apply atomically and leaves the draft
      available. In-scope reconciliation retains matching, personal data and
      visit history.
    test: manual:Playwright journeys gate "an explicitly scoped revision preserves
      every other city's plan and Stops" in
      tests/e2e/plan-capture-revision.spec.ts
  - id: ac-2
    description: On Verona–Tirana, Plan tab > Paste revised plan requires a City or
      Whole trip choice even for an answer with a clear Verona heading, and the
      prompt's Verona action supplies that city directly. From the same saved
      state, both city paths save the same text and Stops for a compatible
      one-block answer with introductory prose; Tirana's text, booking, personal
      note, visited Stop and Moment are preserved. Headingless answers work
      after a city is chosen. A mislabelled or mixed-case ambiguous heading, a
      multi-block paste or a city visited on several legs cannot be applied as
      one city; neither can an answer or replaced block holding raw HTML or a
      heading that names another city as rendered, nor a change that would make
      any other part of the plan render differently. Preserve the draft and
      require corrected text or an explicit whole-trip choice. Whole-trip review
      retains the submitted structure and existing reconciliation. On a legacy
      Vienna–Salzburg–Vienna plan with qualified headings, one Vienna visit
      written as flat place headings and the other under a Route section, the
      Plan filter and city prompt include both Vienna visits. Stop extraction
      reads every city block, tags each visit's places Vienna, and within each
      block extracts exactly the places main (cfe3ec5) extracts; derived plan
      needs remain settled for written cities. A formatting-only Edit plan that
      leaves the extracted candidates the same, including a change to text
      main's extraction does not read as a place, saves the submitted Markdown
      verbatim with no Stop writes; route-changing full-plan edits require
      explicit whole-trip review. Review Stops from plan uses the saved text.
      Also refuse a one-city Apply when an authored in-page link in the preamble
      or any other block points into the city being revised before or after the
      proposed change, even if the link and target heading look unchanged. Keep
      the draft and offer explicit whole-trip review. A link that keeps its
      target in unaffected content and the app-generated contents list can still
      work during a successful one-city replacement.
    test: manual:Playwright journeys gate "both paste routes honour explicit scope
      and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts
  - id: ac-3
    description: "Recovery: from the affected state (planText missing Tirana; Tirana
      Stops off the route, one visited with a Moment), pasting Tirana's plan
      through the scoped paste puts the same Stop ids back on the route with
      visits, notes and the Moment link intact, and creates no duplicate Stops."
    test: manual:Playwright journeys gate "re-pasting a lost city brings its
      kept-off-route places back with their visits" in
      tests/e2e/plan-capture-revision.spec.ts
  - id: ac-4
    description: Compare the same saved Finder CSV with its numbered JupyterLab Tab
      view copy. All supported rows match field for field except generated
      option IDs, including literal quotes. The Tab view preserves numbered
      physical lines of quoted multiline cells and requires a complete numbered
      row and the complete results header before caption filtering or
      unfinished-search skipping, so a numbered caption, a row clipped after a
      valid date or flight, or a header clipped with its rows is refused with
      its line and the saved CSV fallback. A structurally complete
      unfinished-search row still counts as skipped. A stray tab in a comma cell
      is refused before import. A TAB-led copy of cells (JupyterLab's Comma
      view, or pandas to_clipboard) is refused whole, naming the Tab view and
      the saved CSV, because a TAB inside a cell cannot be told from a cell
      boundary. Preserve existing price-map and old-format refusals.
    test: reads a finder copy with a row number and tab before each comma line
  - id: ac-5
    description: Seed two numbered Nantes, France destinations with different
      research and option notes, overlapping option IDs, a numbered Nantes in
      another country, and an unrelated control. Home lists the three originals
      under Earlier Finder imports with clean labels and known countries. Each
      destination opens separately and retains research viewing and editing,
      option comparison, editing and choosing. Choosing a legacy option creates
      a new trip with a clean city name and the original destination and option
      IDs. Previously saved trips retain their data. The research prompt claims
      a previous visit only for a destination with no country, from a completed
      trip to its city chosen from it or from no destination; a destination with
      a country claims none, because no trip records a country and an older
      device can add one after the trip was chosen. Chosen indicators, removal
      warnings and trip research links use the original destination and option
      pair; legacy destination-only links still open the original research.
      Opening the disclosure and records makes no data writes to destinations,
      options, trips or backup/sync records. A fresh import where only numbered
      records match creates one clean destination; re-importing the same results
      refreshes that clean destination and preserves its option IDs and notes.
      The numbered destinations, their contents and links stay as stored through
      new imports; the other country and control stay separate. Prove this at
      the normal Finder preview and import entry point with synthetic data.
    test: manual:Playwright journeys gate "earlier Finder destinations stay usable
      and repeat imports refresh the clean destination" in
      tests/e2e/opportunities.spec.ts
  - id: ac-6
    description: More than a week before departure, Before you go offers Add. A
      personal line can be added, reworded, ticked and deleted, and the derived
      lines' outstanding count and states never change. Two ticks written from
      the same stale trip both persist. Rewording onto an existing line is
      refused with a message and changes nothing. A save on a trip deleted
      elsewhere says so and keeps the typed text. Trip.prep keeps its shape. A
      suggestion, delayed save or orphan recovery cannot discard unrelated typed
      words or close a newer editor. A save may temporarily prevent overlap
      instead of maintaining multiple pending edits; an unsubmitted draft
      survives a suggestion and a failed save.
    test: manual:Playwright journeys gate "a personal line in Before you go can be
      edited and never settles a booking" in tests/e2e/opportunities.spec.ts
  - id: ac-7
    description: "With a fixed clock and explicit zones (CI runs in UTC on Chromium
      and WebKit): during the second leg, the first city's Stops start folded
      and show their counts, the current leg is open, an untimed leg is not
      folded, and Tickets and documents is folded; before the trip it is open.
      Unfolding the first city or folding the current one, then opening a Stop
      and returning, keeps that choice. Reordering shows every group. In the
      seven-day preparation window, Getting ready defaults open before the
      recorded start day even when no departure time is known. A ride that
      readiness identifies as suspect, including one that reaches the hub inside
      the configured buffer, does not advance the trip or leg fold. A plausible
      recorded ride can advance it; explicit fold choices remain authoritative."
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
    description: A saved exact app default for a party of 2 follows the trip when it
      is changed to 3. Every non-default saved answer is honoured. On an open
      editor, an actively typed companions value, even text identical to
      app-default wording for another party size, appears literally in the
      preview, city copy, whole-trip copy and download, including after using a
      copy action. Use the existing compatibility rule when reading
      default-shaped saved values and retain the current storage shape.
    test: manual:Playwright journeys gate "every prompt on an open screen describes
      the party from the trip size now" in tests/e2e/research.spec.ts
  - id: ac-10
    description: "About 5 minutes on the existing disposable preview
      (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the
      NAS, so foreground sync rests on the automated fake-NAS check. (1) On the
      Mac, open today's Finder results .csv in JupyterLab, choose the Tab
      delimiter view, copy the header and a few rows, and paste them into the
      preview's Home > Add a finder search. Import, then repeat the same paste:
      expect one destination per city, no numbers, and the second import
      reported as refreshed. Paste a copy of the Comma view once: expect it
      refused, naming the Tab view and the saved CSV. (2) On the iPhone's
      installed preview with the walkthrough trip: fold a city in Stops, open a
      Stop, tap Go to Google Maps, return, and the city is still folded. Fold
      and unfold Tickets and documents. In Before you go, add a line with the
      iPhone keyboard and reword it. Stop at any unexpected loss or duplicate."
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
  - at: 2026-12-11T00:59:29.391Z
    reason: Four sealed rejections exposed recurring risks in automatic plan
      reconstruction and Finder consolidation across offline devices. Explicit
      review scope and direct access to earlier imports preserve the everyday
      benefits and remove the need to infer destructive changes.
    description: "non-goals: +Support for the older Finder format (Pattern/In
      columns). Finder cleanup does not rename stored city names, merge or
      delete destinations or options, move research, rewrite trip links, create
      tidy receipts, or recover or migrate records from an earlier preview.,
      Automatic revision scope, partial multi-city batches, or a separate
      visit-by-visit plan editor. Existing Markdown remains readable and
      deliberate whole-trip review remains available. No new Markdown format.
      -Support for the older Finder format (Pattern/In columns); silent merges
      at start-up; merging across countries or any name without the
      digits-then-TAB signature; de-duplicating options that are not exact
      copies.; checks: +ac-1|At the savePlanRevision boundary, exercised through
      Playwright, apply an explicit one-city revision on a three-city trip with
      manual order, a hand-added place mid-route, a personal note, a ticked
      item, an off-route place, a returned place and a visited place with a
      Moment outside scope. The saved preamble and out-of-scope Markdown are
      exact. Unaffected Stops keep every field and route state and their
      relative order, with only order numbers allowed to change. No other city's
      Stop is offered or accepted as a match, including a legacy unassigned Stop
      whose plan source identifies that city. On Vienna–Salzburg–Vienna,
      revising Salzburg preserves every Vienna place, including unassigned
      examples, and both saved Vienna blocks in their original positions. A
      stale base or changed Stops/legs refuses Apply atomically and leaves the
      draft available. In-scope reconciliation retains matching, personal data
      and visit history.|manual:Playwright journeys gate \"an explicitly scoped
      revision preserves every other city's plan and Stops\" in
      tests/e2e/plan-capture-revision.spec.ts, ac-2|On Verona–Tirana, Plan tab >
      Paste revised plan requires a City or Whole trip choice even for an answer
      with a clear Verona heading, and the prompt's Verona action supplies that
      city directly. From the same saved state, both city paths save the same
      text and Stops for a compatible one-block answer with introductory prose;
      Tirana's text, booking, personal note, visited Stop and Moment are
      preserved. Headingless answers work after a city is chosen. A mislabelled
      or mixed-case ambiguous heading, a multi-block paste or a city visited on
      several legs cannot be applied as one city; preserve the draft and require
      corrected text or an explicit whole-trip choice. Whole-trip review retains
      the submitted structure and existing reconciliation. On a legacy
      Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and
      fallback sections, the Plan filter and city prompt include both Vienna
      visits; Stop extraction includes their places and derived plan needs
      remain settled for written cities. A formatting-only Edit plan that leaves
      the extracted candidates the same saves the submitted Markdown verbatim
      with no Stop writes; route-changing full-plan edits require explicit
      whole-trip review. Review Stops from plan uses the saved
      text.|manual:Playwright journeys gate \"both paste routes honour explicit
      scope and keep the plan structure\" in
      tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the same saved
      Finder CSV with its numbered JupyterLab Tab and Comma clipboard views. All
      supported rows match field for field except generated option IDs,
      including literal quotes. The Tab view preserves numbered physical lines
      of quoted multiline cells. The Comma view requires a complete numbered row
      before caption filtering or unfinished-search skipping, so a numbered
      caption or a row clipped after a valid date or flight is refused with its
      line and the saved CSV or Tab fallback. A structurally complete
      unfinished-search row still counts as skipped. A stray tab in a comma cell
      is refused before import. Preserve existing price-map and old-format
      refusals.|reads a finder copy with a row number and tab before each comma
      line, ac-5|Seed two numbered Nantes, France destinations with different
      research and option notes, overlapping option IDs, a numbered Nantes in
      another country, and an unrelated control. Home lists the three originals
      under Earlier Finder imports with clean labels and known countries. Each
      destination opens separately and retains research viewing and editing,
      option comparison, editing and choosing. Choosing a legacy option creates
      a new trip with a clean city name and the original destination and option
      IDs. Previously saved trips retain their data and genuine recorded visits
      remain recognised. Chosen indicators, removal warnings and trip research
      links use the original destination and option pair; legacy
      destination-only links still open the original research. Opening the
      disclosure and records makes no data writes to destinations, options,
      trips or backup/sync records. A fresh import where only numbered records
      match creates one clean destination; re-importing the same results
      refreshes that clean destination and preserves its option IDs and notes.
      The numbered destinations, their contents and links stay as stored through
      new imports; the other country and control stay separate. Prove this at
      the normal Finder preview and import entry point with synthetic
      data.|manual:Playwright journeys gate \"earlier Finder destinations stay
      usable and repeat imports refresh the clean destination\" in
      tests/e2e/opportunities.spec.ts, ac-6|More than a week before departure,
      Before you go offers Add. A personal line can be added, reworded, ticked
      and deleted, and the derived lines' outstanding count and states never
      change. Two ticks written from the same stale trip both persist. Rewording
      onto an existing line is refused with a message and changes nothing. A
      save on a trip deleted elsewhere says so and keeps the typed text.
      Trip.prep keeps its shape. A suggestion, delayed save or orphan recovery
      cannot discard unrelated typed words or close a newer editor. A save may
      temporarily prevent overlap instead of maintaining multiple pending edits;
      an unsubmitted draft survives a suggestion and a failed
      save.|manual:Playwright journeys gate \"a personal line in Before you go
      can be edited and never settles a booking\" in
      tests/e2e/opportunities.spec.ts, ac-7|With a fixed clock and explicit
      zones (CI runs in UTC on Chromium and WebKit): during the second leg, the
      first city's Stops start folded and show their counts, the current leg is
      open, an untimed leg is not folded, and Tickets and documents is folded;
      before the trip it is open. Unfolding the first city or folding the
      current one, then opening a Stop and returning, keeps that choice.
      Reordering shows every group. In the seven-day preparation window, Getting
      ready defaults open before the recorded start day even when no departure
      time is known. A ride that readiness identifies as suspect, including one
      that reaches the hub inside the configured buffer, does not advance the
      trip or leg fold. A plausible recorded ride can advance it; explicit fold
      choices remain authoritative.|manual:Playwright journeys gate \"while
      travelling, finished cities and documents start folded and a choice
      survives opening a stop\" in tests/e2e/stops-travel.spec.ts, ac-9|A saved
      exact app default for a party of 2 follows the trip when it is changed to
      3. Every non-default saved answer is honoured. On an open editor, an
      actively typed companions value, even text identical to app-default
      wording for another party size, appears literally in the preview, city
      copy, whole-trip copy and download, including after using a copy action.
      Use the existing compatibility rule when reading default-shaped saved
      values and retain the current storage shape.|manual:Playwright journeys
      gate \"every prompt on an open screen describes the party from the trip
      size now\" in tests/e2e/research.spec.ts -ac-1|At the savePlanRevision
      boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip
      whose unaffected cities hold a manual order, a hand-added place mid-route,
      a personal note, a ticked plan item, an off-route place, a place returned
      to the route and a visited place with a Moment: a revision scoped to one
      city, then one scoped to two pasted cities, leaves every out-of-scope Stop
      with the same fields and on/off-route state (order number excepted) and
      the same relative order. On Vienna-Salzburg-Vienna, with Vienna places
      both on legs and with no leg (as new places on a returning city start):
      revising Salzburg leaves every Vienna place untouched and never matches
      one; revising Vienna keeps each leg's places in that leg's position and
      can retire a stale Vienna place with no leg. A level-1 heading naming no
      trip city or two yields no scope, a mislabelled city-action answer still
      yields only its city, and Edit plan changing one block scopes to that
      city. Fails today: the city action reorders the other city (Born, Dinner,
      Sagrada, Park became Sagrada, Park, Born, Dinner).|manual:Playwright
      journeys gate \"a scoped revision changes only the cities it names\" in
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
      tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the saved Finder CSV
      with the numbered JupyterLab Tab and Comma clipboard views. All supported
      rows match field for field except generated option IDs, including literal
      quotes. The Tab view preserves numbered physical lines of quoted multiline
      cells. The Comma view refuses a non-caption line whose boundary cannot be
      proved, naming the line and offering the saved CSV or Tab view. A stray
      tab in a comma cell is refused before import.|reads a finder copy with a
      row number and tab before each comma line, ac-5|With \"31\\tNantes\"
      (research; an option with a note chosen by a trip still in planning),
      \"33\\tNantes\" (other research; an equivalent option chosen by a second
      trip; an option identical to the first except its id), \"32\\tNantes\"
      with a different country, and a control: one confirmed tidy leaves one
      Nantes, France holding both research texts and both trips' options with
      their ids and notes. Each trip's research link opens it. The exact copy
      keeps its original option ID and note, even though no trip on the Mac
      points to it before tidy. The other-country record is renamed, not merged,
      and the control is untouched. A second tidy changes nothing, and no tidy
      is offered when neither numbered destinations nor repairable trip links
      remain. Importing the same copy twice afterwards adds no destination. On
      the fake NAS, start the phone from the pre-tidy snapshot. While offline,
      choose the exact copy on the phone. Confirm the tidy on the Mac and sync
      the Mac before reconnecting the phone. Confirm the repair when offered on
      the phone. After sync, both devices show the same destinations, all three
      trips open the survivor’s research, and the offline trip still has its
      original optionId on both devices. Repeating the tidy makes no further
      changes.|manual:Playwright journeys gate \"tidying numbered duplicates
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
      ac-9|Saved prompt answers holding the default \"travelling as a party of
      2\" on a trip now sized 3 describe a party of 3; companions the traveller
      typed, and every other saved answer, are used as saved.|describes the
      party from the current party size, not one saved with the answers; intent
      revised"
    note: Prefer deleting the superseded code paths to adapting them. Keep
      acceptance evidence under one exact named test per check, with focused
      family and consumer evidence in Git and the existing owner preview
      walkthrough. Reuse the existing disclosure, review and import paths. The
      earlier-import view can be proved with isolated browser data because it
      performs no migration or repair. Normal sync remains covered by ac-8.
    intentRevision: >-
      Replace scope inferred from headings or edited text with a deliberate
      one-city or whole-trip revision. The Research screen's city action already
      supplies the choice. Confirm the scope at review and use the reviewed
      saved base. In a one-city paste, replace one safely identifiable block in
      place or insert a missing block for recovery. Keep the exact text, order
      and structure outside that block. Keep existing nested headings and prose
      in the answer, including any introductory text; add a city heading only
      when needed to file a headingless answer. A city visited on several legs,
      more than one relevant saved or pasted block, or an ambiguous or
      conflicting heading or target requires correcting the draft or explicitly
      choosing whole-trip review. Keep the draft through that choice. Do not use
      a stricter write rule to change how existing legacy headings are read.
      Preserve all repeated-city blocks in the Plan filter, city prompts, Stop
      extraction and derived plan needs. Edit plan preserves the exact submitted
      text and can save formatting-only changes with no Stop writes when the
      existing extractor yields the same candidates. Route-changing full-plan
      edits require an explicit whole-trip review. Review Stops from plan still
      reads the saved plan and does not replace its text. Preserve existing
      matching, history and missing-city recovery.


      Supersede the earlier Finder tidy and offline relinking requirements. On
      Home, keep numbered legacy destinations directly accessible in one Earlier
      Finder imports disclosure. Use cleaned display labels there, show known
      countries and distinguish the original entries. Each link opens its
      original, fully usable destination. Keep each record, research entry,
      option and existing trip link in place. When choosing an option from an
      earlier import, use the clean name for the new trip city while retaining
      the original destination and option IDs. Keep genuine visit recognition
      for existing linked trips. Normal imports use the existing
      clean-destination and option-refresh rules with country distinctions,
      excluding numbered legacy records from import matching. When only earlier
      imports exist, a fresh import may create one clean destination for the
      city and country. Repeating it refreshes that destination. Preserve the
      supported CSV and clipboard formats and refuse malformed numbered rows
      before preview.


      Retain personal preparation with transactional writes and draft
      protection, the existing travel disclosures with recorded start evidence
      and remembered choices, and current research prompts including the
      foreground sync trigger. The saved default companions compatibility rule
      still applies to exact default wording; current user edits are literal in
      every output.


      Update README.md and docs/iphone-mac-acceptance.md to document the
      resulting journeys and named proof. Refresh the affected Flow proposals
      and report through Prismatica against the resulting implementation.
      Describe earlier Finder access and explicit plan revision in their own
      Flows, remove Finder migration and replay claims from the destinations,
      sync and restore proposals and report, and retain the preparation, travel
      and foreground sync changes that the final patch proves.
  - at: 2026-12-11T18:41:56.326Z
    reason: "A destination's country cannot establish a past visit: no trip or leg
      records a country, and an older device can add one to a countryless
      destination after its trip was chosen (review 7). The owner accepted
      reduced automatic visit recognition over an unsupported claim, so ac-5
      states the rule the code now follows."
    description: 'checks: +ac-5|Seed two numbered Nantes, France destinations with
      different research and option notes, overlapping option IDs, a numbered
      Nantes in another country, and an unrelated control. Home lists the three
      originals under Earlier Finder imports with clean labels and known
      countries. Each destination opens separately and retains research viewing
      and editing, option comparison, editing and choosing. Choosing a legacy
      option creates a new trip with a clean city name and the original
      destination and option IDs. Previously saved trips retain their data. The
      research prompt claims a previous visit only for a destination with no
      country, from a completed trip to its city chosen from it or from no
      destination; a destination with a country claims none, because no trip
      records a country and an older device can add one after the trip was
      chosen. Chosen indicators, removal warnings and trip research links use
      the original destination and option pair; legacy destination-only links
      still open the original research. Opening the disclosure and records makes
      no data writes to destinations, options, trips or backup/sync records. A
      fresh import where only numbered records match creates one clean
      destination; re-importing the same results refreshes that clean
      destination and preserves its option IDs and notes. The numbered
      destinations, their contents and links stay as stored through new imports;
      the other country and control stay separate. Prove this at the normal
      Finder preview and import entry point with synthetic
      data.|manual:Playwright journeys gate "earlier Finder destinations stay
      usable and repeat imports refresh the clean destination" in
      tests/e2e/opportunities.spec.ts -ac-5|Seed two numbered Nantes, France
      destinations with different research and option notes, overlapping option
      IDs, a numbered Nantes in another country, and an unrelated control. Home
      lists the three originals under Earlier Finder imports with clean labels
      and known countries. Each destination opens separately and retains
      research viewing and editing, option comparison, editing and choosing.
      Choosing a legacy option creates a new trip with a clean city name and the
      original destination and option IDs. Previously saved trips retain their
      data and genuine recorded visits remain recognised. Chosen indicators,
      removal warnings and trip research links use the original destination and
      option pair; legacy destination-only links still open the original
      research. Opening the disclosure and records makes no data writes to
      destinations, options, trips or backup/sync records. A fresh import where
      only numbered records match creates one clean destination; re-importing
      the same results refreshes that clean destination and preserves its option
      IDs and notes. The numbered destinations, their contents and links stay as
      stored through new imports; the other country and control stay separate.
      Prove this at the normal Finder preview and import entry point with
      synthetic data.|manual:Playwright journeys gate "earlier Finder
      destinations stay usable and repeat imports refresh the clean destination"
      in tests/e2e/opportunities.spec.ts; intent revised'
    intentRevision: Visit recognition claims a previous visit only where the records
      establish it. A destination with a country claims none. A destination with
      no country claims a completed trip to its city chosen from it or from no
      destination. This replaces "keep genuine visit recognition for existing
      linked trips".
  - at: 2026-12-11T19:28:08.275Z
    reason: "Review 8: no row check can tell a TAB inside a cell from a cell
      boundary in a TAB-led copy of cells, and a one-city write checked bytes,
      not the rendered page. The owner approved dropping JupyterLab's Comma view
      for the Tab view and the saved CSV, and preferring safe one-city revisions
      over formatting flexibility."
    description: "non-goals: +The saved Finder .csv, a plain TAB copy with row
      numbers and no TAB before its header, the price map refusal and the
      older-format refusal parse exactly as today. -The saved Finder .csv, a
      plain TAB copy with row numbers, the price map refusal and the
      older-format refusal parse exactly as today.; checks: +ac-2|On
      Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip
      choice even for an answer with a clear Verona heading, and the prompt's
      Verona action supplies that city directly. From the same saved state, both
      city paths save the same text and Stops for a compatible one-block answer
      with introductory prose; Tirana's text, booking, personal note, visited
      Stop and Moment are preserved. Headingless answers work after a city is
      chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste
      or a city visited on several legs cannot be applied as one city; neither
      can an answer or replaced block holding raw HTML or a heading that names
      another city as rendered, nor a change that would make any other part of
      the plan render differently. Preserve the draft and require corrected text
      or an explicit whole-trip choice. Whole-trip review retains the submitted
      structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna
      plan with qualified headings and mixed Route and fallback sections, the
      Plan filter and city prompt include both Vienna visits; Stop extraction
      includes their places and derived plan needs remain settled for written
      cities. A formatting-only Edit plan that leaves the extracted candidates
      the same saves the submitted Markdown verbatim with no Stop writes;
      route-changing full-plan edits require explicit whole-trip review. Review
      Stops from plan uses the saved text.|manual:Playwright journeys gate
      \"both paste routes honour explicit scope and keep the plan structure\" in
      tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the same saved
      Finder CSV with its numbered JupyterLab Tab view copy. All supported rows
      match field for field except generated option IDs, including literal
      quotes. The Tab view preserves numbered physical lines of quoted multiline
      cells and requires a complete numbered row and the complete results header
      before caption filtering or unfinished-search skipping, so a numbered
      caption, a row clipped after a valid date or flight, or a header clipped
      with its rows is refused with its line and the saved CSV fallback. A
      structurally complete unfinished-search row still counts as skipped. A
      stray tab in a comma cell is refused before import. A TAB-led copy of
      cells (JupyterLab's Comma view, or pandas to_clipboard) is refused whole,
      naming the Tab view and the saved CSV, because a TAB inside a cell cannot
      be told from a cell boundary. Preserve existing price-map and old-format
      refusals.|reads a finder copy with a row number and tab before each comma
      line, ac-10|About 5 minutes on the existing disposable preview
      (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the
      NAS, so foreground sync rests on the automated fake-NAS check. (1) On the
      Mac, open today's Finder results .csv in JupyterLab, choose the Tab
      delimiter view, copy the header and a few rows, and paste them into the
      preview's Home > Add a finder search. Import, then repeat the same paste:
      expect one destination per city, no numbers, and the second import
      reported as refreshed. Paste a copy of the Comma view once: expect it
      refused, naming the Tab view and the saved CSV. (2) On the iPhone's
      installed preview with the walkthrough trip: fold a city in Stops, open a
      Stop, tap Go to Google Maps, return, and the city is still folded. Fold
      and unfold Tickets and documents. In Before you go, add a line with the
      iPhone keyboard and reword it. Stop at any unexpected loss or
      duplicate.|manual:OWNER -ac-2|On Verona–Tirana, Plan tab > Paste revised
      plan requires a City or Whole trip choice even for an answer with a clear
      Verona heading, and the prompt's Verona action supplies that city
      directly. From the same saved state, both city paths save the same text
      and Stops for a compatible one-block answer with introductory prose;
      Tirana's text, booking, personal note, visited Stop and Moment are
      preserved. Headingless answers work after a city is chosen. A mislabelled
      or mixed-case ambiguous heading, a multi-block paste or a city visited on
      several legs cannot be applied as one city; preserve the draft and require
      corrected text or an explicit whole-trip choice. Whole-trip review retains
      the submitted structure and existing reconciliation. On a legacy
      Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and
      fallback sections, the Plan filter and city prompt include both Vienna
      visits; Stop extraction includes their places and derived plan needs
      remain settled for written cities. A formatting-only Edit plan that leaves
      the extracted candidates the same saves the submitted Markdown verbatim
      with no Stop writes; route-changing full-plan edits require explicit
      whole-trip review. Review Stops from plan uses the saved
      text.|manual:Playwright journeys gate \"both paste routes honour explicit
      scope and keep the plan structure\" in
      tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the same saved
      Finder CSV with its numbered JupyterLab Tab and Comma clipboard views. All
      supported rows match field for field except generated option IDs,
      including literal quotes. The Tab view preserves numbered physical lines
      of quoted multiline cells. The Comma view requires a complete numbered row
      before caption filtering or unfinished-search skipping, so a numbered
      caption or a row clipped after a valid date or flight is refused with its
      line and the saved CSV or Tab fallback. A structurally complete
      unfinished-search row still counts as skipped. A stray tab in a comma cell
      is refused before import. Preserve existing price-map and old-format
      refusals.|reads a finder copy with a row number and tab before each comma
      line, ac-10|About 5 minutes on the existing disposable preview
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
      or duplicate.|manual:OWNER; intent revised"
    intentRevision: "JupyterLab's Comma view is no longer a supported clipboard
      format: a TAB-led copy of cells (the Comma view, or pandas to_clipboard)
      is refused for the Tab view or the saved CSV. A one-city revision refuses
      raw HTML, a heading that names another city as rendered, and any change to
      how another part of the plan renders; whole-trip review remains
      available."
  - at: 2026-12-11T20:37:56.729Z
    reason: Generated heading IDs can be reassigned to a different place inside a
      revised city. An unchanged link from another city can therefore still
      point to a different place. With no stable place identity in Markdown,
      requiring whole-trip review for this dependency is simpler and safer than
      matching edited headings.
    description: "checks: +ac-2|On Verona–Tirana, Plan tab > Paste revised plan
      requires a City or Whole trip choice even for an answer with a clear
      Verona heading, and the prompt's Verona action supplies that city
      directly. From the same saved state, both city paths save the same text
      and Stops for a compatible one-block answer with introductory prose;
      Tirana's text, booking, personal note, visited Stop and Moment are
      preserved. Headingless answers work after a city is chosen. A mislabelled
      or mixed-case ambiguous heading, a multi-block paste or a city visited on
      several legs cannot be applied as one city; neither can an answer or
      replaced block holding raw HTML or a heading that names another city as
      rendered, nor a change that would make any other part of the plan render
      differently. Preserve the draft and require corrected text or an explicit
      whole-trip choice. Whole-trip review retains the submitted structure and
      existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with
      qualified headings and mixed Route and fallback sections, the Plan filter
      and city prompt include both Vienna visits; Stop extraction includes their
      places and derived plan needs remain settled for written cities. A
      formatting-only Edit plan that leaves the extracted candidates the same
      saves the submitted Markdown verbatim with no Stop writes; route-changing
      full-plan edits require explicit whole-trip review. Review Stops from plan
      uses the saved text. Also refuse a one-city Apply when an authored in-page
      link in the preamble or any other block points into the city being revised
      before or after the proposed change, even if the link and target heading
      look unchanged. Keep the draft and offer explicit whole-trip review. A
      link that keeps its target in unaffected content and the app-generated
      contents list can still work during a successful one-city
      replacement.|manual:Playwright journeys gate \"both paste routes honour
      explicit scope and keep the plan structure\" in
      tests/e2e/plan-capture-revision.spec.ts -ac-2|On Verona–Tirana, Plan tab >
      Paste revised plan requires a City or Whole trip choice even for an answer
      with a clear Verona heading, and the prompt's Verona action supplies that
      city directly. From the same saved state, both city paths save the same
      text and Stops for a compatible one-block answer with introductory prose;
      Tirana's text, booking, personal note, visited Stop and Moment are
      preserved. Headingless answers work after a city is chosen. A mislabelled
      or mixed-case ambiguous heading, a multi-block paste or a city visited on
      several legs cannot be applied as one city; neither can an answer or
      replaced block holding raw HTML or a heading that names another city as
      rendered, nor a change that would make any other part of the plan render
      differently. Preserve the draft and require corrected text or an explicit
      whole-trip choice. Whole-trip review retains the submitted structure and
      existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with
      qualified headings and mixed Route and fallback sections, the Plan filter
      and city prompt include both Vienna visits; Stop extraction includes their
      places and derived plan needs remain settled for written cities. A
      formatting-only Edit plan that leaves the extracted candidates the same
      saves the submitted Markdown verbatim with no Stop writes; route-changing
      full-plan edits require explicit whole-trip review. Review Stops from plan
      uses the saved text.|manual:Playwright journeys gate \"both paste routes
      honour explicit scope and keep the plan structure\" in
      tests/e2e/plan-capture-revision.spec.ts; intent revised"
    intentRevision: Keep one-city revisions for self-contained edits. When an
      authored in-page link in the preamble or another city points into the
      replaced or inserted block before or after editing, keep the draft and
      require explicit whole-trip review. Keep generated contents links,
      existing Markdown and records, and all other agreed functionality.
  - at: 2026-12-11T23:54:39.152Z
    reason: Fourteen sealed reviews each found a layout that the widened day-heading
      reading of Stop extraction misread. Restore main's within-block reading so
      every existing layout reads exactly as today, and state that reading in
      ac-2, the intent and a non-goal. The verified city-heading, scope, Finder,
      preparation and travel work stays.
    description: "non-goals: +Changing which headings inside one city block Stop
      extraction reads as places. Within a block it stays exactly as on main
      (cfe3ec5), including layouts main reads incompletely or misreads: a place
      only under a day heading outside or beside Route is not read; in a Route
      with days only the level below the shallowest day is read, so a
      Route-level place beside a day, or a place whose details contain a day,
      can be dropped while that day's child is read; a Route holding only a list
      can itself be read as a place. Such places are added by hand, and Edit
      plan saves a change to an unread place as formatting with no Stop writes.
      A wider reading is a separate change.; checks: +ac-2|On Verona–Tirana,
      Plan tab > Paste revised plan requires a City or Whole trip choice even
      for an answer with a clear Verona heading, and the prompt's Verona action
      supplies that city directly. From the same saved state, both city paths
      save the same text and Stops for a compatible one-block answer with
      introductory prose; Tirana's text, booking, personal note, visited Stop
      and Moment are preserved. Headingless answers work after a city is chosen.
      A mislabelled or mixed-case ambiguous heading, a multi-block paste or a
      city visited on several legs cannot be applied as one city; neither can an
      answer or replaced block holding raw HTML or a heading that names another
      city as rendered, nor a change that would make any other part of the plan
      render differently. Preserve the draft and require corrected text or an
      explicit whole-trip choice. Whole-trip review retains the submitted
      structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna
      plan with qualified headings, one Vienna visit written as flat place
      headings and the other under a Route section, the Plan filter and city
      prompt include both Vienna visits. Stop extraction reads every city block,
      tags each visit's places Vienna, and within each block extracts exactly
      the places main (cfe3ec5) extracts; derived plan needs remain settled for
      written cities. A formatting-only Edit plan that leaves the extracted
      candidates the same, including a change to text main's extraction does not
      read as a place, saves the submitted Markdown verbatim with no Stop
      writes; route-changing full-plan edits require explicit whole-trip review.
      Review Stops from plan uses the saved text. Also refuse a one-city Apply
      when an authored in-page link in the preamble or any other block points
      into the city being revised before or after the proposed change, even if
      the link and target heading look unchanged. Keep the draft and offer
      explicit whole-trip review. A link that keeps its target in unaffected
      content and the app-generated contents list can still work during a
      successful one-city replacement.|manual:Playwright journeys gate \"both
      paste routes honour explicit scope and keep the plan structure\" in
      tests/e2e/plan-capture-revision.spec.ts -ac-2|On Verona–Tirana, Plan tab >
      Paste revised plan requires a City or Whole trip choice even for an answer
      with a clear Verona heading, and the prompt's Verona action supplies that
      city directly. From the same saved state, both city paths save the same
      text and Stops for a compatible one-block answer with introductory prose;
      Tirana's text, booking, personal note, visited Stop and Moment are
      preserved. Headingless answers work after a city is chosen. A mislabelled
      or mixed-case ambiguous heading, a multi-block paste or a city visited on
      several legs cannot be applied as one city; neither can an answer or
      replaced block holding raw HTML or a heading that names another city as
      rendered, nor a change that would make any other part of the plan render
      differently. Preserve the draft and require corrected text or an explicit
      whole-trip choice. Whole-trip review retains the submitted structure and
      existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with
      qualified headings and mixed Route and fallback sections, the Plan filter
      and city prompt include both Vienna visits; Stop extraction includes their
      places and derived plan needs remain settled for written cities. A
      formatting-only Edit plan that leaves the extracted candidates the same
      saves the submitted Markdown verbatim with no Stop writes; route-changing
      full-plan edits require explicit whole-trip review. Review Stops from plan
      uses the saved text. Also refuse a one-city Apply when an authored in-page
      link in the preamble or any other block points into the city being revised
      before or after the proposed change, even if the link and target heading
      look unchanged. Keep the draft and offer explicit whole-trip review. A
      link that keeps its target in unaffected content and the app-generated
      contents list can still work during a successful one-city
      replacement.|manual:Playwright journeys gate \"both paste routes honour
      explicit scope and keep the plan structure\" in
      tests/e2e/plan-capture-revision.spec.ts; intent revised"
    intentRevision: "Stop extraction keeps main's (cfe3ec5) reading inside each city
      block. Preserving all repeated-city blocks in Stop extraction means every
      block, each visit of a returning city included, is read and its places are
      tagged with that city; it does not widen which headings inside a block are
      places. Layouts main reads incompletely or misreads, such as a place only
      under a day heading outside or beside Route, stay as they are, and a wider
      reading is a separate change. The existing extractor in the
      formatting-only Edit plan rule is that reading: a change to text it does
      not read as a place saves verbatim with no Stop writes."
  - at: 2026-12-12T00:33:24.012Z
    reason: Correct the example of main's day-heading fallback in the non-goal, as
      requested by the sealed review. Preserve cfe3ec5 extraction, the existing
      acceptance checks and the file scope.
    description: "non-goals: +Changing which headings inside one city block Stop
      extraction reads as places. Within a block it stays exactly as on main
      (cfe3ec5), including layouts main reads incompletely or misreads: outside
      Route, the usual fallback can read a ### under ## Day 1 and leaves a ####
      place there as plan text; in a Route with days only the level below the
      shallowest day is read, so a Route-level place beside a day, or a place
      whose details contain a day, can be dropped while that day's child is
      read; a Route holding only a list can itself be read as a place. Such
      places are added by hand, and Edit plan saves a change to an unread place
      as formatting with no Stop writes. A wider reading is a separate change.
      -Changing which headings inside one city block Stop extraction reads as
      places. Within a block it stays exactly as on main (cfe3ec5), including
      layouts main reads incompletely or misreads: a place only under a day
      heading outside or beside Route is not read; in a Route with days only the
      level below the shallowest day is read, so a Route-level place beside a
      day, or a place whose details contain a day, can be dropped while that
      day's child is read; a Route holding only a list can itself be read as a
      place. Such places are added by hand, and Edit plan saves a change to an
      unread place as formatting with no Stop writes. A wider reading is a
      separate change."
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

## Acceptance checks (definition of done)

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

## Docs to update

- README.md
- docs/iphone-mac-acceptance.md

## Amendments

- 2026-12-10T03:16:30.160Z — Checks ac-1, ac-2, ac-3, ac-5, ac-6, ac-7 and ac-8 are proved by named Playwright tests (Vitest has no IndexedDB). Check traces test names only from the Vitest JSON report and runs Playwright as the pass/fail journeys gate, so these name their Playwright test and file and are attested by the owner at accept. Descriptions and test titles are unchanged.: checks: +ac-1|At the savePlanRevision boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip whose unaffected cities hold a manual order, a hand-added place mid-route, a personal note, a ticked plan item, an off-route place, a place returned to the route and a visited place with a Moment: a revision scoped to one city, then one scoped to two pasted cities, leaves every out-of-scope Stop with the same fields and on/off-route state (order number excepted) and the same relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg (as new places on a returning city start): revising Salzburg leaves every Vienna place untouched and never matches one; revising Vienna keeps each leg's places in that leg's position and can retire a stale Vienna place with no leg. A level-1 heading naming no trip city or two yields no scope, a mislabelled city-action answer still yields only its city, and Edit plan changing one block scopes to that city. Fails today: the city action reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner).|manual:Playwright journeys gate "a scoped revision changes only the cities it names" in tests/e2e/plan-capture-revision.spec.ts, ac-2|On a two-city trip whose other city has a visited Stop with a booking reference, a personal note and a linked Moment: Plan tab > Paste revised plan with only a "# Verona" answer preceded by a line of chatter shows a review naming Verona and saying Tirana stays as it is. After Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route state are unchanged, Verona is revised under exactly one heading, and the same paste through the prompt screen's city action from the same start stores the same plan and Stops. An answer with no city heading cannot be reviewed until a city or the whole trip is chosen, and the whole trip behaves as today. Fails today: Tirana's block is gone and its Stops are off the route.|manual:Playwright journeys gate "a one-city paste on the Plan tab revises only that city and matches the city action" in tests/e2e/plan-capture-revision.spec.ts, ac-3|Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops.|manual:Playwright journeys gate "re-pasting a lost city brings its kept-off-route places back with their visits" in tests/e2e/plan-capture-revision.spec.ts, ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it, and the unreferenced exact copy is gone. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered without the signature. Importing the same copy twice afterwards adds no destination. After a sync, a second device on the fake NAS shows the same destinations with both trips linked.|manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts, ac-6|More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword merges two lines, and the failed save is silent.|manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts, ac-7|With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group.|manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts, ac-8|Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing.|manual:Playwright journeys gate "returning to the app pulls another device leg change into an open prompt" in tests/e2e/sync.spec.ts -ac-1|At the savePlanRevision boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip whose unaffected cities hold a manual order, a hand-added place mid-route, a personal note, a ticked plan item, an off-route place, a place returned to the route and a visited place with a Moment: a revision scoped to one city, then one scoped to two pasted cities, leaves every out-of-scope Stop with the same fields and on/off-route state (order number excepted) and the same relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg (as new places on a returning city start): revising Salzburg leaves every Vienna place untouched and never matches one; revising Vienna keeps each leg's places in that leg's position and can retire a stale Vienna place with no leg. A level-1 heading naming no trip city or two yields no scope, a mislabelled city-action answer still yields only its city, and Edit plan changing one block scopes to that city. Fails today: the city action reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner).|a scoped revision changes only the cities it names, ac-2|On a two-city trip whose other city has a visited Stop with a booking reference, a personal note and a linked Moment: Plan tab > Paste revised plan with only a "# Verona" answer preceded by a line of chatter shows a review naming Verona and saying Tirana stays as it is. After Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route state are unchanged, Verona is revised under exactly one heading, and the same paste through the prompt screen's city action from the same start stores the same plan and Stops. An answer with no city heading cannot be reviewed until a city or the whole trip is chosen, and the whole trip behaves as today. Fails today: Tirana's block is gone and its Stops are off the route.|a one-city paste on the Plan tab revises only that city and matches the city action, ac-3|Recovery: from the affected state (planText missing Tirana; Tirana Stops off the route, one visited with a Moment), pasting Tirana's plan through the scoped paste puts the same Stop ids back on the route with visits, notes and the Moment link intact, and creates no duplicate Stops.|re-pasting a lost city brings its kept-off-route places back with their visits, ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it, and the unreferenced exact copy is gone. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered without the signature. Importing the same copy twice afterwards adds no destination. After a sync, a second device on the fake NAS shows the same destinations with both trips linked.|tidying numbered duplicates keeps research, options and the chosen trip in one destination, ac-6|More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword merges two lines, and the failed save is silent.|a personal line in Before you go can be edited and never settles a booking, ac-7|With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group.|while travelling, finished cities and documents start folded and a choice survives opening a stop, ac-8|Two devices on the fake NAS: the phone has the research prompt open; the Mac changes Verona's arrival and syncs. The phone's prompt shows the old time until a visibilitychange to visible, then the new time with no other action. device() stubs schedule, so the test re-wires it and moves the phone's last attempt (or a fixed clock) past the minimum interval first; a second return within the interval schedules nothing.|returning to the app pulls another device leg change into an open prompt
- 2026-12-10T04:00:36.289Z — The Mac cannot know whether an offline device has chosen an identical option. Removing its ID leaves a trip that the existing repair cannot relink.: checks: +ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it. The exact copy keeps its original option ID and note, even though no trip on the Mac points to it before tidy. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered when neither numbered destinations nor repairable trip links remain. Importing the same copy twice afterwards adds no destination. On the fake NAS, start the phone from the pre-tidy snapshot. While offline, choose the exact copy on the phone. Confirm the tidy on the Mac and sync the Mac before reconnecting the phone. Confirm the repair when offered on the phone. After sync, both devices show the same destinations, all three trips open the survivor’s research, and the offline trip still has its original optionId on both devices. Repeating the tidy makes no further changes.|manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts -ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it, and the unreferenced exact copy is gone. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered without the signature. Importing the same copy twice afterwards adds no destination. After a sync, a second device on the fake NAS shows the same destinations with both trips linked.|manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts; intent revised
- 2026-12-10T19:52:18.563Z — The selected-option badge and removal warning must use the destination and option together. A bare line in a JupyterLab Comma-view copy could be either part of a note or an incomplete row, with no way to tell from the clipboard text.: allow: +src/routes/Opportunity.svelte; checks: +ac-4|Compare the saved Finder CSV with the numbered JupyterLab Tab and Comma clipboard views. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells. The Comma view refuses a non-caption line whose boundary cannot be proved, naming the line and offering the saved CSV or Tab view. A stray tab in a comma cell is refused before import.|reads a finder copy with a row number and tab before each comma line -ac-4|From a current-format Finder results file, both JupyterLab copy shapes (the Tab view: "<n>TAB<comma row>" under a TAB-led header; the Comma view: TAB-separated cells with row numbers) yield cities without numbers and every field equal to parsing the saved .csv, except the fresh option ids. A TAB left inside a comma-split cell anywhere else refuses the table instead of storing it. Fails today: the Tab view gives "1\tMadrid".|reads a finder copy with a row number and tab before each comma line; intent revised
- 2026-12-11T00:59:29.391Z — Four sealed rejections exposed recurring risks in automatic plan reconstruction and Finder consolidation across offline devices. Explicit review scope and direct access to earlier imports preserve the everyday benefits and remove the need to infer destructive changes.: non-goals: +Support for the older Finder format (Pattern/In columns). Finder cleanup does not rename stored city names, merge or delete destinations or options, move research, rewrite trip links, create tidy receipts, or recover or migrate records from an earlier preview., Automatic revision scope, partial multi-city batches, or a separate visit-by-visit plan editor. Existing Markdown remains readable and deliberate whole-trip review remains available. No new Markdown format. -Support for the older Finder format (Pattern/In columns); silent merges at start-up; merging across countries or any name without the digits-then-TAB signature; de-duplicating options that are not exact copies.; checks: +ac-1|At the savePlanRevision boundary, exercised through Playwright, apply an explicit one-city revision on a three-city trip with manual order, a hand-added place mid-route, a personal note, a ticked item, an off-route place, a returned place and a visited place with a Moment outside scope. The saved preamble and out-of-scope Markdown are exact. Unaffected Stops keep every field and route state and their relative order, with only order numbers allowed to change. No other city's Stop is offered or accepted as a match, including a legacy unassigned Stop whose plan source identifies that city. On Vienna–Salzburg–Vienna, revising Salzburg preserves every Vienna place, including unassigned examples, and both saved Vienna blocks in their original positions. A stale base or changed Stops/legs refuses Apply atomically and leaves the draft available. In-scope reconciliation retains matching, personal data and visit history.|manual:Playwright journeys gate "an explicitly scoped revision preserves every other city's plan and Stops" in tests/e2e/plan-capture-revision.spec.ts, ac-2|On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text.|manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the same saved Finder CSV with its numbered JupyterLab Tab and Comma clipboard views. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells. The Comma view requires a complete numbered row before caption filtering or unfinished-search skipping, so a numbered caption or a row clipped after a valid date or flight is refused with its line and the saved CSV or Tab fallback. A structurally complete unfinished-search row still counts as skipped. A stray tab in a comma cell is refused before import. Preserve existing price-map and old-format refusals.|reads a finder copy with a row number and tab before each comma line, ac-5|Seed two numbered Nantes, France destinations with different research and option notes, overlapping option IDs, a numbered Nantes in another country, and an unrelated control. Home lists the three originals under Earlier Finder imports with clean labels and known countries. Each destination opens separately and retains research viewing and editing, option comparison, editing and choosing. Choosing a legacy option creates a new trip with a clean city name and the original destination and option IDs. Previously saved trips retain their data and genuine recorded visits remain recognised. Chosen indicators, removal warnings and trip research links use the original destination and option pair; legacy destination-only links still open the original research. Opening the disclosure and records makes no data writes to destinations, options, trips or backup/sync records. A fresh import where only numbered records match creates one clean destination; re-importing the same results refreshes that clean destination and preserves its option IDs and notes. The numbered destinations, their contents and links stay as stored through new imports; the other country and control stay separate. Prove this at the normal Finder preview and import entry point with synthetic data.|manual:Playwright journeys gate "earlier Finder destinations stay usable and repeat imports refresh the clean destination" in tests/e2e/opportunities.spec.ts, ac-6|More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. A suggestion, delayed save or orphan recovery cannot discard unrelated typed words or close a newer editor. A save may temporarily prevent overlap instead of maintaining multiple pending edits; an unsubmitted draft survives a suggestion and a failed save.|manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts, ac-7|With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group. In the seven-day preparation window, Getting ready defaults open before the recorded start day even when no departure time is known. A ride that readiness identifies as suspect, including one that reaches the hub inside the configured buffer, does not advance the trip or leg fold. A plausible recorded ride can advance it; explicit fold choices remain authoritative.|manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts, ac-9|A saved exact app default for a party of 2 follows the trip when it is changed to 3. Every non-default saved answer is honoured. On an open editor, an actively typed companions value, even text identical to app-default wording for another party size, appears literally in the preview, city copy, whole-trip copy and download, including after using a copy action. Use the existing compatibility rule when reading default-shaped saved values and retain the current storage shape.|manual:Playwright journeys gate "every prompt on an open screen describes the party from the trip size now" in tests/e2e/research.spec.ts -ac-1|At the savePlanRevision boundary (Playwright, since Vitest has no IndexedDB), on a three-city trip whose unaffected cities hold a manual order, a hand-added place mid-route, a personal note, a ticked plan item, an off-route place, a place returned to the route and a visited place with a Moment: a revision scoped to one city, then one scoped to two pasted cities, leaves every out-of-scope Stop with the same fields and on/off-route state (order number excepted) and the same relative order. On Vienna-Salzburg-Vienna, with Vienna places both on legs and with no leg (as new places on a returning city start): revising Salzburg leaves every Vienna place untouched and never matches one; revising Vienna keeps each leg's places in that leg's position and can retire a stale Vienna place with no leg. A level-1 heading naming no trip city or two yields no scope, a mislabelled city-action answer still yields only its city, and Edit plan changing one block scopes to that city. Fails today: the city action reorders the other city (Born, Dinner, Sagrada, Park became Sagrada, Park, Born, Dinner).|manual:Playwright journeys gate "a scoped revision changes only the cities it names" in tests/e2e/plan-capture-revision.spec.ts, ac-2|On a two-city trip whose other city has a visited Stop with a booking reference, a personal note and a linked Moment: Plan tab > Paste revised plan with only a "# Verona" answer preceded by a line of chatter shows a review naming Verona and saying Tirana stays as it is. After Apply, Tirana's block (cityBlock(...).trim()) and its Stops' content and on-route state are unchanged, Verona is revised under exactly one heading, and the same paste through the prompt screen's city action from the same start stores the same plan and Stops. An answer with no city heading cannot be reviewed until a city or the whole trip is chosen, and the whole trip behaves as today. Fails today: Tirana's block is gone and its Stops are off the route.|manual:Playwright journeys gate "a one-city paste on the Plan tab revises only that city and matches the city action" in tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the saved Finder CSV with the numbered JupyterLab Tab and Comma clipboard views. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells. The Comma view refuses a non-caption line whose boundary cannot be proved, naming the line and offering the saved CSV or Tab view. A stray tab in a comma cell is refused before import.|reads a finder copy with a row number and tab before each comma line, ac-5|With "31\tNantes" (research; an option with a note chosen by a trip still in planning), "33\tNantes" (other research; an equivalent option chosen by a second trip; an option identical to the first except its id), "32\tNantes" with a different country, and a control: one confirmed tidy leaves one Nantes, France holding both research texts and both trips' options with their ids and notes. Each trip's research link opens it. The exact copy keeps its original option ID and note, even though no trip on the Mac points to it before tidy. The other-country record is renamed, not merged, and the control is untouched. A second tidy changes nothing, and no tidy is offered when neither numbered destinations nor repairable trip links remain. Importing the same copy twice afterwards adds no destination. On the fake NAS, start the phone from the pre-tidy snapshot. While offline, choose the exact copy on the phone. Confirm the tidy on the Mac and sync the Mac before reconnecting the phone. Confirm the repair when offered on the phone. After sync, both devices show the same destinations, all three trips open the survivor’s research, and the offline trip still has its original optionId on both devices. Repeating the tidy makes no further changes.|manual:Playwright journeys gate "tidying numbered duplicates keeps research, options and the chosen trip in one destination" in tests/e2e/opportunities.spec.ts, ac-6|More than a week before departure, Before you go offers Add. A personal line can be added, reworded, ticked and deleted, and the derived lines' outstanding count and states never change. Two ticks written from the same stale trip both persist. Rewording onto an existing line is refused with a message and changes nothing. A save on a trip deleted elsewhere says so and keeps the typed text. Trip.prep keeps its shape. Fails today: one of two ticks is lost, a reword merges two lines, and the failed save is silent.|manual:Playwright journeys gate "a personal line in Before you go can be edited and never settles a booking" in tests/e2e/opportunities.spec.ts, ac-7|With a fixed clock and explicit zones (CI runs in UTC on Chromium and WebKit): during the second leg, the first city's Stops start folded and show their counts, the current leg is open, an untimed leg is not folded, and Tickets and documents is folded; before the trip it is open. Unfolding the first city or folding the current one, then opening a Stop and returning, keeps that choice. Reordering shows every group.|manual:Playwright journeys gate "while travelling, finished cities and documents start folded and a choice survives opening a stop" in tests/e2e/stops-travel.spec.ts, ac-9|Saved prompt answers holding the default "travelling as a party of 2" on a trip now sized 3 describe a party of 3; companions the traveller typed, and every other saved answer, are used as saved.|describes the party from the current party size, not one saved with the answers; intent revised
- 2026-12-11T18:41:56.326Z — A destination's country cannot establish a past visit: no trip or leg records a country, and an older device can add one to a countryless destination after its trip was chosen (review 7). The owner accepted reduced automatic visit recognition over an unsupported claim, so ac-5 states the rule the code now follows.: checks: +ac-5|Seed two numbered Nantes, France destinations with different research and option notes, overlapping option IDs, a numbered Nantes in another country, and an unrelated control. Home lists the three originals under Earlier Finder imports with clean labels and known countries. Each destination opens separately and retains research viewing and editing, option comparison, editing and choosing. Choosing a legacy option creates a new trip with a clean city name and the original destination and option IDs. Previously saved trips retain their data. The research prompt claims a previous visit only for a destination with no country, from a completed trip to its city chosen from it or from no destination; a destination with a country claims none, because no trip records a country and an older device can add one after the trip was chosen. Chosen indicators, removal warnings and trip research links use the original destination and option pair; legacy destination-only links still open the original research. Opening the disclosure and records makes no data writes to destinations, options, trips or backup/sync records. A fresh import where only numbered records match creates one clean destination; re-importing the same results refreshes that clean destination and preserves its option IDs and notes. The numbered destinations, their contents and links stay as stored through new imports; the other country and control stay separate. Prove this at the normal Finder preview and import entry point with synthetic data.|manual:Playwright journeys gate "earlier Finder destinations stay usable and repeat imports refresh the clean destination" in tests/e2e/opportunities.spec.ts -ac-5|Seed two numbered Nantes, France destinations with different research and option notes, overlapping option IDs, a numbered Nantes in another country, and an unrelated control. Home lists the three originals under Earlier Finder imports with clean labels and known countries. Each destination opens separately and retains research viewing and editing, option comparison, editing and choosing. Choosing a legacy option creates a new trip with a clean city name and the original destination and option IDs. Previously saved trips retain their data and genuine recorded visits remain recognised. Chosen indicators, removal warnings and trip research links use the original destination and option pair; legacy destination-only links still open the original research. Opening the disclosure and records makes no data writes to destinations, options, trips or backup/sync records. A fresh import where only numbered records match creates one clean destination; re-importing the same results refreshes that clean destination and preserves its option IDs and notes. The numbered destinations, their contents and links stay as stored through new imports; the other country and control stay separate. Prove this at the normal Finder preview and import entry point with synthetic data.|manual:Playwright journeys gate "earlier Finder destinations stay usable and repeat imports refresh the clean destination" in tests/e2e/opportunities.spec.ts; intent revised
- 2026-12-11T19:28:08.275Z — Review 8: no row check can tell a TAB inside a cell from a cell boundary in a TAB-led copy of cells, and a one-city write checked bytes, not the rendered page. The owner approved dropping JupyterLab's Comma view for the Tab view and the saved CSV, and preferring safe one-city revisions over formatting flexibility.: non-goals: +The saved Finder .csv, a plain TAB copy with row numbers and no TAB before its header, the price map refusal and the older-format refusal parse exactly as today. -The saved Finder .csv, a plain TAB copy with row numbers, the price map refusal and the older-format refusal parse exactly as today.; checks: +ac-2|On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text.|manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the same saved Finder CSV with its numbered JupyterLab Tab view copy. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells and requires a complete numbered row and the complete results header before caption filtering or unfinished-search skipping, so a numbered caption, a row clipped after a valid date or flight, or a header clipped with its rows is refused with its line and the saved CSV fallback. A structurally complete unfinished-search row still counts as skipped. A stray tab in a comma cell is refused before import. A TAB-led copy of cells (JupyterLab's Comma view, or pandas to_clipboard) is refused whole, naming the Tab view and the saved CSV, because a TAB inside a cell cannot be told from a cell boundary. Preserve existing price-map and old-format refusals.|reads a finder copy with a row number and tab before each comma line, ac-10|About 5 minutes on the existing disposable preview (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the NAS, so foreground sync rests on the automated fake-NAS check. (1) On the Mac, open today's Finder results .csv in JupyterLab, choose the Tab delimiter view, copy the header and a few rows, and paste them into the preview's Home > Add a finder search. Import, then repeat the same paste: expect one destination per city, no numbers, and the second import reported as refreshed. Paste a copy of the Comma view once: expect it refused, naming the Tab view and the saved CSV. (2) On the iPhone's installed preview with the walkthrough trip: fold a city in Stops, open a Stop, tap Go to Google Maps, return, and the city is still folded. Fold and unfold Tickets and documents. In Before you go, add a line with the iPhone keyboard and reword it. Stop at any unexpected loss or duplicate.|manual:OWNER -ac-2|On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text.|manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts, ac-4|Compare the same saved Finder CSV with its numbered JupyterLab Tab and Comma clipboard views. All supported rows match field for field except generated option IDs, including literal quotes. The Tab view preserves numbered physical lines of quoted multiline cells. The Comma view requires a complete numbered row before caption filtering or unfinished-search skipping, so a numbered caption or a row clipped after a valid date or flight is refused with its line and the saved CSV or Tab fallback. A structurally complete unfinished-search row still counts as skipped. A stray tab in a comma cell is refused before import. Preserve existing price-map and old-format refusals.|reads a finder copy with a row number and tab before each comma line, ac-10|About 5 minutes on the existing disposable preview (docs/iphone-mac-acceptance.md), with sync off; it cannot exercise the NAS, so foreground sync rests on the automated fake-NAS check. (1) On the Mac, open today's Finder results .csv in JupyterLab, choose the Tab delimiter view, copy the header and a few rows, and paste them into the preview's Home > Add a finder search. Import, then repeat the same paste: expect one destination per city, no numbers, and the second import reported as refreshed. Repeat once from the Comma view. (2) On the iPhone's installed preview with the walkthrough trip: fold a city in Stops, open a Stop, tap Go to Google Maps, return, and the city is still folded. Fold and unfold Tickets and documents. In Before you go, add a line with the iPhone keyboard and reword it. Stop at any unexpected loss or duplicate.|manual:OWNER; intent revised
- 2026-12-11T20:37:56.729Z — Generated heading IDs can be reassigned to a different place inside a revised city. An unchanged link from another city can therefore still point to a different place. With no stable place identity in Markdown, requiring whole-trip review for this dependency is simpler and safer than matching edited headings.: checks: +ac-2|On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. Also refuse a one-city Apply when an authored in-page link in the preamble or any other block points into the city being revised before or after the proposed change, even if the link and target heading look unchanged. Keep the draft and offer explicit whole-trip review. A link that keeps its target in unaffected content and the app-generated contents list can still work during a successful one-city replacement.|manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts -ac-2|On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text.|manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts; intent revised
- 2026-12-11T23:54:39.152Z — Fourteen sealed reviews each found a layout that the widened day-heading reading of Stop extraction misread. Restore main's within-block reading so every existing layout reads exactly as today, and state that reading in ac-2, the intent and a non-goal. The verified city-heading, scope, Finder, preparation and travel work stays.: non-goals: +Changing which headings inside one city block Stop extraction reads as places. Within a block it stays exactly as on main (cfe3ec5), including layouts main reads incompletely or misreads: a place only under a day heading outside or beside Route is not read; in a Route with days only the level below the shallowest day is read, so a Route-level place beside a day, or a place whose details contain a day, can be dropped while that day's child is read; a Route holding only a list can itself be read as a place. Such places are added by hand, and Edit plan saves a change to an unread place as formatting with no Stop writes. A wider reading is a separate change.; checks: +ac-2|On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings, one Vienna visit written as flat place headings and the other under a Route section, the Plan filter and city prompt include both Vienna visits. Stop extraction reads every city block, tags each visit's places Vienna, and within each block extracts exactly the places main (cfe3ec5) extracts; derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same, including a change to text main's extraction does not read as a place, saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. Also refuse a one-city Apply when an authored in-page link in the preamble or any other block points into the city being revised before or after the proposed change, even if the link and target heading look unchanged. Keep the draft and offer explicit whole-trip review. A link that keeps its target in unaffected content and the app-generated contents list can still work during a successful one-city replacement.|manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts -ac-2|On Verona–Tirana, Plan tab > Paste revised plan requires a City or Whole trip choice even for an answer with a clear Verona heading, and the prompt's Verona action supplies that city directly. From the same saved state, both city paths save the same text and Stops for a compatible one-block answer with introductory prose; Tirana's text, booking, personal note, visited Stop and Moment are preserved. Headingless answers work after a city is chosen. A mislabelled or mixed-case ambiguous heading, a multi-block paste or a city visited on several legs cannot be applied as one city; neither can an answer or replaced block holding raw HTML or a heading that names another city as rendered, nor a change that would make any other part of the plan render differently. Preserve the draft and require corrected text or an explicit whole-trip choice. Whole-trip review retains the submitted structure and existing reconciliation. On a legacy Vienna–Salzburg–Vienna plan with qualified headings and mixed Route and fallback sections, the Plan filter and city prompt include both Vienna visits; Stop extraction includes their places and derived plan needs remain settled for written cities. A formatting-only Edit plan that leaves the extracted candidates the same saves the submitted Markdown verbatim with no Stop writes; route-changing full-plan edits require explicit whole-trip review. Review Stops from plan uses the saved text. Also refuse a one-city Apply when an authored in-page link in the preamble or any other block points into the city being revised before or after the proposed change, even if the link and target heading look unchanged. Keep the draft and offer explicit whole-trip review. A link that keeps its target in unaffected content and the app-generated contents list can still work during a successful one-city replacement.|manual:Playwright journeys gate "both paste routes honour explicit scope and keep the plan structure" in tests/e2e/plan-capture-revision.spec.ts; intent revised
- 2026-12-12T00:33:24.012Z — Correct the example of main's day-heading fallback in the non-goal, as requested by the sealed review. Preserve cfe3ec5 extraction, the existing acceptance checks and the file scope.: non-goals: +Changing which headings inside one city block Stop extraction reads as places. Within a block it stays exactly as on main (cfe3ec5), including layouts main reads incompletely or misreads: outside Route, the usual fallback can read a ### under ## Day 1 and leaves a #### place there as plan text; in a Route with days only the level below the shallowest day is read, so a Route-level place beside a day, or a place whose details contain a day, can be dropped while that day's child is read; a Route holding only a list can itself be read as a place. Such places are added by hand, and Edit plan saves a change to an unread place as formatting with no Stop writes. A wider reading is a separate change. -Changing which headings inside one city block Stop extraction reads as places. Within a block it stays exactly as on main (cfe3ec5), including layouts main reads incompletely or misreads: a place only under a day heading outside or beside Route is not read; in a Route with days only the level below the shallowest day is read, so a Route-level place beside a day, or a place whose details contain a day, can be dropped while that day's child is read; a Route holding only a list can itself be read as a place. Such places are added by hand, and Edit plan saves a change to an unread place as formatting with no Stop writes. A wider reading is a separate change.

