---
id: unity-engine-version-policy
title: Engine version policy
version: 1
delivery: on-demand
origin: personal practice, distilled from starting and upgrading engine-based projects
description: Use when choosing or upgrading a game engine version — start on the long-term-support release, migrate early while the project is small, avoid runtime-specific behaviour.
---

## Rule
- **Start on the long-term-support (LTS) release**, not the newest, especially when a milestone exercises a
  third-party SDK that must support it.
- **Migrate to the next LTS early**, while the project is small; schedule it as a named milestone task, not
  "someday".
- Do not depend on behaviour specific to the current scripting runtime or backend when a replacement is
  announced.

## Why
Engine upgrades get more expensive with every line of code and every asset. SDK compatibility lags behind
new engine releases; an LTS keeps both stable while the project learns.

## When to apply
Projects built on a game engine or a similarly heavy framework with LTS releases.
