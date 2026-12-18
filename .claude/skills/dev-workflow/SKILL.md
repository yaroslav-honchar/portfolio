---
name: dev-workflow
description: Entry point for any code task in the portfolio — a PLAN.md stage or an engineer's request. Validate it, classify Lite or Full, then orchestrate analyst → implementer → gate → review → triage → QA → commit, and keep PLAN.md current. Use whenever code in app/, components/, content/, lib/ or tests/ must change. Not for questions about the code, harness edits under .claude/, or docs-only changes.
---

# dev-workflow — orchestration

The main session runs this skill. It orchestrates and never writes code. Every subagent gets a 5-block brief (role · input files · prohibitions · output format · size limit) and starts with a clean context, so all state lives in files: the task file `tasks/<task>.md` and working material in `.work/<task>/` (both local and gitignored, like `PLAN.md`).

## Autonomous mode
When the engineer is away (the overnight run of `PLAN.md`), every "engineer decides / approves" point below is taken by the main session under `.claude/rules/_shared/escalation.md` → autonomous mode:
- AC, steps and commit messages are approved by the main session against `PLAN.md` decisions;
- the reviewers' pass replaces the engineer's code review; `invalid` / `needs-decision` triage items are decided by the main session when reversible, otherwise deferred;
- every such decision goes to the task's Decisions and `PLAN.md` → Журнал with `(рішення оркестратора — перевірити)`;
- nothing that needs the engineer (installs, `package.json` edits, destructive commands) is planned — such a stage is marked ⛔ and the run moves on.

## Cost rules
- **Briefs name AC IDs and files**, not "read everything"; reports ≤ 30 lines unless the brief says otherwise.
- **One implementer brief per task** when it is small (≤ ~3 steps); otherwise one brief per step.
- **Model by work:** markup / CSS / copy → `implementer` with `model: sonnet`; a module with state and rules (theme, hero reactions, game core), anything touching content facts → `model: opus`.
- **Risk-based review:** `code-reviewer` always; `security-reviewer` only when the diff touches `dangerouslySetInnerHTML`, links, `localStorage`, metadata, a new dependency or profile data; `finding-verifier` only for `critical` findings.
- **Triage of a small review** (≤ ~8 findings, no critical) is done by the main session from the reports, not by a separate agent.
- **Gate once per step**, recorded by the main session; implementers also run it themselves.
- **QA once per task** with a compact checklist; a retest covers only the changed AC (`qa-run` §7). Its size follows the task type (below).
- **One builder at a time:** agents that run `npm run build` share `.next/` — run them one after another, never in parallel.
- **One agent at a time** (engineer: the laptop overheats): tasks and steps run one after another on the branch the plan names; no parallel implementers, no worktrees.

## Task types
Intake writes `Type:` in the task file; it decides the AC, the tests and the QA. The gate and `code-reviewer` (simplicity included) run for every type.

| Type | AC | Tests | QA |
|---|---|---|---|
| `Refactor` | ≤ ~10; "behaviour is the same" is one AC | existing ones stay green | by risk (below) |
| `Logic` | every new rule, edge cases included | new or changed for each rule | scenarios from the AC when a visitor can see the change |
| `UI` | what is seen and what can be done | none for markup | full checklist: 390 and 1350px, both themes, keyboard, reduced motion |
| `Bugfix` | the wrong and the right behaviour | logic: first a test that fails because of the bug, then the fix | the broken scenario and its neighbours |

- **Never mix a refactor with a behaviour change:** two tasks, two commits, the refactor first. Otherwise the comparison with `main` proves nothing.
- **`UI` needs the look approved:** before any code, show the engineer a mock-up or a description and record the answer in Decisions; after QA, show before / after screenshots, and commit only once they agree. Autonomous: a look `PLAN.md` already settles goes on, marked for review; any other waits for the engineer (⛔).

## Refactor tasks
- **Short AC:** at most ~10. Unchanged behaviour is one AC, proven by the tests and the before/after comparison — do not list every existing behaviour again. The rest say what is gone or simpler.
- **Before the first step** the main session records the measure the task should move (files, lines, first-load JS) and puts before → after in Result. A refactor that adds lines or files explains why.
- **Tests:** a test of behaviour stays and stays green; a test that only checked a removed seam goes with it and is listed in Result.
- **QA:** moves and renames → gate and a smoke check. CSS, the game or the theme → a comparison with a build of `main`, at 390, 800 and 1350px, both themes.

