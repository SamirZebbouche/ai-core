---
id: unity-csharp-runtime
title: C# in Unity is not back-end C#
version: 1
delivery: on-demand
origin: personal practice, distilled from moving between .NET services and Unity projects
description: Use when writing C# for Unity — which .NET habits do not apply, the runtime's language ceiling, and the engine's classic traps.
---

## Rule
- **Know the runtime's language ceiling** (the scripting runtime may lag behind current C#); do not rely on
  behaviour specific to the current runtime, which a runtime migration would break.
- **.NET habits that do not apply**:
  - "async all the way": the game loop is synchronous; `async` only for I/O and networking, coroutines or
    the update loop otherwise;
  - "constructor injection only": impossible on engine-instantiated components; use serialized fields wired
    in the editor, or a factory;
  - "throw domain exceptions": fine in engine-free code; never throw from per-frame callbacks;
  - "records by default": fine in engine-free code; serialized and network-replicated types have their own
    constraints (fields, structs, attributes).
- **Engine traps**: a destroyed engine object compares equal to `null` but `?.` and `??` bypass that check;
  static state survives play sessions when domain reload is disabled; reset it explicitly.
- No static class carrying game logic; pure stateless helpers (maths, extensions) are fine.

## Why
Applying back-end reflexes inside the engine produces code that fights the engine's lifecycle: blocked
frames, components that cannot be constructed, exceptions that kill a frame. The traps above fail silently.

## When to apply
All C# running inside Unity. Engine-free assemblies (pure simulation) follow ordinary C# rules.
