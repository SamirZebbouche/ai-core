---
id: unity-project-hygiene
title: Unity project hygiene
version: 1
delivery: on-demand
origin: personal practice, distilled from collaborating on Unity projects under git
description: Use when organising or versioning a Unity project — assembly definitions per layer, meta files, editor-side renames, scene merges, path length, player-build verification.
---

## Rule
- **One assembly definition per layer**; the pure simulation layer does **not reference the engine**, so
  the compiler holds the boundary. Throwaway code gets a single catch-all assembly.
- **Commit `.meta` files, always.** Rename or move assets **from the editor**, never from the file
  explorer: references break silently otherwise.
- **Scenes and prefabs are YAML**: merging is painful. Split work by prefab, avoid two people on one scene,
  and configure the engine's YAML merge tool.
- **Keep the project path short** (Windows path-length limit with package caches).
- Do not commit generated folders and project files (library cache, temp, logs, generated solutions).
- **Verify in a player build**, not only in the editor: code stripping, platform input and performance
  differ.

## Why
Most lost work in Unity teams comes from broken asset references and unmergeable scenes, not from code.
An engine-free simulation assembly is what makes fast tests possible.

## When to apply
Every Unity project under version control.
