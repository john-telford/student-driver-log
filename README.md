# Student Driver Log

Log supervised driving hours toward an **Illinois driver's license**, and print the report the
Illinois Secretary of State expects. Free, and it runs in your browser at
**[studentdriver.site](https://www.studentdriver.site)**.

## About

Student Driver Log started as a personal itch. When my son was working toward his Illinois
driver's license, we needed to log 50 hours of supervised driving, 10 of them at night, and
the spreadsheet we were using wasn't cutting it. So I built something better.

There are other apps that do this. This one is mine, and now yours too if it's useful.
For students, an iPhone and iPad app, Teen Driver Log, is coming to the App Store.

It's also a small demonstration of something I find genuinely exciting: people with a
technical background can build real, production-quality software faster than ever before,
with AI as a collaborator rather than just a tool. This app was built almost entirely with
AI assistance, from the database schema to the authentication system to the PDF report
generator. This repo is that code.

## What it does

- Tracks daytime and nighttime driving hours for each session
- Supports multiple student accounts under one parent login
- Generates a printable report matching Illinois SOS Form DSD X 152.4
- Installs on Android home screens straight from the browser
- An iPhone and iPad app for students, Teen Driver Log, coming to the App Store
- Free: no subscriptions, no ads, no account required beyond your own login

## Feedback & issues

Found a bug? Have a suggestion? [Open an issue](https://github.com/john-telford/student-driver-log/issues)
and I'll take a look.

## Features in detail

- **Parent and student accounts.** Parents self-register and create student accounts from
  their dashboard; a parent can manage multiple students. Both can log, edit, and delete trips.
- **Trip logging.** Date, location type, weather, and daytime/nighttime minutes per session,
  with server-side validation.
- **Progress dashboard.** Running day / night / grand totals with progress bars toward the
  50-hour and 10-hour-night requirements.
- **Illinois SOS report.** Printable HTML view plus a one-click **PDF export** matching the
  SOS DSD X 152.4 column format.
- **Password reset** via emailed link (Resend).
- **REST API** (`/api/v1`) with Bearer-token auth, powering the native iOS app (separate repo).

## Stack

- **Next.js 16** (App Router) + **React 19** + TypeScript
- **Drizzle ORM** on **libSQL** — a local file in dev, **Turso** in production
- **Auth.js (NextAuth v5)** — credentials provider, bcrypt-hashed passwords; a dedicated
  HS256 JWT (`jose`) secures the REST API
- **Tailwind CSS** + **shadcn/ui** components
- **@react-pdf/renderer** for the report export
- **Resend** for transactional email
- **Vitest** (unit) + **Playwright** (e2e), run in **GitHub Actions**
- Deployed on **Vercel**

## Repo layout

- `src/` is the app; `tests/e2e/` the Playwright suite; `drizzle/` the generated migrations.
- `docs/` holds project docs, with BMAD planning and implementation artifacts under `docs/bmad/`.
- `_bmad/` is the BMAD Method install that produced them, and `.claude/` holds the Claude Code instructions and skills.

## Getting started

```bash
npm install
cp .env.local.example .env.local   # then fill in the values below
npm run db:migrate                  # applies Drizzle migrations to a local SQLite file
npm run dev                         # http://localhost:3000
```

### Environment variables

Set these in `.env.local` (all config is env-based; nothing is committed):

| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | Auth.js session/cookie signing secret |
| `API_JWT_SECRET` | Dedicated secret for `/api/v1` Bearer tokens (separate from `AUTH_SECRET`) |
| `DATABASE_URL` | libSQL URL — defaults to `file:local.db`; set the Turso URL in prod |
| `DATABASE_AUTH_TOKEN` | Turso auth token (prod only) |
| `RESEND_API_KEY` / `RESEND_FROM` | Password-reset email delivery |
| `NEXT_PUBLIC_APP_URL` | Canonical base URL, used in emails and links |
| `API_ALLOWED_ORIGINS` | CORS allowlist for the REST API |

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run db:generate` | Generate a Drizzle migration from the schema |
| `npm run db:migrate` | Apply migrations |

## Architecture notes

- **Server Components by default**; Client Components only where interactivity requires them.
- **Mutations are Server Actions**, not API routes — the one exception is PDF download and the
  `/api/v1` surface for the iOS client.
- **The Drizzle schema (`src/db/schema.ts`) is the source of truth.** Migrations are generated
  from it; SQL is never hand-written.
- **Trip business logic lives in `src/services/`** and is shared verbatim by the web
  (Server Actions) and the REST API — every function takes an explicit `studentId` and
  enforces ownership itself, so that `where studentId` clause *is* the security boundary.
- The REST API mirrors the Auth.js identity with a standalone HS256 token so native clients
  never touch the session cookie.
- **Sessions and API tokens are tied to the password they signed in with**
  (`src/lib/password-stamp.ts`): a password reset or account deletion ends every earlier
  session and token on its next request.

## REST API

`/api/v1` is a small Bearer-authenticated surface for the native iOS client. Exchange
credentials for a token at `POST /api/v1/auth/token`, then send `Authorization: Bearer <jwt>`.
Endpoints cover the caller's identity (`GET /api/v1/me` → `{ id, name, email, userType, state }`, where `state` is the student's two-letter state code and `null` for a parent, valid for
student and parent tokens, plus `usageId`, `usageFamilyId` and `usageDataEnabled` for the family usage
setting), the family usage setting for parents (`PATCH /api/v1/account` with `usageDataEnabled` and/or
`usageNoticeSeen`), trips (list/create/update/delete), the progress report, and PDF export. The
full contract lives with the route handlers in [src/app/api/v1/](src/app/api/v1/).

> **iOS clients must use the `www` host.** The apex domain 301-redirects to `www` and the
> redirect strips the `Authorization` header.

## Data model

**users** — `id, email, password_hash, name, user_type (parent|student), parent_id, state, usage_data (parent rows: on|off|null), usage_notice_at (parent rows), created_at`
**trips** — `id, student_id, created_by, trip_date, location_type, weather, daytime_minutes, nighttime_minutes, notes, created_at`

- `location_type`: `highway`, `residential`, `rural`, `urban`, `parking_lot`, `race_track`
- `weather`: `clear`, `rain`, `snow`, `fog`, `ice`
- Minutes are stored as integers (0–600 per field), displayed as `H:MM`.

See [SPEC.md](SPEC.md) for the full requirements and validation rules.

## Design system

[design-system/](design-system/) is the brand and UI guide (colour, type, spacing, components, voice),
exported from claude.ai Design and committed verbatim so it is versioned with the code. It is not
part of the app build. Replace the folder wholesale when re-exporting so the diff shows what changed.

External tools (e.g. an ElevenLabs knowledge base) can read it from raw GitHub URLs:

| File | What it is |
|---|---|
| [`readme.md`](https://raw.githubusercontent.com/john-telford/student-driver-log/main/design-system/readme.md) | The design guide — voice, visual foundations, iconography. Start here. |
| [`SKILL.md`](https://raw.githubusercontent.com/john-telford/student-driver-log/main/design-system/SKILL.md) | Agent entry point and non-negotiables |
| [`tokens/colors.css`](https://raw.githubusercontent.com/john-telford/student-driver-log/main/design-system/tokens/colors.css) | Colour tokens (other tokens sit alongside in `tokens/`) |

These URLs track `main`. Swap `main` for a tag or commit SHA to pin a snapshot.
