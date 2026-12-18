# Dependencies — only the engineer installs packages

- Agents never run `npm install <pkg>`, `npm uninstall`, `npm update`, `npx`, `npm exec`, `yarn`, `pnpm`, `bun`. `.claude/settings.json` denies `npx` / `npm exec`; the install commands are not blocked by settings, so this rule is the guard.
- The only install an agent may run: `npm ci` (restores `node_modules` from the lockfile).
- Checks run through the `package.json` scripts (`npm run typecheck`, `npm run lint`, `npm test` …).
- Never edit `package-lock.json` or the dependency sections of `package.json` (`dependencies`, `devDependencies`, `overrides`, `engines`). Adding a script to `package.json` is allowed in an implementer's task when the brief says so (plan it for when the engineer is present).

## Need a package?
1. Check whether the platform (Canvas, Web Audio, `node:test`), an existing dependency or a few lines of code solve it.
2. Subagent: return `Status: BLOCKED` with `Needed: dependency <name>` and why.
3. Main session: run the `dependency-vetting` skill, show the card to the engineer, and let the engineer install it. After the install, run `npm audit` and report any advisory.

## Versions
A new dependency is pinned to an exact version (`--save-exact`), at least 14 days old: a fresh release is the usual window of a compromised publish. Existing `^` ranges stay until the engineer decides otherwise.
