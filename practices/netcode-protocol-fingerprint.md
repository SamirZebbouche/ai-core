---
id: netcode-protocol-fingerprint
title: Fingerprint the replicated protocol
version: 1
delivery: on-demand
origin: personal practice, distilled from multiplayer builds that read each other's state wrongly
description: Use when a networking layer replicates compiled state without field names — compute a fingerprint of everything replicated and refuse mismatched peers loudly.
---

## Rule
When the network layer exchanges state as **compiled blocks without field names**, compute a
**fingerprint** of everything replicated (state fields, remote calls, the table of network prefabs or
types), carry it in the session, and **refuse a mismatch loudly** at join time. The fingerprint must cover
everything that changes the wire layout.

## Why
Two builds with different state layouts do not fail: they read each other's bytes as the wrong fields,
which looks like gameplay bugs. A fingerprint turns that into an explicit, immediate error.

## When to apply
Games where different builds may meet in a session (test builds, store rollouts, editor versus device).
