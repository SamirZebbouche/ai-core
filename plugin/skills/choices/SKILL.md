---
name: choices
description: Review one by one the choices of the current project (the ai-core choice practices it has installed: git autonomy level, orchestrator lock, review cadence, mutation testing trigger, languages…) so the human confirms or changes each. Run by hand only (/ai-core:choices), from the target project; /ai-core:apply offers it at the end of every run.
disable-model-invocation: true
---

# ai-core: choices

This skill only fetches the procedure; the procedure itself is `APPLY.md`, in the ai-core clone.

1. **Get the base.** The clone is `${AI_CORE_HOME:-$HOME/.ai-core}`.
   - Missing: `git clone <repository> "<clone>"`, where `<repository>` is the `repository` field of this
     plug-in's `.claude-plugin/plugin.json` (two folders above this skill's base directory).
   - Present: `git -C "<clone>" pull --ff-only`.
   - A failure (no access, no network, not a fast-forward): stop and report the git output. Never reset,
     force or edit the clone.
2. **Follow `<clone>/APPLY.md`, part B "Review the project's choices"**, read in full, with PROJECT = the
   current working directory and BASE = the clone.

`APPLY.md` is the authority: this skill adds no step and removes none.
