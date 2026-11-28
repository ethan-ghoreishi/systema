---
id: 20261128-update-prismatica-ci-gate-to-0-13-0-182e
title: Update Prismatica CI gate to 0.13.0
issue: update/0.13.0
tier: light
stage: frame
baseline:
  commit: 26a0973ac08cbef77d56a84db1bde1fca4e10337
  branch: main
branch: change/20261128-update-prismatica-ci-gate-to-0-13-0-182e
worktree: /Users/Ehsan/workspace/active/systema-lanes/20261128-update-prismatica-ci-gate-to-0-13-0-182e
updateVersion: 0.13.0
updateWorkflow: .github/workflows/prismatica-gate.yml
allowedPaths:
  - .github/workflows/prismatica-gate.yml
forbiddenPaths: []
nonGoals: []
acceptanceChecks:
  - id: ac-1
    description: CI gate reads prismatica@0.13.0
    test: manual:owner
docsDelta: []
createdAt: 2026-11-28T23:55:20.190Z
amendments: []
---

# Update Prismatica CI gate to 0.13.0

- **Issue:** update/0.13.0
- **Risk tier:** light — copy, colours, spacing — checks plus one screenshot
- **Baseline:** 26a0973ac08cbef77d56a84db1bde1fca4e10337 on main _(never re-baselined)_

## You may only change

- .github/workflows/prismatica-gate.yml

## Never touch

_nothing explicitly forbidden_

## Non-goals

_none stated_

## Acceptance checks (definition of done)

- [ ] **ac-1** — CI gate reads prismatica@0.13.0 _(proof: manual:owner)_

## Docs to update

_none_

## Amendments

_none_

