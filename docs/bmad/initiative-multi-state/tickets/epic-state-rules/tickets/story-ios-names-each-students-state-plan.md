---
title: "iOS names each student's state"
type: feature
ticket: 3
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

**Traces:** E01-REQ-12, E01-REQ-13, INV-1, INV-3

**Problem:** PR #104 names each student's state on the website and in `/api/v1/me`, `/api/v1/students` and `/api/v1/report`, but the iOS app shows none of it.

**Approach:** DriverLogKit decodes `state` on `Me` and `Student` and `state`/`stateName` on `Report` as optional fields that never fail a decode (AD-8). The dashboard's progress card says "Illinois requirements" under its heading, the report header gets a State line between Student and Printed, and Account's Students rows show email and state.

## Boundaries & Constraints

**Always:** an older server that sends no state leaves every screen as it is today. An unknown code shows as its code. Requirements and percents still come only from the server.

**Never:** form name, columns, milestones or disclaimer changes (iOS story 2-3). New dependencies. Hand edits to `project.pbxproj`.

</intent-contract>

## Delivery

iOS PR john-telford/student-driver-log-ios#3, stacked on iOS PR #1 (base `feat/app-review-accounts`), shared with story 4. Not built in the cloud session (no Swift toolchain). John runs `scripts/verify.sh --clean --app` before merge.
