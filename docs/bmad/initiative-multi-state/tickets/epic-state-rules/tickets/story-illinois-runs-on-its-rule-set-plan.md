---
title: 'Illinois runs on its rule set'
type: feature
ticket: 1
created: '2026-12-07'
status: built
baseline_revision: '0e1da954c7c7f10fdc3784ee6bb3b7edc3f151d8'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/CLAUDE.md
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - src/services/report.ts
  - src/db/schema.ts
  - src/app/(app)/report/page.tsx
  - src/app/api/report/pdf/document.tsx
warnings: []
deferred:
  - summary: >-
      Drop the INV-2 scan's carve-out for src/app/(public)/ once story 3.1 rewrites the public copy.
    evidence: |-
      brand/page.tsx shows "50-Hour Requirement" and about/page.tsx shows "DSD X 152.4"; both predate this change.
    location: >-
      src/lib/states/illinois.test.ts (INV-2 scan)
    severity: low
  - summary: >-
      Parents hold state IL in the database. Decided (John, 2026-12-12): keep it on parents; AD-1 updated.
    evidence: |-
      A student-only backfill needs a hand-written UPDATE, which .claude/CLAUDE.md forbids. The API reports null for parents.
    location: >-
      src/db/schema.ts users.state
    severity: medium
  - summary: >-
      Confirm Playwright e2e passes in CI on the epic PR.
    evidence: |-
      No browser binaries in the build workspace; an HTTP smoke test of the production build passed instead.
    severity: low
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
- [x] Baseline fixtures -- before any code change, capture `getReport` JSON, the HTML log markup text and the PDF document text for a seeded IL student into `src/lib/states/__fixtures__/illinois-*.json` -- INV-1 evidence.
- [x] `src/db/schema.ts` + `npm run db:generate` -- column and migration -- E01-REQ-01, E01-REQ-02.
- [x] `src/lib/states/rules.ts`, `illinois.ts` -- rule set data -- INV-2, INV-5.
- [x] `src/services/report.ts` + `report.test.ts` (in-memory DB) -- rule-set report -- E01-REQ-03, E01-REQ-05.
- [x] `src/lib/log-cells.ts`, `src/app/(app)/report/driving-log.tsx`, `page.tsx`, PDF `document.tsx`, `build.tsx` -- layout from `logForm` -- E01-REQ-04.
- [x] `src/app/(app)/dashboard/page.tsx` -- milestones -- INV-1, INV-2.
- [x] `src/services/users.ts`, `accounts.ts` and route tests for `/me`, `/students`, `/report` -- E01-REQ-06, INV-3.
- [x] `src/lib/states/illinois.test.ts` -- fixture equality for report, HTML and PDF text, migration backfill on an in-memory DB, and an INV-2 scan of `src/` -- INV-1, INV-2, INV-6.

**Acceptance Criteria:**
- INV-1: WHEN an Illinois student's dashboard, log, PDF or report is built, the app shall produce the same text and values as the baseline fixtures.
- INV-2: The source outside `src/lib/states/` shall contain no requirement minutes, `50-Hour` or `DSD X` literals.
- E01-REQ-02: WHEN the migrations run on a database holding users, every user shall have state `IL`.

## Implementation Notes

- Baseline fixtures were captured at `0e1da95` (before any code change) by a throwaway test using `src/lib/states/__fixtures__/harness.ts`; the same harness renders the after-state in `illinois.test.ts`. They hold the full report-container markup and text of the HTML log, the full react-pdf element tree (merged styles) and text of the PDF, the full dashboard markup, and the seven report fields, each for a parent viewing a student with two trips (120 day / 30 night) and for a student with none. All match exactly after the change.
- `getStudentStateRules(studentId)` in `src/services/report.ts` is the one lookup of a student's rule set; the report service, the report page and the PDF builder use it. A missing student is a `NotFoundError`; an unknown stored code throws from `getStateRules` (500 from `/api/v1`).
- The rule set's `logForm.title` and `logForm.reference` are the report's `formName` and `formReference`. Sources are `{ title, url }` with one `sourcesChecked` date.
- `src/lib/log-cells.ts` also holds the totals-row logic (`logTotalText`, `totalsLabelSpan`); the dashboard's recent-trips table reuses its location labels.
- Verified: `npm test -- --run` 294 passed; `npx tsc --noEmit` clean; `npm run build` succeeds; lint shows no new findings (13 pre-existing errors in public pages, not-found and opengraph-image). Playwright could not run here (no browser binaries installed); instead the production build was smoke-tested over HTTP: `/api/v1/report`, `/me`, `/students`, both PDF routes, and the signed-in `/report` and `/dashboard` pages.

## Plan Change Log

