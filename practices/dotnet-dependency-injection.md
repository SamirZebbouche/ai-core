---
id: dotnet-dependency-injection
title: .NET dependency injection
version: 1
delivery: on-demand
origin: personal practice, distilled from several .NET projects
description: Use when registering or consuming services in a .NET dependency injection container — register by interface, constructor injection only.
---

## Rule
- Register services through their **interface**, never the concrete type.
- One implementation per interface, except with keyed services.
- **Constructor injection only**: no service locator, no property injection.

## Why
Depending on interfaces keeps consumers swappable and testable. Constructor injection makes every
dependency visible in the signature and guarantees a fully built object; a service locator hides
dependencies and moves wiring errors to runtime.

## When to apply
Any .NET application using a dependency injection container. Simple value types and DTOs are not services
and are created directly.
