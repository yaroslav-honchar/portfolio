# yh.dev

Yaroslav Honchar — AI Native TypeScript Engineer. A one-page pixel-art portfolio built with Next.js 16 (App Router), React 19 and TypeScript, deployed on Vercel.

## What's on the page

- **Hero** — name, role, a short intro, contacts and an interactive pixel desk on a canvas: drag or use the arrow keys to turn it, tap the things on it, hold it on a touch screen to spin it.
- **Achievements** — the key numbers; each one opens its case or the job it comes from.
- **Selected work** — cases, each with a tiny demo in a dialog.
- **Experience**, **Tech stack**, **Education** — career, skills, studies and languages.
- **Contact** — copy the email or send a message through the form.
- **`game.exe`** — a pixel runner on the desk's monitor: the cat collects the logos of technologies from the CV. The best score and the collected stack stay in the browser. The game's code loads only when its window first opens.
- Light and dark themes (switched by the lamp under the header), sound on or off, reduced-motion support and full keyboard access.

`/` is prerendered as a static page. The only server code is `POST /api/contact`, which sends the form by SMTP.

## Run it

Node 26.13.1.

```bash
npm ci
npm run dev            # http://localhost:3000
npm run typecheck
npm run lint
npm test               # unit tests (Vitest)
npm run build
npm run test:build     # checks of the built page; run after build
npm run start
```

The contact form needs SMTP settings: copy `.env.example` to `.env.local` and fill it in. Without them the page works, and the form answers with an error.

## Structure

| Path | What's there |
|---|---|
| `src/app/` | routing, `globals.css`, the contact API (`api/contact/`) |
| `src/widgets/` | page blocks: layout, hero, achievements, projects, experience, skills, education, contact, game, notFound |
| `src/components/` | compositions shared by widgets |
| `src/ui/` | primitives: button, dialog, field, icon |
| `src/lib/` | code without React: storage, sound, audio, theme, pixel font, hero events, game window |
| `src/hooks/`, `src/utils/`, `src/config/`, `src/contracts/` | shared hooks, helpers, page config, API contracts |
| `src/content/` | the CV facts: the only source of what the page says |
| `tests/build/` | checks of the built page |
| `GLOSSARY.md` | domain terms |

## Built with agents

The project is developed with Claude Code and a small team of agents: an analyst writes acceptance criteria, an implementer writes the code, reviewers check it, QA runs it in a browser, and a committer commits it. The harness lives in `.claude/` (agents, rules, skills), and `CLAUDE.md` files describe each module for the agents.
