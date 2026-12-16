# Contributing your local practices to ai-core

The single procedure to **contribute** the practices of your local version of ai-core (the clone's `local`
branch, made by `HARVEST.md`) to the official ai-core: one branch per topic, one pull request per topic, for
any coding agent. ai-core's internal command (`kb-contribute`) and the `ai-core` plug-in (`/ai-core:contribute`)
only point here. Design: `docs/adr/ADR-0007-distribution-en-plug-in.md` (§7).

`HARVEST.md` is unchanged: it harvests into `local` and never pushes. Later harvests go on landing on `local`;
once a contribution is merged, the logical merge of `APPLY.md` finds it on both sides with the same content
(`same`), so nothing is duplicated.

## Before you start
- Read in `APPLY.md` the **Terms** and follow **Get the base**: it brings the clone up to date and merges the
  official changes into `local`, so `local` is not behind `origin/main`.
- The clone must be on `local`. On `main` there is nothing to contribute: say so and stop.
- `gh auth status` must show an authenticated account. Otherwise: stop and say so.
- The official repository is the clone's `origin` (its `owner/name`, from `git -C "<BASE>" remote get-url
  origin`). It is **public**: everything pushed is published.

Golden rules:
- Only practices leave `local`, rebuilt on top of `origin/main` in new commits: `local`'s history, its commit
  messages and its merges are never pushed.
- Nothing is pushed before the leak check of every file and text, and the human's **explicit GO**
  (from the target project: always; inside ai-core: within the level declared in `CLAUDE.md`).
- Never force-push, never push `local` or `main`, never merge a pull request, never delete a remote branch.

## 1. List what can be contributed
- `kb upstream origin/main --json`: each `practices/<id>.md` row on the `local` side is a candidate. A new
  practice has no official version; an amendment has one, lower than the local one.
- Already proposed? `gh pr list --repo <official> --author @me --state open --json number,url,headRefName,files`.
  A candidate in one of these pull requests is skipped when the branch already holds the same content
  (`git -C "<BASE>" diff --quiet local <remote>/<branch> -- <path>` after a fetch); with other content, offer
  to push the new version on that pull request's branch, as a new commit (step 6).

Nothing to contribute: say so, then go to step 7.

## 2. Topics
Propose the split: **one topic per branch**, one practice per topic by default; practices that only make
sense together share a topic. For each practice the human chooses: contribute it (in which topic), or keep it
local. Confirm the topics before going on.

## 3. Confidentiality before publishing
For each practice to contribute:
- answer the **conference test** explicitly:
  > "Could this be said on stage, at a public tech conference, in front of the employer and the clients,
  > without anyone flinching?"
- run `kb leak-check --terms "$list" practices/<id>.md`, with the personal list found as in `HARVEST.md`
  step 2 (`$DENYLIST`, otherwise `DENYLIST.txt` next to the base; missing: **STOP**).

A finding or a "no": **STOP**. The fix is made on `local` first, as an amendment under `HARVEST.md`'s rules
(rewrite, bump `version`, checks, commit after the GO); then start again from step 1. Never work around a
finding.

## 4. Where to push
`gh repo view <official> --json viewerPermission`:
- `ADMIN`, `MAINTAIN` or `WRITE`: push to `origin`;
- otherwise, to **your fork**: `gh api user --jq .login` gives `<me>`; if `<me>/<name>` does not exist yet,
  creating it is part of the plan (`gh repo fork <official> --clone=false`, which leaves the remotes alone).
  Then, if the `fork` remote is missing, add it with the URL `gh` gives:
  `git -C "<BASE>" remote add fork "$(gh repo view <me>/<name> --json url --jq .url).git"`.
  Never rename or change `origin`.

## 5. Plan and GO
Show, without omitting anything, for each topic:
- the branch: `contribute/<date>-<topic>`, created from `origin/main`;
- the files: each practice in full, and `CATALOG.md` regenerated;
- the commit message (`feat(practices): <topic>`, subject ≤ 72; body: what each practice brings, new or
  amendment with its versions);
- the pull request: title and description (the lesson of each practice, the conference test and check
  results), target `<official>` `main`, pushed to `origin` or to `fork`;
- the fork to create, if any.

The commit messages and descriptions name **no project, client or company**. Run them through the leak check
with the personal list (attribution lines removed); a finding: STOP, rewrite, start again.

Then wait for an **explicit GO**. Any other answer: nothing is created, nothing is pushed.

## 6. Build, push, open
For each topic, after the GO:

```bash
git -C "<BASE>" switch -c "contribute/<date>-<topic>" origin/main
git -C "<BASE>" checkout local -- practices/<id>.md …     # the topic's practices, as they are on local
kb catalog && kb validate && kb check-versions origin/main
git -C "<BASE>" add practices/ CATALOG.md
git -C "<BASE>" commit -F <message>
git -C "<BASE>" push -u <origin|fork> HEAD
gh pr create --repo <official> --base main --head <owner-of-the-pushed-branch>:<branch> --title "<title>" --body-file <description>
```

For a new version on an already open pull request: switch to its branch (fetched from its remote), take the
practice from `local` the same way, regenerate the catalogue, commit and push; no new pull request.

**Always switch back** to `local` at the end, also after a failure: `git -C "<BASE>" switch local`. Get the
base stops on any other branch.

## 7. Keep open contributions up to date
Each contribution regenerates `CATALOG.md`: once one is merged, the catalogue of the others is stale, whether
git reports a conflict or merges it silently. For each of your open contribution pull requests whose branch
is behind `origin/main` (`git -C "<BASE>" rev-list --count <remote>/<branch>..origin/main` above 0), propose
(inside the GO of step 5, or a GO of its own):
1. switch to its branch, then `git -C "<BASE>" merge origin/main`;
2. a conflict on `CATALOG.md`, or `kb catalog --check` failing after the merge: regenerate it with
   `kb catalog`, `git add CATALOG.md`, then commit. Any other conflict: `git -C "<BASE>" merge --abort`,
   switch back to `local`, stop and report;
3. `kb validate`, then push (never force), then switch back to `local`.

## 8. Report
Give the link of each pull request, and the practices kept local. Remind the human that:
- merging is theirs (or the maintainers'); the next run of any procedure syncs `local`, and a merged
  contribution shows up as `same`;
- if a reviewer changes a practice before merging, the next sync sees it on both sides: the logical merge
  takes the official text, with the version max(local, official) + 1;
- once a pull request is merged or closed, its local branch may be deleted (`git -C "<BASE>" branch -D
  <branch>`); the remote branch is deleted by the human only.

## Forbidden
- pushing `local`, `main`, or any commit of `local`'s history;
- pushing or creating a fork before the GO;
- force-pushing, rewriting a pushed branch, deleting a remote branch, renaming or changing `origin`;
- merging, approving or closing a pull request;
- publishing a practice, a commit message or a description without the conference test and the leak check
  with the personal list, or working around a finding;
- naming a project, a client or a company anywhere in what is pushed;
- leaving the clone on another branch than `local`.
