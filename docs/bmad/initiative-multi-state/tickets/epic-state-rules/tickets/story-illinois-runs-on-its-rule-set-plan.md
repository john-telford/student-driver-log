---
title: 'Illinois runs on its rule set'
type: feature
ticket: 1
created: '2026-12-07'
status: ready-for-dev
baseline_revision: ''
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
followup_review_recommended: false
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - src/services/report.ts
  - src/db/schema.ts
  - src/app/(app)/report/page.tsx
  - src/app/api/report/pdf/document.tsx
warnings: []
deferred: []
---

<intent-contract>

## Intent

**Traces:** E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, INV-1, INV-2, INV-3, INV-4, INV-5, INV-6

**Problem:** Illinois's 50/10-hour requirement and DSD X 152.4 log layout are hardcoded in the report service, dashboard, HTML log and PDF, so no second state can be added.

**Approach:** Store a state code on every user, move Illinois into a `StateRules` data file, and make the report service, dashboard, HTML log, PDF and `/api/v1` read the student's rule set, with Illinois output byte-for-byte as before.

## Boundaries & Constraints

**Always:** INV-1 Illinois output unchanged (dashboard text, log columns and signatures, PDF text, every existing report field). INV-2 requirements, form name and columns only in `src/lib/states/`. INV-3 additive `/api/v1` changes only. INV-4 and INV-6 every student has `IL` after migration. INV-5 the rule set cites its sources with the checked date. Migrations come from `npm run db:generate`.

**Never:** Michigan's rule set or a state picker (1.2, 2.1). Public-page copy or the brand mark (3.1, 3.2). Renaming, removing or re-typing any existing `/api/v1` field. Hand-written SQL. A barrel file under `src/lib/states/`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| INV-1 | Illinois report JSON | IL student, trips 120 day / 30 night | All 7 existing fields equal the baseline fixture | No error expected |
| INV-1 | Illinois HTML log and PDF text | IL student, 2 trips | Header, 9 column titles, totals row and 2 signatures equal the baseline fixtures | No error expected |
| E01-REQ-02, INV-6 | Migration on existing data | DB at migration 0001 with a parent and a student | Every row has `state = 'IL'` | No error expected |
| E01-REQ-05 | `GET /api/v1/report` | IL student token | Adds `state: "IL"`, `stateName`, `formName`, `formReference`, `nightDefinition: null`, `milestones` (one, 3000/600), `logForm.columns` with nine keys | No error expected |
| E01-REQ-06 | `GET /me`, `GET /students` | Student token; parent token | Student `/me` has `state: "IL"`; parent `/me` has `state: null`; each `/students` row has `state` | No error expected |
| E01-REQ-03 | Unknown stored code | Row with `state = 'ZZ'` | `getStateRules` throws; report fails loudly | Error surfaces as 500 |

</intent-contract>

## Code Map

- `src/db/schema.ts` -- add `stateCodes = ['IL'] as const` and `users.state` text enum, `.notNull().default('IL')`. Enums live here (as `userTypes` does) so drizzle-kit can load the file.
- `drizzle/` -- new migration from `npm run db:generate`; journal and snapshot updated by the tool.
- `src/lib/states/rules.ts` (new) -- `StateRules`, `Milestone`, `LogColumn`, `LogColumnKey` types, `getStateRules(code)`, `isStateCode(value)`.
- `src/lib/states/illinois.ts` (new) -- Illinois rule set: one milestone `{ id: 'license', totalMinutes: 3000, nightMinutes: 600 }`, `nightDefinition: null`, log form `DSD X 152.4` with today's nine columns in today's order and PDF widths 7,13,10,6,7,6,8,7,5, two signature lines, sources from `research-state-rules.md`.
- `src/lib/log-cells.ts` (new) -- location and weather labels plus `logCellText(key, row)`, shared by the HTML log and the PDF.
- `src/services/report.ts` -- read the student's `state`, build every field from the rule set, add the AD-3 fields and `logForm`. Remove `TOTAL_REQUIRED_MIN` and `NIGHT_REQUIRED_MIN`.
- `src/app/(app)/dashboard/page.tsx` -- progress bars from `report.milestones`; labels derived from minutes (`50-Hour Requirement`, `% of 50:00`).
- `src/app/(app)/report/page.tsx` -- extract the log markup into `driving-log.tsx` (same folder) driven by `logForm`; page passes data.
- `src/app/api/report/pdf/document.tsx`, `build.tsx` -- take `logForm` from the student's rule set; columns, header, totals and signatures from it.
- `src/services/users.ts`, `src/services/accounts.ts` -- `state` on the profile (null for parents) and on `StudentSummary`.
- Reuse: `withRunningTotals` (`src/lib/running-totals.ts`), `formatHMM` (`src/lib/utils.ts`). Do not change the `/api/v1` route files beyond what the services return.

## Tasks & Acceptance

**Execution:**
- [ ] Baseline fixtures -- before any code change, capture `getReport` JSON, the HTML log markup text and the PDF document text for a seeded IL student into `src/lib/states/__fixtures__/illinois-*.json` -- INV-1 evidence.
- [ ] `src/db/schema.ts` + `npm run db:generate` -- column and migration -- E01-REQ-01, E01-REQ-02.
- [ ] `src/lib/states/rules.ts`, `illinois.ts` -- rule set data -- INV-2, INV-5.
- [ ] `src/services/report.ts` + `report.test.ts` (in-memory DB) -- rule-set report -- E01-REQ-03, E01-REQ-05.
- [ ] `src/lib/log-cells.ts`, `src/app/(app)/report/driving-log.tsx`, `page.tsx`, PDF `document.tsx`, `build.tsx` -- layout from `logForm` -- E01-REQ-04.
- [ ] `src/app/(app)/dashboard/page.tsx` -- milestones -- INV-1, INV-2.
- [ ] `src/services/users.ts`, `accounts.ts` and route tests for `/me`, `/students`, `/report` -- E01-REQ-06, INV-3.
- [ ] `src/lib/states/illinois.test.ts` -- fixture equality for report, HTML and PDF text, migration backfill on an in-memory DB, and an INV-2 scan of `src/` -- INV-1, INV-2, INV-6.

**Acceptance Criteria:**
- INV-1: WHEN an Illinois student's dashboard, log, PDF or report is built, the app shall produce the same text and values as the baseline fixtures.
- INV-2: The source outside `src/lib/states/` shall contain no requirement minutes, `50-Hour` or `DSD X` literals.
- E01-REQ-02: WHEN the migrations run on a database holding users, every user shall have state `IL`.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

- **Every user gets `IL`, not only students.** AD-1 asked for NULL on parents, which needs a hand-written `UPDATE` to backfill students. A `NOT NULL DEFAULT 'IL'` column backfills every row from the generated migration alone, keeping the "never hand-write SQL migrations" rule. Only a student's value is read; the API reports `state: null` for a parent.
- **Milestone shape.** `{ id, label, totalMinutes, nightMinutes }` in the rule set; the report adds percents. Michigan's Segment 2 (30 daytime plus 2 night) needs a daytime target, which 2.1 adds as an optional field.
- **One cell function.** The HTML log and the PDF each repeat the label maps and cell logic today. Consolidate into `logCellText` so a new column key is handled once; styling stays per renderer.

## Verification

**Commands:**
- `npm test -- --run` -- expected: all pass, including the new fixture and route tests.
- `npm run build` -- expected: success.
- `npm run test:e2e` -- expected: core journey passes with the report unchanged.
- `npm run lint` -- expected: no new errors.
