---
id: code-refactor-on-friction
title: Refactor on friction, bugs first
version: 1
delivery: on-demand
origin: personal practice, distilled from day-to-day work with coding agents
description: Use when tempted to refactor or when choosing between a fix and a cleanup — refactor only where friction shows, on green, and fix the bug first unless the refactor makes the fix safe.
---

## Rule
- Refactor when the code resists a change ("this should be simple but it isn't"), not for aesthetics.
  Make the change easy, then make the easy change.
- Refactor just enough, on green, then move on.
- Facing a choice, **fix the bug first** and refactor afterwards, unless the refactor de-risks the fix
  (makes it safe or possible).

## Why
Friction is the code telling you where the abstraction is wrong; aesthetic refactors spend effort where
nothing hurts. A regression should never wait behind cosmetic cleanup, and a bug is the most urgent
friction of all.

## When to apply
Any change to existing code. Stable code that works and is not being changed is best left alone:
"it works, don't touch it" is often the right call.

## References
- Kent Beck's advice "make the change easy, then make the easy change".
