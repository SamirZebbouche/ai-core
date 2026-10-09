---
id: netcode-replication-model
title: What to replicate in a multiplayer game
version: 1
delivery: on-demand
origin: personal practice, distilled from building a co-op multiplayer game
description: Use when deciding what a multiplayer game sends over the network — derive what existed from the seed, replicate where things are and what no longer exists, simulate short-lived things locally.
---

## Rule
- **What is deterministic is what existed; what is replicated is where it is and what no longer exists.**
  Content derived from a shared seed (layout, encounters, spawn points) is never sent: replicate the
  **seed**, and every client regenerates it.
- Give derived entities a **deterministic identity** (area, wave, slot) so they need no network name.
- **Replicate removals**: deaths and consumptions as a bitmask or a monotonic progress index per area.
  Setting a bit twice is harmless, and a reconnecting client does not resurrect what is gone.
- Positions and health are replicated from their owner.
- **Short-lived, stateless things** (projectiles, effects living under a second) may be simulated locally
  from a replicated "fired" event, only by clients close enough to see them.
- The network layer **transports and arbitrates**; it holds no game rule. SDK vocabulary stays at the
  boundary and is translated into the game's own terms.

## Why
Bandwidth and consistency both improve when only the irreducible state travels. Replicating geometry or
derived content is wasteful; failing to replicate removals makes the seed bring things back on reconnect.

## When to apply
Co-op and multiplayer games with seeded or procedural content. Competitive games with cheating concerns
need server authority on top.
