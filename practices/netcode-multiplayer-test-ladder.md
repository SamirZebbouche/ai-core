---
id: netcode-multiplayer-test-ladder
title: Multiplayer test ladder
version: 1
delivery: on-demand
origin: personal practice, distilled from testing a co-op mobile game
description: Use when planning how to test multiplayer behaviour — several instances daily, editor plus builds regularly, real devices on real networks per milestone; test abrupt disconnections for real.
---

## Rule
Test multiplayer at three levels:
1. **Daily**: several instances on one machine (multi-instance editor tools).
2. **Regularly**: the editor plus built players.
3. **Per milestone**: real phones on real networks.

A clean leave is not an abrupt loss: local multi-instance tools often keep "closed" peers alive, so test
disconnections by **killing the process** or using **airplane mode**.

## Why
Many bugs only appear with two or more players on real networks (latency, backgrounding, reconnection).
Daily cheap tests catch most logic errors; only devices catch the rest.

## When to apply
Any multiplayer game, mobile above all.
