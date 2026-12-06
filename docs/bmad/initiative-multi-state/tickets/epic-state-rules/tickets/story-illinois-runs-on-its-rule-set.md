---
id: 1
type: story
title: "Illinois runs on its rule set"
parent: epic-state-rules
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - src/services/report.ts
  - src/db/schema.ts
  - src/app/(app)/report/page.tsx
  - src/app/api/report/pdf/document.tsx
after: []
refined: false
hitl: false
risk: medium
---

# Illinois runs on its rule set

## Description

Adds `users.state`, backfills existing students to Illinois, and moves the Illinois requirements and DSD X 152.4 layout into `src/lib/states/illinois.ts`. The report service, dashboard, HTML log, PDF and `/api/v1` read the rule set; Illinois families see no change.

## Requirements

- **E01-REQ-01 — Student state stored:** The app shall store one supported state code on each student account.
- **E01-REQ-02 — Backfill:** WHEN the state migration runs, the migration shall set every existing student's state to Illinois.
- **E01-REQ-03 — Requirements from the rule set:** WHEN the app builds a student's report, the report service shall take the requirements from that student's rule set.
- **E01-REQ-04 — Log from the rule set:** WHEN the app renders a student's HTML or PDF log, the renderer shall use the header, columns and signatures from that student's rule set.
- **E01-REQ-05 — Report API fields:** WHEN a client calls `GET /api/v1/report`, the API shall also return state, form, night definition, milestones and log columns.
- **E01-REQ-06 — State on accounts:** WHEN a client calls `GET /api/v1/me` or `GET /api/v1/students`, the API shall include each student's state.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Illinois unchanged), `INV-2` (one source of truth), `INV-3` (additive API), `INV-4` (one state per student), `INV-5` (cited rules), `INV-6` (existing students start in Illinois)
- Must not change: the per-trip 0–600 minute limit, trip fields, and every existing `/api/v1` field name and type.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| INV-1 | Illinois student with seeded trips | Dashboard numbers, HTML log, PDF text and report JSON equal fixtures captured before the change | Vitest fixture tests + Playwright |
| E01-REQ-02 | Migration on a copy of the local DB with students and parents | Every student has `IL`; every parent has no state | Vitest on migrated DB |
| E01-REQ-05 | `GET /api/v1/report` as an Illinois student | Old fields unchanged; adds `state: "IL"`, `formName`, `nightDefinition: null`, one milestone 3000/600, `logForm.columns` with nine keys | Route test |
| E01-REQ-06 | `GET /me` as a student; `GET /students` as a parent | Each student row has `state` | Route test |
| INV-2 | `grep` for 3000, 600, "50-Hour", "DSD X" in `src/` outside `src/lib/states/` | No match in screens or services | CI script or unit test |

Verify: Log in as an Illinois test student and see the dashboard and printed log unchanged, while `/api/v1/report` now includes `"state": "IL"`.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-state-rules/epic-state-rules.md, section Requirements
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-1, AD-2, AD-3, AD-4, AD-5)
