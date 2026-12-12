---
id: 4
type: story
title: "Pendo records how families use the iOS app"
parent: epic-usage-insights
covers: [E04-REQ-21, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-30]
okrs: []
invariants: [INV-3, INV-7, INV-8]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - john-telford/student-driver-log-ios DriverLogKit/Sources/DriverLogKit/Models/Me.swift
  - john-telford/student-driver-log-ios StudentDriverLog/StudentDriverLog/Features/Account/AccountScreen.swift
after: [1, 2, 3]
refined: false
hitl: true
risk: high
repo: john-telford/student-driver-log-ios
---

# Pendo records how families use the iOS app

## Description

The iOS counterpart of S2 and S3. After John approves the dependency, he adds Pendo's iOS SDK in Xcode through Swift Package Manager. `Me` decodes `usageId`, `usageFamilyId` and `usageDataEnabled` as optional. When `/me` says usage data is on, the app starts a Pendo session with the hashes and metadata, with text collection and session replay off; when it says off, or the fields are missing, no session starts. Account gets the "Share usage data" switch for parents, saved through `PATCH /api/v1/account`. The privacy manifest and the App Store privacy answers list product interaction data. If S1 finds that Novus covers native iOS another way, this story follows that way instead.

## Requirements

- **E04-REQ-21 — iOS SDK:** The iOS app shall add Pendo's iOS SDK through Swift Package Manager only after John confirms the website sends only allowed data.
- **E04-REQ-22 — iOS start:** WHEN `GET /api/v1/me` reports usage data on, the iOS app shall start Pendo with the usage ID, family ID and metadata.
- **E04-REQ-23 — iOS off:** IF `GET /api/v1/me` reports usage data off or omits it, THEN the iOS app shall not start Pendo.
- **E04-REQ-24 — iOS no replay or text:** The iOS app shall run Pendo with text collection and session replay off.
- **E04-REQ-25 — iOS setting:** WHEN a parent changes usage data in Account, the iOS app shall save it through the API and apply it at once.
- **E04-REQ-26 — Store disclosures:** The iOS privacy manifest and App Store privacy answers shall list Pendo's product interaction data before release.
- **E04-REQ-30 — iOS notice:** WHEN a parent creates an account or first signs in on iOS without seeing the notice, the iOS app shall show it and record it.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-7`, `INV-8`
- Must not change: iOS behaviour against a server without the usage fields; no hand edits to `project.pbxproj`; no other new dependency.
- John's steps: approve the dependency, add the package in Xcode, update the App Store privacy answers, run `scripts/verify.sh --clean --app`.
- If John declines the SDK, this story ships only the Account switch and the app keeps its "no analytics" statement.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-21 | Package list, John's sign-off on S3 | Pendo SDK added through Swift Package Manager only, after John confirms the website is clean | Xcode project review |
| E04-REQ-30 | Parent signs up, or signs in without the notice | Notice shows once and is recorded through the API | XCTest |
| E04-REQ-22 | `/me` with usage data on | Session starts with the two hashes and metadata | RunSomeTests (mock client) |
| E04-REQ-23 | `/me` off; `/me` without the fields | No session starts | RunSomeTests |
| E04-REQ-24 | SDK options | Text collection and replay off | RunSomeTests + source scan |
| E04-REQ-25 | Parent flips the switch | PATCH sent; session stops or starts at once | RunSomeTests |
| E04-REQ-26 | Privacy manifest | Product interaction listed, not linked to identity, not tracking | Source scan + John's App Store Connect check |

Verify: on John's Mac `scripts/verify.sh --clean --app` passes, and the simulator starts no Pendo session with usage data off.
