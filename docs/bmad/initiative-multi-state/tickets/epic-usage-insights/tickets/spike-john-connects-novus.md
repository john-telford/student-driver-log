---
id: 1
type: spike
title: "John connects Novus and we confirm what it covers"
parent: epic-usage-insights
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04]
okrs: []
invariants: [INV-7]
refined: false
hitl: true
risk: high
status: in-review
---

# John connects Novus and we confirm what it covers

## Description

John signs up for Novus, accepts its terms and connects only `john-telford/student-driver-log`. Claude never signs up, accepts terms or grants repository access. With the account connected, Claude reads Pendo's documentation and the Novus settings John shares, and records the facts the build stories rest on: whether Novus covers native iOS, whether text capture, session replay and IP address storage can be turned off, whether the beta terms allow production use, where usage data is stored and for how long. If Novus opens its own first pull request, Claude reviews it against INV-7 and records what it adds; nothing merges in this spike.

## Requirements

- **E04-REQ-01 — John connects Novus:** WHEN John signs up for Novus, John shall connect only the web repository before any build story starts.
- **E04-REQ-02 — iOS coverage found:** The spike shall record whether Novus covers native iOS apps, from Pendo's documentation and Novus's settings.
- **E04-REQ-03 — Privacy controls found:** The spike shall record whether text capture, session replay and IP address storage can be turned off.
- **E04-REQ-04 — Terms found:** The spike shall record whether Novus's beta terms allow production use, where usage data is stored, and how long.

## Invariants & Boundaries

- Binding invariants: `INV-7`
- Must not change: application code. This spike only records findings in the epic's notes.
- John's steps: sign up, accept terms, connect the web repository only, and share the settings pages or answers Claude asks for.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01 | Novus settings after John connects | Only the web repository is listed | John's screenshot or confirmation |
| E04-REQ-02 | Pendo docs, Novus settings | A yes or no on native iOS, with the source | Notes in the epic |
| E04-REQ-03 | Pendo subscription settings | Each control's state and where it is set | Notes in the epic |
| E04-REQ-04 | Novus terms, Pendo data pages | Production use, region and retention, each with a source | Notes in the epic |

Verify: the epic's notes answer E04-REQ-02 to E04-REQ-04 with a source for each, and John confirms the web repository is connected.

## Findings (2026-12-12)

| Requirement | Answer | Source |
| --- | --- | --- |
| E04-REQ-01 | Done. Novus is connected to the web repository only; it opened PR #105 there. | GitHub, 2026-12-12 |
| E04-REQ-02 | No. Novus names no frameworks and never mentions iOS. Native iOS needs Pendo's iOS SDK, outside Novus. | Novus FAQ and home page |
| E04-REQ-03 | Yes, all three. Text: excludeAllText in the agent config. IP and geolocation: one subscription setting. Replay: off until activated. John confirms the subscription's current state. | Pendo help articles |
| E04-REQ-04 | Unclear on production use: beta is "for evaluation or testing purposes only". Region: US by default (PR #105 targets data.pendo.io). Retention: not public; deletion 30 days after termination. John's decision 2026-12-12: "Yes, run it live". | Pendo Platform Terms 3(c), 12(d); Pendo global data hosting |

PR #105 is not merged in this spike. It sends names, emails and database ids for parents and students, which INV-7 forbids.
