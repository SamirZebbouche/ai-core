---
id: netcode-authority-model
title: Authority in distributed co-op games
version: 1
delivery: on-demand
origin: personal practice, distilled from building a co-op multiplayer game without a dedicated server
description: Use when deciding which peer owns, decides or applies what in a co-op game with distributed authority.
---

## Rule
- **Separate deciding from working.** One-off decisions (start an encounter, advance progress) go to a
  single authority that the SDK elects and migrates. Continuous work (moving an entity, applying its hits)
  goes to the peer that feels its latency, typically the player being chased.
- **The trigger is not the decider**: the peer that sees an event sends a request; a single holder applies
  it as an idempotent step (monotonic counter, bit set), so duplicates do nothing.
- **The owner publishes contested choices** (who owns what next); other peers adopt them rather than
  computing their own from their slightly different view.
- **Declare the effect, let the receiver apply it**: the shooter declares the hit (or the area: centre,
  radius, tick) and each receiver applies damage to itself, instead of the owner computing victims from
  stale positions.
- **Transfer authority only between actions**, never during one, in a predictable order among responsive
  peers; a successor restarts an interrupted action from its beginning.
- **Only the local player reads input** for its own character.

## Why
Every peer sees a slightly different world. Rules that let each peer decide from its own view make
ownership flap, effects double-apply and choreography break. Separating decisions from work, and making
decisions idempotent, removes the need for a consensus protocol.

## When to apply
Peer-to-peer or shared-authority co-op games. Server-authoritative games centralise decisions instead.
