---
id: gamedev-tuning-and-playtest
title: Tuning and playtest discipline
version: 1
delivery: on-demand
origin: personal practice, distilled from tuning a game through playtest sessions
description: Use when tuning game values or running playtests — values written with the code, tests on intents not numbers, no tuning before content exists, same-evening session notes.
---

## Rule
- **Balance values live in one written place**, updated in the same commit as the code that uses them.
- **Tests assert the statements a tuning must keep true** ("this enemy is faster than that one", "a solo
  player can finish"), never the numbers themselves.
- **Do not tune before the content that will change the balance exists**; otherwise difficulty gets counted
  twice.
- **Playtest protocol**: never change a setting mid-session; write hypotheses to observe, not to fix in
  advance; write the session notes the same evening as an "observation → what it decides" table.

## Why
Fun has only a human oracle, so the evidence is the playtest itself; changing settings mid-session or
writing notes days later destroys it. Tests on numbers break at every tuning and protect nothing; tests on
intents survive tuning and catch real regressions.

## When to apply
Games and any product whose quality is judged by people in sessions (UX research, prototypes).
