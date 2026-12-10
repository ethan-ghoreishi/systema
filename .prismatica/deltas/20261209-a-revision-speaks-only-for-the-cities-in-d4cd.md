---
id: 20261209-a-revision-speaks-only-for-the-cities-in-d4cd
flowId: research-and-revise-trip-plan
step: 2
today: Pasting or editing a plan runs the revision over every extracted Stop. A
  Plan-tab paste of one city on a multi-city trip drops the other cities' plan
  text and moves their Stops to Kept off the route. The city action keeps the
  text but still resets the other cities' manual order.
instead: "A revision speaks only for the cities in its scope: the cities a paste
  names, the one the traveller chooses for an unlabelled answer, or the blocks
  Edit plan changed. Stops of every other city keep their content, route state
  and relative order. Review states the scope. Re-pasting a city returns its
  kept-off-route places with their history."
keep:
  - The plan stays a draft until review is applied; a failed save keeps the
    draft.
  - Within scope, ambiguous places must be decided before Apply, and matching,
    personal-place retention, checklist retirement and Kept off the route behave
    as today.
  - Edit plan remains a whole-text edit with staged review.
  - Choosing the whole trip, and plans without city headings, behave as today.
assumptions:
  - A Stop belongs to a revision's scope by its leg, or with no leg by the city
    its planSource names; a hand-added place with no leg can be matched but is
    never retired by a scoped revision.
showMe: "On a two-city trip whose Tirana Stops are hand-ordered, Plan tab >
  Paste revised plan with only a \"# Verona\" answer: review says Tirana stays
  as it is; after Apply, Tirana's plan section, Stops and their order are
  exactly as before and Verona is revised."
status: approved
contractId: 20261209-revise-one-city-safely-tidy-finder-dupli-1aca
createdAt: 2026-12-09T23:56:39.869Z
---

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

