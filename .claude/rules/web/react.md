---
paths:
  - "src/**/*.tsx"
  - "src/**/hooks/**"
---

# React and Next.js

## Server vs client components
- Default to Server Components. `'use client'` goes on the smallest component that needs state, effects, handlers or browser APIs.
- `/` stays statically prerendered (`○ (Static)` in the build output): no request-time APIs (`cookies()`, `headers()`, uncached fetches) on the page.
- Code that touches `window`, `document`, storage or `matchMedia` runs in effects, handlers or store snapshots — never at import time or during render.

## Component shape (engineer, 2026-12-16)
- `export const Header = ({ title }: HeaderProps) => { … }` — a `const` arrow function; props destructured in the signature.
- Props: `type HeaderProps = { … }` above the component; never `interface`, never inline object types in the signature.
- `ReactNode` and other React types: `import type { ReactNode } from 'react'`.
- One exported component per file; a helper component is a sibling file (`structure.md`).
- **Blocks in a body, one blank line between them, in this order:** 1) data (context, stores, queries) · 2) local state, refs, ids · 3) derived values · 4) handlers, each its own block · 5) `return` with JSX (no blank lines inside JSX). Hooks follow the same order. The order changes only when a value depends on a later block; never move a hook below an early return.

## React Compiler lint (`react-hooks/*` is part of the gate)
- Never read or write `ref.current` during render.
- Never mutate state, props or values from hooks. Per-frame mutable state (canvas scenes, the game) lives in class instances held by a ref and read inside callbacks — React does not see changes inside an instance.
- A value that changes rendering is state; a value only read by callbacks is a ref.

## Effects
- `useEffect` only to sync with an external system (canvas, observers, listeners, timers, `<dialog>`, audio). Not for derived values, not for reacting to user events.
- Every effect with a subscription, listener, timer or animation frame returns a cleanup.

## State and context
- Keep state as low as possible. A context carries one concern and exists only for state that belongs to a subtree; page-wide single values are module stores (`code-style.md`). The theme comes from `@/lib/theme`, never from `next-themes` directly.
- Lists use stable keys from data, never array indexes.
- `useMemo` / `useCallback` only where they prevent a real re-render chain or stabilise an effect dependency (the React Compiler memoises the rest).
- Heavy client-only code not needed on first paint (the game, form validation) is loaded with a dynamic `import()` when it is needed.
- Pass a client component only the fields it renders, not the whole record.
- A component with many effects is split into hooks, one concern each.
- Performance patterns: the `vercel-react-best-practices` skill. It advises; these rules win, and a change made for speed needs a measured gain.
