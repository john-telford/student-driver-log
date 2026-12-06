---
type: epic
title: "The iOS app follows each student's state"
parent: initiative-multi-state
covers: [CAP-4]
okrs: []
invariants: [INV-1, INV-2, INV-3]
sources:
  - docs/bmad/initiative-multi-state/initiative-multi-state.md
companions:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
after: [epic-michigan, epic-state-neutral-site]
refined: true
risk: medium
---

# The iOS app follows each student's state

## Description

The iOS app already reads requirement minutes from the server, but hardcodes the form name, an Illinois disclaimer, the nine-column report table and the Illinois shield. This epic makes those follow the report response, adds a state picker to the add-student screen, and updates the App Store listing draft. Built in `john-telford/student-driver-log-ios` as one pull request; its decisions go into that repo's `docs/bmad/planning-artifacts/prd.md` and `architecture.md`.

## Outcome

A Michigan student using the iOS app sees Michigan's milestones, form name and log columns, and a parent can add a Michigan student from the phone.

## Invariants

- **INV-1 — Illinois unchanged:** IF a student's state is Illinois, THEN the app shall show the same requirements, log columns, PDF and API values as before this initiative.
- **INV-2 — One source of truth:** Every requirement, form name and log layout shall come from the student's state rule set.
- **INV-3 — Additive API:** IF a `/api/v1` response changes, THEN the change shall add fields and keep every existing field and meaning.

## Requirements

- **E04-REQ-01 — Form name from the server:** The iOS report screen shall show the form name and reference from the report response.
- **E04-REQ-02 — Log columns from the server:** WHEN the report response includes log columns, the iOS report table shall draw those columns in order.
- **E04-REQ-03 — Milestones:** WHEN the report response includes more than one milestone, the iOS dashboard shall show progress toward each milestone.
- **E04-REQ-04 — Disclaimer:** The trip preview disclaimer shall name the student's state from the report response.
- **E04-REQ-05 — Older server:** IF the report response lacks the new fields, THEN the iOS app shall show today's Illinois layout and copy.
- **E04-REQ-06 — State picker:** WHEN a parent adds a student in the iOS app, the add-student screen shall let the parent choose a supported state.
- **E04-REQ-07 — Brand mark:** The iOS login screen shall show the brand mark chosen in E03.
- **E04-REQ-08 — App Store copy:** The App Store listing draft shall describe Illinois and Michigan support.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | iOS shows each student's state rules: report, dashboard, disclaimer, fallback, login mark | E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-07 | INV-1, INV-2, INV-3 | — |
| **S2** | iOS parents choose a state when adding a student; listing draft updated | E04-REQ-06, E04-REQ-08 | INV-3 | — |

## Done when

- `scripts/verify.sh --clean --app` passes on the epic branch tip on John's Mac.
- A Michigan test student shows Michigan's milestones, form name and seven columns in the simulator.
- Against a server without the new fields, the app shows today's Illinois screens.
- `docs/app-store/listing.md` describes both states.

## Boundaries

- Non-goal: in-app state change for an existing student; parents change it on the web.
- Non-goal: submitting the update to App Review; John does that.
- Touch point: App Store Connect listing text; John enters it; owner: epic-ios-multi-state.

## References

- parent — docs/bmad/initiative-multi-state/initiative-multi-state.md, section Capabilities
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-4, AD-5, AD-8)

## Notes

- Waits on iOS PR #1 because: S2's picker goes on the add-student screen that pull request adds.
- Assumption: new Swift files land in folders Xcode already syncs; any file needing a `project.pbxproj` change is listed for John to add in Xcode.
- Assumption: verification runs on John's Mac, since `verify.sh --app` needs Xcode.
