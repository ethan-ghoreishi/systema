---
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
at: 2026-12-11T23:40:59.000Z
by: agent
none: false
entries:
  - flowId: capture-moments-and-photos
    status: mechanics-updated
    reason: "Mapped implementation touched: touchpoint(s)
      src/components/tabs/StopsTab.svelte matched changed file(s)
      src/components/tabs/StopsTab.svelte. Derived from the diff alone — this
      says nothing about whether any test ran or whether behaviour changed."
    steps: []
    reverify: []
    truthHash: 69635f07804e9fc091dd76798658ce37bd460941e2227fa4fcb74faa10170a4f
  - flowId: compare-travel-costs
    status: mechanics-updated
    reason: "Mapped implementation touched: touchpoint(s) src/routes/Home.svelte
      matched changed file(s) src/routes/Home.svelte. Derived from the diff
      alone — this says nothing about whether any test ran or whether behaviour
      changed."
    steps: []
    reverify: []
    truthHash: b0f39258bbcd365efea929c19ed25e271a5a64efb2603affaf69c52acfeb0845
  - flowId: create-and-edit-trip
    status: mechanics-updated
    reason: "Mapped implementation touched: touchpoint(s) src/lib/trip-shape.ts
      matched changed file(s) src/lib/trip-shape.ts. Derived from the diff alone
      — this says nothing about whether any test ran or whether behaviour
      changed."
    steps: []
    reverify: []
    truthHash: 0061cb0c5b87b7435e6c67f24ae515e3041ffcbd1aff551273315dbb33098037
  - flowId: export-trip-and-save-journal
    status: mechanics-updated
    reason: "Mapped implementation touched: touchpoint(s)
      src/components/tabs/PlanTab.svelte matched changed file(s)
      src/components/tabs/PlanTab.svelte. Derived from the diff alone — this
      says nothing about whether any test ran or whether behaviour changed."
    steps: []
    reverify: []
    truthHash: 5a69cca7db774a55f10b0b712dc6f4c01ef6cb27b567799218fc9dcce86cfd8c
  - flowId: install-work-offline-and-update
    status: unchanged
    reason: No service worker, router, update or offline code changed.
    steps: []
    reverify: []
    truthHash: c19684d73f3b68b02b70ce23725039ee20afe80e7551a0649b4457513eb8c9fc
  - flowId: record-and-review-expenses
    status: unchanged
    reason: No expense code changed; the personal Before you go list never writes an
      expense, and its test checks the ledger is untouched.
    steps: []
    reverify: []
    truthHash: 42575f3eeb819d0582db66cb7b86bbf82565f82a38a29702366ae0e6fb7c26c1
  - flowId: sync-devices-and-resolve-conflicts
    status: truth-proposed
    reason: Once the configured interval has passed, foreground return invokes the
      existing sync scheduler and open screens reflect merged changes.
    steps: []
    reverify: []
    truthHash: 0daca5c64ab1a5fe6ade9d693ba8d4d607dfef53d578fe0a0664a61c0be97525
  - flowId: back-up-and-restore-device
    status: unchanged
    reason: Opening an earlier Finder entry reads the original destination. Backup
      and restore keep their existing formats and write rules.
    steps: []
    reverify: []
    truthHash: 56c8300bc4416a03a39484d47520b86922cb968487048f5b466e3294ae751587
  - flowId: prepare-bookings-and-departures
    status: truth-proposed
    reason: Rule actions read the stored legs. Reword and recovery editors retain
      their draft until saved or cancelled. Preparation and documents use a
      recorded start or a timely, confirmed ride.
    steps: []
    reverify: []
    truthHash: 6862cdcff09765437a2b35e37a71e279df6402039540e92b15bc62ba37c46f6b
  - flowId: consider-destinations-and-choose-trip
    status: truth-proposed
    reason: Paste and file selection use the opening header to select one format.
      Notes cannot start a second table. A truncated numbered header reports its
      physical line with the saved CSV fallback. Destination and option
      identities stay as stored.
    steps:
      - 1
    reverify: []
    truthHash: 1ee57b7a01cf68ae412fb500704df691edeb5741c7287cfcaecc5cd87e17ced9
  - flowId: research-and-revise-trip-plan
    status: truth-proposed
    reason: Plan and Research share the same preview and Apply guard. A written jump
      from retained content into the selected city requires whole-trip review
      whether it already resolves there or the edit would create that target.
      Other plan links and the generated contents list remain usable. A refusal
      keeps the draft and leaves the saved plan and Stops untouched.
    steps:
      - 2
      - 3
    reverify: []
    truthHash: 0621827b47f3a23e54170596702cd665d94525599cd4474ab59214954d39c48e
  - flowId: follow-stops-and-record-visits
    status: truth-proposed
    reason: Extraction, saved-plan Review Stops, new-place detection and guide
      backfill share the ordered Stop candidates. Every city block, each visit
      of a returning city included, is read and tagged with its city; within a
      block the places are exactly the ones main read.
    steps: []
    reverify: []
    truthHash: 514fa6d9edd3601e194d740a43d0a3d5ea0db7074158fa907b1ff5aa9b9ff9a5
---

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

