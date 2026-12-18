# src/app/api/contact/

`POST /api/contact`: checks a Contact message with the shared schema (`src/contracts/contact.schema.ts`) and mails it to the engineer. Shape: `.claude/rules/web/api.md`. The form is in `src/widgets/contact/`. Terms: `GLOSSARY.md` → Contact.

## Answers
- 200 `{ success: true }` — sent, or the honeypot (`website`) was filled: a bot gets the same answer and nothing is mailed.
- 400 `{ success: false, fields }` — names of the broken fields; `[]` when the body is not a JSON object. The form marks these fields, so it must stay an array of names.
- 500 `{ success: false }` — anything else: a failed send, a missing variable. Details only in the server log.
- 429 comes from the Vercel WAF rule "Rate limit api/contact" (path `/api/contact`, fixed window, 5 requests / 60 s per IP; set up by the engineer on 2026-12-18), never from code.

## Configuration
`SMTP_*` variables, template in `.env.example`; read on each send, so a missing one shows up as a 500 and a log line, not at start. All are required except `SMTP_REQUIRE_TLS`. `SMTP_SECURE`: `true` for port 465, `false` for 587. Keep `SMTP_REQUIRE_TLS=true` on 587: without it the login may go out unencrypted.

## Gotchas
- Reply goes to the visitor through `replyTo`, always an object: as a string the mail library would parse the visitor's text.
- The 5 s SMTP limits apply to each step, so a slow server can outlast the form's 15 s: the visitor sees an error, yet the mail may arrive.
- Browser code imports from `src/contracts/` only; `tests/build/contact.test.ts` checks that no browser file holds the mail code.
- Tests and QA never send real mail.
