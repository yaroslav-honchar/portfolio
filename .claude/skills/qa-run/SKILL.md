---
name: qa-run
description: Run browser QA for a portfolio task after its review — start the production build, build the checklist from the AC, execute it with qa-ui-tester, compute the verdict by script and report. Use at the QA step of dev-workflow and for retests after fixes.
---

# qa-run

The main session runs this skill and spawns the QA agents. QA agents never fix anything; fixes go through the implementer.

## 1. Preconditions
- A green gate for the current working tree (the build in `.next/` is the one being tested).
- Start the production server on a free port and remember its pid:
  ```bash
  PORT=$(node -e "const s=require('net').createServer().listen(0,()=>{console.log(s.address().port);s.close()})")
  npm run start -- -p $PORT   # run_in_background
  ```
  Then `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$PORT/` must return 200. A port answering before your start means a stale server — stop only one you started, otherwise pick another port.
- Run folder: `.work/<task>/qa/run-<n>/` (next free `n`).

## 2. Checklist
Spawn `qa-planner` with `tasks/<task>.md`, the diff scope and the run folder. `BLOCKED` (AC missing or untestable) → fix the AC (escalation); never let QA invent scenarios.
Before execution, check the checklist against its coverage table: invented expectations, expectations stricter than the AC, `covers` breadth, gate / review AC marked as such.

## 3. Execute
Spawn `qa-ui-tester` with the run folder, the URL and `mode: fresh`. It writes only `results-ui.json`; merge it:
```bash
node .claude/skills/qa-run/scripts/merge.mjs .work/<task>/qa/run-<n>/
```
`merge.mjs` refusing a results file (unknown, foreign or duplicated step id) means those results do not count: respawn with the reason; never compute the verdict on an unmerged `run.json`. After the merge, sample at least 25% of `PASS` steps against their screenshots. A `BLOCKED` first step (app down, MCP missing) → fix the environment, respawn with `mode: resume`.

## 4. Verdict — by script, not by judgement
```bash
node .claude/skills/qa-run/scripts/verdict.mjs .work/<task>/qa/run-<n>/run.json
```
- `NO-GO` — a step covering an AC failed and reproduced, or an `S1` finding exists.
- `NOT-VERIFIED` — some AC has no passing step, or a covering step is `BLOCKED` / `NOT-RUN` / `MANUAL`.
- `GO` — otherwise.
Criteria with `"proof": "gate"` are checked against the gate output, `"proof": "review"` against the code-review report — by the main session, before reporting. Do not soften or override the verdict.

## 5. Clean up and report
Stop the server you started: `lsof -ti tcp:$PORT | xargs kill` (`npm run start` leaves a `next-server` child that a plain `kill <pid>` misses), then confirm with `lsof -ti tcp:$PORT` that the port is free and with `ps` that no `next-server` of yours remains. Screenshots stay in the run folder (gitignored).
Report: verdict · per AC: covering steps and result · each FAIL: step, expected vs actual, evidence path, reproduced or flaky · findings outside the checklist by severity · `manual` steps for the engineer · what was not tested and why.

## 6. Retest after fixes
New run folder, new build. Re-run only the steps covering the AC the fix touched, plus a smoke set: one step of each AC in the task (its `happy` step, or its first step when it has none). Same verdict script.

## run.json format
```json
{
  "slug": "02-achievements-education",
  "runners": ["ui"],
  "criteria": [{ "id": "AC-01", "text": "…" }, { "id": "AC-07", "text": "…", "proof": "gate" }],
  "steps": [{
    "id": "S1", "runner": "ui", "category": "happy", "covers": ["AC-01"],
    "status": "NOT-RUN | PASS | FAIL | BLOCKED | MANUAL", "reproduced": false, "checklist-suspect": false,
    "evidence": ["shots/S1.png"], "notes": ""
  }],
  "findings": [{ "id": "Q1", "severity": "S1 | S2 | S3 | S4", "step": "S3", "summary": "…" }]
}
```
