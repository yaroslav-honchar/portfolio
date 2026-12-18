---
name: commit
description: Commit a checked portfolio change to the branch the brief names — exact files from the brief, the approved message from .work/<task>/commit-msg.txt, no push. For the committer agent after the gate, review and QA passed.
allowed-tools: Read, Grep, Glob, Bash
---

# commit

Rules: `.claude/rules/_shared/git.md`. Preconditions: the brief gives the task, the exact file list and `.work/<task>/commit-msg.txt` (the complete message, trailer included). Missing message file → `Status: BLOCKED`.

1. `git branch --show-current` is the branch the brief names (default `main`; or the repo has no commits yet and `main` is the unborn branch). Anything else → `Status: BLOCKED`.
2. `git status --short` — every path in the brief is there. Paths outside the brief stay unstaged; list them in the report. A brief path with no change → report it.
3. `git add -- <exact paths>` — never `-A` / `.`. Folders are allowed only when the brief lists a folder (the first commit of the repo).
4. `git diff --staged --stat`, then `git diff --staged --name-only` — nothing from `node_modules/`, `.next/`, `.work/`, `.omc/`, `.playwright-mcp/`, `.env*`, screenshots, `*.tsbuildinfo`. Found → `git reset -q -- <path>` (unstages only) for that path and report.
5. `git commit -F .work/<task>/commit-msg.txt`. A hook fails → report its output; never `--no-verify`.
6. `git log -1 --format='%h %s'` → report the hash and subject.
