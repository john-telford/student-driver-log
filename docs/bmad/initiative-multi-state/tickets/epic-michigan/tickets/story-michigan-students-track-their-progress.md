---
id: 1
type: story
title: "Michigan students track their progress"
parent: epic-michigan
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-09]
okrs: []
invariants: [INV-1, INV-2, INV-5]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - docs/bmad/initiative-multi-state/research-state-rules.md
  - src/app/(app)/dashboard/page.tsx
  - src/app/(app)/trips/new/trip-form.tsx
after: [epic-state-rules]
refined: true
hitl: false
risk: low
---

# Michigan students track their progress

## Description

Adds `src/lib/states/michigan.ts` with two milestones (Segment 2, then the road test) and Michigan's night definition. The state choice offers Michigan, the dashboard draws one progress card per milestone, and the trip forms show the night definition for Michigan students.

## Requirements

- **E02-REQ-01 — Michigan selectable:** The app shall offer Michigan wherever a parent chooses a student's state.
- **E02-REQ-02 — Road-test requirement:** WHEN the app builds a Michigan student's report, the report service shall require 50 hours with 10 at night.
- **E02-REQ-03 — Segment 2 checkpoint:** WHEN the app builds a Michigan student's report, the report service shall include the Segment 2 checkpoint as an earlier milestone.
- **E02-REQ-04 — Milestones on the dashboard:** WHEN a rule set has more than one milestone, the dashboard shall show progress toward each milestone.
- **E02-REQ-05 — Night guidance:** WHEN a user logs or edits a Michigan student's trip, the trip form shall show Michigan's night definition.
- **E02-REQ-09 — Michigan sources:** The Michigan rule set shall cite MCL 257.310e, the Secretary of State pages and the log form, checked 2026-12-06.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Illinois unchanged), `INV-2` (one source of truth), `INV-5` (cited rules)
- Must not change: the Illinois dashboard, which keeps its two cards and labels.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01 | Parent opens add-student and change-state | Illinois and Michigan offered | Playwright |
| E02-REQ-02 | Michigan student, 1860 min total, 180 night | Road-test milestone 3000/600; 62% and 30% | Service test |
| E02-REQ-03 | Same student | Segment 2 milestone met | Service test |
| E02-REQ-04 | Michigan dashboard | A card per milestone, Segment 2 first | Playwright |
| E02-REQ-05 | New trip for a Michigan student; for an Illinois student | Michigan text shown; nothing shown for Illinois | Playwright |
| E02-REQ-09 | Michigan rule set | `sources` lists the three citations with 2026-12-06 | Unit test |

Verify: Add a Michigan test student with a few trips and see two progress cards and the night definition on the trip form.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-michigan/epic-michigan.md, section Requirements
- research — docs/bmad/initiative-multi-state/research-state-rules.md, section Michigan
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-2, AD-3, AD-6)

## Notes

- Decision (John, 2026-12-07): the Segment 2 checkpoint is shown and uses the log form's reading, 30 daytime hours plus 2 night hours (stricter, so it meets both).
