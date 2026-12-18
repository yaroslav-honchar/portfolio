---
name: review-triage
description: How an implementer (or the main session, for a small review) triages code-review and security-review findings on a change before fixing anything — classify each as valid, invalid or needs-decision with evidence, fix only valid ones, and hand the rest up. Use whenever a brief contains review findings.
---

# review-triage

Reviewers make mistakes, and so do you: if you wrote the code under review, you are biased toward rejecting findings. Evidence decides, not preference.

Classify **all** findings first, then fix the valid ones — an early fix can change what later findings refer to.

## For each finding
1. If `verify-<id>.md` exists in the same folder, read it first. CONFIRMED → valid unless you have new evidence. REJECTED → you may mark it invalid, citing the verifier. You disagree with the verifier → needs-decision.
2. Read the cited code and its surroundings; reproduce the claim if cheap (a test, `npm run typecheck`, a grep, the built HTML).
3. Classify:
   - **valid** — the problem is real.
   - **invalid** — evidence shows it is not a problem (a guard upstream, a type, an AC or recorded decision that makes it intended). Cite `path:line` or the command output.
   - **needs-decision** — real trade-off or ambiguity (behaviour the AC does not define, a product or design choice, a costly fix). Do not decide yourself.
4. Never mark a finding invalid because fixing it is inconvenient.

## Write `.work/<task>/review/<scope>/triage.md`
`<scope>` is `step-<N>` or `final` — the same folder as the review reports.

```
| ID | Source | Severity | Verdict | Evidence / reason (one line) | Action |
|----|--------|----------|---------|------------------------------|--------|
| F1 | code | high | valid | listener not removed on unmount (desk.tsx:142) | fixed |
| F2 | security | medium | invalid | string is a static constant (lib/icon-sprite.ts:3) | — |
| F3 | code | medium | needs-decision | AC silent on what the stack shows on first visit | ask |
```

## Then
- Once every finding is classified, fix all `valid` findings and re-run the gate.
- In your report, list `invalid` and `needs-decision` findings separately — each as: the finding in one line + your reason in one line. The main session decides or shows them to the engineer; the engineer's word is final.
- No automatic re-review: the main session decides whether another review round runs.
