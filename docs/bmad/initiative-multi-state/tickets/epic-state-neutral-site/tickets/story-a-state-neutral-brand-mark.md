---
id: 2
type: story
title: "A state-neutral brand mark"
parent: epic-state-neutral-site
covers: [E03-REQ-04]
okrs: []
invariants: [INV-1]
context:
  - src/app/(auth)/login/page.tsx
  - src/app/(public)/brand/page.tsx
  - design-system/readme.md
after: []
refined: true
hitl: true
risk: low
---

# A state-neutral brand mark

## Description

Replaces the "ILLINOIS 101" route marker on the login screen, the brand page and in the design system with the mark John picks. John picks the mark before the build starts; the build offers two or three options in the same road-sign style.

## Requirements

- **E03-REQ-04 — Brand mark:** The login screen and the brand page shall show the mark John picks in place of the Illinois route marker.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Illinois unchanged; the mark is branding, not the Illinois log)
- Must not change: the road-sign visual language in `design-system/`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-04 | `/login` and `/brand` | New mark shown; no Illinois shield | Playwright screenshot reviewed by John |

Verify: Open the login page and see the new mark.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-state-neutral-site/epic-state-neutral-site.md, section Requirements

## Notes

- Decision (John, 2026-12-07): the Illinois shield is replaced by a shield for the student's own state. Pages with no student signed in (login, brand) still need a choice when E03 is built.
