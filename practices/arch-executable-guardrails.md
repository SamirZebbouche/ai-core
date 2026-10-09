---
id: arch-executable-guardrails
title: Executable guardrails over conventions
version: 1
delivery: on-demand
origin: personal practice, distilled from an LLM-built project where written conventions were silently violated
description: Use when a structural rule matters (dependency direction, module boundaries, where interfaces live) — lock it with an architecture test instead of relying on written conventions and review.
---

## Rule
When a structural rule matters, **lock it with a test** that fails the build when the rule is broken:
dependency direction between projects or modules, what a layer may reference, where interfaces live,
namespace boundaries, an explicit allow-list for the rare sanctioned exception. Written conventions explain
the rule; the test enforces it.

- Prefer a constraint held by the **compiler**: a module that simply does not reference the forbidden layer
  or engine cannot break the rule, however the code is written.
- Guard that rules are **used**, not only tested: a fast check that every public rule of the pure layer is
  called from production code (outside tests and comments).
- Anchor guard patterns narrowly: a guard that cries wolf gets bypassed. Make guards fast (seconds, no heavy
  toolchain) so they run on every change, and make a skipped guard say why.
- **A guard is trusted only once it has been seen failing** on the broken state, as well as passing on the
  fixed one: a vacuous guard looks exactly like a passing one.

## Why
A rule that only lives in prose is violated quietly, and the violation can survive for weeks because no one
reads every line, least of all when agents write most of the code. A boundary pinned by a test does not
regress: breaking it turns the build red, and weakening the test shows up in the diff.

## When to apply
Any rule whose violation would be costly to undo later: boundaries between contexts, layers, adapters.
Not for matters of taste: a test that pins style creates friction without protecting anything.

## Examples
- .NET: an architecture test library, or reflection over assembly references, asserting that the domain
  references no infrastructure assembly.
- TypeScript: a dependency-graph check in CI forbidding imports from `infra/` inside `domain/`.
- An allow-list of sanctioned exceptions in the test itself, each with its justification, so that a new
  exception is a visible, reviewed change.
