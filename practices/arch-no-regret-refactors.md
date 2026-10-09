---
id: arch-no-regret-refactors
title: No-regret refactors before a risky migration
version: 1
delivery: on-demand
origin: personal practice, distilled from technology migrations
description: Use when planning a risky migration (engine, vendor, storage) — first extract the seams that are worth having even if the migration is abandoned.
---

## Rule
Before a risky migration, extract the **no-regret** seams first: the port in front of the technology being
replaced, abstract handles instead of technology-specific identifiers, the tests pinned on the port. Each of
these must be worth having **even if the migration never happens**. The switch then becomes "add an adapter
and flip the wiring".

## Why
A big-bang migration mixes two risks: restructuring and replacing. Doing the restructuring first, on its own
merits, keeps every step shippable and reversible, and turns the migration itself into a small, isolated
change that can be abandoned without loss.

## When to apply
Migrations of an engine, a vendor, a storage or a framework behind which the rest of the code depends.
Not for a dependency used in one place only: replace it directly.
