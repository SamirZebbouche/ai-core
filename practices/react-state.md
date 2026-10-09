---
id: react-state
title: React state placement
version: 1
delivery: on-demand
origin: personal practice, distilled from several React projects
description: Use when deciding where React state lives — local first, lift only when siblings need it, server state in a data-fetching library, no global state for route-local data.
---

## Rule
- **Local state first** (`useState`, `useReducer`).
- Lift state up only when sibling components need it.
- **Server state** through a data-fetching library (e.g. React Query, SWR), not hand-rolled in components.
- No global state for data that belongs to a single route.

## Why
State placed as low as possible limits re-renders and keeps components independent. Server state has its
own concerns (caching, invalidation, retries) that a dedicated library already solves. Global stores
filled with route-local data become a shared mutable dumping ground.

## When to apply
All React applications. Truly cross-cutting client state (session, theme) is the legitimate use of
context or a global store.
