---
id: dotnet-testing
title: .NET testing conventions
version: 1
delivery: on-demand
origin: personal practice, distilled from several .NET projects
description: Use when writing .NET tests — xUnit, Arrange-Act-Assert, no mocks of domain objects.
---

## Rule
- **xUnit**, structured as **Arrange-Act-Assert**.
- **Never mock domain objects**: build real ones. Mock only ports to the outside world.

## Why
A uniform structure makes tests readable at a glance. Mocking domain objects tests the mock setup instead
of the behaviour, and couples tests to implementation details, so they break on every refactor.

## When to apply
All .NET test projects. An existing suite on another framework keeps its framework; the structure and the
no-domain-mock rule still apply.
