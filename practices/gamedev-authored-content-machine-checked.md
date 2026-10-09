---
id: gamedev-authored-content-machine-checked
title: Hand-authored content, machine-checked
version: 1
delivery: on-demand
origin: personal practice, distilled from combining generated structure with hand-made pieces
description: Use when combining generated structure with hand-authored content — keep pieces in a diffable text form and guard them with tests.
---

## Rule
- **Generate the structure, author the pieces**: the graph or layout is generated; the pieces (rooms,
  encounters, templates) are made by hand and chosen by seed.
- Keep the pieces in a **diffable text form** inside the engine-free layer.
- **Guard them with tests**: references resolve, a flood fill reaches every exit and spawn point, catalogue
  weights sum as expected.
- Name the trigger for moving to an in-engine editing tool (number of pieces, non-developer authors).

## Why
Generated pieces lack intent; hand-made pieces have it but carry human mistakes (a blocked door, a typo in
a reference, weights that no longer sum). Tests catch exactly those mistakes, and text keeps reviews
possible.

## When to apply
Procedural games and tools that mix generation with curated content.
