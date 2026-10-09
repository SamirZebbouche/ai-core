---
id: arch-hexagonal-ports-adapters
title: Hexagonal architecture, ports and adapters
version: 1
delivery: on-demand
origin: personal practice, distilled from architecture work across several projects
description: Use when working in a hexagonal (ports and adapters) codebase — where ports live, how adapters are organised, what controllers and application services may do.
---

## Rule
- **Ports belong to the layer that needs them**, never to the project that implements them: a repository
  or storage interface lives in the domain (or application core), not next to its implementation.
- **Adapters** implement ports, live in infrastructure modules that reference the core, and are named per
  technology (database, object storage, file system…). They are wired only in the composition root.
- **Dependency direction is infrastructure → core**, and the application layer references no adapter. Lock
  it with an architecture test.
- **Controllers are thin**: validate input, call an application service, map the response. No business
  logic in controllers or repositories.
- **Loading data to feed a use case is orchestration**: the controller passes identifiers; the service
  loads, decides and persists. Never load in the controller and delegate the rest.
- Shortcuts (a controller reading a port directly for a pure query) are **explicit, justified exceptions**,
  listed in the architecture test, never a default.

## Why
Ports placed next to their implementations recreate N-tier coupling under a hexagonal vocabulary: the core
depends on infrastructure again, and swapping a technology stops being cheap. Thin edges and orchestration
in services keep the use case in one place, testable without HTTP or a database. Exceptions that must be
listed stay rare and visible.

## When to apply
Codebases that chose hexagonal architecture. Whether to choose it at all is a separate decision: start
simple and earn the architecture where the domain pushes.
