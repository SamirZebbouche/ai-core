---
id: code-shared-contract-change
title: Change a shared contract on both sides
version: 1
delivery: on-demand
origin: personal practice, distilled from day-to-day work with coding agents
description: Use when changing or renaming anything shared between back end, front end, CLI or tests — routes, DTO fields, claims, headers, error codes, environment keys.
---

## Rule
- A back-end change is not done until the front end is verified compatible, and vice versa: routes,
  DTOs and contracts, domain model, environment variables.
- Renaming a shared value (claim, HTTP header, DTO field, error code, environment key) means searching
  **every side**: back end, front end, CLI, tests and docs.

## Why
A half-done rename breaks the contract silently: each side compiles, each side's tests pass, and the
failure only shows at runtime, often in production.

## When to apply
Any change to a value that crosses a process, language or repository boundary. Purely internal renames
are covered by the compiler and refactoring tools.
