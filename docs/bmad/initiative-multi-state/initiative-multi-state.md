---
type: initiative
title: "Families in Illinois and Michigan log hours against their own state's rules"
sources:
  - docs/bmad/initiative-multi-state/research-state-rules.md
companions:
  - docs/bmad/initiative-multi-state/research-state-rules.md
  - docs/bmad/initiative-multi-state/arch-multi-state.md
okrs: []
risk: medium
---

# Families in Illinois and Michigan log hours against their own state's rules

## Description

Student Driver Log is Illinois-only: the 50/10-hour requirement, the DSD X 152.4 log and the copy are hardcoded in the web app and partly in the iOS app. This initiative makes the state a property of each student, moves every state rule into one rule set per state, adds Michigan as the second state, and makes the public site and the iOS app state-neutral. Requested by John on 2026-12-06: "add new functionality to support multiple states with Michigan as the next state".

## Outcome

A parent picks Illinois or Michigan for each student, and the dashboard, the printable log and the iOS app show that state's requirements and log form, with Illinois families seeing no change.

## Capabilities

| ID | Capability | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | State rules as data: each student has a state, and requirements and the log come from that state's rule set. | E01 epic-state-rules | — |
| CAP-2 | Michigan: Michigan students track the 50/10-hour road-test requirement and the Segment 2 checkpoint, and print a Michigan supervised driving log. | E02 epic-michigan | — |
| CAP-3 | State-neutral web: the public site, brand mark and docs serve families in either state. | E03 epic-state-neutral-site | — |
| CAP-4 | iOS follows the student's state: progress, report table, form name and the add-student flow use the server's rule set. | E04 epic-ios-multi-state | — |

## Invariants

- **INV-1 — Illinois unchanged:** IF a student's state is Illinois, THEN the app shall show the same requirements, log columns, PDF and API values as before this initiative.
- **INV-2 — One source of truth:** Every requirement, form name and log layout shall come from the student's state rule set.
- **INV-3 — Additive API:** IF a `/api/v1` response changes, THEN the change shall add fields and keep every existing field and meaning.
- **INV-4 — Every student has one state:** Every student account shall have exactly one supported state.
- **INV-5 — Cited rules:** Each state rule set shall cite its official sources and the date the rules were checked.
- **INV-6 — Existing students start in Illinois:** The state migration shall set every existing student's state to Illinois.

## Done when

- An Illinois student's dashboard, HTML log, PDF and `/api/v1/report` match fixtures captured before the change (INV-1).
- A Michigan student's dashboard shows progress toward 50 hours with 10 at night, and the Segment 2 checkpoint.
- A Michigan student's log prints in the Michigan Supervised Driving Log layout, as HTML and PDF.
- A search of `src/` finds no requirement literal or state name outside `src/lib/states/` and copy that names both states (INV-2).
- The iOS app shows a Michigan student's requirements, form name and log columns from the server, and still works against a server without the new fields.

## Boundaries

- Non-goal: permit dates, age checks and holding-period rules (Michigan 3 and 6 months, Illinois 9 months).
- Non-goal: computing night time from sunset; night minutes stay user-entered (GPS is v1.5 scope).
- Non-goal: states beyond Illinois and Michigan.
- Non-goal: submitting or certifying hours for a family; the printed log leaves initials and signatures blank.
- Touch point: App Store listing text for the iOS app; John enters it in App Store Connect; owner: E04.
- Touch point: Turso production database migration runs on deploy after John merges; owner: E01.

## References

- research — docs/bmad/initiative-multi-state/research-state-rules.md
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md
- architecture — docs/bmad/planning-artifacts/architecture.md, section 6 REST API
- ios — https://github.com/john-telford/student-driver-log-ios, docs/bmad/planning-artifacts/prd.md (multi-state is "backend-first")

## Notes

- Decision: 2026-12-06 — Planned with BMAD v7.2.0 from John's fork (agentic-capacity overlay installed); Sofia wrote the initiative directly from the research, with no separate PRD, at personal-project stakes.
- Decision: 2026-12-06 — Epics follow John's workflow: story review before building, epic review at the end, one pull request per epic. E01 to E03 are web pull requests; E04 is an iOS pull request.
- Assumption: no OKRs; this is a personal project and the Done-when checks stand in for them.
- Assumption: a student's state defaults to Illinois in the add-student form, and the parent can change it later.
- Assumption: the terms and privacy pages keep Illinois governing law and add Michigan's Secretary of State to the not-affiliated line.
- Open question: Show Michigan's Segment 2 checkpoint, and which reading? SOS pages say 30 hours including 2 at night; the log form says 30 daytime plus 2 night. Owner: John.
- Open question: Michigan's Lesson No. column: leave it blank for handwriting, or add an optional lesson field to trips? Owner: John.
- Open question: What replaces the Illinois route-marker shield on the login screen and brand mark: a state-neutral mark, or the student's own state? Owner: John.
- Source conflict: SOS pages (30 hours including 2 night) versus the Michigan log form (30 daytime and 2 night) for Segment 2; see research-state-rules.md.
- Waits on iOS PR #1 because: E04's add-student state picker builds on the accounts screens in that open pull request.
