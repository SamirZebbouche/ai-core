---
id: react-components
title: React components
version: 1
delivery: on-demand
origin: personal practice, distilled from several React projects
description: Use when writing or reviewing React components — functional, single-responsibility, logic in hooks, naming conventions, common pitfalls to avoid.
---

## Rule
- **Functional components only**, no classes.
- Small and focused: **one responsibility per component**.
- Extract reusable logic into **custom hooks**; keep **business logic out of components** (hooks or
  plain functions).
- Props interface named `{ComponentName}Props`.
- Avoid prop drilling: composition, or context used sparingly.
- Naming: components in `PascalCase` (files and exports), hooks prefixed `use` (`useCart`), event
  handlers prefixed `handle` (`handleSubmit`).
- Avoid:
  - inline styles: follow the project's styling system;
  - `useEffect` for derived state: compute it during render;
  - the array index as `key` in a list that can change.

## Why
Small functional components with logic in hooks are easy to test and reuse; business logic inside
components is untestable without rendering. Derived state in effects causes extra renders and stale
values. Index keys break component identity when the list is reordered or filtered.

## When to apply
All React code. The styling system itself is a project choice, declared in "In this project".
