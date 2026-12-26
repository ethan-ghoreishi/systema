---
id: 20261226-update-prismatica-ci-gate-to-0-14-0-08e6
title: Update Prismatica CI gate to 0.14.0
issue: update/0.14.0
tier: light
stage: frame
baseline:
  commit: adc486ebe0522f9727013f7e457b9934b1d75041
  branch: main
branch: change/20261226-update-prismatica-ci-gate-to-0-14-0-08e6
worktree: /Users/Ehsan/workspace/active/systema-lanes/20261226-update-prismatica-ci-gate-to-0-14-0-08e6
updateVersion: 0.14.0
updateWorkflow: .github/workflows/prismatica-gate.yml
allowedPaths:
  - .github/workflows/prismatica-gate.yml
forbiddenPaths: []
nonGoals: []
acceptanceChecks:
  - id: ac-1
    description: CI gate reads prismatica@0.14.0
    test: manual:owner
docsDelta: []
createdAt: 2026-12-26T00:24:42.401Z
amendments: []
---

# Update Prismatica CI gate to 0.14.0

- **Issue:** update/0.14.0
- **Risk tier:** light — copy, colours, spacing — checks plus one screenshot
- **Baseline:** adc486ebe0522f9727013f7e457b9934b1d75041 on main _(never re-baselined)_

## You may only change

- .github/workflows/prismatica-gate.yml

## Never touch

_nothing explicitly forbidden_

## Non-goals

_none stated_

## Acceptance checks (definition of done)

- [ ] **ac-1** — CI gate reads prismatica@0.14.0 _(proof: manual:owner)_

## Docs to update

_none_

## Amendments

_none_

