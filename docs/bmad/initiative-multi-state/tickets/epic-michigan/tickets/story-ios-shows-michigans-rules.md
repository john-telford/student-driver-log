---
id: 3
type: story
title: "iOS shows Michigan's rules"
parent: epic-michigan
covers: [E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15]
okrs: []
invariants: [INV-1, INV-2, INV-3]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - john-telford/student-driver-log-ios DriverLogKit/Sources/DriverLogKit/Models/Report.swift
  - john-telford/student-driver-log-ios StudentDriverLog/StudentDriverLog/Features/Report/ReportTable.swift
after: [1, 2]
refined: true
hitl: true
risk: medium
repo: john-telford/student-driver-log-ios
---

# iOS shows Michigan's rules

## Description

The iOS counterpart of S1 and S2. `Report` decodes `formName`, `formReference`, `nightDefinition`, `milestones` and `logForm` as optional. The report screen takes the form name, reference and columns from the response; the dashboard shows each milestone; the trip preview disclaimer and the trip form's night guidance follow the student's state; Michigan joins the add-student picker. Without the fields, the app shows today's Illinois screens.

## Notes

- Carved on 2026-12-07 from E04 stories 4-1 and 4-2, which John approved on 2026-12-06 ("Yes on all of those"), when E04 was folded into each epic so web and iOS move in lockstep.

## Requirements

- **E02-REQ-10 — iOS form name:** The iOS report screen shall show the form name and reference from the report response.
- **E02-REQ-11 — iOS log columns:** WHEN the report response includes log columns, the iOS report table shall draw those columns in order.
- **E02-REQ-12 — iOS milestones:** WHEN the report response includes more than one milestone, the iOS dashboard shall show progress toward each milestone.
- **E02-REQ-13 — iOS disclaimer:** The iOS trip preview disclaimer shall name the student's state.
- **E02-REQ-15 — iOS night guidance:** WHEN a user logs a Michigan student's trip in the iOS app, the trip form shall show Michigan's night definition.
- **E02-REQ-14 — iOS Michigan picker:** The iOS add-student picker shall offer Michigan.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-3`
- Must not change: iOS behaviour against a server without the fields; no new package dependencies; no hand edits to `project.pbxproj`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-10 | Michigan report fixture | Header shows Michigan's form name and reference | RunSomeTests |
| E02-REQ-11 | Fixture with seven Michigan columns | Table draws seven columns in order | RunSomeTests + RenderPreview |
| E02-REQ-12 | Fixture with two milestones | Two progress cards, Segment 2 first | RunSomeTests + RenderPreview |
| E02-REQ-13, E02-REQ-15 | Michigan fixture | Disclaimer names Michigan; night guidance shown | Microcopy test + RenderPreview |
| E02-REQ-14 | Parent adds a Michigan student | Request body has `state: "MI"` | RunSomeTests |
| INV-1 | Illinois fixture and a fixture without the fields | Illinois form name, disclaimer and nine columns, as today | RunSomeTests |

Verify: On John's Mac, `scripts/verify.sh --clean --app` passes, and a Michigan test student shows Michigan's screens in the simulator against E02's web preview.
