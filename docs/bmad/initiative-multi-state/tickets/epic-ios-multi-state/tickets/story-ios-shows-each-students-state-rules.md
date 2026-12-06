---
id: 1
type: story
title: "iOS shows each student's state rules"
parent: epic-ios-multi-state
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-07]
okrs: []
invariants: [INV-1, INV-2, INV-3]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
after: [epic-michigan, epic-state-neutral-site]
refined: false
hitl: true
risk: medium
---

# iOS shows each student's state rules

## Description

`Report` in DriverLogKit decodes the new report fields as optional. The report screen, report table, progress cards and trip preview read them, and fall back to today's Illinois copy and nine columns when they are absent. The login shield is replaced with the E03 mark.

## Requirements

- **E04-REQ-01 — Form name from the server:** The iOS report screen shall show the form name and reference from the report response.
- **E04-REQ-02 — Log columns from the server:** WHEN the report response includes log columns, the iOS report table shall draw those columns in order.
- **E04-REQ-03 — Milestones:** WHEN the report response includes more than one milestone, the iOS dashboard shall show progress toward each milestone.
- **E04-REQ-04 — Disclaimer:** The trip preview disclaimer shall name the student's state from the report response.
- **E04-REQ-05 — Older server:** IF the report response lacks the new fields, THEN the iOS app shall show today's Illinois layout and copy.
- **E04-REQ-07 — Brand mark:** The iOS login screen shall show the brand mark chosen in E03.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-3`
- Must not change: iOS behaviour against today's server (E04-REQ-05); no new package dependencies; no hand edits to `project.pbxproj`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01 | Report fixture with `formName` for Michigan | Report header shows "Michigan Supervised Driving Log" | RunSomeTests |
| E04-REQ-02 | Fixture with seven Michigan column keys | Table draws seven columns in order | RunSomeTests + RenderPreview |
| E04-REQ-03 | Fixture with two milestones | Two progress cards, Segment 2 first | RunSomeTests + RenderPreview |
| E04-REQ-04 | Michigan fixture | Disclaimer names Michigan | Microcopy test |
| E04-REQ-05 | Fixture without the new fields | Illinois form name, disclaimer and nine columns, as today | RunSomeTests |
| E04-REQ-07 | Login screen | New mark; no Illinois shield | RenderPreview reviewed by John |

Verify: On John's Mac, `scripts/verify.sh --clean --app` passes, and a Michigan test student shows Michigan's screens in the simulator.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-ios-multi-state/epic-ios-multi-state.md, section Requirements
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-8)
- ios — john-telford/student-driver-log-ios, docs/bmad/planning-artifacts/architecture.md
