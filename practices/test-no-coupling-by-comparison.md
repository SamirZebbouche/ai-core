---
id: test-no-coupling-by-comparison
title: Tuning by comparison is not coupling
version: 1
delivery: on-demand
origin: personal practice, distilled from tuning values with a human who corrected it twice
description: Use when a human sets a value by comparison ("as fast as X", "like the other one") — set the number once; never bind the two values in code or tests unless the human states it as a rule.
---

## Rule
When a value is set **by comparison** ("as fast as X", "same as the other one"), set the number once and
leave each item with its own value. Never encode the comparison as a link (a shared constant, a reference,
an equality test) unless the human states it as a **rule**. Tests assert the intent the human declared as a
rule ("faster than X"), never an equality that was only a way of naming a number.

## Why
The comparison names a value; it does not create a dependency. Encoding it makes tuning one item silently
change or break the other, and turns the next adjustment into a refactor.

## When to apply
Tuning of game values, thresholds, limits, styling values, any configuration chosen by reference to
another one.
