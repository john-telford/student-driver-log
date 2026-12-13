---
type: epic
title: "Michigan families track and print their hours"
parent: initiative-multi-state
covers: [CAP-2, CAP-4]
okrs: []
invariants: [INV-1, INV-2, INV-5]
sources:
  - docs/bmad/initiative-multi-state/initiative-multi-state.md
  - docs/bmad/initiative-multi-state/research-state-rules.md
companions:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - docs/bmad/initiative-multi-state/research-state-rules.md
after: [epic-state-rules]
refined: true
risk: medium
---

# Michigan families track and print their hours

## Description

Adds Michigan's rule set on top of E01: 50 hours with 10 at night before the Level 2 road test, the Segment 2 checkpoint, Michigan's night definition as guidance, and a log in the layout of the official Michigan Supervised Driving Log. Ships as a web pull request (S1, S2) and an iOS pull request (S3), reviewed together.

## Outcome

A Michigan parent picks Michigan for their teen, sees progress toward Segment 2 and the road test, and prints a log in Michigan's format.

## Invariants

- **INV-1 — Illinois unchanged:** IF a student's state is Illinois, THEN the app shall show the same requirements, log columns, PDF and API values as before this initiative.
- **INV-2 — One source of truth:** Every requirement, form name and log layout shall come from the student's state rule set.
- **INV-5 — Cited rules:** Each state rule set shall cite its official sources and the date the rules were checked.

## Requirements

- **E02-REQ-01 — Michigan selectable:** The app shall offer Michigan wherever a parent chooses a student's state.
- **E02-REQ-02 — Road-test requirement:** WHEN the app builds a Michigan student's report, the report service shall require 50 hours with 10 at night.
- **E02-REQ-03 — Segment 2 checkpoint:** WHEN the app builds a Michigan student's report, the report service shall include the Segment 2 checkpoint as an earlier milestone.
- **E02-REQ-04 — Milestones on the dashboard:** WHEN a rule set has more than one milestone, the dashboard shall show progress toward each milestone.
- **E02-REQ-05 — Night guidance:** WHEN a user logs or edits a Michigan student's trip, the trip form shall show Michigan's night definition.
- **E02-REQ-06 — Michigan log columns:** WHEN the app renders a Michigan student's log, the renderer shall use Michigan's seven log columns in the form's order.
- **E02-REQ-07 — Michigan log header:** The Michigan log shall show the form title, the teen's name and a blank line for the Level 1 license number.
- **E02-REQ-08 — Michigan totals and sign-offs:** The Michigan log shall show day and night subtotals and blank parent sign-offs for Segment 2 and the skills test.
- **E02-REQ-09 — Michigan sources:** The Michigan rule set shall cite MCL 257.310e, the Secretary of State pages and the log form, checked 2026-12-06.
- **E02-REQ-10 — iOS form name:** The iOS report screen shall show the form name and reference from the report response.
- **E02-REQ-11 — iOS log columns:** WHEN the report response includes log columns, the iOS report table shall draw those columns in order.
- **E02-REQ-12 — iOS milestones:** WHEN the report response includes more than one milestone, the iOS dashboard shall show progress toward each milestone.
- **E02-REQ-13 — iOS disclaimer:** The iOS trip preview disclaimer shall name the student's state.
- **E02-REQ-15 — iOS night guidance:** WHEN a user logs a Michigan student's trip in the iOS app, the trip form shall show Michigan's night definition.
- **E02-REQ-14 — iOS Michigan picker:** The iOS add-student picker shall offer Michigan.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Michigan rule set, state choice, multi-milestone dashboard, night guidance | E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-09 | INV-1, INV-2, INV-5 | — |
| **S2** | Michigan supervised driving log as HTML and PDF | E02-REQ-06, E02-REQ-07, E02-REQ-08 | INV-1, INV-2 | — |
| **S3** | iOS shows Michigan's rules: form name, columns, milestones, disclaimer, night guidance, picker (iOS repo) | E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15 | INV-1, INV-2, INV-3 | — |

## Done when

- A Michigan test student shows progress toward Segment 2 and toward 50/10 on the dashboard and in `/api/v1/report`.
- A Michigan test student's HTML log and PDF have Michigan's columns, header, subtotals and two blank sign-offs.
- The Illinois fixtures from E01 still pass (INV-1).
- `npm test`, `npm run test:e2e` and `npm run build` pass on the epic branch.
- A Michigan test student shows Michigan's milestones, form name and seven columns in the iOS simulator, and `scripts/verify.sh --clean --app` passes on John's Mac.

## Boundaries

- Non-goal: Michigan's age, holding-period and curfew rules.
- Non-goal: a lesson-tracking feature, unless John settles the Lesson No. question that way.

## References

- parent — docs/bmad/initiative-multi-state/initiative-multi-state.md, section Capabilities
- research — docs/bmad/initiative-multi-state/research-state-rules.md, section Michigan
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-2, AD-3, AD-5, AD-6)

## Notes

- Decision (John, 2026-12-07): the Segment 2 checkpoint is shown and uses the log form's reading, 30 daytime hours plus 2 night hours (stricter, so it meets both).
- Decision (John, 2026-12-07): Lesson No. prints blank for handwriting; trips get no lesson field.
- Assumption: the app's location and notes print in Michigan's Notes column, as "Highway · clear roads", until John settles Lesson No.
