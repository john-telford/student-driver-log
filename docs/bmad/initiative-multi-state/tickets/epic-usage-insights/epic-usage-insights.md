---
type: epic
title: "Novus shows how families use the app, without their personal data"
parent: initiative-multi-state
covers: [CAP-5]
okrs: []
invariants: [INV-3, INV-7, INV-8]
sources:
  - docs/bmad/initiative-multi-state/initiative-multi-state.md
companions:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
after: [epic-state-rules]
refined: false
risk: high
---

# Novus shows how families use the app, without their personal data

## Description

Adds Novus by Pendo, Pendo's product agent, so John can see where families get stuck and get fix pull requests from real usage. Novus connects to a GitHub repository, instruments the product through pull requests that engineers review, and sends usage to Pendo. Users include teen drivers, so a privacy contract comes first: Pendo receives a keyed hash for each account, the role, the state and the surface, and nothing a family typed. Ships as a web pull request (S2, S3) and an iOS pull request (S4), reviewed together, after John connects Novus (S1).

## Outcome

John sees which screens families use and where they drop off, on the website and in the iOS app, and parents control whether their family's usage is shared.

## Invariants

- **INV-3 — Additive API:** IF a `/api/v1` response changes, THEN the change shall add fields and keep every existing field and meaning.
- **INV-7 — No personal data to Pendo:** The app shall never send Pendo a name, an email, a database id, trip data, report contents or typed text.
- **INV-8 — Parent controls the family:** IF a parent turns usage data off, THEN no account in that family shall send usage to Pendo.

## Requirements

- **E04-REQ-01 — John connects Novus:** WHEN John signs up for Novus, John shall connect only the web repository before any build story starts.
- **E04-REQ-02 — iOS coverage found:** The spike shall record whether Novus covers native iOS apps, from Pendo's documentation and Novus's settings.
- **E04-REQ-03 — Privacy controls found:** The spike shall record whether text capture, session replay and IP address storage can be turned off.
- **E04-REQ-04 — Terms found:** The spike shall record whether Novus's beta terms allow production use, where usage data is stored, and how long.
- **E04-REQ-05 — Usage ID:** The app shall identify each account to Pendo only by a keyed hash of its account id.
- **E04-REQ-06 — Family ID:** The app shall group a family's accounts under a keyed hash of the parent's account id.
- **E04-REQ-07 — Allowed metadata:** The app shall send Pendo only the account role, the student's state and the surface, web or iOS, as metadata.
- **E04-REQ-08 — Excluded data:** The app shall never send Pendo names, emails, trip dates, minutes, locations, weather, notes, report contents or typed text.
- **E04-REQ-09 — Family setting:** WHEN a parent turns usage data on or off, the app shall save that choice for the whole family.
- **E04-REQ-10 — Default:** IF a parent has not chosen, THEN the app shall share usage for every account in the family, students included.
- **E04-REQ-11 — API fields:** The `GET /api/v1/me` response shall add `usageId`, `usageFamilyId` and `usageDataEnabled` for the signed-in account.
- **E04-REQ-12 — API setting:** WHEN a parent sends `usageDataEnabled` to `PATCH /api/v1/account`, the API shall save the family's choice.
- **E04-REQ-13 — Privacy policy:** The privacy policy shall name Pendo, list the data sent and excluded, describe the default and family setting, and show a new date.
- **E04-REQ-27 — Signup notice:** WHEN a parent signs up on the website, the app shall show that usage data is on for the whole family, with the off switch.
- **E04-REQ-28 — Existing families:** WHEN a parent who has not seen the notice signs in on the website, the app shall show the notice once and record it.
- **E04-REQ-29 — Notice before sharing:** IF a family's parent has not seen the notice, THEN no account in that family shall send usage to Pendo.
- **E04-REQ-14 — Reviewed install:** The Pendo web agent shall reach main only through a reviewed pull request that meets INV-7.
- **E04-REQ-15 — Web start:** WHEN a signed-in page loads with usage data on, the website shall start Pendo with the usage ID, family ID and metadata.
- **E04-REQ-16 — Web off:** IF usage data is off for the account or the browser sends Global Privacy Control, THEN the website shall not load Pendo.
- **E04-REQ-17 — Public pages:** WHEN a visitor views a public page, the website shall start Pendo as an anonymous visitor.
- **E04-REQ-18 — No replay or text:** The website shall run Pendo without session replay and without text capture.
- **E04-REQ-19 — Payload test:** WHEN the e2e suite signs in a seeded family, no request to Pendo shall contain that family's names, emails or notes.
- **E04-REQ-20 — Novus pull requests:** A Novus pull request shall merge only after John's review and green CI, like any other pull request.
- **E04-REQ-21 — iOS SDK:** The iOS app shall add Pendo's iOS SDK through Swift Package Manager only after John confirms the website sends only allowed data.
- **E04-REQ-22 — iOS start:** WHEN `GET /api/v1/me` reports usage data on, the iOS app shall start Pendo with the usage ID, family ID and metadata.
- **E04-REQ-23 — iOS off:** IF `GET /api/v1/me` reports usage data off or omits it, THEN the iOS app shall not start Pendo.
- **E04-REQ-24 — iOS no replay or text:** The iOS app shall run Pendo with text collection and session replay off.
- **E04-REQ-25 — iOS setting:** WHEN a parent changes usage data in Account, the iOS app shall save it through the API and apply it at once.
- **E04-REQ-26 — Store disclosures:** The iOS privacy manifest and App Store privacy answers shall list Pendo's product interaction data before release.
- **E04-REQ-30 — iOS notice:** WHEN a parent creates an account or first signs in on iOS without seeing the notice, the iOS app shall show it and record it.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | John signs up and connects Novus to the web repository; the findings settle iOS coverage, privacy controls and terms (spike) | E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04 | INV-7 | — |
| **S2** | Usage contract, family setting, API fields and privacy policy (web repo) | E04-REQ-05 to E04-REQ-13, E04-REQ-27 to E04-REQ-29 | INV-3, INV-7, INV-8 | — |
| **S3** | Pendo web agent from Novus's pull request, held to the contract, with a payload test (web repo) | E04-REQ-14 to E04-REQ-20 | INV-7, INV-8 | — |
| **S4** | Pendo iOS SDK, the Account setting and the App Store disclosures (iOS repo) | E04-REQ-21 to E04-REQ-26, E04-REQ-30 | INV-3, INV-7, INV-8 | — |

