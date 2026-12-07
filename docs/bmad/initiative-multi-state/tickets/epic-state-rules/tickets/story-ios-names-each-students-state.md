---
id: 3
type: story
title: "iOS names each student's state"
parent: epic-state-rules
covers: [E01-REQ-12, E01-REQ-13]
okrs: []
invariants: [INV-1, INV-3]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - john-telford/student-driver-log-ios DriverLogKit/Sources/DriverLogKit/Models/Report.swift
  - john-telford/student-driver-log-ios DriverLogKit/Sources/DriverLogKit/Models/Me.swift
  - john-telford/student-driver-log-ios StudentDriverLog/StudentDriverLog/Features/Report/ReportScreen.swift
  - john-telford/student-driver-log-ios StudentDriverLog/StudentDriverLog/Features/Dashboard/ProgressCard.swift
after: [1]
refined: true
hitl: true
risk: low
repo: john-telford/student-driver-log-ios
---

# iOS names each student's state

## Description

The iOS counterpart of S1 and the "state shown" half of S2. DriverLogKit decodes `state` and `stateName` on `GET /report`, and `state` on `GET /me` and `GET /students`, all as optional. The dashboard's progress card says "Illinois requirements" under its heading, and the report screen's header lines add "State: Illinois", as the website does after S1 and S2. Against a server without the fields, both screens look as they do today. Built in `john-telford/student-driver-log-ios`, stacked on iOS PR #1.

## Notes

- Carved on 2026-12-07 from E04 stories 4-1 and 4-2, which John approved on 2026-12-06 ("Yes on all of those"), when E04 was folded into each epic so web and iOS move in lockstep.

## Requirements

- **E01-REQ-12 — iOS names the state:** The iOS dashboard and report screens shall name the student's state, as the website's dashboard and log do.
- **E01-REQ-13 — iOS on an older server:** IF a response lacks the new state fields, THEN the iOS app shall show today's screens.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-3`
- Must not change: iOS behaviour against today's server; no new package dependencies; no hand edits to `project.pbxproj`.
- Non-goal: form name, log columns, milestones and disclaimer from the server; for Illinois they are unchanged, so they move with Michigan (E02 S3).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-12 | Report JSON with `stateName: "Illinois"` | Progress card reads "Illinois requirements" | RunSomeTests + RenderPreview |
| E01-REQ-12 | Student identity with `state: "IL"` | Report header lines are Student, State: Illinois, Printed | RunSomeTests |
| E01-REQ-13 | Report and `/me` JSON from today's server | Decodes; no state line on either screen | RunSomeTests |

Verify: On John's Mac, `scripts/verify.sh --clean --app` passes, and an Illinois student shows "Illinois requirements" on the dashboard and "State: Illinois" on the report against PR #104's preview.
