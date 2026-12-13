---
id: 2
type: story
title: "Parents control what usage data leaves the app"
parent: epic-usage-insights
covers: [E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-27, E04-REQ-28, E04-REQ-29]
okrs: []
invariants: [INV-3, INV-7, INV-8]
context:
  - docs/bmad/initiative-multi-state/arch-multi-state.md
  - src/db/schema.ts
  - src/app/(public)/privacy/page.tsx
  - src/app/(app)/settings/page.tsx
  - src/app/api/v1/me/route.ts
  - src/app/(auth)/register/page.tsx
after: [1]
refined: false
hitl: false
risk: high
status: in-review
---

# Parents control what usage data leaves the app

## Description

The privacy contract, built before any tracking code. `src/lib/usage.ts` derives a usage ID and a family ID as HMAC-SHA256 of the account id and of the parent's id, keyed by `USAGE_ID_SECRET`, and builds the only payload Pendo may receive: those two hashes, the role, the student's state and the surface. A nullable `users.usage_data` column on the parent row holds the family's choice (Drizzle-generated migration, additive). Settings gets a "Share usage data" switch for parents. `GET /api/v1/me` adds `usageId`, `usageFamilyId` and `usageDataEnabled`, and `PATCH /api/v1/account` takes `usageDataEnabled` from a parent. The privacy policy gets a Pendo section and a new effective date.

## Requirements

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

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-7`, `INV-8`
- Must not change: any existing `/api/v1` field (INV-3); the Google Analytics section of the privacy policy, unless John removes GA4.
- No tracking code ships in this story; S3 and S4 load Pendo.
- `USAGE_ID_SECRET` comes from the environment; John sets it in Vercel. Never committed.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-05, E04-REQ-06 | Two accounts in one family | Distinct usage IDs, one family ID, neither equal to a database id | Vitest |
| E04-REQ-07, E04-REQ-08 | Payload for a seeded student | Keys are exactly usage ID, family ID, role, state, surface | Vitest |
| E04-REQ-09, E04-REQ-10 | Parent with no choice, then off, then on | All on; all off; all on | Vitest |
| E04-REQ-11, E04-REQ-12 | Parent and student tokens | New fields on `/me`; PATCH saves for a parent, 403 for a student | Vitest route tests |
| E04-REQ-13 | Privacy page | Pendo section with data sent, data excluded, the default and the setting | Vitest page test |
| E04-REQ-27 | Parent registers on the website | Notice names whole-family sharing and the off switch | Vitest page test |
| E04-REQ-28 | Existing parent signs in, then signs in again | Notice shows once and is recorded | Vitest |
| E04-REQ-29 | Family whose parent has not seen the notice | `usageDataEnabled` is false for every account | Vitest |
| INV-3 | Existing `/api/v1` fixtures | Every existing field unchanged | Vitest |

Verify: `npm test` and `npm run build` pass, and the payload test proves only the five allowed keys.

## Build notes (2026-12-13, branch feat/usage-data-family-setting)

- John's "Build it" (2026-12-13) started this story; it ships in its own web pull request, stacked on #104 and Novus's #105.
- Schema: nullable `users.usage_data` (`on`/`off`) and `users.usage_notice_at` on the parent row, generated migration `0003_green_polaris` (two ADD COLUMN, additive).
- Signup notice: the register form shows the notice with a "Share usage data for my family" box, checked by default; registering records the notice and the choice.
- Existing parents: a notice with "Keep it on" and "Turn it off" shows on every signed-in page until the parent answers; the answer is the record. Students never see it.
- Settings: a Usage Data section shows on or off for the family and one button to switch it.
- API: `GET /api/v1/me` adds `usageId`, `usageFamilyId`, `usageDataEnabled`; `PATCH /api/v1/account` takes `usageDataEnabled` and `usageNoticeSeen` from parents, 403 for students. `usageDataEnabled` is the family's effective setting (left on and notice seen); the ids stay null until the master switch is on and `USAGE_ID_SECRET` is set.
- A parent who registers in the iOS app has no notice recorded, so the family shares nothing until S4 adds the iOS notice.
- Web payload stays hashed ids, role and surface (John's "Strip it down" on #105); the student's state is not sent. Adding it is S3's call.
- `USAGE_NOTICE_LIVE` stays false and `USAGE_ID_SECRET` stays unset: John decides both after review. Nothing is sent from this pull request.