- INV-2 scan scope: the scan skips `src/app/(public)/` because the brand page ("50-Hour Requirement") and the about page ("DSD X 152.4") are public copy owned by story 3.1, which this plan forbids touching. It also does not flag a bare `600`, which is the per-trip minute limit the story says must not change; requirement minutes are caught as `3000` and `50 * 60` / `10 * 60`. It adds the form title, column titles and signature labels to the forbidden literals.
- AD-2 lists header fields and a subtotal style on `logForm`; the Code Map does not, and Illinois needs neither, so they are left for story 2.2.
- Added a dashboard fixture (not in the task list) because the acceptance criterion names the dashboard.
- `/api/v1` route files changed only in their doc comments, to name the new fields.

## Review Triage Log

### 2026-12-07 — Review pass
- verdicts: 7 findings — high 0, medium 1, low 5, false 1, maybe-false 0
- findings:
  - `[low]` `[defer]` INV-2 scan skips `src/app/(public)/`, test files and a bare `600` — the two public literals ("50-Hour Requirement" on the brand page, "DSD X 152.4" on the about page) predate this change and sit in copy that story 3.1 rewrites; every bare `600` left in `src/` is the 0–600 per-trip minute cap, not a requirement. Deferred to 3.1, which must drop the `(public)` carve-out.
  - `[medium]` `[intent_gap]` Parents hold `state = 'IL'` in the database, where AD-1 and the story's E01-REQ-02 row say parents have no state — AD-1's student-only backfill needs a hand-written `UPDATE`, which `.claude/CLAUDE.md` forbids, and AD-1 itself says "never hand-written SQL beyond Drizzle's output". The two cannot both hold. Code kept, not reverted: John reviews the epic before anything merges, and the choice (keep `IL` on parents and amend AD-1, or allow one Drizzle custom migration) is his. Raised in the epic report.
  - `[low]` `[defer]` Playwright e2e not run locally (no browser binaries in the build workspace) — CI runs `npm run test:e2e` on the epic PR; the result is checked there before review.
  - `[false]` `[reject]` Fixture provenance can't be checked — checked: a worktree at `0e1da95` ran the same INV-1 tests against these fixtures with the pre-change code, 4 of 4 passed, so the fixtures are the baseline output.
  - `[low]` `[patch]` README `/api/v1/me` shape and users columns, and `docs/data-models.md` constants, are stale — fixed: README names `state` on `/me` and the users table; data-models documents the column and points requirements to `src/lib/states/`.
  - `[low]` `[reject]` Missing student now throws `NotFoundError` — the `/api/v1` half is false: `requireApiUser` answers 401 for a deleted account before `getReport` runs. The web PDF route can still 500 for a deleted student whose browser session lives on (it returned an empty PDF before); that needs a deleted account plus a live cookie, and the fix is a new guard.
  - `[low]` `[reject]` Dashboard builds "N-Hour Requirement" labels itself and divides by `nightMinutes` — Illinois output equals the fixture; no rule set has a fractional-hour or zero-night milestone; the multi-milestone dashboard and its labels belong to story 2.1, which adds Michigan's Segment 2.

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

## Auto Run Result

Status: built

- **Change:** Illinois now runs on a rule set. `users.state` (default `IL`) picks the student's rule set in `src/lib/states/`; the report, dashboard, HTML log and PDF read requirements, form name and log columns from it, and `/api/v1/report`, `/me` and `/students` add the state fields.
- **Files:** `src/db/schema.ts` and `drizzle/0002_*` (state column); `src/lib/states/rules.ts`, `illinois.ts` (rule set); `src/lib/log-cells.ts` (shared cell text); `src/services/report.ts`, `users.ts`, `accounts.ts` (state in services); report page, `driving-log.tsx`, PDF `document.tsx`/`build.tsx`, dashboard (render from the rule set); `/api/v1` route comments; tests and INV-1 fixtures; README and `docs/data-models.md`.
- **Review:** 7 findings. Patched 1 (low: stale docs). Deferred 3 (INV-2 public carve-out to 3.1; parent `IL` to John's decision; e2e to CI). Rejected 3: fixture provenance (false, re-run at baseline passed), missing-student error (API half false; web PDF case needs a deleted account with a live cookie, fix adds a guard), dashboard label grammar (Illinois matches; 2.1 owns multi-milestone labels).
- **Follow-up review recommended:** false. Patched: high 0, medium 0, low 1.
- **Verification:** `npx vitest --run` 294 passed; `npx tsc --noEmit` clean; `npm run build` succeeds; INV-1 fixtures re-checked against the pre-change code at `0e1da95` (4/4 pass); lint no new errors; e2e left to CI.
- **Residual risks:** parents' stored `IL` until John decides; Playwright unconfirmed until CI; the Turso production database needs `npm run db:migrate` before the deploy that reads `users.state`.

