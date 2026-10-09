---
id: run-watch
title: Run the application in development mode
version: 1
kind: command
invocation: manual
delivery: on-demand
origin: personal practice, distilled from day-to-day work with coding agents
description: Use only when the human asks to run the application in dev mode — start each part's dev server with hot reload (API and front end in parallel) as long-running background processes.
---

## Rule
Run the **application itself** in development mode, with hot reload, so code changes show up live: start
the dev server of **every part** (back end and front end in parallel, each on its own port) as
**long-running processes**. This is the dev runtime, not verification and not tests.

## Steps
0. **Guard.** If the human did not explicitly ask to run the application, stop.
1. **Resolved commands first.** If "In this project" lists resolved dev commands (`- <stack>: <command>`),
   start them **verbatim**. Do not rediscover, do not ask again. Go to step 4.
2. **Otherwise, discover** one dev command per runnable part (hints below): find the executable project,
   not the test project. Propose the commands and ports; get confirmation.
3. After a confirmed start, **propose** adding the lines to "In this project" (show the diff, wait for a GO).
   Never rewrite that section on your own.
4. **Start each command as a background process**, in parallel, using what the agent offers:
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
5. **Wire the parts together**: the front end must reach the local API (dev proxy or environment variable).
6. **Report** the URLs and ports, how to read the logs, and how to stop each process.

Stack hints:
- **.NET**: `dotnet watch run --project <App>` (the project with a Web SDK or `OutputType` Exe).
- **JavaScript / TypeScript**: the project's `dev` or `start` script through its package manager (Vite
  `vite`, Next.js `next dev`, Create React App `react-scripts start`, Angular `ng serve`).
- **Python**: `uvicorn <module>:app --reload`, `flask --app <module> run --debug`,
  `python manage.py runserver`.
- **Java / Kotlin**: `./mvnw spring-boot:run` or `./gradlew bootRun` (with Spring DevTools for restarts).
- **Go**: `go run .`, or a reloader such as `air` if the project uses one.
- **Rust**: `cargo watch -x run` if installed.

## Why
Seeing the change in the running application closes the loop that tests cannot (layout, flows, integration).
Starting every part in the background keeps the session usable; freezing the confirmed commands avoids
re-guessing ports and entry points each time.

## When to apply
On demand, when working on behaviour visible in the running application. It is not a verification step:
it never replaces the tests or the full check.
