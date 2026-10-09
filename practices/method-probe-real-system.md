---
id: method-probe-real-system
title: Probe the real system before a one-way door
version: 1
delivery: on-demand
origin: personal practice, distilled from integration spikes against third-party services
description: Use before committing to an external service, API or vendor capability — run a spike against the real system and record measured verdicts, including checks that the effect really happened.
---

## Rule
Before a one-way door that depends on an external system, **probe the real thing** and record what was
measured, not what the documentation promises:
- verify the **effect**, not the response: a success status does not prove the change happened; read the
  result back;
- include **decoys** that should fail, to prove the probe can tell success from failure;
- capture **whole objects** returned by the system rather than the few fields you expected;
- write down the verdict per capability (works, works with limits, does not work) and keep it with the
  decision.

## Why
Documentation and sample code describe the happy path of the system as its authors imagined it. The limits
that sink a design (silent no-ops, missing fields, quotas, formats) only show up against the real system.
A spike's value is the map of those limits, gathered before the decision becomes expensive to reverse.

## When to apply
Before adopting an external API, service or library capability that a design will depend on. Not for
well-known, stable dependencies already proven in the project.
