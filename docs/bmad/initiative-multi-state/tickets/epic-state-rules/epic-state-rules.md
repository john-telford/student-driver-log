---
type: epic
title: "State rules come from one rule set per state"
parent: initiative-multi-state
covers: [CAP-1, CAP-4]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6]
sources:
  - docs/bmad/initiative-multi-state/initiative-multi-state.md
companions:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
refined: true
risk: medium
---

# State rules come from one rule set per state

## Description

Today the Illinois 50/10-hour requirement and the DSD X 152.4 log are hardcoded in the report service, the dashboard, the HTML log and the PDF. This epic gives each student a state, moves Illinois into the first rule set, and makes every surface and the `/api/v1` report read the student's rule set. Nothing changes for Illinois families. Ships as two pull requests reviewed together: S1 and S2 in the web repository (PR #104), S3 and S4 in `john-telford/student-driver-log-ios`.

## Outcome

A parent can see and set each student's state, and every requirement and log layout comes from that state's rule set.

## Invariants

- **INV-1 — Illinois unchanged:** IF a student's state is Illinois, THEN the app shall show the same requirements, log columns, PDF and API values as before this initiative.
- **INV-2 — One source of truth:** Every requirement, form name and log layout shall come from the student's state rule set.
- **INV-3 — Additive API:** IF a `/api/v1` response changes, THEN the change shall add fields and keep every existing field and meaning.
- **INV-4 — Every student has one state:** Every student account shall have exactly one supported state.
- **INV-5 — Cited rules:** Each state rule set shall cite its official sources and the date the rules were checked.
- **INV-6 — Existing students start in Illinois:** The state migration shall set every existing student's state to Illinois.

## Requirements

- **E01-REQ-01 — Student state stored:** The app shall store one supported state code on each student account.
- **E01-REQ-02 — Backfill:** WHEN the state migration runs, the migration shall set every existing student's state to Illinois.
- **E01-REQ-03 — Requirements from the rule set:** WHEN the app builds a student's report, the report service shall take the requirements from that student's rule set.
- **E01-REQ-04 — Log from the rule set:** WHEN the app renders a student's HTML or PDF log, the renderer shall use the header, columns and signatures from that student's rule set.
- **E01-REQ-05 — Report API fields:** WHEN a client calls `GET /api/v1/report`, the API shall also return state, form, night definition, milestones and log columns.
- **E01-REQ-06 — State on accounts:** WHEN a client calls `GET /api/v1/me` or `GET /api/v1/students`, the API shall include each student's state.
- **E01-REQ-07 — Choose state on create:** WHEN a parent adds a student on the web or through `POST /api/v1/students`, the app shall save the chosen supported state.
- **E01-REQ-08 — Default state:** IF an add-student request names no state, THEN the app shall save Illinois.
- **E01-REQ-09 — Unsupported state:** IF a request names an unsupported state, THEN the app shall reject it with the existing validation error.
- **E01-REQ-10 — Change state:** WHEN a parent changes a student's state on the web, the app shall save the new state and keep every trip.
- **E01-REQ-11 — State shown:** The dashboard and the log shall name the student's state.
- **E01-REQ-12 — iOS names the state:** The iOS dashboard and report screens shall name the student's state, as the website's dashboard and log do.
- **E01-REQ-13 — iOS on an older server:** IF a response lacks the new state fields, THEN the iOS app shall show today's screens.
- **E01-REQ-14 — iOS state picker:** WHEN a parent adds a student in the iOS app, the add-student screen shall let the parent choose a supported state and send it.
- **E01-REQ-15 — iOS students list:** Account's Students section shall show each student's state.
- **E01-REQ-16 — Change state by API:** WHEN a parent sends a supported state to `PATCH /api/v1/students/{id}` for their own student, the API shall save it and keep every trip.
- **E01-REQ-17 — iOS change state:** WHEN a parent picks a state for a student in Account's Students section, the iOS app shall send it and show the saved state.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Illinois runs on its rule set: column, backfill, rule set, report, dashboard, HTML log, PDF and API fields | E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06 | INV-1, INV-2, INV-3, INV-4, INV-5, INV-6 | — |
| **S2** | Parents choose and change a student's state on the web and the API | E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-16 | INV-1, INV-3, INV-4 | — |
| **S3** | iOS names each student's state on the dashboard and report (iOS repo) | E01-REQ-12, E01-REQ-13 | INV-1, INV-3 | — |
| **S4** | iOS parents choose a state when adding a student and change it later; Students list names it (iOS repo) | E01-REQ-14, E01-REQ-15, E01-REQ-17 | INV-3, INV-4 | — |

## Done when

- The Illinois dashboard, HTML log, PDF text and `/api/v1/report` payload match fixtures captured before the change (INV-1).
- `/api/v1/report`, `/me` and `/students` carry the new fields, and every existing API test passes unchanged (INV-3).
- A parent adds a student with a state and changes it later, on the web and in the iOS app.
- `npm test`, `npm run test:e2e` and `npm run build` pass on the epic branch.
- `scripts/verify.sh --clean --app` passes on the iOS epic branch on John's Mac, and the current iOS app (iOS PR #1) works against PR #104's preview.

## Boundaries

- Non-goal: Michigan's rule set and log layout (E02).
- Non-goal: copy on public pages and the brand mark (E03).
- Touch point: the Turso production migration runs on deploy after John merges; owner: epic-state-rules.

## References

- parent — docs/bmad/initiative-multi-state/initiative-multi-state.md, section Capabilities
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-1 to AD-7)
