---
id: dotnet-csharp-idioms
title: C# idioms
version: 1
delivery: on-demand
origin: personal practice, distilled from several .NET projects
description: Use when writing or reviewing C# code — immutability by default, sealed and required, pattern matching, async all the way, nullable reference types, naming conventions.
---

## Rule
- **Immutable by default**: `record` for value objects and DTOs, `readonly`, immutable collections.
- `sealed` on anything not designed for inheritance; `required` for mandatory properties.
- **Pattern matching** rather than type checks followed by casts.
- **Async all the way**: never `.Result` or `.Wait()`.
- **Nullable reference types** enabled; validate at the boundaries and fail fast.
- No `static` utility class carrying **business logic**: inject a service instead.
- Naming: interfaces prefixed `I`, async methods suffixed `Async`, private fields `_camelCase`,
  no abbreviations.

## Why
Immutability and sealed types remove whole classes of bugs and make intent explicit. Blocking on async
code causes deadlocks and thread starvation. Nullable annotations move null errors from runtime to compile
time. Static helpers with business logic cannot be substituted in tests and hide dependencies.

## When to apply
All C# code. Interop or performance-critical code may need mutable structures: make that an explicit,
local exception.
