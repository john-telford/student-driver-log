---
id: 2
type: story
title: "iOS parents choose a state"
parent: epic-ios-multi-state
covers: [E04-REQ-06, E04-REQ-08]
okrs: []
invariants: [INV-3]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
after: [1]
refined: false
hitl: true
risk: low
---

# iOS parents choose a state

## Description

The add-student screen from iOS PR #1 gains a state picker fed by the supported states and sends `state` with `POST /api/v1/students`. `docs/app-store/listing.md` is updated to name both states; John enters it in App Store Connect.

## Requirements

- **E04-REQ-06 — State picker:** WHEN a parent adds a student in the iOS app, the add-student screen shall let the parent choose a supported state.
- **E04-REQ-08 — App Store copy:** The App Store listing draft shall describe Illinois and Michigan support.

## Invariants & Boundaries

- Binding invariants: `INV-3`
- Must not change: iOS behaviour against today's server (E04-REQ-05); no new package dependencies; no hand edits to `project.pbxproj`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-06 | Parent adds a student choosing Michigan | Request body has `state: "MI"`; student shows as Michigan on the web | RunSomeTests + manual check |
| E04-REQ-08 | `docs/app-store/listing.md` | Description names Illinois and Michigan and both log forms | Review by John |

Verify: A parent adds a Michigan student in the simulator and sees that student as Michigan on the website.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-ios-multi-state/epic-ios-multi-state.md, section Requirements
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-8)
- ios — john-telford/student-driver-log-ios, docs/bmad/planning-artifacts/architecture.md
