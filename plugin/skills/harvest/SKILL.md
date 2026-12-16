---
name: harvest
description: Harvest the current project's practices (new ones, or amendments of installed ai-core practices) into your local version of ai-core, on the persistent clone's `local` branch, with the confidentiality guards (conference test, leak check with your personal list). Run by hand only (/ai-core:harvest), from the target project.
disable-model-invocation: true
---

# ai-core: harvest

This skill only fetches the procedure; the procedure itself is `HARVEST.md`, in the ai-core clone.

1. **Find the clone.** It is `$AI_CORE_HOME` if set, otherwise `$HOME/.ai-core` if it exists. Neither: ask
   the human whether they already have a clone of ai-core, and where (never search the disk). Yes: use it,
   as `APPLY.md`'s "Get the base" says. No: `git clone <repository> "$HOME/.ai-core"`, where `<repository>`
   is the `repository` field of this plug-in's `.claude-plugin/plugin.json` (two folders above this skill's
   base directory). A failure: stop and report the git output.
2. **Follow `<clone>/HARVEST.md`** ("from the target project"), read in full, with PROJECT = the current
   working directory and BASE = the clone. It brings the clone up to date itself.

`HARVEST.md` is the authority: this skill adds no step and removes none.
