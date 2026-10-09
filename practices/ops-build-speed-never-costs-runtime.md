---
id: ops-build-speed-never-costs-runtime
title: Build speed never costs runtime
version: 1
delivery: on-demand
origin: personal practice, distilled from speeding up release builds of a mobile application
description: Use when trying to speed up builds or CI — never trade the shipped product's runtime performance or size for shorter build times.
---

## Rule
Never speed up builds by degrading what ships: no "faster, smaller-optimisation" compiler settings, no
disabled link-time optimisation, no lower-quality asset compression for the release. Look only at levers
with **zero runtime cost**: parallelism, caching, incremental builds, fewer targets per run, antivirus
exclusions on the build machine, machine load.

## Why
A build runs once per release; the product runs on every user's device, every session. Saving minutes in
CI by costing frames, battery or download size on every device is the wrong trade.

## When to apply
Release and CI builds of anything shipped to users, mobile above all. Local debug builds may favour speed.
