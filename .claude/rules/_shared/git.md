# Git

## Who does what
| Action | Who |
|---|---|
| Code changes | `implementer` only |
| `git add` / `git commit` | `committer` only, after the gate, review and QA passed |
| Creating a task branch or worktree | the main session, from the branch the plan names |
| Merging a branch into `main` | on the engineer's word only |
| Push, remotes, deploy | the engineer only |

Implementers leave changes in the working tree — they never stage or commit.

## Branches
- Everything goes to `main` (engineer, 2026-12-14). Other branches only when the engineer asks; then its tasks run one after another and commit there directly: no task branches, no worktrees.
- Stage 16 lived on `refactor/v2`, merged into `main` on 2026-12-17.
- The brief names the branch; `committer` checks `git branch --show-current` against it before staging.

## Conventions
- Message: English, imperative, ≤ 72 characters (`Add achievements section`, `Move theme into one module`). Body only for a non-obvious reason. Last lines:
  ```

  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  ```
- One task or stage → one commit; a large stage (the game) → one commit per sub-stage. Review fixes of an already committed stage → a new commit, never an amend.
- Harness and docs changes (`.claude/**`, `CLAUDE.md` files, `README.md`) may ride with the task they belong to; harness changes on their own get a separate commit.
- `PLAN.md`, `IDEA.md`, `GLOSSARY.md` and `tasks/` are local working notes (gitignored, engineer 2026-12-18): never staged.
- History was re-initialized on 2026-12-18; commit hashes older than that, found in local notes, point into the engineer's local backup, not into this repository.
- Never commit: `node_modules/`, `.next/`, `.work/`, `.omc/`, `.playwright-mcp/`, `tasks/`, `PLAN.md`, `IDEA.md`, `GLOSSARY.md`, screenshots, `.env*`.
- Never: `--no-verify`, `--amend`, rebase, force push, `git add -A` / `git add .`.
