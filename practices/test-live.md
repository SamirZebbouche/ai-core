---
id: test-live
title: Live tests — continuous test runner
version: 1
kind: command
invocation: manual
delivery: on-demand
origin: personal practice, distilled from day-to-day work with coding agents
description: Use only when the human asks to start continuous tests — run the relevant tests in watch mode for each active stack, as long-running background processes (the red-green inner loop).
---

## Rule
Start the relevant tests in **watch mode** for every active stack, optimised for speed (affected tests
only), as **long-running processes** that keep running while the code changes. This is the inner loop of
red-green-refactor: not the full verdict, and not the application itself.

## Steps
0. **Guard.** If the human did not explicitly ask for continuous tests, stop.
1. **Resolved commands first.** If "In this project" lists resolved watch commands
   (`- <stack>: <command>`), start them **verbatim**. Do not rediscover, do not ask again. Go to step 4.
2. **Otherwise, discover** one test-watch command per stack (hints below), propose them, get confirmation.
3. After a confirmed start, **propose** adding the lines to "In this project" (show the diff, wait for a GO).
   Never rewrite that section on your own.
4. **Start each command as a background process**, one per stack, in parallel, using what the agent offers:
   - **Claude Code**: run the command in the background (or move a running command there with `Ctrl+B`);
     its output goes to a file you read later; `/tasks` lists and stops background tasks.
   - **VS Code (Copilot agent mode)**: run it in a background terminal; read it with the terminal-output tool;
     background notifications report completion, timeouts and input requests.
   - **Copilot CLI**: run it as a detached shell command; read it with `read_bash`, stop it with `stop_bash`.
   - **Codex CLI**: run it in a background terminal; `/ps` shows its last output lines, `/stop` stops it.
   - **Gemini CLI**: `run_shell_command` with `is_background: true`. There is no tool to read the output
     later: redirect it to a log file (`… > <log> 2>&1`) and read that file.
   - **Cursor CLI**: send the running shell to the background (`Ctrl+B` twice).
   - **No background support, or unsure**: do not block the session. Give the human the exact commands to
     run in their own terminals.
5. **Report** what runs where, how to read the output, and how to stop it.

Stack hints:
- **.NET**: `dotnet watch test`, targeted at the relevant test project (`--project <tests>`) rather than a
  large solution.
- **JavaScript / TypeScript**: `vitest` (watches by default) or `jest --watch`, through the project's
  scripts and package manager; prefer the affected-tests mode. Optional second runner for types:
  `tsc --noEmit --watch`.
- **Python**: `ptw` (pytest-watch) or `pytest-watcher`, if the project has one; otherwise propose it.
- **Go**: no built-in watcher; use the project's tool if any (e.g. `gotestsum --watch`).
- **Rust**: `cargo watch -x test` (or `bacon test`) if installed.
- **Java / Kotlin**: `./gradlew test --continuous`; for Maven, no built-in watch: rely on the IDE.

## Why
Near-instant feedback on every save is what makes small TDD increments cheap. Running it in the background
keeps the agent and the human free to work; freezing the confirmed commands makes the start deterministic.

## When to apply
On demand, at the start of a coding session. For the full "is it safe to commit?" verdict, run the complete
check instead.
