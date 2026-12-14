---
id: ops-shared-machine-services
title: Leave the machine's shared services alone
version: 2
delivery: on-demand
origin: personal practice, distilled from agent sessions that restarted a container engine while the human was working on it, and from parallel sessions later trusted to heal it themselves
description: Use when a proof, a build or a script depends on a machine-wide service (a container engine, a virtual machine layer, a local model server, a database service) — act on it only as far as the project's chosen option allows, never delete what you did not create, start it only when it is not running, and report the tests that could not run as not run.
---

## Rule
A machine-wide service (a container engine, a virtualisation layer, a local model server, a system service)
is shared: with the human, and with other agent sessions on the same machine. Whatever the option:
- **Never delete what you did not create**: a container, a volume, an image, a database, a model. Nothing in
  bulk either (`docker system prune`, `docker compose down -v`): it deletes others' data with yours.
  Processes and resources the session created itself are its own.
- **A service that is not running at all** (its socket or pipe does not exist) may be started when the
  proofs need it: start it, wait until it answers, and say so in the report.
- **Never retry in a loop** to see whether a service came back.
- **Run what does not depend on it** meanwhile, and report the tests that need it as **not run**, never as
  passed.

## Options
- **`ask-first`** (default): never stop, kill or restart a running service, nor a process you did not start,
  without asking the human. At the first error from a running service (a server error, a closed pipe, a
  refused connection), stop everything that touches it and ask whether it is available.
- **`self-heal`**, for the services the project names: on an error, diagnose, then restart the service
  **once** and run the proofs again. If it does not come back after that restart, stop and tell the human.
  Before stopping or restarting it, warn the other agent sessions you can reach and wait for their answer.
  The report says what was done to the service, and why.

Choose `ask-first` when the human works on the machine's services themselves, or a restart could break work
in progress. Choose `self-heal` when several sessions run unattended and the human does not want to be asked
about routine failures; name the services it covers. Ask the human; never infer it from the machine.

## Why
A running service that errors may be under the human's hands: being moved, upgraded or reconfigured. An
agent that restarts it to get its proofs green breaks that work, and does it again on every retry, which is
why asking is the default. When sessions run unattended, the same question stalls every one of them for a
routine failure; one bounded restart, announced to the other sessions and reported, keeps them moving
without a loop. In both regimes, a bulk deletion or removing a volume someone else created destroys data
that nothing can bring back. Reporting skipped tests as skipped keeps "green" meaning green.

## When to apply
Every session on a machine where an agent runs proofs that depend on a local service. Not for services the
session itself created, nor for disposable environments (a CI runner, a throwaway container) that nobody
else uses.
