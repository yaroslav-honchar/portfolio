---
name: sync-module-docs
description: Create or update the short module-level CLAUDE.md files (purpose, public API, dependencies, invariants — no file inventories) so agents get accurate context for content/ and other deep modules. Use when a module is created, when its purpose, public API or invariants change, or when the engineer says "онови доки модулів".
---

# sync-module-docs

Claude Code loads a directory's `CLAUDE.md` when it works in that directory. These files are the agents' first context for a module — stale docs are worse than none.

## Where a module doc belongs
`content/CLAUDE.md` exists. Add one for each deep module with non-obvious invariants as it appears (the theme module, hero reactions, the game). Never for a folder of unrelated files (`components/` as a whole), test folders or generated code.

## Template (≤ ~40 lines)
```md
# <module>
> ⚠️ Update policy: if you change this module's purpose, public API or invariants, update this file in the same change.

## Purpose        — 1–3 sentences
## Public API     — what other modules may import / call
## Dependencies   — what it depends on; who depends on it
## Invariants & gotchas — rules that fail silently if broken
```

## Steps
1. Read the module's files (not just names) and the relevant `.claude/rules/`.
2. Write only what is true now and not obvious from the code. No file trees or lists of every function; name a file only when an invariant depends on it.
3. Do not restate rules from `.claude/rules/` — link to them.
4. Root `CLAUDE.md` → "Module docs" table: the main session adds the row; a subagent reports the row instead.
5. Report which docs were created / changed and what changed in each.

## Done when
Every item under Public API exists right now (check with Grep). Planned items are omitted, not described.
