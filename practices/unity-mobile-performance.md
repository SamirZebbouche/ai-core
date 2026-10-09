---
id: unity-mobile-performance
title: Unity performance on mobile
version: 1
delivery: on-demand
origin: personal practice, distilled from shipping Unity builds to phones
description: Use when writing per-frame Unity code or investigating performance on mobile — no per-frame allocation, cached lookups, the right loop for each job, measure the worst frame on the device.
---

## Rule
- **No allocation per frame** in update loops: no LINQ, closures, string concatenation or repeated
  component lookups; cache references at initialisation.
- **No scene-wide searches** (`Find…`) outside initialisation.
- **Each job in its loop**: physics in the fixed-step loop, input reading in the frame loop, camera in the
  late loop (a networking SDK may prescribe its own fixed-step network loop: follow it there).
- Every movement is scaled by the frame's delta time.
- **Measure on the device**: show the **worst frame** and its allocations on the phone itself, not an
  average on the editor machine.

## Why
On phones, garbage-collector spikes and cache misses show up as stutters long before the average frame
time looks bad. The editor hides them; only the device tells the truth.

## When to apply
Unity projects targeting mobile or low-end hardware. Editor tools and one-off initialisation are exempt.
