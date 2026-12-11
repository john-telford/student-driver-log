---
id: 4
type: story
title: "iOS parents choose a state"
parent: epic-state-rules
covers: [E01-REQ-14, E01-REQ-15, E01-REQ-17]
okrs: []
invariants: [INV-3, INV-4]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - john-telford/student-driver-log-ios DriverLogKit/Sources/DriverLogKit/Networking/AccountEndpoints.swift
  - john-telford/student-driver-log-ios StudentDriverLog/StudentDriverLog/Accounts/AddStudentView.swift
after: [3]
refined: true
hitl: true
risk: low
repo: john-telford/student-driver-log-ios
---

# iOS parents choose a state

## Description

The iOS counterpart of S2. The add-student screen from iOS PR #1 gains a state picker and sends `state` with `POST /api/v1/students`, and Account's Students section shows each student's state. The supported states are a list in DriverLogKit, so a new state reaches the app in that epic's iOS pull request. Illinois is the only choice until E02. Each Students row also lets the parent change that student's state, through `PATCH /api/v1/students/{id}` (S2).

## Notes

- 2026-12-07: John chose in-app state changes ("Add it to iOS"), so E01-REQ-17 and the PATCH route (E01-REQ-16) joined epic 1.
- Carved on 2026-12-07 from E04 stories 4-1 and 4-2, which John approved on 2026-12-06 ("Yes on all of those"), when E04 was folded into each epic so web and iOS move in lockstep.

## Requirements

- **E01-REQ-14 — iOS state picker:** WHEN a parent adds a student in the iOS app, the add-student screen shall let the parent choose a supported state and send it.
- **E01-REQ-15 — iOS students list:** Account's Students section shall show each student's state.
- **E01-REQ-17 — iOS change state:** WHEN a parent picks a state for a student in Account's Students section, the iOS app shall send it and show the saved state.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`
- Must not change: iOS behaviour against today's server, which ignores `state`; no new package dependencies; no hand edits to `project.pbxproj`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-14 | Parent adds a student choosing Illinois | Request body has `state: "IL"`; the new student shows as Illinois | RunSomeTests (Kit) |
| E01-REQ-15 | `GET /students` rows with `state` | Each Students row names its state | RenderPreview |
| E01-REQ-17 | Parent picks a state on a Students row | `PATCH /students/{id}` body is `{"state": "IL"}`; the row shows the saved state | RunSomeTests (Kit and app) |

Verify: A parent adds a student in the simulator against PR #104's preview and the website's Students page shows that student as Illinois.
