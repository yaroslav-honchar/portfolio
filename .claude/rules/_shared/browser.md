# Browser — never touch the keychain

A browser started without a mock keychain asks macOS for "Chrome/Chromium Safe Storage" and puts a password prompt on the engineer's screen (engineer, 2026-12-16: not allowed).

- Browser checks go through the QA MCP servers (Playwright MCP for `qa-ui-tester`, Chrome DevTools MCP for phone/DPR runs). Implementers and reviewers do not open browsers: the browser pass belongs to QA.
- Never launch a browser binary yourself (Chrome, Chromium, Chrome for Testing from `~/Library/Caches/ms-playwright`, a CDP script). If a brief explicitly allows a direct launch, it always carries `--use-mock-keychain --password-store=basic --user-data-dir=<session scratchpad dir>`, and you stop the process when done.
- Never use the engineer's own Chrome profile, cookies or saved passwords.
- A keychain prompt shows up anyway → stop browser work, report which process opened it.

## Stopping processes
- Stop only a process you started: by its PID, or with `lsof -ti tcp:<the port you chose> | xargs kill` — and only when that port variable is set.
- Never `pkill`, `killall` or kill by name or pattern (denied in settings). A pattern matches unrelated processes: on 2026-12-16 `pkill -f "cat"` matched `…/Application Support/Dia/…` and closed the engineer's browser and the QA MCP servers. A hung command is ended by its timeout, not by a pattern kill.

## After a QA run
The test browser must be closed: a `qa-ui-tester` calls `browser_close` before it reports. The main session checks with `ps -axo pid,command | grep -E -- '--user-data-dir=[^ ]*(ms-playwright-mcp|chrome-devtools-mcp)'`, and if a browser is still open, closes it with `mcp__playwright__browser_close`. The local SubagentStop hook `.claude/hooks/one-agent.sh` stops a `qa-ui-tester` that leaves it open (its one-agent lock is off since 2026-12-17, engineer).
