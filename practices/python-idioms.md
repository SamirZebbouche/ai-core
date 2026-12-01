---
id: python-idioms
title: Python idioms
version: 1
delivery: on-demand
origin: personal practice, typed Python back end with a hexagonal core, held by a strict type checker and a linter
description: Use when writing or reviewing Python code — abstract base classes for ports and protocols for the rest, strict typing, frozen values, exhaustive pattern matching, explicit wiring, blocking calls kept off the event loop, pytest idioms and the gotchas linters catch.
---

## Rule
The generic practices (clean code, object design, test strategy, architecture) hold as written; this one
says how they read in Python. Whatever a configured tool already enforces is left to the tool.

- **Ports are abstract base classes** (`ABC` with `@abstractmethod`), declared by the layer that needs them.
  Adapters and test doubles inherit from them explicitly, so a forgotten method fails when the object is
  built, not when it is first called.
- **`Protocol` types everything that cannot inherit from you**: a third-party object (a client, a model, a
  library's result), a callable, a seam between adapters. Do not mark protocols `@runtime_checkable`:
  `isinstance` on a protocol only checks member names; the type checker does the real check.
- **A function is enough** when there is no state to keep and nothing to swap; not everything is a class.
- **Strict typing**: no `Any` outside a third-party boundary, `object` when any value will do. Every `cast`
  and every `# type: ignore[<code>]` states its reason on the same line, and none of them replaces the
  validation of outside input (a request, a message, a model's answer). Parameters accept abstract
  collections (`Sequence`, `Mapping`, `Iterable`); return values are concrete (`list`, `dict`, `tuple`).
- **Values are immutable**: `@dataclass(frozen=True)` for values, events and results, with `tuple` and
  `frozenset` fields. A new state is a new value (`dataclasses.replace`).
- **A closed set of variants is a union of frozen dataclasses, handled by a `match` that names every
  variant**, including the ones it rejects. A catch-all `case _` turns the exhaustiveness check off, whether
  it returns a default or raises. A function that returns a value gets the check from the type checker (a
  missing variant leaves a path without a return); a function that returns `None` does not, so it ends with
  `case unexpected: assert_never(unexpected)`.
- **Errors**: raise a specific exception, and translate it across a boundary with `raise … from error`. A
  broad `except Exception` only where the process must survive (a worker loop, a background job); a comment
  says why it continues, and the failure still surfaces (re-raised, logged, or turned into a state someone
  sees). An error message, response or event names the error's type and identifiers, never the data it was
  carrying.
- **Wiring without a container**: dependencies are constructor parameters, assembled in one composition root
  per entry point (service, command-line tool, worker).
- **Async web frameworks** (FastAPI, Starlette): a handler that does blocking work (disk, database driver,
  model inference, a lock) is a plain `def`, which the framework runs in a thread pool; `async def` only when
  the body awaits. A blocking call that must sit inside an `async def` goes through the thread pool
  (`run_in_threadpool`, `asyncio.to_thread`), or it stalls every request.
- **pytest**: behaviour-named tests (`test_should_x_when_y`); `@pytest.mark.parametrize` with readable `ids`
  instead of a loop inside a test; the built-in fixtures (`tmp_path`, `monkeypatch`, `caplog`) before
  home-made ones; hand-written fakes at the ports rather than `unittest.mock` on them.
- **Gotchas**: a mutable default argument is created once and shared (default to `None`, or
  `field(default_factory=…)` in a dataclass); a closure created in a loop sees the variable's last value.
  Ruff's bugbear rules catch both (`B006`, `B023`): fix them, never silence them. A suppressed security rule
  (`# noqa: S…`) carries its reason.

## Why
Python runs most of these mistakes without complaint: a port missing a method, a `match` that forgets a
variant, a blocking call inside the event loop, a default list shared between calls. They fail later and
far from their cause. Abstract base classes make the core's contracts explicit and checked at construction;
protocols are the only way to type code that will never inherit from yours. Abstract parameters keep callers
free and concrete returns keep results usable. A catch-all case or an unexplained `type: ignore` hides
exactly the paths the type checker exists to find.

## When to apply
All Python code: the domain, its adapters, entry points and tests. Scripts and spikes a project declares
throwaway follow its differential-rigour regime.

## Examples
```python
@dataclass(frozen=True)
class Started:
    at: datetime

@dataclass(frozen=True)
class Stopped:
    at: datetime

Event = Started | Stopped

def describe(event: Event) -> str:
    match event:
        case Started(at=at):
            return f"started {at:%H:%M}"
        case Stopped(at=at):
            return f"stopped {at:%H:%M}"
```
Adding a third variant without its case makes the type checker report the missing return.
