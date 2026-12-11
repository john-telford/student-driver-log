---
id: 2
type: story
title: "Parents choose a student's state"
parent: epic-state-rules
covers: [E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-16]
okrs: []
invariants: [INV-1, INV-3, INV-4]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - src/services/accounts.ts
  - src/app/(app)/students/new/add-student-form.tsx
  - src/app/api/v1/students/route.ts
after: [1]
refined: true
hitl: false
risk: low
---

# Parents choose a student's state

## Description

The add-student form and `POST /api/v1/students` take a state, a parent can change it on the students page or through `PATCH /api/v1/students/{id}`, and the dashboard and log name it. Until E02 lands, Illinois is the only choice.

## Requirements

- **E01-REQ-07 — Choose state on create:** WHEN a parent adds a student on the web or through `POST /api/v1/students`, the app shall save the chosen supported state.
- **E01-REQ-08 — Default state:** IF an add-student request names no state, THEN the app shall save Illinois.
- **E01-REQ-09 — Unsupported state:** IF a request names an unsupported state, THEN the app shall reject it with the existing validation error.
- **E01-REQ-10 — Change state:** WHEN a parent changes a student's state on the web, the app shall save the new state and keep every trip.
- **E01-REQ-11 — State shown:** The dashboard and the log shall name the student's state.
- **E01-REQ-16 — Change state by API:** WHEN a parent sends a supported state to `PATCH /api/v1/students/{id}` for their own student, the API shall save it and keep every trip.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Illinois unchanged), `INV-3` (additive API), `INV-4` (one state per student)
- Must not change: `POST /api/v1/students` without `state` keeps today's behaviour (iOS 1.0 sends no state).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-07 | Parent adds a student choosing Illinois | Student saved with `IL` | Playwright + service test |
| E01-REQ-08 | `POST /api/v1/students` with no `state` | 201; student saved with `IL` | Route test |
| E01-REQ-09 | `POST /api/v1/students` with `state: "ZZ"` | 400 with the existing error shape; no student created | Negative route test |
| E01-REQ-10 | Parent changes a student's state | New state saved; trip count unchanged | Service test + Playwright |
| E01-REQ-11 | Student dashboard and log | State name visible on both | Playwright |
| E01-REQ-16 | `PATCH /api/v1/students/{id}` with `IL`, `ZZ`, another family's id, a student token | 200 with the student and trips kept; 400 on `fields.state`; 404; 403 | Route test |

Verify: As a parent, add a student, change their state on the students page, and see their trips kept and the state named on the dashboard and log.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-state-rules/epic-state-rules.md, section Requirements
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-4, AD-7)
