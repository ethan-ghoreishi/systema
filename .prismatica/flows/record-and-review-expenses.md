---
id: record-and-review-expenses
createdAt: 2026-11-09T14:20:02.154Z
status: works
presentation:
  title: Record and review expenses
  journey: Travel
  order: 6
truth:
  goal: Keep actual spending, receipts and a truthful trip total.
  startsWhen: The traveller opens Expenses and adds or edits a purchase.
  needs: []
  steps:
    - actor: Traveller
      action: Enter an amount, choose a purchase template, category or a description
        used before, and confirm city or whole-trip scope.
      shows: The sheet supplies relevant defaults, recent descriptions for that
        heading and editable details.
      changes: The purchase remains a draft; a reused description is copied, not shared.
      assumes: []
      evidence:
        method: manual
        at: 2026-12-25T06:04:51.670Z
        commit: ef61acb03fa808f611d213a9b490b8c866ba572d
    - actor: Traveller
      action: Save the purchase with any receipts or saved documents and the booking
        it pays for, reviewing any duplicate warning.
      shows: The expense appears or the draft remains with an error; missing rates are
        labelled pending; its documents open from it, offline. If the chosen
        journey became covered by another purchase while the draft was open, the
        sheet explains why and keeps the draft.
      changes: Expense, new documents and links save together; a manual GBP amount is
        retained; deleting the expense leaves its documents with the trip. A
        covered journey cannot receive a second payment through a stale booking
        choice.
      assumes: []
      evidence:
        method: manual
        at: 2026-12-25T06:04:51.670Z
        commit: ef61acb03fa808f611d213a9b490b8c866ba572d
    - actor: Systema
      action: Show real spending totals and resolve pending conversion when rates
        become available.
      shows: Unpriced entries are counted separately from priced totals.
      changes: Rate resolution changes only the still-matching pending expense;
        estimates remain separate from spending.
      assumes: []
      evidence:
        method: manual
        at: 2026-12-25T06:04:51.670Z
        commit: ef61acb03fa808f611d213a9b490b8c866ba572d
  endsWith: The purchase and its documents are saved, and the ledger states any
    missing price.
  variations: []
  rules: []
  involves: []
mechanics:
  touchpoints:
    - src/components/ExpenseCapture.svelte
    - src/components/tabs/ExpensesTab.svelte
    - src/components/Keypad.svelte
    - src/lib/expenses.ts
    - src/lib/expense-defaults.ts
    - src/lib/money.ts
    - src/lib/fx.ts
    - src/lib/photos.ts
    - src/lib/db.ts
  routes:
    - "#/trip/:id/expenses"
  components:
    - src/components/ExpenseCapture.svelte
    - src/components/tabs/ExpensesTab.svelte
    - src/components/Keypad.svelte
  entities:
    - Expense
    - Photo
    - Trip
    - City
  tests:
    - file: tests/e2e/expenses.spec.ts
      steps: []
    - file: tests/e2e/production-readiness.spec.ts
      steps: []
    - file: tests/e2e/booking-workflow.spec.ts
      steps:
        - 2
approval:
  hash: 125c250b06b6ea3bdd5de7dfc464996b9be1af09f9f011af9e4d3ac504c2941e
  at: 2026-12-25T06:04:27.435Z
  by: owner
  signature: /mLNPahVYQBuwY+pYsWceQnlOwksnNUE5ZYgpPlYQbxDoIcDuIx8lXQhdpNxD4SY7hfFjmmhXXxLlbHMsKwGAw==
  publicKey: |
    -----BEGIN PUBLIC KEY-----
    MCowBQYDK2VwAyEAxxaiErDKWXw9qQrVISVCyYQrsfvEEbOKmcLKt92Rkro=
    -----END PUBLIC KEY-----
---

# Record and review expenses

_Works now · approved 2026-12-25T06:04:27.435Z by owner (signed)_

## Goal

Keep actual spending, receipts and a truthful trip total.

## Starts when

The traveller opens Expenses and adds or edits a purchase.

## Needs first

_nothing extra required_

## Steps

1. **Traveller** Enter an amount, choose a purchase template, category or a description used before, and confirm city or whole-trip scope.
   - Shows: The sheet supplies relevant defaults, recent descriptions for that heading and editable details.
   - Changes: The purchase remains a draft; a reused description is copied, not shared.

2. **Traveller** Save the purchase with any receipts or saved documents and the booking it pays for, reviewing any duplicate warning.
   - Shows: The expense appears or the draft remains with an error; missing rates are labelled pending; its documents open from it, offline. If the chosen journey became covered by another purchase while the draft was open, the sheet explains why and keeps the draft.
   - Changes: Expense, new documents and links save together; a manual GBP amount is retained; deleting the expense leaves its documents with the trip. A covered journey cannot receive a second payment through a stale booking choice.

3. **Systema** Show real spending totals and resolve pending conversion when rates become available.
   - Shows: Unpriced entries are counted separately from priced totals.
   - Changes: Rate resolution changes only the still-matching pending expense; estimates remain separate from spending.

## Ends with

The purchase and its documents are saved, and the ledger states any missing price.

## Variations

_none_

## Rules

_none stated_

## Involves

_not specified_
