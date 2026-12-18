---
paths:
  - "src/**/*.test.ts"
  - "src/**/model/**"
  - "src/**/utils/**"
  - "src/lib/**"
  - "src/app/api/**"
  - "src/contracts/**"
  - "src/content/**"
  - "tests/**"
---

# Tests

Engineer, 2026-12-16: tests exist for logic we compute, not for the sake of a test.

- **Runner: Vitest** (`npm test`). A test sits next to the code it tests: `signQueue.ts` → `signQueue.test.ts`.
- **Test:** computed logic and state machines — the sign queue, the purr session (timing, fades), the bulb swing, the game engine (flight, collisions, loop, progress), stored values (parse, fallback), the contact controller (statuses, honeypot, validation), contract schemas, `content` queries (integrity of facts), token contrast.
- **Do not test:** components and markup, simple hooks (`useReducedMotion`, `useIsHydrated`), constants, pixel-art tables and icons, metadata, static strings, small helpers whose code is its own proof. A hook or component gets a test only when it holds complex logic — and then the logic usually belongs in `model/`.
- Test through the module's interface (what callers use). The platform is replaced with Vitest (`vi.useFakeTimers`, `vi.stubGlobal` for storage, `matchMedia`, `requestAnimationFrame`, `history`); a fake is passed in only where the code takes that dependency anyway (the contact controller's mailer). No module mocking, with one exception: a library that would reach the network (`vi.mock('nodemailer')`).
- A test is deterministic: pure rules take a seed or `dt` as a parameter, the rest runs on fake timers.
- Test names state behaviour: `it('releases a note after the last Z when the cat starts purring')`.
- `tests/build/*.test.ts` (`npm run test:build`, after `npm run build`) read the prerendered page and check it as shipped: `/` static, ids, anchors, links, assets, no personal data beyond `profile`.
- Browser behaviour (dialogs, canvas, keyboard, theme, layout) is proven by `qa-run`, not by unit tests.
- The implementer writes or moves tests as part of the task; a test removed as low-value is listed in the task's Result with the reason.
