---
contractId: 20261125-make-trip-planning-tickets-and-travel-re-5f26
at: 2026-11-26T07:45:45.591Z
by: owner
none: false
entries:
  - flowId: prepare-bookings-and-departures
    status: truth-proposed
    reason: "Delivers the approved Delta: a ticket for every journey between places,
      coverage by another ticket, approach and cushion apart, landing and home
      times, and saved originals from each booking. Update proposed in the
      lane."
    steps: []
    reverify: []
    truthHash: 7df4f9267da375ecdc9d2237e500ea99539a935d8d71516588144dd60426f21d
  - flowId: create-and-edit-trip
    status: truth-proposed
    reason: New trip starts from a destination or a flight link alone and is
      reopened as the same trip; nothing is invented. Update proposed in the
      lane.
    steps: []
    reverify: []
    truthHash: 22465f6abe86848ac54d7ba0ee5c2ad052370695c8c5c077195773dcec9a91c6
  - flowId: consider-destinations-and-choose-trip
    status: truth-proposed
    reason: Finder results read alike from file, notebook copy or spreadsheet;
      options may be a link alone; fare first, estimate labelled apart,
      reversals explained. Update proposed in the lane.
    steps: []
    reverify: []
    truthHash: ea7bd38a7d5effd3e4b6132e1feac8321d58261c11164bfd30eb0259082c4b22
  - flowId: record-and-review-expenses
    status: truth-proposed
    reason: Receipts become trip documents linked to the expense and kept when it is
      deleted; descriptions used before are offered; Pays for links a booking.
      Update proposed in the lane.
    steps: []
    reverify: []
    truthHash: 9f03906891d4bc27bd828b87af8f6066fa3dab33952d0e3e67d838e5771c7fa6
  - flowId: back-up-and-restore-device
    status: truth-proposed
    reason: Originals verified against recorded size and digest at backup and
      restore; documents and links carried; part-way restores reported;
      unfetched originals remembered. Update proposed in the lane.
    steps: []
    reverify: []
    truthHash: c36416e6a2c6579a83f3b2552ba57dc982e6273a11556660a90045c265b737fb
  - flowId: sync-devices-and-resolve-conflicts
    status: truth-proposed
    reason: Verified downloads, outstanding originals kept through any push, coupled
      fields merged whole, honest stale and lost-reply outcomes, guarded
      conflict resolution, fail-closed receiver token. Update proposed in the
      lane.
    steps: []
    reverify: []
    truthHash: 7d6e3485b4e1a0c7b717407ec232f26beb663ce1dee9a0b6faed36d6810c219e
  - flowId: export-trip-and-save-journal
    status: truth-proposed
    reason: Journal photographs open enlarged and return to the same place; CSV text
      a spreadsheet would run is written as literal text. Update proposed in the
      lane.
    steps: []
    reverify: []
    truthHash: 14b4f98b639a8cf30629862c2e905a02d44985c7784d539415deccb30f15774b
  - flowId: compare-travel-costs
    status: mechanics-updated
    reason: Shared insights code now leaves out payments still awaiting a rate and
      one-way rides from transfer and trip figures, and CSV text a spreadsheet
      would run is written as literal text; the steps and what they disclose are
      unchanged.
    steps: []
    reverify: []
    truthHash: b0f39258bbcd365efea929c19ed25e271a5a64efb2603affaf69c52acfeb0845
  - flowId: capture-moments-and-photos
    status: mechanics-updated
    reason: Shared photo storage now verifies originals and keeps trip documents
      (kind receipt) out of Moment and Stop galleries; capturing and reopening a
      Moment is unchanged.
    steps: []
    reverify: []
    truthHash: 69635f07804e9fc091dd76798658ce37bd460941e2227fa4fcb74faa10170a4f
  - flowId: follow-stops-and-record-visits
    status: mechanics-updated
    reason: PhotoGallery and photo storage were touched for the shared viewer and
      original checks; Stops, directions and visits behave as before.
    steps: []
    reverify: []
    truthHash: 514fa6d9edd3601e194d740a43d0a3d5ea0db7074158fa907b1ff5aa9b9ff9a5
  - flowId: install-work-offline-and-update
    status: mechanics-updated
    reason: db.ts gained optional fields only (no version bump); install, offline
      reopen and deferred update unchanged, cold offline reopen re-proved in
      tests/pwa/update.spec.ts.
    steps: []
    reverify: []
    truthHash: c19684d73f3b68b02b70ce23725039ee20afe80e7551a0649b4457513eb8c9fc
  - flowId: research-and-revise-trip-plan
    status: mechanics-updated
    reason: PlanTab now hosts Tickets and documents; prompts, pasted plans and Stop
      reconciliation are unchanged.
    steps: []
    reverify: []
    truthHash: 0621827b47f3a23e54170596702cd665d94525599cd4474ab59214954d39c48e
---

## prepare-bookings-and-departures — truth-proposed

Delivers the approved Delta: a ticket for every journey between places, coverage by another ticket, approach and cushion apart, landing and home times, and saved originals from each booking. Update proposed in the lane.

## create-and-edit-trip — truth-proposed

New trip starts from a destination or a flight link alone and is reopened as the same trip; nothing is invented. Update proposed in the lane.

## consider-destinations-and-choose-trip — truth-proposed

Finder results read alike from file, notebook copy or spreadsheet; options may be a link alone; fare first, estimate labelled apart, reversals explained. Update proposed in the lane.

## record-and-review-expenses — truth-proposed

Receipts become trip documents linked to the expense and kept when it is deleted; descriptions used before are offered; Pays for links a booking. Update proposed in the lane.

## back-up-and-restore-device — truth-proposed

Originals verified against recorded size and digest at backup and restore; documents and links carried; part-way restores reported; unfetched originals remembered. Update proposed in the lane.

## sync-devices-and-resolve-conflicts — truth-proposed

Verified downloads, outstanding originals kept through any push, coupled fields merged whole, honest stale and lost-reply outcomes, guarded conflict resolution, fail-closed receiver token. Update proposed in the lane.

## export-trip-and-save-journal — truth-proposed

Journal photographs open enlarged and return to the same place; CSV text a spreadsheet would run is written as literal text. Update proposed in the lane.

## compare-travel-costs — mechanics-updated

Shared insights code now leaves out payments still awaiting a rate and one-way rides from transfer and trip figures, and CSV text a spreadsheet would run is written as literal text; the steps and what they disclose are unchanged.

## capture-moments-and-photos — mechanics-updated

Shared photo storage now verifies originals and keeps trip documents (kind receipt) out of Moment and Stop galleries; capturing and reopening a Moment is unchanged.

## follow-stops-and-record-visits — mechanics-updated

PhotoGallery and photo storage were touched for the shared viewer and original checks; Stops, directions and visits behave as before.

## install-work-offline-and-update — mechanics-updated

db.ts gained optional fields only (no version bump); install, offline reopen and deferred update unchanged, cold offline reopen re-proved in tests/pwa/update.spec.ts.

## research-and-revise-trip-plan — mechanics-updated

PlanTab now hosts Tickets and documents; prompts, pasted plans and Stop reconciliation are unchanged.

