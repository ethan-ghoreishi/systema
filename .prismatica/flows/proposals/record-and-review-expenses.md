---
id: record-and-review-expenses
proposalType: update
reason: Saving an expense now checks trip coverage inside the same transaction
  as the payment write.
proposedBy: agent
createdAt: 2026-12-25T00:58:44.135Z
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
        at: 2026-11-28T02:04:06.058Z
        commit: 093c54b1824958a936307f28c18aba20a72dfd56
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
        method: inferred
        at: 2026-12-25T00:58:43.972Z
    - actor: Systema
      action: Show real spending totals and resolve pending conversion when rates
        become available.
      shows: Unpriced entries are counted separately from priced totals.
      changes: Rate resolution changes only the still-matching pending expense;
        estimates remain separate from spending.
      assumes: []
      evidence:
        method: manual
        at: 2026-11-28T02:04:06.058Z
        commit: 093c54b1824958a936307f28c18aba20a72dfd56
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
---

# Proposed update: Record and review expenses

_Proposed by agent · Works now_

**Reason:** Saving an expense now checks trip coverage inside the same transaction as the payment write.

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

**Kept as the current Flow has it (not mentioned by this proposal):** presentation

**Removes from the current Flow:** nothing

<!-- prismatica:completed-against status=2fc8ad4541cd957b presentation=47c70db73682ac2c truth.goal=8428e969eeab781b truth.startsWhen=edb4040d10a49afd truth.needs=4f53cda18c2baa0c truth.steps=9ceb01033110fb52 truth.endsWith=76db94137c35dc0c truth.variations=4f53cda18c2baa0c truth.rules=4f53cda18c2baa0c truth.involves=4f53cda18c2baa0c mechanics.touchpoints=c4b659e0c3012617 mechanics.routes=18b2850909794d03 mechanics.components=0686d70b993e7060 mechanics.entities=963e75999cf5c8ee mechanics.tests=43a0f94f411a5be5 -->
