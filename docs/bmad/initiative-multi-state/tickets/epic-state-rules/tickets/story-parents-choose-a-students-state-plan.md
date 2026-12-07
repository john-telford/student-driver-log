---
title: "Parents choose a student's state"
type: feature
ticket: 2
created: '2026-12-07'
status: in-progress
baseline_revision: '5a98771065b3807e63abd1b214c62385a26597f2'
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/CLAUDE.md
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - src/services/accounts.ts
  - src/app/(app)/students/new/add-student-form.tsx
  - src/app/api/v1/students/route.ts
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, INV-1, INV-3, INV-4

**Problem:** Every student is stored as Illinois (story 1.1) but no parent can pick or change a state, and no screen says which state a student is in.

**Approach:** Take an optional `state` when a student is created (web form and `POST /api/v1/students`, default `IL`), add a parent-only students page where a parent changes each student's state, and name the state on the dashboard and the report screen. Illinois is the only choice until story 2.1.

## Boundaries & Constraints

**Always:** INV-1 the printed Illinois log, the PDF and every `/api/v1` field stay as before; the dashboard changes only by the state name. INV-3 `POST /api/v1/students` without `state` behaves exactly as today. INV-4 a student always holds exactly one supported state. A state change touches only `users.state`; trips are never rewritten. Only the parent who owns a student can change it. State names come from the rule set (`getStateRules(code).name`), never a literal.

**Never:** Michigan's rule set or any second state (2.1). Public pages or the brand mark (3.1, 3.2). A state on parents, a parent-level default, or a state on registration. A new `/api/v1` endpoint for changing state (web only per AD-7). Hand-written SQL or a schema change. New dependencies or new UI libraries.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-07 | Web add student | Parent submits the form with state Illinois | Student saved with `IL`; redirect to dashboard as today | No error expected |
| E01-REQ-07 | API add student with state | `POST /api/v1/students` `{name,email,password,state:"IL"}` | 201 `{id,name,email,state:"IL"}` | No error expected |
| E01-REQ-08 | API add student, no state | Body without `state` (iOS 1.0) | 201; saved with `IL` | No error expected |
| E01-REQ-09 | Unsupported state on create | `state: "ZZ"`, `"il"`, `5` or `""` | No student created | 400 `validation_error` with `fields.state`; web form shows the message under the state field |
| E01-REQ-10 | Parent changes state | Parent owns student with 2 trips; submits `IL` | `users.state` saved; trip count and contents unchanged; page shows the saved state | No error expected |
| E01-REQ-10 | Change for another family's student | Parent submits another parent's student id | Nothing changes | Form error "Student not found." |
| E01-REQ-10 | Unsupported state on change | `ZZ` | Nothing changes | Form error under the state field |
| E01-REQ-10 | Non-parent calls the action | Student session | Nothing changes | "Unauthorized." form error, `web.forbidden` security event |
| E01-REQ-11 | Dashboard and report screen | IL student selected | Both screens show "Illinois" taken from the rule set | No error expected |
| INV-1 | Printed log, PDF, API | IL student | HTML log container, PDF tree and report JSON equal the 1.1 fixtures | No error expected |

</intent-contract>

## Code Map

- `src/lib/states/rules.ts` -- `isStateCode`, `getStateRules(code).name`; `stateCodes` lives in `src/db/schema.ts`. Use these for validation and the option list.
- `src/services/accounts.ts` -- `AccountInput` gains optional `state`; `createStudent` validates it (missing, `undefined` or `null` → `'IL'`; anything not `isStateCode` → `ValidationError('Choose a supported state.', { state: ... })`) and inserts it. Add `setStudentState(parentId, studentId, state)`: validate, `assertParentOwnsStudent`, update `users.state` for that student id only, return the updated `StudentSummary`. `registerParent` ignores `state`.
- `src/app/api/v1/students/route.ts` -- body already passed to `createStudent`; update the POST doc comment to name optional `state`. No other change.
- `src/app/(app)/students/new/add-student-form.tsx`, `actions.ts` -- add a state `<select name="state">` (native, styled like the inputs; label "State"), default `IL`, options from `stateCodes` with rule-set names; pass `formData.get('state')`; `AddStudentState.errors.state`.
- `src/app/(app)/students/page.tsx` (new) -- parent-only (non-parents redirect to `/dashboard`, like settings). Lists `listStudents(parentId)`: name, email and a state form per student. Links to `/students/new`.
- `src/app/(app)/students/state-form.tsx` (new, client) -- one student's form: hidden `studentId`, state select, Save button, `useActionState`, shows field or form error and a "Saved." line on success.
- `src/app/(app)/students/actions.ts` (new) -- `'use server'` `changeStudentStateAction(prev, formData)`: parent check (mirror `addStudentAction`, including the `web.forbidden` event), call `setStudentState`, map `ValidationError` fields and `NotFoundError` to form errors, `revalidatePath` for `/students` and `/dashboard` on success.
- `src/app/(app)/app-nav.tsx` -- parent-only "Students" link to `/students` beside Settings, desktop and mobile menus.
- `src/app/(app)/dashboard/page.tsx` -- show `report.stateName` in the Progress card (e.g. a muted line under the heading). The report already carries it.
- `src/app/(app)/report/page.tsx` -- show the state name in the on-screen header (the `print:hidden` block above `DrivingLog`), from `getStudentStateRules(studentId).name`. Do not touch `driving-log.tsx`: the printed log already names the state in its form reference.
- `src/lib/states/__fixtures__/illinois-dashboard.json`, `src/lib/states/illinois.test.ts` -- the dashboard fixture gains only the state-name element; the HTML, PDF and report fixtures must not change.
- `tests/e2e/core-journey.spec.ts` -- existing journey; read it for selectors and the seeded parent before writing the new spec.
- `node_modules/next/dist/docs/` -- read the Server Actions / forms and `revalidatePath` guides before writing the page and action (Next.js 16).

