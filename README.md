# Clinic booking demo

A public demo of an online appointment booking site for a small, fictional clinic (Tulsi Court Clinic, Pune). Patients pick a doctor, a service and a free slot, then manage their own appointments. The clinic desk has an admin area with a Today board and a Calendar.

**Everything is made up. No message (SMS, WhatsApp, email) is ever sent, and no payment is ever taken.**

> **Warning: this is a demo.** Patients sign in with Google (through Supabase Auth, Google step only; our own signed cookie is the session). There are also one-click sample patient and sample admin logins that anyone can use, so do not enter real details and do not reuse this login for a real clinic. Google sign-in only ever creates or finds a patient, never an admin.

## Links
- Live site: <https://clinic.abhishekrana.dev> (demo only, hidden from search engines)
- Repository: <https://github.com/rana-abhishek/clinic-booking>
- Design guide: [`DESIGN.md`](DESIGN.md) (no Figma file is linked from this repo)
- Rules for people and agents working on the repo: [`AGENTS.md`](AGENTS.md)
- Contact: hello@abhishekrana.dev

## Contents
- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Diagrams](#diagrams)
- [Local setup](#local-setup)
- [Scripts](#scripts)
- [Environment variables](#environment-variables-names-only)
- [Database, migrations and seed data](#database-migrations-and-seed-data)
- [Demo login and demo limits](#demo-login-and-demo-limits)
- [CI/CD and deployment](#cicd-and-deployment)
- [Accessibility, security and privacy](#accessibility-security-and-privacy)
- [How the agents work on this repo](#how-the-agents-work-on-this-repo)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)

## Features

### Patients
- Home page with the clinic's doctors, services and opening hours (`/`).
- Booking flow (`/book`): choose a doctor and service, then a free slot. The next 30 days are offered, starting at least 1 hour from now. Slots are back to back from opening time, never cross lunch or closing time, and skip days off.
- Confirmation page with the appointment details.
- My appointments (`/appointments`) and appointment detail (`/appointments/[id]`): cancel or reschedule until 2 hours before the visit. Later changes show "Please call the clinic."
- If two people go for the last slot, one gets the slot and the other is told it was just taken and can pick another.

### Admin (clinic desk)
Sign in with the sample admin account. Every admin page and action re-checks the admin role on the server.
- **Today** (`/admin`): one column per doctor for a chosen day, with status counts. Mark an appointment completed, no-show or cancelled.
- **Calendar** (`/admin/calendar`): day view for all doctors or one doctor, and a week view for one doctor.
- **Appointments** (`/admin/appointments`): search, reschedule, cancel and add walk-in or phone bookings. **Doctors and hours** (`/admin/doctors`): services, weekly hours and days off.
- **Reminder log** (`/admin/reminders`): every simulated message with when it would go out, appointment, kind and channel, filterable and paged. Nothing is ever sent.
- **Reset demo** button (bottom of every admin page, with a confirm step): restores the sample data and logs everyone out. It calls the admin-only server action `adminResetDemo`.

## Tech stack
| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4, design tokens in `src/app/globals.css` |
| Database | Postgres (Supabase in production), `postgres` driver, server-side only |
| Session | Signed cookie via `jose` (HS256, 7 days) |
| Analytics | PostHog (optional, privacy-limited) |
| Tests | Vitest, against a real Postgres |
| Hosting | Vercel (Mumbai region `bom1`), deployed by GitHub Actions |
| Runtime | Node 22.17.0 (`.nvmrc`) |

## Project structure
```text
.github/workflows/ci.yml   CI: checks, preview deploy, production deploy
db/migrations/             Plain SQL migrations, applied in name order
docs/screenshots/          Screenshots attached to earlier pull requests
scripts/                   migrate, seed, local-db, make-admin
src/app/                   Pages, layouts and server actions (App Router)
  admin/                   Admin area: Today, Calendar, placeholders
  appointments/            Patient appointment list and detail
  book/                    Booking flow
  login/                   Login page (Google + sample logins)
  auth/                    Google sign-in start and `/auth/callback` (server-side PKCE exchange)
src/lib/                   Pure logic: slots, cancel rule, time, formatting, analytics
src/server/                Server-only code: db, auth, session, booking, admin, seed data
tests/                     Vitest unit and integration tests
AGENTS.md                  Rules for agents and contributors
DESIGN.md                  Design guide ("Calm editorial")
vercel.json                Region; Git-based Vercel deploys are turned off
```

## Diagrams

### Data model
```mermaid
erDiagram
  users ||--o{ appointments : "books (patient_id)"
  doctors ||--o{ services : offers
  doctors ||--o{ weekly_hours : "works (per weekday)"
  doctors ||--o{ days_off : takes
  doctors ||--o{ appointments : sees
  services ||--o{ appointments : "booked for"
  appointments ||--o{ reminder_log : logs
  users {
    uuid id PK
    text email
    text phone
    text display_name
    boolean is_admin
  }
  doctors {
    uuid id PK
    text name
    text speciality
    boolean active
  }
  services {
    uuid id PK
    uuid doctor_id FK
    text name
    int duration_minutes
    int fee_paise
  }
  appointments {
    uuid id PK
    uuid patient_id FK
    uuid doctor_id FK
    uuid service_id FK
    tstzrange during
    text status
    text source
  }
  reminder_log {
    uuid appointment_id FK
    text kind
    text channel
    timestamptz scheduled_for
    text body
  }
```
`status` is `booked`, `completed`, `cancelled` or `no_show`. `source` is `online`, `walk_in` or `phone`. An exclusion constraint on `(doctor_id, during)` for non-cancelled rows stops overlapping appointments.

### Booking flow
```mermaid
sequenceDiagram
  actor P as Patient
  participant A as Next.js server action
  participant D as Postgres
  P->>A: Choose doctor, service and slot
  A->>A: Validate input, rebuild the slot list on the server
  A->>D: insert appointment (tstzrange)
  alt Slot is free
    D-->>A: new appointment id
    A-->>P: Confirmation page
  else Another patient won (23P01, or a repeated deadlock 40P01)
    D-->>A: exclusion violation
    A-->>P: "That slot was just taken", choose another
  end
```
A first deadlock (`40P01`) is retried once. The database constraint, not a check before the insert, decides who wins.

### CI/CD
```mermaid
flowchart LR
  PR[Pull request] --> V[verify: typegen, tsc, lint, test, build]
  Main[Push to main] --> V
  V --> S{Deploy secrets set?}
  S -- no --> N[Notice and stop]
  S -- yes, pull request --> PV[Vercel preview and PR comment]
  S -- yes, push to main --> M[db:migrate] --> PD[Vercel production]
```

## Local setup
No Docker needed. `db:local` starts a throwaway Postgres (via `embedded-postgres`), migrates it, loads the sample data and prints the variables to use.
```bash
source ~/.nvm/nvm.sh && nvm use     # Node 22.17.0
npm ci
npm run db:local                    # leave running; copy the printed DATABASE_URL, MIGRATION_DATABASE_URL, SESSION_SECRET into .env.local
npm run dev                         # in a second terminal
```
To use a real database instead (for example Supabase), copy `.env.example` to `.env.local`, fill it in, then:
```bash
npm run db:migrate    # apply migrations
npm run db:seed       # truncate and reseed the demo clinic. Wipes all data!
```
Before handing work over, run what CI runs:
```bash
npx next typegen && npx tsc --noEmit && npm run lint && npm test && npm run build
```

## Scripts
| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run typegen` | Generate Next.js route types |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest (needs Postgres; see below) |
| `npm run db:local` | Throwaway local Postgres, migrated and seeded |
| `npm run db:migrate` | Apply pending migrations (`MIGRATION_DATABASE_URL`) |
| `npm run db:seed` | Truncate and reseed the demo clinic |
| `npm run make-admin -- <email-or-phone>` | Promote an existing user to admin |

## Environment variables (names only)
Copy `.env.example` to `.env.local` and fill in values. Never commit `.env*` files other than `.env.example`.
- `DATABASE_URL`: Supabase transaction-pooler URL, used by the app at runtime
- `MIGRATION_DATABASE_URL`: direct or session-pooler URL, used by `db:migrate`, `db:seed` and `make-admin`
- `SESSION_SECRET`: 32+ random characters, signs the session cookie
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`: public Supabase values for Google sign-in (Auth). Optional; without them the Google button is disabled
- `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`: optional; analytics does nothing if missing
- `CRON_SECRET`: random secret (16+ characters). Vercel Cron sends it as `Authorization: Bearer ...` to `/api/cron/reset`; without it that route always answers 401
- `TEST_DATABASE_URL`: throwaway Postgres for tests (CI provides it; locally `embedded-postgres` is used if empty)

## Database, migrations and seed data
- Migrations are plain SQL in `db/migrations/`, applied in name order and recorded in `schema_migrations`. Current files: `001_init.sql` (schema) and `002_lockdown_defaults.sql` (no default grants for Supabase `anon` and `authenticated`).
- Every table has row level security on, no policies and no grants for the Supabase API roles. Only server code reaches the database.
- Seed data (`npm run db:seed`, `resetDemoData`): Tulsi Court Clinic, 4 doctors with services and hours, a few days off, sample patients and one sample admin. It uses reserved `example.com` emails and phone numbers starting with 0, which cannot belong to a real person.
- **Creating an admin:** nothing in the app can make an admin. Log in once with the email or mobile, then:
  ```bash
  DATABASE_URL=... npm run make-admin -- <email-or-phone>
  ```
  or the equivalent SQL:
  ```sql
  update users set is_admin = true where email = 'you@example.com' or phone = '9000000000';
  ```

## Demo login and demo limits
- The login page has "Continue with Google" and the "Continue as patient" and "Continue as front desk" buttons for the sample accounts: `asha@example.com` (patient) and `frontdesk@example.com` (admin). Google sign-in accepts only a Google account with a verified email, and only finds or creates a patient. If the Google account's email matches an admin, sign-in is refused. Admins never come from the login.
- **Google sign-in setup.** Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (both public values) in Vercel, enable the Google provider in Supabase, and add `https://<site>/auth/callback` to the Supabase redirect URLs. If either variable is missing the Google button is shown disabled and the sample logins still work. (These two names are documented here, not in `.env.example`, which is a protected file.)
- **One-off cleanup** after the move off the shared code: `npm run cleanup:shared-code -- --yes-delete` permanently deletes every non-admin, non-sample patient and their appointments (`src/server/cleanup.ts`). Run it once, only when the owner says so.
- Double booking is prevented by the Postgres exclusion constraint `appointments_no_overlap`. Patients can book up to 30 days ahead, at least 1 hour before the slot, and cancel or reschedule until 2 hours before.
- Reminders are simulated: booking, 24 hour and 2 hour reminders, reschedule and cancel messages (WhatsApp/SMS and email, IST times, "Pay at clinic") are written to `reminder_log` in the same transaction as the booking change (`src/lib/reminders.ts`, `src/server/reminder-log.ts`). Nothing is ever sent. Patients see a preview on their appointment page.
- **Nightly reset:** a Vercel Cron job (`vercel.json`, daily at 21:30 UTC, 3:00 am IST; Hobby plans allow daily only) calls `GET /api/cron/reset`, which requires `Authorization: Bearer $CRON_SECRET` (constant-time check, 401 otherwise, refuses if `CRON_SECRET` is unset) and then reseeds the sample data. Set `CRON_SECRET` in the Vercel project settings. All data is fictional.
- Supabase free plan (checked 2026-12-25 on supabase.com/pricing and the billing docs): 500 MB database per project; 2 active free projects (paused projects do not count); free projects are paused after 1 week of inactivity (can be unpaused manually); 5 GB egress; no automatic backups. Check current limits before relying on them.

## CI/CD and deployment
One workflow, `.github/workflows/ci.yml`, runs on pull requests and on pushes to `main`.
1. **verify**: `next typegen`, `tsc --noEmit`, lint, tests (against a `postgres:17` service) and build, on Node 22.17.0.
2. **secrets**: checks whether the Vercel secrets exist. If not, it prints a notice and skips every deploy.
3. **deploy-preview** (pull requests from this repo): Vercel CLI preview deploy, recorded as a GitHub `preview` deployment, with the URL posted on the PR.
4. **deploy-production** (push to `main`): runs `npm run db:migrate`, then deploys with the Vercel CLI, recorded as the `production` deployment at <https://clinic.abhishekrana.dev>.

Vercel's own Git integration is off (`vercel.json`); only this workflow deploys.

### GitHub secrets (names only)
| Name | Used for |
|---|---|
| `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | Preview and production deploys |
| `MIGRATION_DATABASE_URL` | Migrating the production database before deploy |

### Runtime variables (names only)
Set in the Vercel project, not in GitHub: `DATABASE_URL`, `SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and optionally `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`. CI itself uses `TEST_DATABASE_URL` and a CI-only `SESSION_SECRET` that is set in the workflow file and never used in production.

## Accessibility, security and privacy
- **Accessibility:** a calm, high-contrast design (contrast ratios are in `DESIGN.md`), body text at least 16px, visible focus, semantic HTML, labelled forms, and a mobile menu button that closes with Escape. Screens are designed for 390px and 1440px wide.
- **Server-only database access.** The browser never talks to the database.
- **Server-side checks.** Input is validated in server actions. Role, time and price are never taken from the client. Every admin page and action calls `requireAdmin()`, which re-reads `is_admin` from the database; the session cookie holds only the user id and expiry.
- **Double booking** is decided by the database constraint, not by check-then-insert.
- **Cookie:** `clinic_session` is HTTP-only, secure and `SameSite=Lax`.
- **No messages are sent.** No SMS, WhatsApp, email or push.
- **Analytics** is optional and never sends names, phone numbers or emails. Autocapture and session recording are off, and URLs are scrubbed of query strings and ids.
- **Demo notice:** one banner at the top of every page, and `noindex` plus `robots.txt` keep the site out of search results.
- **No rate limit on the sample logins.** They are open to anyone by design.

## How the agents work on this repo
Most changes are made by AI agents managed in Paperclip, under the rules in [`AGENTS.md`](AGENTS.md):
- **Builders** (App Builder, UI Builder) work on a branch and open one pull request to `main`. They never push to `main`, never merge, and never approve their own work.
- **Visual QA** checks screens at 390px and 1440px and gives PASS or FAIL.
- **Code Reviewer** reviews the diff and gives a verdict such as APPROVE_FOR_MERGE or CHANGES_REQUESTED.
- **Merge gate:** the Code Reviewer merges only when CI is green, Visual QA is PASS and the verdict is APPROVE_FOR_MERGE, all on the same head commit. Any new push resets all three.
- After CHANGES_REQUESTED the builder fixes on the same branch and hands back; after 3 rounds it goes to the human owner.
- **Protected files** need explicit human approval: `.github/workflows/*`, `vercel.json` and `.env*`.

## Contributing
1. Read `AGENTS.md` and `DESIGN.md`.
2. Use Node 22.17.0 and make the smallest change that solves the task.
3. Branch from `main`, run the full check list under [Local setup](#local-setup), and open one pull request.
4. Add a test that shows a non-admin is rejected when you change anything about authorization. Never skip or weaken tests or lint rules.
5. Never commit secrets, `.env*` files (except `.env.example` with empty values) or real personal data. The repo is public.

## Troubleshooting
- **`SESSION_SECRET must be set (32+ characters)`**: set it in `.env.local`. `db:local` prints a usable value.
- **`DATABASE_URL is not set`**: copy the variables printed by `npm run db:local` into `.env.local` and restart `npm run dev`.
- **Tests fail with a missing database in CI**: CI must provide `TEST_DATABASE_URL`; it fails rather than skips. Locally, leave it empty to use `embedded-postgres`.
- **Wrong Node version**: run `source ~/.nvm/nvm.sh && nvm use` (the repo requires Node 22.x).
- **A "Continue as" button says the sample account is unavailable**: the database is not seeded. Run `npm run db:seed`.
- **Pages hang after the site was idle**: the app replaces its database pool after a short idle period to avoid dead sockets on Vercel (see `src/server/db.ts`).
- **Supabase project paused**: unpause it in the Supabase dashboard (free projects pause after a week of inactivity).
