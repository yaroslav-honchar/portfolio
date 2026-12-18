---
paths:
  - "src/**"
---

# Security and privacy

- **HTML strings only from code.** `dangerouslySetInnerHTML` is allowed only for static strings defined in the repo (the icon sprite, the project art; the theme pre-paint script is owned by `next-themes`). Never for content data, storage values, URL parts or anything built at runtime from them. Text renders as React text.
- **Third-party SVG** (e.g. Simple Icons) is used as path data drawn on a canvas or placed in a `<path d>` attribute — not injected as markup.
- **Links:** external links get `target="_blank"` only together with `rel="noopener noreferrer"`. Link targets come from `profile` or code, never from storage or the URL.
- **Storage:** all storage goes through `src/lib/storage.ts`, never `localStorage` / `sessionStorage` directly; the theme is stored by `next-themes`. `localStorage` holds only non-sensitive preferences and game data (theme, Sound setting, high score, collected stack). The one exception is the Contact draft: the visitor's own name, email and message, typed into the form. It is kept in `sessionStorage` only (one tab, gone when the tab closes), cleared after a successful send, never with the honeypot, and never sent anywhere new (engineer, 2026-12-16). Values read back are validated (shape, type, length) before use; a bad value falls back to the default.
- **Personal data:** the page publishes only what `profile` holds. No phone number, no internal links, ticket ids or documents from past employers, no analytics or third-party scripts without the engineer's approval.
- **No secrets** in the repo or the client bundle. The only server-side secrets are the SMTP variables of `/api/contact`: in `.env` locally and in Vercel's environment, read only on the server, in files marked `import 'server-only'` (`web/api.md`). Rate limiting is the Vercel WAF rule, not code.
- Production builds ship without browser source maps (Next default — keep `productionBrowserSourceMaps` off).