## Tasks & Acceptance

**Execution:**
- [ ] `src/services/accounts.ts` -- optional `state` on create; `setStudentState` -- one place for the rule, shared by web and API.
- [ ] `src/services/accounts.test.ts` -- create with `IL`, without state, with `ZZ`/`il`/`5`/`""` (400, no row); `setStudentState` saves, keeps trips (count and rows), refuses another family's student (NotFoundError), refuses `ZZ`.
- [ ] `src/app/api/v1/students/route.ts`, `route.test.ts` -- doc comment; tests for `state: "IL"`, no state, `state: "ZZ"` (400 `validation_error` with `fields.state`, no student created).
- [ ] `src/app/(app)/students/new/actions.ts`, `add-student-form.tsx`, `actions.test.ts` -- state field and test that the chosen state is saved and an unsupported one returns `errors.state`.
- [ ] `src/app/(app)/students/actions.ts`, `actions.test.ts` (new) -- change action and tests: success, other family's student, unsupported state, non-parent.
- [ ] `src/app/(app)/students/page.tsx`, `state-form.tsx` (new) -- the students page.
- [ ] `src/app/(app)/app-nav.tsx` -- Students link for parents.
- [ ] `src/app/(app)/dashboard/page.tsx`, `src/app/(app)/report/page.tsx` -- name the state.
- [ ] `src/lib/states/__fixtures__/illinois-dashboard.json`, `src/lib/states/illinois.test.ts` -- regenerate only the dashboard fixture; add assertions that the dashboard and the report screen header contain the rule set's name.
- [ ] `tests/e2e/students-state.spec.ts` (new) -- parent adds a student with Illinois, opens Students, saves the state, sees trips unchanged and "Illinois" on dashboard and report.

**Acceptance Criteria:**
- E01-REQ-07: WHEN a parent adds a student on the web choosing Illinois, the students page shall show that student with Illinois.
- E01-REQ-10: WHEN a parent saves a student's state on the students page, the page shall show the saved state and the student's trips list shall show the same trips as before.
- E01-REQ-11: WHILE an Illinois student is selected, the dashboard and the report screen shall show "Illinois".
- INV-1: The printed Illinois log, the PDF and `GET /api/v1/report` shall equal the story 1.1 fixtures.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

- **Where "the students page" is.** No `/students` page exists today (only `/students/new`), and AD-7 names one. A small parent-only `/students` list is the page; the nav gets a Students link beside Settings. The header student selector stays as it is.
- **Native select.** The add-student form uses native styled inputs, and `src/components/ui/` has no select. A native `<select>` styled like those inputs matches the page and adds no component.
- **One option until 2.1.** Options come from `stateCodes`, so Michigan appears when 2.1 adds it to the list, with no form change.
- **The log names the state on screen, not in print.** The printed log already reads "Illinois Secretary of State — DSD X 152.4", and INV-1 holds its markup fixed. The state name goes in the screen-only header.
- **Dashboard fixture.** Regenerate it with the harness, then check that the diff against the 1.1 fixture is the state-name element alone.

## Verification

**Commands:**
- `npx vitest --run` -- expected: all pass, including new service, route, action and fixture tests.
- `npx tsc --noEmit` -- expected: clean.
- `AUTH_SECRET=x DATABASE_URL=file:/tmp/ci-build.db npm run build` -- expected: success.
- `npm run lint` -- expected: no new errors in touched files.
- `npm run test:e2e` -- expected: passes in CI (no browser binaries in this workspace).
