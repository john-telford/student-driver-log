---
title: "iOS parents choose a state"
type: feature
ticket: 4
created: '2026-12-07'
status: in-review
route: quick
risk: low
review: quick
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
deferred: []
---

<intent-contract>

## Intent

**Traces:** E01-REQ-14, E01-REQ-15, INV-3, INV-4

**Problem:** A parent who adds a student in the iOS app can't choose a state, while the website's Add a Student can.

**Approach:** `SupportedState` in DriverLogKit lists the states the app offers (Illinois until epic 2). Add a Student gets a State picker, Illinois chosen to start, and `createStudent` sends `state` in `POST /api/v1/students`.

## Boundaries & Constraints

**Always:** registration's request is unchanged. The picker's list grows only in each epic's iOS PR, after the web side ships.

**Never:** changing a student's state in the app (no `/api/v1` endpoint for it, AD-7; John decides on parity). New dependencies.

</intent-contract>

## Delivery

Same iOS PR as story 3: john-telford/student-driver-log-ios#3.
