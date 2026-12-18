---
paths:
  - "src/**"
  - "tests/**"
---

# Structure — where code lives

Engineer, 2026-12-17 (`PLAN.md` → 16). FSD-inspired layers with deviations for a small project: no `features` / `entities` (their role is `components`), and the shared layer is split into `ui`, `lib`, `hooks`, `utils`, `config`, `contracts`, `content`.

## Layers (`src/`)

| Layer | Holds | Never holds |
|---|---|---|
| `app/` | Next routing: `layout.tsx`, `page.tsx` (composition of widgets), `globals.css`; `api/<name>/` server modules (`web/api.md`) | section markup, client logic |
| `widgets/` | big page blocks: `layout` (Header, Footer, Layout, providers), `hero`, `experience`, `projects`, `skills`, `education`, `contact`, `game`, `notFound` (the 404 page) | code another widget imports |
| `components/` | compositions used by two or more widgets: CaseDialog, PixelText, SoundCredits, Section, SoundSwitch | widget-specific code |
| `ui/` | primitives with no domain knowledge: Button, IconButton, Input, Textarea, Dialog, Icon | domain words, data from `content` |
| `lib/` | modules several slices share: `storage`, sound, `theme`, `audio`, `pixel`, `gameWindow` (shared state of two widgets). A wrapper over the platform or a library must make its callers simpler | React components except providers |
| `hooks/` | hooks used by several slices: `useReducedMotion`, `useIsHydrated` | hooks of one component or one widget |
| `utils/` | pure helper functions with no state: `contrast`, `focusWrap` | state, browser access |
| `config/` | site constants: `pageMeta.ts` (metadata), `site.ts` (site URL from the build-time env `SITE_DOMAIN`: bare domain; required on a Vercel production build), `sections.ts`, `personJsonLd.ts` (JSON-LD Person from content) | runtime logic (reading build-time env is allowed) |
| `contracts/` | what client and server share: the zod schema; constants in their own file, so reading a limit never pulls zod into the first load | anything one side uses alone |
| `content/` | CV facts and queries — `src/content/CLAUDE.md` | React, presentation |

**Import direction:** `app → widgets → components → ui → (lib, hooks, utils, config, content, contracts)`. A layer never imports a layer to its left. A widget never imports another widget. Nothing outside `app/api/` imports it. From outside a folder, import only its public entry: the `index.ts` of a widget, a `components/` or `ui/` folder, `content/` and a `lib/` folder (`lib/pixel/desk` and `lib/pixel/share` are entries too); a single-file `lib/` module and each file in `hooks/`, `utils/`, `config/` and `contracts/` is its own entry. Inside a folder, relative imports are free. The shared level (`lib` … `contracts`) imports itself through these entries. The same rules hold for tests beside the code and for `tests/build/` (which, like `app`, may import any layer). Checked by ESLint's `import/no-restricted-paths` (registered by `eslint-config-next`) on resolved paths, `@/` and relative alike — `eslint.config.mjs`.

## A widget
Every widget has the same shape (engineer, 2026-12-17):
```
widgets/<name>/
├── index.ts     the only entry
├── ui/          components only; always there, even for one file
├── hooks/       one hook per file: useActiveSection.ts
├── model/       logic and state without React
├── utils/       helper functions with no state of their own: isPlainClick.ts, capturePointer.ts
└── constants/   tables and values with more than one user or too long for the component: themeBulb.ts
```
- `ui/` is always there; another folder appears with its first file. Nothing lies loose in the root but `index.ts` and a `CLAUDE.md`, and no component gets a folder of its own.
- A folder that grew hard to scan is divided by concern, not by component: the game's `model/field/` and `model/window/`.
- `components/CaseDialog` has the same shape. Smaller `components/` and every `ui/` primitive stay flat folders with an `index.ts`.

## Files
- **`index.ts` only at a module's entry:** a widget, a `components/` or `ui/` folder, a `lib/` folder. Inside a module import the file itself.
- **One exported component per `.tsx`**, one hook per file.
- **Keep it where it is used:** a constant, type or small helper with one user lives in that user's file. A file of its own is for a second user, its own tests, or a size that hides the code around it.

## File names
- Components: PascalCase, matching the export (`Header.tsx`). A class file is named after the class (`BulbMotion.ts`).
- Other files: camelCase, named after what they hold (`useActiveSection.ts`, `isPlainClick.ts`, `buttonClass.ts`), never after a component with a role suffix (`Header.utils.ts`, `Header.hooks.ts`).
- Server modules keep role suffixes (`contact.controller.ts`, `web/api.md`), and so do the shared contracts (`contact.schema.ts`).

## Rules
- Logic that tests need lives in a widget's `model/` or `utils/`, or in `lib/` — pure functions first. Components stay thin; never test through rendering.
- A concern with its own state and rules gets one module that owns it; callers do not know its storage keys, timers or event names (`codebase-design` vocabulary).
- New folders only when the first file needs them.
- Still unsure where something belongs → escalate.
