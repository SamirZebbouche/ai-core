---
name: apply
description: Install or update ai-core practices (rules, commands, sentinels) in the current project, in each coding agent's native format, from the latest ratified ai-core catalogue. Run by hand only (/ai-core:apply [agents…]), from the target project.
disable-model-invocation: true
---

# ai-core: apply

This skill only fetches the procedure; the procedure itself is `APPLY.md`, in the ai-core clone.

1. **Get the base.** The clone is `${AI_CORE_HOME:-$HOME/.ai-core}`.
   - Missing: `git clone <repository> "<clone>"`, where `<repository>` is the `repository` field of this
     plug-in's `.claude-plugin/plugin.json` (two folders above this skill's base directory).
   - Present: `git -C "<clone>" pull --ff-only`.
   - A failure (no access, no network, not a fast-forward): stop and report the git output. Never reset,
     force or edit the clone.
2. **Follow `<clone>/APPLY.md`, part A "Apply"**, read in full, with PROJECT = the current working directory
   and BASE = the clone. The arguments, if any, are the target agents.

`APPLY.md` is the authority: this skill adds no step and removes none.
