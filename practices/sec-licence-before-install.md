---
id: sec-licence-before-install
title: Read the licence before installing
version: 2
delivery: on-demand
origin: personal practice, distilled from an AI model whose licence excluded the user's region, read a day too late
description: Use before installing or using a library, tool or AI model that will produce project assets — read the licences of the code, the weights and the dependencies, including territory clauses, and report the verdict first.
---

## Rule
Before cloning, installing or running anything that will produce or ship with project assets:
- read the **licences of every part**: the code, the model weights (and model card), and each non-trivial
  dependency (renderers, plug-ins, extensions);
- read what a package **bundles**, not only its declared licence: native libraries and binaries shipped
  inside it carry their own licences, and a permissively licensed package can link a copyleft library;
- check **commercial use**, **redistribution of outputs**, and **territory clauses**;
- tell the human the verdict **before** installing; one restricted part blocks the whole.

## Why
"Free" is not "usable here". A model can be MIT-licensed while a dependency it needs is research-only, or
exclude whole regions from its licence. A package's metadata names its own licence, not the licences of the
binaries it ships, which matter as soon as it is redistributed. Discovering it after use means discarding
everything it produced.

## When to apply
Any third-party model, library or tool whose outputs end up in the project. Well-known permissive
dependencies already vetted for the project need no re-reading.
