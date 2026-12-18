# src/content/

> ⚠️ Update policy: if you change this module's purpose, public API or invariants, update this file in the same change.

## Purpose

The content module: every fact about Yaroslav shown on the page (profile, career, cases, achievements, skills, education, languages), taken from his CV, plus the queries the page needs. Terms: `GLOSSARY.md`.

## Public API

Import only from `@/content` (`index.ts`): `profile`, `timeline`, `caseList`, `findCase`, `findEmployment`, `achievementList`, `skillGroups`, `education`, `languages`, `formatPeriod`, `formatYears`, and the types (`CaseSlug`, `EmploymentId`, `CaseEntry`, `TimelineRole`, `TimelineEmployment`, `TimelineEntry`, `CaseInContext`, `AchievementEntry`, and the data types from `types.ts`).

## Dependencies

None (no React, no Next) — its tests run under Vitest with no DOM. Everything on the page depends on it.

## Invariants & gotchas

- `data.ts` holds design-independent facts only, in English. Colors, demos and other presentation live next to the component that uses them (`src/components/CaseDialog/constants/casePresentation.ts`); the monitor face per Case belongs to the pixel desk (`src/widgets/hero/model/deskReaction.ts`).
- Dates are structured `YearMonth` (`'2025-07'`) or `'present'`; text is produced only by `formatPeriod` / `formatYears`.
- Derived, never stored: a Role is current when its period runs to `present`; an Employment's period spans its roles; a Case's company comes from the Role that links it (`findCase`).
- Every Case belongs to exactly one Role; an Achievement links to a Case or an Employment, not a Role. `findCase` throws for an unlinked case — `src/content/content.test.ts` guards these rules.
- The CV is the source: a fact not in the CV needs the engineer's confirmation. No phone number.
