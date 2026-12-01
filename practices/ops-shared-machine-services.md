---
id: ops-shared-machine-services
title: Leave the machine's shared services alone
version: 1
delivery: on-demand
origin: personal practice, distilled from agent sessions that restarted a container engine while the human was working on it
description: Use when a proof, a build or a script depends on a machine-wide service (a container engine, a virtual machine layer, a local model server, a database service) — never stop or restart one that is running, stop and ask when it errors, start it only when it is not running, and report the tests that could not run as not run.
---

## Rule
A machine-wide service (a container engine, a virtualisation layer, a local model server, a system service)
is shared: with the human, and with other agent sessions on the same machine.
- **Never stop, kill or restart a service that is running**, nor a process you did not start, without
  asking the human first. Processes the session started itself are its own to stop.
- **An error from a running service means stop**: at the first error (a server error, a closed pipe, a
  refused connection), stop everything that touches it and ask the human whether it is available. Never retry
  in a loop to see whether it came back.
- **A service that is not running at all** (its socket or pipe does not exist) may be started when the
  proofs need it: start it, wait until it answers, and say so in the report.
- **Run what does not depend on it** meanwhile, and report the tests that need it as **not run**, never as
  passed.

## Why
A running service that errors is often under the human's hands: being moved, upgraded or reconfigured. An
agent that restarts it to get its proofs green breaks that work, and does it again on every retry. Other
sessions lose their containers in the middle of their own proofs. A service that is simply not started
interrupts nobody, so starting it is safe. Reporting skipped tests as skipped keeps "green" meaning green.

## When to apply
Every session on a machine where an agent runs proofs that depend on a local service. Not for services the
session itself created, nor for disposable environments (a CI runner, a throwaway container) that nobody
else uses.
