---
paths:
  - "src/**/*.tsx"
  - "src/app/globals.css"
---

# UI — pixel style

- **One visual language:** the existing pixel style — 2px borders, hard offset shadows, square bullets, the bitmap font (`PixelText`) for headings. Stage 16 changes no visuals: the reference is a build of `main`.
- **Styles are Tailwind v4 classes** in the component (engineer, 2026-12-16). `globals.css` holds only `@import 'tailwindcss'`, the `@theme` tokens, fonts, the base reset and keyframes used by more than one widget. It also keeps the page-level rules: `::selection`, `:focus-visible`, `.icon`, `.wrap`, the `canvas` rule, the scroll lock while a dialog is open, `.srOnly` and the reduced-motion block. All of them live in one `@layer base` block, so a plain utility wins over them: no `!` in class names, and no rule outside the block. It also keeps the hero's keyframes. No CSS Modules, no new global selectors.
- **Colors and sizes come from `@theme` tokens** (`bg-paper`, `text-ink` …). No hex values in components; a new color is a token with light and dark values.
- **Dark theme:** `next-themes` sets the class `dark` on `<html>` (the existing `html.dark` rules keep working); Tailwind's `dark:` variant is bound to it with `@custom-variant dark (&:where(.dark, .dark *))`. Never read the theme from storage directly.
- **Pixel font gaps:** a missing glyph throws and the build fails — intended. Add the glyph in the same 7×9 style (with a test) or pick words the font has.
- **Widths:** the page works at 390, 881 and 1350px with no horizontal scroll.

## Accessibility
- Every control has a visible label or `aria-label`; icon-only buttons have `aria-label`.
- Everything works with the keyboard; focus is visible. Dialogs are native `<dialog>` opened with `showModal()`; focus returns to the element that opened them.
- Canvas scenes have an `aria-label` describing what they do and a keyboard path to every action a pointer can trigger.
- `prefers-reduced-motion`: no autoplaying animation; a static state with an explicit way to start motion.
- Meaning is never carried by color alone.
