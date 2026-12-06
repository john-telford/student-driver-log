---
id: 1
type: story
title: "Public pages serve both states"
parent: epic-state-neutral-site
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-05]
okrs: []
invariants: [INV-2]
context:
  - src/app/layout.tsx
  - src/app/manifest.ts
  - src/app/opengraph-image.tsx
  - src/app/(public)/faq/page.tsx
after: [epic-michigan]
refined: false
hitl: false
risk: low
---

# Public pages serve both states

## Description

Rewrites every Illinois-only line in metadata, the manifest, the social image, the public pages and the project docs. The FAQ's requirements section reads each state's rule set, so a new state needs no FAQ edit.

## Requirements

- **E03-REQ-01 — Neutral metadata:** The site title, description, manifest and social image shall describe a permit-hours tracker for Illinois and Michigan.
- **E03-REQ-02 — FAQ per state:** WHEN a visitor reads the FAQ, the FAQ shall give each supported state's hour requirement and official link from its rule set.
- **E03-REQ-03 — Public pages:** The home, about, terms and privacy pages shall name both supported states.
- **E03-REQ-05 — Project docs:** README, SPEC.md, PROJECT-OVERVIEW.md, .claude/CLAUDE.md and docs/ shall describe multi-state support.

## Invariants & Boundaries

- Binding invariants: `INV-2` (one source of truth)
- Must not change: the terms' governing law (Illinois).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01 | Page metadata and `/manifest.webmanifest` | Both states named; no "Illinois-only" phrasing | Playwright |
| E03-REQ-02 | `/faq` | Illinois 50/10 and Michigan 50/10 with Segment 2, each with its official link | Playwright |
| E03-REQ-03 | `/`, `/about`, `/terms`, `/privacy` | Both states named | Playwright |
| E03-REQ-05 | `grep -ri illinois` over docs | Remaining hits are rule-set facts or history | Review |

Verify: Share the site link in a message and see a preview that names both states, then open the FAQ and find Michigan's rules.

## References

- parent — docs/bmad/initiative-multi-state/tickets/epic-state-neutral-site/epic-state-neutral-site.md, section Requirements