## 0. Intake
1. Take the next free number and create `tasks/<task>.md` (`<task>` = `NN-short-slug`, e.g. `02-achievements-education`) in the format of `tasks/README.md`: Goal, Why, Scope / Out of scope; copy the relevant `PLAN.md` decisions into Decisions (with a pointer to the plan section).
2. Validate: is the goal clear, consistent with `PLAN.md`, `GLOSSARY.md` and earlier decisions, feasible without new dependencies? A gap → escalate (engineer present: ask; autonomous: decide or defer).
3. Write `Type:` (Task types). Classify and write `Flow:`:

| Signal | Lite | Full |
|---|---|---|
| Size | ≤ ~5 files, one step | several steps |
| New module or seam | no | yes |
| New dependency | no | yes (must already be installed) |
| Content facts change | no | yes |
| Requirements | AC obvious | need clarification |

Any Full signal → Full.

## Full flow
1. **AC** — brief `task-analyst` → it fills Acceptance criteria and Steps in `tasks/<task>.md`.
2. **Validate AC** against the goal and `PLAN.md`: contradictions, gaps, gold-plating → fix with the analyst or escalate. Dependencies the task needs must already be in `package.json`; missing → `dependency-vetting`, then the engineer installs (autonomous: stage ⛔).
3. **Step N — implement**: brief `implementer` with one step (its AC IDs, the files to read, the `PLAN.md` section, prohibitions). Check the report against the files before trusting it.
4. **Gate** (deterministic): run each check separately — `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:build` — never one combined command. Record command, exit code and failing lines in `.work/<task>/step-<N>/gate.md` (Lite: `.work/<task>/gate.md`). Check the build output: `/` is still `○ (Static)`. Any red → back to the implementer; never review a red step. Never report a check that was not run.
5. **Review** — reports into `.work/<task>/review/step-<N>/`: `code-reviewer`; + `security-reviewer` by the risk rule; + `finding-verifier`, one spawn per `critical` finding.
6. **Triage** — the implementer triages every finding with `review-triage` (or the main session for a small review). `valid` → fixed, gate again. `invalid` / `needs-decision` → the engineer (autonomous: decide if reversible, record; otherwise defer). After a fix round with `high` or `critical` fixes, one more `code-reviewer` pass on the fix diff; never more than two review rounds per step.
7. Next step → 3.
8. **Final review** of the whole task diff when it had more than one step → `.work/<task>/review/final/` → same triage.
9. **QA** — `qa-run` when anything visible changed. A `NO-GO` → fixes through the implementer → retest. `NOT-VERIFIED`, by reason (autonomous mode; engineer present → ask):
   - only `MANUAL` steps → list them for the engineer in the journal; commit;
   - a `BLOCKED` step from the environment (server, MCP) → fix the environment, respawn with `mode: resume`; still blocked → ⛔;
   - an AC with no passing step, or a step the product makes `BLOCKED` → treat as `NO-GO`;
   - `checklist-suspect` → the main session compares the step with the AC text: the checklist is wrong → fix the step and rerun it; the checklist is right → `NO-GO`. Record the call in the journal.
10. **Commit** — draft the message (`git.md`, with the trailer), save it to `.work/<task>/commit-msg.txt`, brief `committer` with the exact file list (code, tests, module docs, `GLOSSARY.md` if changed; never `tasks/`, `PLAN.md`, `IDEA.md`).
11. **Close** — fill Result in `tasks/<task>.md` (delivered AC, gate, QA verdict, known limitations) and rename it to `NN-short-slug.done.md`; set the stage to ✅ in `PLAN.md` and add a journal entry (below). These are local notes: after the commit, write its hash into Result and the journal entry.

## Lite flow
Intake → `task-analyst` (short AC, no steps) or AC written by the main session for an obvious change → `implementer` → gate → `code-reviewer` (+ `security-reviewer` by the risk rule) → triage → `qa-run` if visible → commit → close.

## Journal entry (`PLAN.md` → Журнал, Ukrainian, newest last, ≤ 8 lines)
```
### <YYYY-MM-DD> — етап <N> <title> (`tasks/<task>.done.md`)
- **Зроблено:** <one line>
- **Перевірки:** gate ✓ · review <n> знахідок (<n> виправлено) · QA <verdict>
- **Рішення оркестратора — перевірити:** <one line each, or skip>
- **Помилки агентів:** <what a reviewer, test or QA caught that the implementer got wrong; skip if nothing notable>
- **Для інженера:** <manual QA steps, deferred questions; skip if none>
```
Facts only, from the gate, review, triage and QA files — never from memory.

## Stop conditions (any step)
A subagent returns `BLOCKED` → relay to the engineer with options (autonomous: decide if reversible, otherwise ⛔ and move on); do not redo its work yourself. A claim that drives a decision → verify it (file, command, test) first. A reviewer proposes extra complexity for an unlikely case → explain the failure, its probability and its cost to the engineer first (autonomous: defer to `PLAN.md` → Відкладено).
