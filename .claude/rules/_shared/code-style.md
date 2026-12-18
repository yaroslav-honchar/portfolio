---
paths:
  - "src/**"
  - "tests/**"
---

# Code style (TypeScript)

Engineer, 2026-12-17 (stage 16: simpler code). Code written under the earlier rules changes when its stage-16 task reaches it, not in passing.

## Shape
- **Arrow functions:** components, hooks and helpers are `const` arrow functions — `export const Header = () => { … }`, `export const useViewport = () => …`. A `function` declaration only with an explicit reason written next to it (a generator, a recursive helper that needs hoisting, a Next convention that requires it). Classes stay classes; their methods are ordinary methods, or arrow properties when they are passed as callbacks (`post = async (request: Request) => …`).
- **Types:** `type`, never `interface` — except an interface with at least two real implementations (a test fake does not count). Never `any`. Rely on inference; explicit types on exports and where inference is unclear. Domain types come from `@/content`, contract types from `z.infer` of the schema in `src/contracts/`, never re-declared.
- **React types are imported by name:** `import type { ReactNode } from 'react'` — never `React.ReactNode`.
- **Library imports by name only:** `import { object, string } from 'zod/mini'`. Never a default import of a library that offers named exports, never `import * as`. No renamed imports.
- **Functions:** the main function is the success path; details go into helpers below it. Extract a helper only when it is reused or names a real concept. Inline a value used once.
- **Control flow:** `const` by default; early return or a ternary instead of `else` and reassignment. `map` / `filter` / `flatMap` for transformations; `for…of` for sequential `await` or an early exit.
- **Blocks:** a function body is split into blocks by one blank line — data, state/refs, derived values, each handler, return (`web/react.md`). Steps inside a handler are separated the same way.

## Functions first, few seams
- **Default: functions and hooks.** A **class** only for state with many transitions that outlives a render: the game, the desk scene, flights, the purr session, the sign queue, the contact controller and mailer.
- **Pass in only what varies at run time** (the canvas, a callback, the mail server). Code calls `requestAnimationFrame`, timers, `performance.now()`, `history`, `matchMedia` and storage directly; tests replace them with Vitest (`vi.useFakeTimers`, `vi.stubGlobal`).
- **No seam for a test alone:** no adapter type, factory, container or interface whose only other implementation is a fake.
- **No pass-through:** a class, hook or file that only forwards calls is merged into its caller or its target.
- **Something that exists once per page** (a setting, an event list) is a module with functions, read in React through `useSyncExternalStore` — no context or provider. It reads browser state on first client use, never at import time, and the server never writes it.

## Validation and errors
- **Validate unknown input once, at the edge that receives it** (request body, storage value, URL hash, pointer and keyboard events) — with the zod schema when one exists. Pass typed values inward; do not re-check what a type guarantees.
- **Errors:** catch only where you handle the error (a fallback for clipboard or storage, mapping to an HTTP status). No empty `catch {}`.

## Names and files
- Names say what a thing is or does (`findCase`, `formatPeriod`), no abbreviations; booleans read as questions (`isDark`, `hasCase`). Use the `GLOSSARY.md` word for a domain thing.
- **Entity first** in exported constants, schemas and types: `CONTACT_MESSAGE_MAX_LENGTH`, `contactRequestSchema`, `ContactRequest`.
- **No library names in our names:** `MailerService`, not `NodemailerService`; the library is reached only through our wrapper.
- **No duplicated literals or lists:** a value used in two places (storage key, section id) is one named constant in the module that owns it; a list of fields is derived from the schema.
- **Comments:** only for constraints the code cannot show (a browser quirk, an order that matters, a `!`). No file header that retells the architecture, no JSDoc that repeats the name, no task or stage numbers. No commented-out code; remove code your change made unused.
- **Shared only when shared:** code moves to a shared layer only when at least two consumers use it now.
- **Size:** a file holds one concept; split it when it does two unrelated jobs, not by line count.

## Enforced by ESLint
`func-style`, `react/function-component-definition`, `@typescript-eslint/consistent-type-definitions`, `@typescript-eslint/consistent-type-imports`, `import/no-restricted-paths` (layers, widget to widget, `app/api/`, public entries; the plugin ships with `eslint-config-next`), `no-restricted-syntax` (`import * as`, default imports of libraries), `@stylistic/padding-line-between-statements`, `@stylistic/quotes` (single), `@stylistic/semi` (never; `npm run lint -- --fix` repairs both, no Prettier — engineer, 2026-12-17), `perfectionist` import order. A rule the linter cannot check is still a rule.
