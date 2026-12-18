#!/bin/zsh
# PreToolUse (Agent|SendMessage) and SubagentStop: allow only one subagent at a time (engineer, 2026-12-16:
# parallel agents overheated the laptop) and no new agent while a test browser from the QA MCP is still open.
LOCK="${TMPDIR:-/tmp}/claude-portfolio-agent.lock"
MAX_AGE=10800   # a lock older than 3 h is stale (a lost SubagentStop)
input=$(cat)
event=$(print -r -- "$input" | jq -r '.hook_event_name // empty')
browser_open() { ps -axo command | grep -E -- '--user-data-dir=[^ ]*(ms-playwright-mcp|chrome-devtools-mcp)' | grep -v grep >/dev/null; }
deny() { jq -n --arg r "$1" '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:$r}}'; exit 0; }

if [[ $event == SubagentStop ]]; then
  if [[ $(print -r -- "$input" | jq -r '.agent_type // empty') == qa-ui-tester* ]] \
     && [[ $(print -r -- "$input" | jq -r '.stop_hook_active // false') != true ]] && browser_open; then
    jq -n '{decision:"block",reason:"The test browser is still open. Call mcp__playwright__browser_close (and close any extra tabs first), then stop."}'
    exit 0
  fi
  rm -f "$LOCK"
  exit 0
fi

# PreToolUse: calls made inside a subagent (it reports to main) are never blocked.
[[ -n $(print -r -- "$input" | jq -r '.agent_id // empty') ]] && exit 0
tool=$(print -r -- "$input" | jq -r '.tool_name')
if [[ $tool == SendMessage ]]; then
  to=$(print -r -- "$input" | jq -r '.tool_input.to // empty')
  [[ $to == main ]] && exit 0
fi
if [[ -f $LOCK ]]; then
  age=$(( $(date +%s) - $(stat -f %m "$LOCK") ))
  (( age < MAX_AGE )) && deny "Another subagent is still running (since $(stat -f %Sm "$LOCK"): $(head -c 200 "$LOCK")). Only one agent at a time: wait for its notification."
fi
browser_open && deny "A test browser from the QA MCP is still open. Close it (mcp__playwright__browser_close) before starting another agent."
desc=$(print -r -- "$input" | jq -r '.tool_input.description // .tool_input.summary // .tool_input.to // "agent"')
print -r -- "$tool: $desc" > "$LOCK"
exit 0
