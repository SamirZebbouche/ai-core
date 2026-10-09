---
id: git-branch-discipline
title: Branch discipline
version: 1
delivery: on-demand
origin: personal practice, distilled from day-to-day work with coding agents
description: Use when starting work on a topic or preparing a pull request — one topic per branch off main, conventional prefix, one pull request per deliverable, no stacked branches.
---

## Rule
- Never work directly on `main`. `main` only moves through a reviewed pull request with green CI.
- One topic = one branch, with a conventional prefix: `feat/`, `fix/`, `chore/`, `ci/`, `docs/`,
  `refactor/`, `test/`.
- One pull request = one deliverable package: all its commits (TDD increments) live in that branch.
- No stacked branches.

## Why
The pull request is the unit of ratification: it must be reviewable and shippable on its own. Stacked
branches couple reviews, multiply rebases and blur what is being ratified. Prefixes make intent visible
in every listing.

## When to apply
Every repository with a protected main line. A throwaway local experiment does not need a prefix, but
it never lands on `main` directly.
