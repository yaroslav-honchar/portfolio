# src/lib/theme/

> ⚠️ Update policy: if you change this module's purpose, public API or invariants, update this file in the same change.

## Purpose
The colour theme. `next-themes` holds it: with no stored choice it follows the device (`prefers-color-scheme`, live); a switch stores light or dark, which then wins, on reload too. It follows other tabs and sets the class `dark` on <html> before the first paint. This module adds our options, the shared constants and one hook.

## Public API
- `theme.ts` (server-safe): `Theme`, `themes`, `defaultTheme` (`system`: the device's theme until a choice is stored), `themeStorageKey` (`yh-theme`), `themeColor` (browser `theme-color`, equal to the CSS `--bg` per theme). `currentTheme()` (browser only) reads the class on <html>, for drawing code outside React.
- `SiteThemeProvider`: `next-themes` with our options. Rendered by `src/widgets/layout/ui/Providers.tsx`.
- `useSiteTheme()` → `theme` (the shown one, light or dark: the stored choice, else the device's; never `system`), `toggle()` (stores and returns the new theme). To act on a switch, use an effect on `theme`.

## Dependencies
`next-themes`. Callers: ThemeBulb, Desk and `ThemeColorSync` (the hook), the Game window's `ZoomedDesk` (`currentTheme`), `src/app/layout.tsx` (prerendered `theme-color`: one meta per device theme by `media`; `ThemeColorSync` sets both to the shown theme, since a stored choice may differ from the device), `src/lib/pixel/desk/deskCat.ts` (type only).

## Invariants & gotchas
- Import `theme.ts` from server code through the index. The hook and the provider are client modules, so their values are only references on the server.
- Read the shown theme through the hook (`resolvedTheme` inside), never `useTheme().theme`: that one is `system` until a switch.
- On the client `theme` is the shown one from the first render (next-themes reads storage and the media query in its state initialiser), unlike the prerendered light markup: markup that shows it waits for `useIsHydrated`. CSS on `html.dark` paints correctly before that.
- An effect on `theme` also runs on load, with the shown theme, and on a device change while no choice is stored. One that must act only on a switch remembers the last theme it saw (the bulb's push).
- `next-themes` sets the class in an effect that runs after the effects of the components below it. An effect that reacts to a switch uses the hook's `theme`, never `currentTheme()`.
- `system` is a valid stored name (another tab clearing the key stores it). Any other stored name reads as light. `next-themes` still adds it as a class on <html>, and a name with a space throws and unmounts the page. Only the visitor's own devtools can store one (self-only); accepted, tasks 21 and 44.
