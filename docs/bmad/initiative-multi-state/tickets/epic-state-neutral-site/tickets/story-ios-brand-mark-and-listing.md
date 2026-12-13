---
id: 3
type: story
title: "iOS brand mark and App Store listing"
parent: epic-state-neutral-site
covers: [E03-REQ-06, E03-REQ-07]
okrs: []
invariants: [INV-1]
context:
  - john-telford/student-driver-log-ios StudentDriverLog/StudentDriverLog/Login/LoginView.swift
  - john-telford/student-driver-log-ios docs/app-store/listing.md
after: [2]
refined: true
hitl: true
risk: low
repo: john-telford/student-driver-log-ios
---

# iOS brand mark and App Store listing

## Description

The iOS counterpart of S2, plus the App Store copy. The login screen's Illinois shield becomes the mark John picks in S2, and `docs/app-store/listing.md` names Illinois and Michigan and both log forms. John enters the listing in App Store Connect and submits the update to App Review.

## Notes

- Carved on 2026-12-07 from E04 stories 4-1 and 4-2, which John approved on 2026-12-06 ("Yes on all of those"), when E04 was folded into each epic so web and iOS move in lockstep.

## Requirements

- **E03-REQ-06 — iOS brand mark:** The iOS login screen shall show the brand mark chosen in S2.
- **E03-REQ-07 — App Store copy:** The App Store listing draft shall describe Illinois and Michigan support.

## Invariants & Boundaries

- Binding invariants: `INV-1`
- Must not change: no hand edits to `project.pbxproj`; a new image asset is added by John in Xcode if the asset catalog needs it.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-06 | Login screen, compact and regular | New mark; no Illinois shield | RenderPreview reviewed by John |
| E03-REQ-07 | `docs/app-store/listing.md` | Names Illinois and Michigan and both log forms | Review by John |

Verify: `scripts/verify.sh --clean --app` passes on John's Mac and the login previews show the new mark.
