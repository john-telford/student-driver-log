---
id: 2
type: story
title: "Michigan families print the Michigan log"
parent: epic-michigan
covers: [E02-REQ-06, E02-REQ-07, E02-REQ-08]
okrs: []
invariants: [INV-1, INV-2]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - docs/bmad/initiative-multi-state/research-state-rules.md
  - src/app/(app)/report/page.tsx
  - src/app/api/report/pdf/document.tsx
after: [1]
refined: true
hitl: false
risk: medium
---

# Michigan families print the Michigan log

## Description

Gives Michigan's rule set its `logForm`: the seven columns of the Michigan Supervised Driving Log, its header, day and night subtotals, and the two parent sign-offs. The HTML log and the PDF draw it through the E01 column renderer.

## Requirements

- **E02-REQ-06 — Michigan log columns:** WHEN the app renders a Michigan student's log, the renderer shall use Michigan's seven log columns in the form's order.
- **E02-REQ-07 — Michigan log header:** The Michigan log shall show the form title, the teen's name and a blank line for the Level 1 license number.
- **E02-REQ-08 — Michigan totals and sign-offs:** The Michigan log shall show day and night subtotals and blank parent sign-offs for Segment 2 and the skills test.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Illinois unchanged), `INV-2` (one source of truth)
- Must not change: the Illinois HTML log and PDF fixtures from E01.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-06 | Michigan student with trips | Columns: Date, Lesson No., Day Hours, Night Hours, Weather Conditions, Supervisor's Initials, Notes | PDF text test + Playwright |
| E02-REQ-07 | Same | Title "Michigan Supervised Driving Log", teen's name, blank license line | PDF text test |
| E02-REQ-08 | Same | Day and night subtotals; two blank sign-offs naming Segment 2 and the skills test | PDF text test |
| INV-1 | Illinois student | E01 fixtures still match | Fixture test |

Verify: Download a Michigan test student's PDF and compare it side by side with the official Michigan log form.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-michigan/epic-michigan.md, section Requirements
- research — docs/bmad/initiative-multi-state/research-state-rules.md, section Michigan
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-5)

## Notes

- Decision (John, 2026-12-07): Lesson No. prints blank for handwriting; trips get no lesson field.
