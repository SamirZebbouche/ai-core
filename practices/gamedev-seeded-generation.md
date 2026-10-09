---
id: gamedev-seeded-generation
title: Seeded, reproducible generation
version: 1
delivery: on-demand
origin: personal practice, distilled from procedural generation in a networked game
description: Use when content is generated procedurally — deterministic by seed, your own frozen pseudo-random generator, one sub-stream per concern.
---

## Rule
- **Generation is deterministic by seed**: no unseeded randomness, no engine or runtime random source, no
  wall clock, no dependence on hash-set or dictionary iteration order. Randomness is an injected, seeded
  source.
- **Write your own small pseudo-random generator** (xorshift or SplitMix family) and **freeze it** with a
  test on hard-coded expected values; change it only through a decision record. Runtime random algorithms
  and string hashing are implementation details that change across runtimes and architectures.
- **One run seed names the whole run** (a bug report or a replay is a single number). Child seeds are
  derived (`Derive(parent, index)`), and each concern (layout, population, loot) gets its **own
  sub-stream**, so adding draws to one never shifts the others; a new concern gets a new stream.
- Content catalogues may change what a seed produces; the generator and the streams may not.

## Why
Reproducibility makes bugs reportable and networking cheap (send the seed, not the content). It breaks
silently when a runtime update changes a random algorithm or when one feature's extra draw shifts every
other result.

## When to apply
Procedural content, simulations and anything that must replay identically across devices or versions.
