---
id: gamedev-legibility-first
title: Legibility before beauty
version: 1
delivery: on-demand
origin: personal practice, distilled from playtesting a fast co-op game on phones
description: Use when designing game feedback, HUD or effects — the player must read every state that matters without explanation; code reads actions, never devices.
---

## Rule
- **What the player must read without being told** comes before visual polish: which state each character
  is in (and whether a clock is running), what a closed door waits for, where a deflection came from, that
  a wait is in progress (remove what was just pressed and show work).
- **Effects never hide what matters**: fire or smoke over an enemy uses transparency, so the enemy stays
  visible.
- **A projectile is drawn at its true hit size, always the same way**, whoever fires it; a projectile too
  thin to see gets a minimum visible size and a streak, never a different size per shooter.
- **Code reads actions, never devices**: input is defined as a small set of actions, which makes touch,
  keyboard and controller interchangeable.

## Why
A player who cannot read the game assumes a bug: they press again, search for a switch, or misjudge a
dodge. Legibility problems show up in every playtest; polish problems rarely do.

## When to apply
Action games, especially on small screens. Purely aesthetic projects may weigh it differently.
