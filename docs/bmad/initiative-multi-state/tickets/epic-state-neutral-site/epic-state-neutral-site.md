---
type: epic
title: "The website serves families in either state"
parent: initiative-multi-state
covers: [CAP-3, CAP-4]
okrs: []
invariants: [INV-1, INV-2]
sources:
  - docs/bmad/initiative-multi-state/initiative-multi-state.md
companions:
  - docs/bmad/initiative-multi-state/research-state-rules.md
after: [epic-michigan]
refined: true
risk: low
---

# The website serves families in either state

## Description

The public site, metadata, social image, login sign and project docs all say Illinois today. This epic rewrites them for Illinois and Michigan, makes the FAQ read each rule set, and replaces the Illinois route-marker shield with the mark John picks. Ships as a web pull request (S1, S2) and an iOS pull request (S3: the iOS login mark and the App Store listing), reviewed together.

## Outcome

A Michigan family landing on studentdriver.site sees that the tracker is for them, and the FAQ gives their state's rules.

## Invariants

- **INV-1 — Illinois unchanged:** IF a student's state is Illinois, THEN the app shall show the same requirements, log columns, PDF and API values as before this initiative.
- **INV-2 — One source of truth:** Every requirement, form name and log layout shall come from the student's state rule set.

## Requirements

- **E03-REQ-01 — Neutral metadata:** The site title, description, manifest and social image shall describe a permit-hours tracker for Illinois and Michigan.
- **E03-REQ-02 — FAQ per state:** WHEN a visitor reads the FAQ, the FAQ shall give each supported state's hour requirement and official link from its rule set.
- **E03-REQ-03 — Public pages:** The home, about, terms and privacy pages shall name both supported states.
- **E03-REQ-04 — Brand mark:** The login screen and the brand page shall show the mark John picks in place of the Illinois route marker.
- **E03-REQ-05 — Project docs:** README, SPEC.md, PROJECT-OVERVIEW.md, .claude/CLAUDE.md and docs/ shall describe multi-state support.
- **E03-REQ-06 — iOS brand mark:** The iOS login screen shall show the brand mark chosen in S2.
- **E03-REQ-07 — App Store copy:** The App Store listing draft shall describe Illinois and Michigan support.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Public pages, metadata, FAQ and docs name both states | E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-05 | INV-2 | — |
| **S2** | State-neutral brand mark on login and the brand page | E03-REQ-04 | INV-1 | — |
| **S3** | iOS login mark and App Store listing draft (iOS repo) | E03-REQ-06, E03-REQ-07 | INV-1 | — |

## Done when

- No page under `src/app/(public)` or metadata says the app is Illinois-only.
- The FAQ shows Illinois and Michigan requirements read from the rule sets.
- The login screen shows the new mark.
- `npm test`, `npm run test:e2e` and `npm run build` pass on the epic branch.

## Boundaries

- Non-goal: changing governing law in the terms; it stays Illinois.
- Touch point: the iOS login mark reuses the asset chosen here; owner: epic-ios-multi-state.

## References

- parent — docs/bmad/initiative-multi-state/initiative-multi-state.md, section Capabilities

## Notes

- Decision (John, 2026-12-07): the Illinois shield is replaced by a shield for the student's own state. Pages with no student signed in (login, brand) still need a choice when E03 is built.
