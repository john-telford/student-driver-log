---
title: "Multi-state support: technical design"
template: arch-epic
status: draft
created: 2026-12-06
updated: 2026-12-06
---

# Multi-state support: technical design

Design notes for `initiative-multi-state`, written against the live web code (`main` at d97a251) and iOS code (`main` at 3427525). The spine is `docs/bmad/planning-artifacts/architecture.md` (D2: one service layer for web and `/api/v1`). Decisions are AD-n; stories cite them.

## Codebase grounding

- Requirements are two constants in `src/services/report.ts` (`TOTAL_REQUIRED_MIN` 3000, `NIGHT_REQUIRED_MIN` 600). The dashboard repeats them as text (`src/app/(app)/dashboard/page.tsx`).
- The Illinois log is hardcoded twice: the HTML report (`src/app/(app)/report/page.tsx`) and the PDF (`src/app/api/report/pdf/document.tsx`), each with nine DSD X 152.4 columns and the header "Illinois Secretary of State — DSD X 152.4".
- `users` has no state, birth date or permit date. Trips store only a day/night minute split.
- Accounts are created in one place: `AccountInput` in `src/services/accounts.ts`, used by the web forms and `/api/v1/auth/register` and `/api/v1/students`.
- iOS reads requirements from `GET /api/v1/report`, but hardcodes the form name, the Illinois disclaimer and the nine-column report table (`DriverLogKit/.../Microcopy+Report.swift`, `Microcopy+Trips.swift`, `Features/Report/ReportTable.swift`). iOS tests already forbid literal hours in screens.

## Decisions

- **AD-1 — State lives on the student.** `users.state` holds a two-letter code (`IL`, `MI`). The migration adds the column with default `IL`, so every existing account, parents included, holds `IL`. Siblings can hold permits in different states, so only a student's value has meaning; the code never reads a parent's, and the API reports null for parents. Decision (John, 2026-12-12): "Keep it on parents", rather than a hand-written backfill or a Drizzle custom migration to clear it.
- **AD-2 — One rule set per state, as data.** `src/lib/states/illinois.ts` and `src/lib/states/michigan.ts` each export a `StateRules` object; `src/lib/states/rules.ts` holds the type, the supported-code list and `getStateRules(code)`. No barrel file. A rule set holds: code, name, agency, `milestones[]` (id, label, total minutes, night minutes; the last is the license requirement), night-definition text or null, `logForm` (id, title, reference, header fields, `columns[]`, signature lines, subtotal style), and `sources[]` with the date checked.
- **AD-3 — The report service reads the student's rule set.** `getReport(studentId)` loads the student's state and returns every existing field, where `totalRequiredMinutes` and `nightRequiredMinutes` are the last milestone's. It adds `state`, `stateName`, `formName`, `formReference`, `nightDefinition` and `milestones[]` (id, label, required total and night minutes, total and night percent).
- **AD-4 — `/api/v1` changes are additive only.** iOS 1.0 is in App Review against today's contract, so no field is renamed, removed or re-typed. New fields: `state` on `GET /me` (students) and on each `GET /students` row, optional `state` on `POST /students` (default `IL`), the report fields in AD-3, and one new route, `PATCH /students/{id}` (AD-7). An unsupported code is a 400 with the existing error shape.
- **AD-5 — The log is drawn from `logForm.columns`.** Each column has a `key` from a fixed set (`date`, `location`, `weather`, `daytime`, `daytimeTotal`, `nighttime`, `nighttimeTotal`, `grandTotal`, `initials`, `lessonNo`, `notes`), a title and a width. The HTML report and the PDF render the same column list; `GET /api/v1/report` returns it as `logForm` so iOS draws the same table. Running totals stay in `src/lib/running-totals.ts`.
- **AD-6 — Night stays user-entered.** The app does not compute sunset or sunrise. The trip form shows the student's `nightDefinition` as guidance when the rule set has one (Michigan) and nothing when it has none (Illinois).
- **AD-7 — A parent changes a student's state on the web and in the iOS app.** A server action on the students page, and `PATCH /api/v1/students/{id}` (`{ state }` → the student, parent tokens only, 404 for another family's student), both call `setStudentState`, which updates `users.state` after `assertParentOwnsStudent`. John chose iOS parity on 2026-12-07. Trips are unchanged by a state change; only the requirements and the log layout follow the new state.
- **AD-8 — iOS decodes the new fields as optional.** Missing fields fall back to today's behaviour, so the iOS app works against the old and the new server. Form name, disclaimer and table columns come from the report; a column key iOS does not know renders blank. A state code iOS does not know is shown as its code and never fails decoding. Each epic adds its iOS side in the same epic (2026-12-07): E01 names the state and adds the picker, E02 draws Michigan's form, milestones and columns, E03 the login mark. The picker's supported states are a list in DriverLogKit, grown in each epic's iOS pull request, so an older app never offers a state the server lacks.
- **AD-9 — Usage data goes to Pendo through one contract.** `src/lib/usage.ts` is the only code that builds what Pendo receives: `usageId` = HMAC-SHA256 of the account id, `usageFamilyId` = the same of the parent's id, both keyed by `USAGE_ID_SECRET`, plus role, student state and surface (`web` or `ios`). A nullable `users.usage_data` on the parent row holds the family's choice (null or `on`: every account in the family shared; `off`: none), and a nullable `users.usage_notice_at` records when the parent saw the family notice; with no notice recorded, the family shares nothing. `GET /api/v1/me` adds the three usage fields and `PATCH /api/v1/account` takes `usageDataEnabled` and `usageNoticeSeen` from parents (AD-4 still holds: additive). The web agent and the iOS SDK start only from these fields, with session replay and text capture off. Proposed 2026-12-11 for E04; default and notice set by John's decisions of 2026-12-12.

## Data schema and migrations

- `users.state` — `text('state', { enum: stateCodes })`, nullable at the column level, written for every student. Generated with `npm run db:generate`, backfilled `IL` for `user_type = 'student'` in the same migration, never hand-written SQL beyond Drizzle's output.

## Invariants carried

INV-1 to INV-6 in `initiative-multi-state.md` bind every story. INV-1 has a test: the Illinois HTML report, the Illinois PDF text and the `/api/v1/report` payload for an Illinois student match fixtures captured before the change.

## Deferred

- Permit dates, age and holding-period checks (Michigan 3 and 6 months, Illinois 9 months).
- Sunset-based night calculation and GPS logging (v1.5 scope in `SPEC.md`).
- States other than Illinois and Michigan; adding one is a new rule-set file plus copy.

## Resolved questions

- Decision (John, 2026-12-07): Lesson No. prints blank for handwriting; trips get no lesson field.
