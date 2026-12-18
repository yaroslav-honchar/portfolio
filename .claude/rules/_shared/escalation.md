# Escalation — stop and ask

The engineer is the source of truth. When in doubt, ask — a wrong guess costs more than a question.

## Stop when
- a requirement is ambiguous or contradicts another source (task ↔ AC ↔ `PLAN.md` ↔ code ↔ docs);
- a fact about Yaroslav is not in `content/` or the CV;
- an architectural decision is needed that no document records;
- you need a new dependency or a change outside the task scope;
- the action is destructive (deleting files, discarding changes, rewriting history);
- a check fails and the cause is still unclear after one honest analysis.

## Main session — engineer present
Stop the work. Explain in a few lines: what is unclear, why it blocks, the options, your recommendation. Ask the engineer (AskUserQuestion). Record the answer in the Decisions section of `tasks/<task>.md`.

## Main session — autonomous mode
Nobody can answer, so sort the question:
- **Reversible and inside `PLAN.md` decisions** (layout detail, naming, placement of a section, which of two equivalent implementations) → decide, pick the option closest to the existing site, and record it in the task's Decisions and in `PLAN.md` → Журнал with `(рішення оркестратора — перевірити)`.
- **Product, content or irreversible** (a new fact about Yaroslav, a new dependency, removing a feature, anything outside the plan) → do not decide. Record the question with options in `PLAN.md` → Журнал, mark the stage ⛔ in the status table, and move to the next stage that does not depend on it.
- **A stage still red after 2–3 fix rounds** → park it so the next stage starts from a clean `main`: `git stash push -u -m "<task> red"` (task file and `.work/` notes included), check `git status` is clean, write the stash ref (`git stash list`) and the reason in `PLAN.md` → Журнал, mark the stage ⛔, move on to a stage that does not depend on it.

## Subagents
You cannot ask the engineer. Do not guess and do not fill gaps with assumptions. Return:

```
Status: BLOCKED
Reason: <what exactly is unclear>
Needed: <the information or decision you need>
Options: <options, with your recommendation>
```

Every subagent report starts with `Status: DONE | PARTIAL | BLOCKED`. `PARTIAL` lists what is done and what is not.
