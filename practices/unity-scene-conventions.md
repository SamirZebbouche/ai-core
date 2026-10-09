---
id: unity-scene-conventions
title: Unity scene and asset conventions
version: 1
delivery: on-demand
origin: personal practice, distilled from building Unity scenes and UI
description: Use when naming scene objects and assets or wiring UI and interactables in Unity — role-then-type names, function-named shared assets, hide scripts off the panel they hide, one collider per role.
---

## Rule
- Name scene objects **role, then type** (`ResumeButton`, `StatusText`, `MenuPanel`): the role is what you
  search for, and alphabetical order groups by subject. On-screen buttons are named after the **action**
  they trigger.
- A **shared asset is named after what it does**, never after its first user (an animator shared by four
  characters is named by its family, not by the first character).
- A script that hides a panel **never lives on that panel**: disabling the object stops its own update, so
  nothing can show it again. Put the script on an active parent and toggle a child.
- **One collider per role** on an interactable: a circular trigger for the interaction range (same reach in
  every direction), a box for physical blocking. Something you can walk through has no box.

## Why
These conventions make a hierarchy readable at a glance and remove classic bugs (unreopenable panels,
diagonal reach, duplicated assets created because a name suggested they were specific).

## When to apply
Unity scenes, prefabs and UI. Projects with an established naming scheme keep theirs, consistently.
