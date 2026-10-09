---
id: ts-strict-typing
title: Strict TypeScript
version: 1
delivery: on-demand
origin: personal practice, distilled from several TypeScript projects
description: Use when writing or reviewing TypeScript code — strict mode, no any, discriminated unions, exhaustive switches, immutability, boolean naming.
---

## Rule
- **Strict mode**: no `any`; no type assertions (`as`) unless unavoidable and justified.
- **Discriminated unions** rather than inheritance for types with variants.
- `type` for DTOs, `interface` for contracts meant to be extended or implemented.
- **Exhaustive switches** on unions, with a `never` branch to force completeness at compile time.
- **Immutable by default**: `readonly`, `Readonly<T>`, `as const`.
- Booleans (variables, props) are prefixed `is`, `has` or `should`.

## Why
`any` and `as` silently switch the type checker off where it matters most. Discriminated unions with
exhaustive switches make the compiler list every place to update when a variant is added. Immutability
prevents shared-state bugs. Prefixed booleans read as questions and cannot be mistaken for values.

## When to apply
All TypeScript code, front end and back end. Typing third-party code without types may need a justified,
local assertion.

## Examples
```ts
type Shape = { kind: "circle"; r: number } | { kind: "square"; side: number };

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.PI * s.r ** 2;
    case "square": return s.side ** 2;
    default: { const unreachable: never = s; return unreachable; }
  }
}
```
