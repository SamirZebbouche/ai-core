---
id: gamedev-variable-player-count
title: Any player count is nominal
version: 1
delivery: on-demand
origin: personal practice, distilled from building a co-op game for one to several players
description: Use when writing rules, UI or flows in a multiplayer game — never assume the maximum player count; every count from one to the maximum is nominal.
---

## Rule
- **No code assumes the maximum player count**: no condition such as "all four are alive / present / ready".
  The count is a parameter.
- Every rule is written as a function of the player count and **tested for every count**, from one to the
  maximum; a rule with no defined behaviour for a single player is not finished.
- **Every display degrades with the count**: a panel sized for four is a bug with two.
- Any exception (a deliberate wait for every present player) is explicit, bounded, and ignores players who
  cannot act.

## Why
Assumptions about a full group are cheap to write and expensive to remove: they hide in conditions, UI
layouts and tests, and surface the first time someone plays alone or a friend drops out.

## When to apply
Co-op and multiplayer games with a variable group size.
