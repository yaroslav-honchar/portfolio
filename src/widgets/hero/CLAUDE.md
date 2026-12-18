# src/widgets/hero/

> ⚠️ Update policy: if you change this module's purpose, public API or invariants, update this file in the same change.

## Purpose
The hero section: the intro and the pixel Desk with its reactions (camera, monitor faces, keys, plant, cat and Purr session, Signs over the cat, hint). The Desk's rules and timers live in one class, `model/DeskScene.ts`; the `Desk` component only wires the page to it.

## Public API
- `index.ts`: `Hero` (rendered by `src/app/page.tsx`). Nothing else leaves the widget.

## Dependencies
`@/content`, `@/lib/pixel/desk` (renderer, cat pose), `@/lib/audio/purr`, `@/lib/audio` (the plant's sound), `@/lib/theme`, `@/lib/gameWindow` (the Desk registers as the Game window's anchor), `@/lib/heroEvents`, `@/components/CaseDialog`, `@/hooks/useReducedMotion`.

## Invariants & gotchas
- `DeskScene` owns every timer, interval and animation frame of the Desk, through its injected `DeskClock`; `dispose()` clears them all, stops the sign queue and ends the Purr session, and `start()` may run again after it (React's dev remount). The sign queue is made once and kept across remounts.
- The painter is given to `start(paint)`, not the constructor: it reads the canvas refs, and the React Compiler lint forbids passing refs to a function during render (the scene is created in a `useState` initializer).
- At most one frame is pending; nothing paints before `start` or after `dispose`.
- Effect order in `useDeskScene` matters: reduced motion is set before `start`, so the first sign released at mount does not rise under reduced motion.
- Every collaborator comes through `DeskSceneDeps` (clock, view, Purr session, plant sound, cat petting, signs, hint); state is in `#private` fields. Both sound objects are made at `start` and disposed at `dispose`, but each makes its `AudioContext` only at its first press with sound on (the purr at the first cat press, the plant at the first plant press); `activate` (from `pointerup`, `useDeskPointer`) plays them synchronously, inside the visitor's press, which iOS needs. A plant press sounds under reduced motion too (only the wiggle stops).
- Touch hold (`DeskScene.isHeld`, `deskHoldMs`): the canvas keeps the page's `touch-action: pan-y`, so a quick vertical swipe scrolls (the browser sends `pointercancel`) and a sideways drag turns at once. A touch press that stays under the drag threshold for `deskHoldMs` is held: from then until the lift `useDeskPointer`'s non-passive `touchmove` listener cancels the scroll (React's `onTouchMove` is passive) and any move turns the desk. `release` returns `isTap`; a held press is never a tap. Mouse and pen presses are never held. `ui/HoldRing.tsx` fills over the same `deskHoldMs` (`holdFill` keyframes) at the finger, for touch only; `holdShow` keeps it invisible for the first 120 ms so a quick tap or swipe does not flash it; it is gone at the first turn, lift or cancel. The global reduced-motion block drops both animations, so there it shows full at once, on every press.
- The default hint has a touch wording (`DESK_TOUCH_HINT`), chosen by a `(hover: none) and (pointer: coarse)` media variant in CSS, so the prerendered `/` holds both and nothing differs at hydration.
- What a click or key opens outside the desk (`DeskActions`) is passed with each call, so it is always the page's current Case and opener.
- A press on the canvas marks it `data-press` (`useDeskPointer`), any key on it clears the mark (`useDeskKeys`, keyup too, so a Tab onto it shows the frame); the canvas never draws an outline. Keyboard focus shows in the hint line instead. The `desk-focus` variant (`globals.css`, matches when the `group/desk` root has a focus-visible canvas without `data-press`) turns the line `text-note` and swaps in `DESK_FOCUS_HINT`; below 411 px `DESK_FOCUS_HINT_SHORT` (no Home) fits 320 px. A reaction hint still wins, and the live region wraps only the reaction text. The key range in `DESK_FOCUS_HINT` and `DESK_LABEL` derives from `caseList`. WebKit matches `:focus-visible` after a tap or a focus restored by a dialog, so `data-press` keeps the line off for pointer presses.
- The desk knows every Case in content order (`caseList`): keys 1…n open them, and each has its own monitor face (`model/deskReaction.ts`, a `Record<CaseSlug, Face>`, so a new Case without a face fails typecheck). Faces are bitmaps in `@/lib/pixel/desk`.
- Hint words, and the cat faces beside two of them, are in `constants/deskHints.ts`; the scene emits `DeskHint` keys and takes the view through its constructor.
- `hooks/`: `useDeskScene` (makes the scene, paints it, keeps it in step with the page; holds the home view and the turn limits), `useSignRelease` (rising-sign pool + sign queue on the page clock), `useDeskScroll` (scroll tilt, visibility), `useDeskPointer`, `useDeskKeys`. The scene is made once and keeps the first render's `signs` and `onHint`, so both must stay stable.
- Tests: `model/*.test.ts` through public methods with a fake clock, painter, Purr session, plant sound and signs; no rendering tests (`.claude/rules/web/testing.md`).
- Styles are Tailwind classes on the markup; the widget has no block in `globals.css`, only its keyframes there (`statusPulse`, `twinkle`, `signRise`, `signSway`, `holdFill`, `holdShow`; `signRise` is also matched by name in `ui/RisingSigns.tsx`). `sign`, `still` and `rising` are unstyled JS hooks (`hooks/useRisingSigns.ts`, the build test), not styles. The sign classes are in `constants/signClasses.ts`, the sparks' in `ui/Desk.tsx`.
- The GitHub / LinkedIn links and the reset button take the icon button's narrow `line-lg` (32×40 at 1.37rem) and `line-sm` (30×28) sizes; the reset button sets its icon's size itself.
