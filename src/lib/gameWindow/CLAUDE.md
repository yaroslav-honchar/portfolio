# src/lib/gameWindow/

> ⚠️ Update policy: if you change this module's purpose, public API or invariants, update this file in the same change.

## Purpose
The Game window's shared state, used by two widgets: the hero's desk (opens the window, registers itself as the flight's anchor) and the game (reads whether it is open, flies from and back to the desk). It lives here so neither widget imports the other.

## Public API
- `GameWindowProvider` (`'use client'`) — rendered once by `src/app/page.tsx` around the page.
- `useGameWindow()` → `gameOpen`, `openGame(opener)`, `gameClosed()`, `returnFocusTo(target)`, `registerDesk(desk)` → unregister, `deskAnchor()`. Throws outside the provider.
- Types `DeskAnchor` (`pose()`, `setAway(isAway)`); the desk's pose type comes from `src/lib/pixel/desk`.

## Dependencies
React; `src/lib/pixel/desk` (types only). Callers: hero `Desk` (registers, opens), game `GameWindow` / `PlayGame` (open state, `returnFocusTo`; the window's `GameWindowController` reaches `deskAnchor` and `gameClosed` through the page port `useGameWindowController` connects), the page.

## Invariants & gotchas
- Closing returns focus to the opener, or to the element given to `returnFocusTo` (a link out of the window), with `preventScroll`. The dialog's own restore is not enough: Safari does not focus a clicked button.
- `registerDesk` returns its unregister; it unregisters only the desk it registered (a remount never clears a newer desk).
- `deskAnchor()` is for handlers and effects, not render.
- One context, two concerns (open state, desk anchor). The game window's controller (task 29) uses it unchanged, through the page the window connects (reconnected if `deskAnchor` or `gameClosed` ever changed).
