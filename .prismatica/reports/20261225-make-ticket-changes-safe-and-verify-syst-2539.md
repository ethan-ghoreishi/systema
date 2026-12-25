---
contractId: 20261225-make-ticket-changes-safe-and-verify-syst-2539
at: 2026-12-25T00:59:36.755Z
by: agent
none: false
entries:
  - flowId: prepare-bookings-and-departures
    status: truth-proposed
    reason: The covered ground ride now edits its own timetable, with the shared
      purchase separate. Manage shows document uses and guards replacement and
      deletion. The proposal maps the writer, UI and sync tests.
    steps: []
    reverify: []
    truthHash: 5ebefc9312b5aed921ea2f28925ea9257a19c8d3457d6bc0653d968f9ec2eaa8
  - flowId: record-and-review-expenses
    status: truth-proposed
    reason: Pays for checks current coverage inside the save transaction and
      preserves a refused draft. The proposal maps the named browser case.
    steps: []
    reverify: []
    truthHash: 42575f3eeb819d0582db66cb7b86bbf82565f82a38a29702366ae0e6fb7c26c1
  - flowId: research-and-revise-trip-plan
    status: unchanged
    reason: The shared needs file still exposes the same ticket and departure
      identity interfaces to plan revision. The edited branches handle ground
      coverage and booking saves; plan parsing and revision writes do not use
      those branches.
    steps: []
    reverify: []
    truthHash: 5d7638843f735afd31b7a44137f3a4234a97f11926a2966e63feb9a6555e992c
  - flowId: back-up-and-restore-device
    status: unchanged
    reason: Originals and link decisions retain the existing ZIP format, tombstones
      and add-only recovery. The targeted earlier-ZIP and deleted-original
      restore cases exercised these paths.
    steps: []
    reverify: []
    truthHash: 56c8300bc4416a03a39484d47520b86922cb968487048f5b466e3294ae751587
  - flowId: capture-moments-and-photos
    status: unchanged
    reason: The new actions require a receipt in its original trip and operate on
      private document links. Moment and trip photograph writers keep their
      existing paths.
    steps: []
    reverify: []
    truthHash: 69635f07804e9fc091dd76798658ce37bd460941e2227fa4fcb74faa10170a4f
  - flowId: compare-travel-costs
    status: unchanged
    reason: The purchase and its price stay in the original expense. Existing
      coverage-based and legacy-return fare attribution passed the named cost
      case.
    steps: []
    reverify: []
    truthHash: b0f39258bbcd365efea929c19ed25e271a5a64efb2603affaf69c52acfeb0845
  - flowId: consider-destinations-and-choose-trip
    status: unchanged
    reason: Option and quote inputs, parties, chosen routes and prices keep their
      existing data. The booking changes affect the selected ground ride and its
      own purchase.
    steps: []
    reverify: []
    truthHash: 98fce94ff24b5f3f7444c04e11b36584a85b92aae9a4bd90eaf8be37e02315f8
  - flowId: create-and-edit-trip
    status: unchanged
    reason: Trip and city plans still use their existing fields. The return journey
      proves an Edit trip timetable prefills the booking and that saving the
      return leaves the outbound intact.
    steps: []
    reverify: []
    truthHash: 0061cb0c5b87b7435e6c67f24ae515e3041ffcbd1aff551273315dbb33098037
  - flowId: export-trip-and-save-journal
    status: unchanged
    reason: Both originals retain the private receipt kind. The format, journal and
      trip-pack filters are unchanged and the document journey verifies private
      bytes and backup links.
    steps: []
    reverify: []
    truthHash: 5a69cca7db774a55f10b0b712dc6f4c01ef6cb27b567799218fc9dcce86cfd8c
  - flowId: follow-stops-and-record-visits
    status: unchanged
    reason: Stop booking and time or visit writes retain their existing branch.
      Booking document matches still use the same trip and Stop identity checks.
    steps: []
    reverify: []
    truthHash: d96c7c529143a5a2825cb2c4b55e45d19e9b27dc2a1ca767cd5d36d315d557c5
  - flowId: install-work-offline-and-update
    status: unchanged
    reason: The same original viewer opens corrected bytes offline; production
      update and cold offline cases remain required. No service worker
      application code changed.
    steps: []
    reverify: []
    truthHash: c19684d73f3b68b02b70ce23725039ee20afe80e7551a0649b4457513eb8c9fc
  - flowId: sync-devices-and-resolve-conflicts
    status: unchanged
    reason: Replacement uses existing immutable originals and link decisions. The
      named two-device and baseline writer cases cover partial uploads, retry,
      concurrent reuse and write-back.
    steps: []
    reverify: []
    truthHash: 051e83595109a7509c377d2576119a094bd3017481dd15c0a7149ddf9d28786c
---

## prepare-bookings-and-departures — truth-proposed

The covered ground ride now edits its own timetable, with the shared purchase separate. Manage shows document uses and guards replacement and deletion. The proposal maps the writer, UI and sync tests.

## record-and-review-expenses — truth-proposed

Pays for checks current coverage inside the save transaction and preserves a refused draft. The proposal maps the named browser case.

## research-and-revise-trip-plan — unchanged

The shared needs file still exposes the same ticket and departure identity interfaces to plan revision. The edited branches handle ground coverage and booking saves; plan parsing and revision writes do not use those branches.

## back-up-and-restore-device — unchanged

Originals and link decisions retain the existing ZIP format, tombstones and add-only recovery. The targeted earlier-ZIP and deleted-original restore cases exercised these paths.

## capture-moments-and-photos — unchanged

The new actions require a receipt in its original trip and operate on private document links. Moment and trip photograph writers keep their existing paths.

## compare-travel-costs — unchanged

The purchase and its price stay in the original expense. Existing coverage-based and legacy-return fare attribution passed the named cost case.

## consider-destinations-and-choose-trip — unchanged

Option and quote inputs, parties, chosen routes and prices keep their existing data. The booking changes affect the selected ground ride and its own purchase.

## create-and-edit-trip — unchanged

Trip and city plans still use their existing fields. The return journey proves an Edit trip timetable prefills the booking and that saving the return leaves the outbound intact.

## export-trip-and-save-journal — unchanged

Both originals retain the private receipt kind. The format, journal and trip-pack filters are unchanged and the document journey verifies private bytes and backup links.

## follow-stops-and-record-visits — unchanged

Stop booking and time or visit writes retain their existing branch. Booking document matches still use the same trip and Stop identity checks.

## install-work-offline-and-update — unchanged

The same original viewer opens corrected bytes offline; production update and cold offline cases remain required. No service worker application code changed.

## sync-devices-and-resolve-conflicts — unchanged

Replacement uses existing immutable originals and link decisions. The named two-device and baseline writer cases cover partial uploads, retry, concurrent reuse and write-back.

## Read these claims with this in mind

- **back-up-and-restore-device** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts
- **capture-moments-and-photos** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts
- **create-and-edit-trip** — reported unaffected, but its own mapped tests changed here: tests/e2e/booking-workflow.spec.ts
- **sync-devices-and-resolve-conflicts** — reported unaffected, but its own mapped tests changed here: tests/e2e/roundtrip.spec.ts

A test can change for refactoring or coverage without any behaviour change, and
behaviour can change without a test moving — so this decides nothing. It is here
because a reviewer weighing "unaffected" should be weighing it against this.

