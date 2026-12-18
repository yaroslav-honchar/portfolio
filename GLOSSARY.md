# Glossary

Domain language of the portfolio site. Code, docs and architecture reviews use these names.

## Content

**Profile** — who Yaroslav is: name, title, location, about text, contact links, CV link (PDF export of the Google Doc).

**Career** — the whole working history, newest first. A list of entries, each either an **Employment** or a **Career break**.

**Employment** — Yaroslav's time at one company: company name, short product description, work format (On-site / Hybrid / Remote), and one or more **Roles**; its overall period is derived from them. Not "the company" in general: the same company could appear twice if he left and came back.

**Role** — one position within an Employment: title, period, team (if stated), a `promoted` flag (a Role is *current* when its period runs to `present`), a list of **Results**, and links to **Cases** by slug.

**Result** — one bullet under a Role: what was done and, where known, the measured effect.

**Career break** — a gap between Employments with a short description of what happened in it. Has a period, no Roles.

**Case** — a piece of work worth telling as a story, identified by a slug: `impact` (one line, shown everywhere) and `story` (Yaroslav's contribution). Roles link to Cases; a Case does not store its Role or company: the content module derives that.

**Achievement** — a curated, short headline metric for the achievements section (metric + label), linking to a Case or an Employment (not a Role: Roles have no ids while each Employment has one Role). Written separately from Results, because the wording is shorter.

**Skill group** — a named group of skill tags (e.g. Frontend, Backend & data). Tags have no description text.

**Education** — study entries (institution, programme, years) plus spoken languages.

## Page

**Hero** — the illustration at the top of the page that reacts to what the visitor does; today the pixel desk. The page tells it what happened through **Hero events**; the hero alone decides how to react (for the pixel desk: which monitor face, for how long).

**Hero event** — a domain event the page reports to the hero: a Case in focus (the pointer entered a Case card or a Case Achievement), or a Case closed (the case dialog closed on a Case).

**Theme** — light or dark; the visitor switches it with the Bulb or the mug on the desk, and the browser remembers it.

**Bulb** — the header's theme switch: a pixel light bulb hanging on a cord from the header's bottom line at the right edge of the header's content, into the page below, the same at every width; lit in the light Theme and off in the dark one. Any switch of the Theme pushes it into a damped swing; dragging it sideways swings it without switching.

**Menu panel** — the site menu on narrow screens (where the menu button shows): a panel that slides in from the right edge over the dim layer, holding the section links with the current one marked and a close button (✕). It closes on ✕, Esc, a tap on the dim layer or a chosen link; while it is open the page stays still and focus stays inside it. On wide screens the same links sit in the header bar instead.

**Cat pose** — what the cat on the desk's computer does, decided by the Theme and petting: awake in the light Theme (open eyes looking at the visitor, blinking now and then), asleep with rising Z's (Signs over the cat) in the dark Theme; a click makes it smile and squint (and in the dark Theme wakes it, without new Z's) for the whole Purr session. A Theme switch ends the smile and the wake-up at once, while the Purr session runs on.

**Purr** — the recorded purr ("The cat purrs.wav" by SiriusParsec, Freesound 532700, CC BY 4.0, credited in the footer) that a click on the cat plays: an 8 s mono excerpt, downloaded at the first click with the Sound setting on, played at its own level with short fades in and out, silent when the Sound setting is off.

**Purr session** — the time a click on the cat starts: about 2.5 s, extended to about 2.5 s after each further click, up to the end of the recording. A click within about 1 s of the purr going silent continues the recording from there, later ones start it from the beginning; so does any click where less than about 2.5 s of the recording is left at that place (orchestrator decision, task 16), so a session never comes out shorter. It runs with the Sound setting off too, silently, so the cat smiles for the same time; turning sound off mid-session fades the Purr out in about 0.3 s, and turning it on waits for the next click.

**Signs over the cat** — pixel signs that rise over the desk cat's head and fade: the note (♫ only) while a Purr session runs, with the Sound setting on or off, and the Z (its own colour, slower, rising straight) while the cat sleeps. One queue releases them: a release about every 2 s, never two closer, the sign chosen at that moment from the current state (a note while purring, a Z while asleep, none otherwise); a click on the cat releases a note at once when the last release was at least 2 s ago. Signs already rising always finish, so Z's and notes hand over calmly. Signs in turn rise in alternate columns, so no Z covers another; at most 3 show at once, at most 2 of them notes. They turn invisible while the cat is out of view (desk turned, zoomed in, the Game window showing the computer), while the queue runs on unseen; with reduced motion one still sign shows the current state. Decoration only: never clickable, focusable or announced.

**Sound setting** — the site's one sound choice, on or off, for the game and the Purr alike: on by default, and the browser remembers it (a bad or missing stored value means on). The sound buttons — in the header right after Download CV on wide screens, in the Menu panel on narrow ones, and the game's own — all show and switch it.

## Game

**Run** — one play of the pixel runner, from the start until the cat hits an Obstacle: speed, distance, score, what is on the field and the Technologies collected in it.

**Game window** — the `game.exe` dialog where the Run is played, shown as the Zoomed view; opened from the monitor on the desk (pointer, Enter or Space on the focused desk) or from "Play" in the footer.

**Zoomed view** — the desk's own 3D computer brought close and facing the visitor, over a lightly dimmed page, with the field on its glass pixel for pixel (the lit screen: the light theme's game colours in both themes).

**Phone view** — the Game window on a Phone (touch only, the viewport's shorter side ≤ 600 CSS px): the Zoomed view full screen with the page hidden, the field as wide as whole device pixels allow, a back arrow instead of the close button, and the Touch keys. Every other device gets the Zoomed view.

**Touch keys** — the two big pixel keys of the Phone view, ↓ duck and ↑ jump: on the desk under the monitor in portrait, at its sides in landscape. They replace tapping the field.

**Flight** — the open and close animation of the Game window: the desk's camera turns to the monitor and flies from the desk on the page to the Zoomed view, and back on close; none with reduced motion.

**Controls hint** — the short line of controls in the top-left corner of the lit screen (keyboard keys on a desktop, taps on a touch screen that is not a Phone, the Touch keys in the Phone view), shown in the ready state and during a Run.

**Closing question** — "Close the game?" on the glass, asked when the visitor clicks the dim around the computer while a Run is going: close (the Run stays paused) or keep playing.

**Obstacle** — something on the field that ends a Run on contact: bug, failing test, merge conflict or deadline.

**Still preview** — what the Game window shows instead of the ready state when the visitor prefers reduced motion: the field standing still with a "Play anyway" button.

**Saved progress** — what the browser keeps between visits: the best score and the Technologies collected over all Runs (each once). Nothing else — no names or times.

**Your stack** — the game-over screen: all 15 Technologies, those in Saved progress highlighted, the rest grey, with the score, the best score and a link to the Stack section.

**Technology** — one of the 15 curated technologies whose logo the cat can collect; each is named in the CV as a skill tag (TypeScript: in the Profile title).

## Contact

**Contact message** — what a visitor sends from the form in Get in touch: name, email and message (trimmed, within the limits of the rules). It reaches Yaroslav as one plain-text mail from the site's sender address with Reply-To set to the visitor's email.

**Honeypot** — a form field hidden from people (not shown, not focusable, not announced); only a bot fills it. A Contact message with a filled honeypot is answered as sent and is not sent.

**Fill time** — how long the form was on the page before Send, measured by the browser from when the form appeared. Under 3 s counts as a bot and the message is rejected.

**Draft** — the name, email and message a visitor has typed into the form, kept by the browser for that tab so a reload shows them again (never the honeypot). A bad stored field reads as empty; the draft is cleared once a Contact message is sent and kept after any error.

**Rate limit** — a Vercel firewall (WAF) rule on the Contact route, set up by the engineer: 5 requests per 10 minutes per client IP, answered with 429. The code has no limit of its own.

**Mail configuration** — the server-only environment variables the route sends with: the SMTP server (`SMTP_HOST`, `SMTP_PORT`, optional `SMTP_SECURE`, `SMTP_REQUIRE_TLS`), its login (`SMTP_USER`, `SMTP_PASS`), the sender (`SMTP_FROM`) and the recipient (`SMTP_TO`). Without every required one, or with an invalid port or flag, the route answers "not configured".

## Rules

- Content holds only what stays true regardless of design. Colours, artwork and demo kinds live in presentation maps keyed by Case slug; the monitor face per Case belongs to the hero (`lib/desk-reaction.ts`).
- Dates are structured (`YYYY-MM` or `present`) and formatted in one place.
- English only; no translation seam until a second language exists.