## Done when

- John has connected Novus to the web repository, and S1's findings are in this epic's notes.
- A seeded family's e2e run sends Pendo no name, email or note, and sends nothing with usage data off or Global Privacy Control on.
- The privacy policy names Pendo and lists the data sent and excluded.
- `npm test`, `npm run test:e2e` and `npm run build` pass on the epic branch.
- On John's Mac `scripts/verify.sh --clean --app` passes, and the simulator starts no Pendo session with usage data off.

## Boundaries

- Non-goal: Pendo in-app guides, feature flags, feedback and session replay. Each would show content to teens or record screens, so each needs its own story.
- Non-goal: sending Pendo anything to rank or profile individual teens.
- Touch point: Novus signup, its terms and repository access; John does these; owner: S1.
- Touch point: the hash secret, `USAGE_ID_SECRET`, and the Pendo key in Vercel; John sets them; owner: S2, S3.
- Touch point: App Store Connect privacy answers; John enters them; owner: S4.

## References

- parent — docs/bmad/initiative-multi-state/initiative-multi-state.md, section Capabilities
- architecture — docs/bmad/initiative-multi-state/arch-multi-state.md (AD-9)
- vendor — https://www.novus.ai/faq (Novus FAQ, read 2026-12-11)
- vendor — https://github.com/pendo-io/novus-plugin (Novus agent skills for Claude Code)
- vendor — https://github.com/pendo-io/pendo-mobile-sdk (Pendo iOS SDK, native iOS guide)
- vendor — https://www.pendo.io/legal/software-services-agreement (section 2.4, no-charge access)

## Notes

