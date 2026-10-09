---
id: arch-reversibility
title: Classify the door, design contracts to extend
version: 1
delivery: on-demand
origin: personal practice, distilled from architecture work across several projects
description: Use when a decision may be hard to undo — bounded-context boundaries, persistence, public APIs, command names, config keys, file formats — to decide where foresight is worth spending.
---

## Rule
- **Classify the door.** Two-way door (cheap to change later: naming, internal structure): defer and keep
  it simple. One-way door (costly to change: bounded-context boundaries, persistence, public contracts):
  this is where foresight pays; choose carefully, up front.
- **Hexagonal as insurance.** Isolating infrastructure behind ports turns one-way doors into two-way doors
  (swapping infrastructure becomes cheap). It buys optionality; it is not a prediction.
- **Design public contracts to be extended, never broken.** An exposed contract (API, public signature,
  command name, config key, frontmatter field, generated file layout) evolves **additively**:
  - adding must never require changing what exists; defaults tolerate the absence of the new thing;
  - namespace or version whatever may collide, by construction rather than by later renames;
  - expose the minimum: a narrow contract extends with fewer surprises.

## Why
Foresight is scarce; spending it uniformly wastes it on decisions that are cheap to revisit. Once
consumers depend on a contract, changing it breaks them. Designing it for additive extension turns
"extending is breaking" into "extending is adding".

## When to apply
Any decision with consumers or data behind it. For a library or any shared contract this is
non-negotiable: YAGNI applies to the implementation behind a contract, not to the shape of the contract.
