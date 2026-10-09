---
id: netcode-object-lifecycle
title: Network object lifecycle
version: 1
delivery: on-demand
origin: personal practice, distilled from a co-op game where a host who left and came back found nothing
description: Use when creating network objects or handling players leaving and reconnecting — decide at creation what happens when the owner leaves, never depend on a shared scene object.
---

## Rule
- When creating a network object, **decide explicitly what happens when its owner leaves**: its authority
  transfers, or it is destroyed cleanly. "We'll see" is not an answer.
- **No scene-placed network object that everyone depends on**: in shared-authority modes it belongs to the
  first client and disappears with it. Each client creates what it needs after connecting; scene objects
  carry positions or settings, never shared responsibilities.
- **A player leaving is not an error**: no wait on "all players", no counter frozen at session creation, no
  state blocked by an absence. Any deliberate wait is bounded and documented.
- **Reconnection is a first-class path**, critical on mobile where apps go to the background constantly:
  put the returning player back where the group is.

## Why
Ownership bugs surface only when someone leaves at the wrong moment, typically in production, and are hard
to reproduce. Deciding the lifecycle at creation time makes the behaviour explicit and testable.

## When to apply
Any multiplayer game, especially with distributed or migrating authority and mobile players.