- Request (John via the dev channel, 2026-12-11): "Can you create a epic to add novus from pandemonium to the student driver app", corrected to Pendo. Plan only until he approves the stories.
- Finding (Novus FAQ, 2026-12-11): Novus is in free open beta; it supports GitHub, one repository per app at launch; it proposes changes only as pull requests and never merges; it runs Claude Code operated by Pendo and does not keep the source code. The FAQ names no frameworks and says nothing about native iOS.
- Finding (Pendo iOS SDK docs): a native iOS SDK exists, through Swift Package Manager, with SwiftUI support and a switch to turn off text collection. It lists Swift 5.7 or later; Swift 6 support is not stated.
- Finding (Pendo legal pages): the customer must get end-user consent. Section 2.4 of Pendo's 2022 services agreement says free or beta access "will not be used for production use". S1 checks Novus's own terms.
- Finding (Pendo privacy policy): Pendo's own service "is not intended for use by anyone under 18". That policy covers Pendo's own users, not customers' end users; S1 asks Pendo.
- Request (John via the dev channel, 2026-12-12): "Ok. It's setup on my repo." then "Pick up the Novus epic". Spike S1 picked up; build stories wait on John's story review and his four decisions.
- Finding S1 (GitHub, 2026-12-12): Novus is connected to john-telford/student-driver-log only. It opened PR #105 (branch novus/install-pendo) on 2026-12-12; the iOS repository has no Novus branch or pull request.
- Finding S1 (PR #105 review, head 2c9309c): it breaks INV-7. pendo.identify sends the database id, email, full name, parent id and account creation date of every signed-in parent and student. The agent loads on every page, with no family setting and no Global Privacy Control check, and text capture is not turned off. It also registers each build with Pendo from npm run build. It is mergeable with green CI; merging it would send real teen data to Pendo from production. Decision: do not merge; stories 2 and 3 replace its identify call and keep its install, build ID and reset-token URL transform.
- Finding S1 (Pendo help, data collection prevention): text capture is turned off in the agent config with excludeAllText; IP address and geolocation are turned off together under Subscription settings, Security and privacy; neither default is stated. Turning them off does not remove data already collected.
- Finding S1 (Pendo help, Session Replay privacy): replay stays off until someone picks a privacy level and presses Activate in Replay Settings; the install script can also turn it off.
- Finding S1 (Novus FAQ and home page, 2026-12-12): neither names a supported framework or mentions iOS or mobile. Native iOS would use Pendo's iOS SDK, outside Novus.
- Finding S1 (Pendo Platform Terms, 23 Feb 2026, section 3(c)): beta services are "for evaluation or testing purposes only", as-is and can end without notice. The terms neither name Novus nor say whether beta use in production is allowed; section 11(b)(i) puts end-user consent on the customer; minors are not addressed.
- Finding S1 (Pendo global data hosting): Pendo hosts in the US by default, with separate EU, Japan and Australia environments. PR #105 sends data to data.pendo.io, which reads as the US environment (inferred; Pendo's page names no host names). Retention while subscribed is not stated publicly; after termination Pendo deletes customer data 30 days on (terms section 12(d)).
- Open for John (S1): confirm in Pendo that IP and geolocation collection is off and Session Replay is not activated; say whether he accepts beta terms that read "testing purposes only" for a production app used by teens, or asks Pendo first.
- Decision (John, 2026-12-12, via the dev channel): "Everyone on by default", teens included, with the parent's family off switch. A clear notice at parent signup covers the whole family, and the privacy policy is updated, to meet Pendo's notice and consent terms. Hashed IDs only; nothing from PR #105's names, emails or ids. E04-REQ-10, E04-REQ-13 and E04-REQ-27 to E04-REQ-30 carry it; families who never saw the notice share nothing until they do.
- Decision (John, 2026-12-12): Pendo's iOS SDK comes "After web proves clean". S4 starts after S3 ships and John confirms the website sends only allowed data (E04-REQ-21). It ends the iOS app's "no analytics and no tracking" statement and changes its App Store privacy answers.
- Decision (John, 2026-12-12): "Yes, run it live". Novus's beta runs on the production app despite the "evaluation or testing purposes only" wording; John knows the beta's no-public-discussion clause.
- Decision (John, 2026-12-12): "Keep GA". Google Analytics 4 stays on the website beside Pendo; the privacy policy names both.
- Decision (John, 2026-12-13, via the dev channel): "Strip it down" for PR #105. Commit cd914a8 on novus/install-pendo: Pendo gets only keyed hashes of the account and family ids, role and surface; agent only in the signed-in layout; excludeAllText on; Global Privacy Control respected; reset-token transform kept. Gate closed: USAGE_NOTICE_LIVE is false and familyUsage() is a stub (no notice seen) until S2 ships the setting, notice and policy. S3 is in progress through PR #105; its public-page and e2e payload requirements (E04-REQ-17, E04-REQ-19) are not done yet.
- Follow-up for S3: after sign-out the agent stays loaded in the tab with a cleared session; check in the e2e payload test that no anonymous events follow, or reload on sign-out.
