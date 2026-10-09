---
id: test-seed-sweep-invariants
title: Sweep seeds to test generator invariants
version: 1
delivery: on-demand
origin: personal practice, distilled from testing procedural generators
description: Use when testing a seeded or randomised generator — check structural invariants across hundreds of seeds and measure a defect's frequency before fixing it.
---

## Rule
- Test a seeded generator by checking its **structural invariants across many seeds** (hundreds), not a
  handful of examples: always reachable, always connected, counts within bounds, no overlap.
- **Measure how often a defect occurs** across the sweep before fixing it, then assert it never occurs.
- Assert the real property, not a proxy: a behaviour-level test can keep passing while the underlying
  structure is broken.

## Why
A generator's bugs live in rare seeds. A few hand-picked examples prove little; a sweep finds the rare
cases and turns "it sometimes breaks" into a number you can drive to zero.

## When to apply
Procedural generation, randomised algorithms, anything driven by a seed. Keep sweeps fast enough to run on
every change, or run a larger sweep in CI.
