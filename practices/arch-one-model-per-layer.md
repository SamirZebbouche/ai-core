---
id: arch-one-model-per-layer
title: One model per layer
version: 1
delivery: on-demand
origin: personal practice, distilled from architecture work across several projects
description: Use when data crosses a layer boundary (domain, persistence, presentation, API) — translate to the shape each layer needs instead of sharing one model.
---

## Rule
Value objects and rich entities **live in the domain**. At each boundary, **translate** to the shape that
layer needs: persistence DTOs, presentation DTOs or view models, API contracts. The mapping is not a chore
to eliminate: it is the anti-corruption layer.

## Why
Translation keeps layers independent: the domain can evolve without breaking the SQL schema or the JSON
format, and vice versa. Removing the mapping "to avoid repetition" throws away that reversibility and
couples every layer to the domain's internals.

## When to apply
Layered or hexagonal applications with a real domain model. A thin CRUD service with no domain logic can
pass data through; adding mapping there is ceremony.
