---
paths:
  - "src/app/api/**"
  - "src/contracts/**"
---

# Server code — `src/app/api/<name>/`

Engineer, 2026-12-17: Next routing as is, one folder per endpoint, small classes wired by hand in the module. No DI library. What every endpoint shares lies in `src/app/api/`.

```
src/app/api/
├── config.service.ts         the only reader of process.env: get / getOrThrow
├── errors.ts                 the exceptions a controller throws (BadRequestException 400, ForbiddenException 403, PayloadTooLargeException 413)
├── exception.filter.ts       withExceptionFilter: the only place that turns errors into answers
├── logger.ts                 console with a namespace
└── contact/
    ├── route.ts              export const POST = withExceptionFilter((request) => contactModule.controller.post(request))
    ├── contact.module.ts     builds the objects once and wires them
    ├── contact.controller.ts the successful path: parse with the contract schema, call the service, answer
    └── smtp-mailer.service.ts
```

- `route.ts` exports only route handlers and segment config — anything else breaks the build.
- The controller throws; it never builds an error answer or catches a service's error. A new kind of error answer gets its exception and its branch in the filter.
- Answers have the types of `src/contracts/api.response.ts`. An unexpected error is 500 without details; the details go to the log.
- Services own the work and know nothing about `Request` / `Response`.
- Request bodies are validated with the schema from `src/contracts/` (shared with the client form); the server never trusts that the client validated.
- `import 'server-only'` in every file that holds secrets or Node-only libraries (Next resolves it; no package install).
- Rate limiting is not in code: a Vercel WAF rate-limit rule on `/api/contact` (5 requests / 60 s per IP, the engineer's, 2026-12-18; numbers in `src/app/api/contact/CLAUDE.md`). Same-origin only: no CORS headers, no `proxy.ts` until several routes share logic.
- A POST checks that the `Origin` host equals the host the browser addressed (`x-forwarded-host`, else `host`; never `request.url`, which holds the server's own hostname under `next start`); missing, `null` or unparsable → 403. Then it reads the body with a byte cap (`CONTACT_BODY_MAX_BYTES`: Content-Length plus a count of the bytes received) → 413. Never `request.json()` on a body with no size limit.
- Tests: the controller inside the filter with a fake service (every answer), services where they compute something.
