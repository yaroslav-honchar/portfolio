# CLAUDE.md

yh.dev — Yaroslav Honchar's portfolio: one pixel-art page (Next.js App Router, standard server mode for Vercel; `/` prerenders as static). All facts come from his CV.
This file holds only what every session needs: commands, invariants, routing. Details live in `.claude/rules/`, skills and module-level `CLAUDE.md` files.

## Commands

```bash
npm ci                 # the only install an agent may run (lockfile unchanged)
npm run dev            # next dev
npm run typecheck      # tsc --noEmit
npm run lint           # eslint .
npm test               # unit tests (Vitest)
npm run build          # next build
npm run test:build     # tests/build/*.test.ts — reads .next/ from the last build
npm run start -- -p <port>   # serve the production build
```

Runtime: Node 26.13.1. Run checks through these scripts, never `npx`.

## Repository map

Layers and naming: `.claude/rules/web/structure.md` (the refactor behind them: `PLAN.md` → 16).

```
src/app/        Next routing, globals.css, api/<name>/ server modules (web/api.md)
src/widgets/    page blocks: layout, hero, experience, achievements, projects, skills, education, contact, game, notFound
src/components/ compositions shared by widgets · src/ui/ primitives
src/lib/        storage, sound, heroEvents, theme, audio, pixel, gameWindow · src/hooks/ · src/utils/ · src/config/ · src/contracts/
src/content/    CV facts + queries; the only source of facts  → src/content/CLAUDE.md
tests/build/    checks of the built page
GLOSSARY.md   domain terms (Profile, Career, Employment, Role, Case …)  (local, gitignored)
PLAN.md       stages of the current round, decisions, journal      (local, gitignored)
IDEA.md       redesign ideas and references                       (local, gitignored)
tasks/        one file per task: goal, AC, decisions, result       (local, gitignored; tasks/README.md)
.work/<task>/ working material: gate output, reviews, triage, QA runs (gitignored)
.claude/      harness: rules, agents, skills, permissions (edited by the main session only)
```

## Invariants — never break these

1. **Stop and ask when unsure** — ambiguity, contradiction, a missing decision, a new dependency, a destructive action, an unexplained failure. In autonomous mode the main session decides only what is reversible and records it; protocol: `.claude/rules/_shared/escalation.md`.
2. **Only implementers write code.** The main session orchestrates and writes docs (`PLAN.md`, `tasks/`, `GLOSSARY.md`, `CLAUDE.md` files, `.claude/**`); `task-analyst` writes only the AC and steps of `tasks/<task>.md`; reviewers and QA write only their reports under `.work/`.
3. **Only the engineer installs packages.** Propose one with the `dependency-vetting` skill; never edit `package-lock.json` or the dependency sections of `package.json`.
4. **Only `committer` commits** — to `main` (`_shared/git.md` → Branches), after a green gate, a review and (for visible changes) QA. No push, no amend, no `--no-verify`.
5. **Personal data stays as published.** The page shows only what `profile` holds: no phone number, no internal links, ticket ids or materials from past employers. The engineer's email is never sent to outside services.
6. **Content is the single source of truth.** CV facts live only in `src/content/data.ts`; everything else reads them through `@/content`. Domain words come from `GLOSSARY.md`; a new concept gets a glossary entry first.
7. **Module docs stay true.** Changing a module's purpose, public API or invariants → update its `CLAUDE.md` in the same change.
8. **Complexity needs a reason.** Before adding complexity for an unlikely failure, explain the failure, its probability and its cost, and get approval (autonomous mode: defer it to `PLAN.md` → Відкладено).
9. **Report honestly.** Report changes, the checks you ran with their results, failures, and what the engineer must do. Never claim a check you did not run.
10. **Clean up after yourself.** Temporary files go to the session scratchpad or the system temp directory; QA evidence goes to `.work/`. Start servers on free ports and stop only the processes you started.

## How work flows

Entry point for any code task: the `dev-workflow` skill. The main session classifies the task (Lite or Full), runs it through analyst → implementer → gate → review → triage → QA → commit, and updates `PLAN.md`.

- Task state lives in files, because subagents start with a clean context: `tasks/<task>.md` and `.work/<task>/` — both local and gitignored, like `PLAN.md`.
- Every brief to a subagent has five blocks: **role, input (exact files), prohibitions, output format, size limit.**
- Results are checked, not trusted: a claim that drives a decision is verified against a file, a command or a test.
- **Autonomous mode** (the engineer is away, e.g. the overnight run of `PLAN.md`): the engineer's approval points are taken by the main session within `PLAN.md` decisions, reviewers replace the engineer's code review, and every decision the engineer would have made is recorded in the task's Decisions and in `PLAN.md` → Журнал for the morning review.

## Agents

| Agent | Writes | Does |
|---|---|---|
| `task-analyst` | `tasks/<task>.md` | acceptance criteria and steps — never files or solutions |
| `implementer` | code | one task or step: code + unit tests, triages review findings |
| `code-reviewer` | `.work/` | correctness vs AC, structure, React, a11y, tests |
| `security-reviewer` | `.work/` | HTML sinks, links, storage, personal data exposure |
| `finding-verifier` | `.work/` | skeptic for one critical finding |
| `committer` | git only | stages the exact files and commits to the branch in the brief |
| `qa-planner` | `.work/` | AC → browser checklist and `run.json` |
| `qa-ui-tester` | `.work/` | runs the checklist in the browser (Playwright MCP) |

Every subagent answers with `Status: DONE | PARTIAL | BLOCKED` first.

## Safety net

`.claude/settings.json` applies to every session and subagent: `npx`, `npm exec`, force pushes, amend, rebase and edits of `package-lock.json` are denied. There is no `ask` list (engineer, 2026-12-15): an ask prompt stops an autonomous run until morning, so nothing in settings may wait for the engineer. Installs, recursive deletions, git commands that discard changes, push and `package.json` edits are therefore guarded only by the rules (`.claude/rules/_shared/`): agents never run them; the main session plans them for when the engineer is present. The `allow` list covers the routine commands of the workflow (scripts, git status/diff/add/commit, QA scripts, the local server).

## Module docs

| Module | Doc |
|---|---|
| `src/content/` | `src/content/CLAUDE.md` |
| `src/widgets/game/model/` | `src/widgets/game/model/CLAUDE.md` |
| `src/widgets/hero/` | `src/widgets/hero/CLAUDE.md` |
| `src/widgets/layout/` (the Bulb) | `src/widgets/layout/CLAUDE.md` |
| `src/app/api/contact/` | `src/app/api/contact/CLAUDE.md` |
| `src/lib/audio/` (site sounds: audio context, plant) | `src/lib/audio/CLAUDE.md` |
| `src/lib/audio/purr/` | `src/lib/audio/purr/CLAUDE.md` |
| `src/lib/theme/` | `src/lib/theme/CLAUDE.md` |
| `src/lib/gameWindow/` | `src/lib/gameWindow/CLAUDE.md` |

A task that moves a module moves its `CLAUDE.md` with it; the main session updates this table.
