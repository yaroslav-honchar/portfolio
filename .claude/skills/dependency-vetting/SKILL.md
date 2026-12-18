---
name: dependency-vetting
description: Prepare a vetting card for a proposed npm package so the engineer can decide whether to install it — need, alternatives, version age, license, install scripts, size, what ships to the browser; npm audit after install. Use whenever a task needs a new dependency or a subagent returns BLOCKED with "Needed: dependency". The engineer installs; agents never do.
allowed-tools: Read, Grep, Glob, Bash, WebFetch
---

# dependency-vetting

Only the engineer installs packages. This skill prepares the data for that decision — it never installs anything.

## Steps
1. **Need.** What problem, which AC. Can the platform (Canvas, Web Audio, `node:test`), an existing dependency or ~30 lines of our code solve it? If yes, recommend that instead.
2. **Candidate(s).** At most 2–3 alternatives.
3. **Registry facts** (read-only, no install):
   ```bash
   npm view <pkg>@<version> version license repository.url dist.unpackedSize scripts dependencies --json
   npm view <pkg> time --json        # release date of each version: read time["<version>"]
   ```
   - Version age: the release date of that exact version. Younger than 14 days → pick the newest version that is older.
   - `scripts.preinstall/install/postinstall` present → call it out.
   - Direct dependencies; unpacked size; for a client package — what the bundle gets (named exports, tree-shaking).
4. **Health.** Repository activity, maintainers, weekly downloads (`https://api.npmjs.org/downloads/point/last-week/<pkg>`).
5. If the task depends on specific exports (icons, functions), check they exist in that exact version (`npm pack <pkg>@<version>` into the session scratchpad and grep, then delete the tarball).

## Card (show to the engineer)
```
Package: <name>@<version>  (dependency | devDependency)
Why: <problem + AC>          Alternatives considered: <…>
Version age: <days>          License: <…>
Install scripts: <none | list>
Direct deps: <n>             Unpacked size: <…> · Ships to the browser: <…>
Maintainers / activity / downloads: <…>
Recommendation: install | install <older version> | do not install — <reason>
Command for the engineer: npm install --save-exact <name>@<version>
```

## After the engineer installs it
Run `npm audit`. Any advisory for the new package or its dependencies → show IDs and severity to the engineer with options (another version, another package, accept). Do not fix it yourself.
