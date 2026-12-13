---
id: 3
type: story
title: "Pendo records how families use the website"
parent: epic-usage-insights
covers: [E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20]
okrs: []
invariants: [INV-7, INV-8]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - src/app/layout.tsx
  - src/app/(app)/layout.tsx
after: [1, 2]
refined: false
hitl: false
risk: high
status: in-progress
---

# Pendo records how families use the website

## Description

Novus opens a pull request that adds the Pendo web agent. Claude reviews it against the S2 contract and changes it so the agent starts with the usage payload only, runs without session replay or text capture, and does not load when the family's usage data is off or the browser sends Global Privacy Control. Public pages start it as an anonymous visitor. If Novus's pull request cannot be changed this way, Claude adds the agent by hand to the same rules, and the review notes why. A Playwright test signs in a seeded family and inspects every request to Pendo's hosts. Later Novus fix pull requests go through the same review and CI as any other.

## Requirements

- **E04-REQ-14 — Reviewed install:** The Pendo web agent shall reach main only through a reviewed pull request that meets INV-7.
- **E04-REQ-15 — Web start:** WHEN a signed-in page loads with usage data on, the website shall start Pendo with the usage ID, family ID and metadata.
- **E04-REQ-16 — Web off:** IF usage data is off for the account or the browser sends Global Privacy Control, THEN the website shall not load Pendo.
- **E04-REQ-17 — Public pages:** WHEN a visitor views a public page, the website shall start Pendo as an anonymous visitor.
- **E04-REQ-18 — No replay or text:** The website shall run Pendo without session replay and without text capture.
- **E04-REQ-19 — Payload test:** WHEN the e2e suite signs in a seeded family, no request to Pendo shall contain that family's names, emails or notes.
- **E04-REQ-20 — Novus pull requests:** A Novus pull request shall merge only after John's review and green CI, like any other pull request.

## Invariants & Boundaries

- Binding invariants: `INV-7`, `INV-8`
- Must not change: the S2 payload; a Novus pull request never merges without John's review and green CI.
- The Pendo key comes from the environment; John sets it in Vercel.
- Non-goal: in-app guides, feature flags and session replay.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-14 | Novus's pull request | Review notes show each change made to meet INV-7 | PR review |
| E04-REQ-15 | Seeded parent signs in with usage data on | Pendo starts with the two hashes and the metadata | Playwright |
| E04-REQ-16 | Usage data off; then Global Privacy Control on | No request to Pendo's hosts | Playwright |
| E04-REQ-17 | Visitor opens the home page | Pendo starts with no visitor ID | Playwright |
| E04-REQ-18, E04-REQ-19 | Seeded family with known names, emails and notes | No Pendo request body or URL contains them | Playwright |
| E04-REQ-20 | A Novus fix pull request | Same checks and review as any pull request | PR rules |

Verify: `npm run test:e2e` passes, including the payload test, and `npm run build` passes.
