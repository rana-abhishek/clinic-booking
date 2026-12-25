# Clinic booking demo

A public demo of an online appointment booking site for a small, fictional clinic (Tulsi Court Clinic, Pune). Patients pick a doctor, a service and a free slot; the clinic desk manages the day. **Everything is made up. No message (SMS, WhatsApp, email) is ever sent.**

Stack: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Postgres (Supabase) via `postgres`, Vitest.

> **Warning: the login is a shared-code demo login and is NOT safe for production.** The "code" is shown on the login page and works for every account. Anyone can sign in as any mobile number or email, and there are one-click sample patient and admin accounts. Do not enter real details, and do not reuse this login for a real clinic.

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
npm run db:seed       # truncate and reseed the demo clinic (resetDemoData). Wipes all data!
```
The sample accounts are `asha.sample@example.com` (patient) and `frontdesk.sample@example.com` (admin); the login page has "Try as" buttons for both.

## Environment variables (names only)
- `DATABASE_URL`: Supabase transaction-pooler URL, used by the app at runtime
- `MIGRATION_DATABASE_URL`: direct or session-pooler URL, used by `db:migrate` and `make-admin`
- `SESSION_SECRET`: 32+ random characters, signs the session cookie
- `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`: optional; analytics does nothing if missing
- `TEST_DATABASE_URL`: throwaway Postgres for tests (CI provides it; locally `embedded-postgres` is used if empty)

## Migrations
Plain SQL files in `db/migrations/`, applied in name order and recorded in `schema_migrations`. `npm run db:migrate` runs them with `MIGRATION_DATABASE_URL`. On every push to `main`, CI migrates before deploying production.

## Creating an admin
Nothing in the app can make an admin. Log in once with the email or mobile, then:
```bash
DATABASE_URL=... npm run make-admin -- <email-or-phone>
```
or the equivalent SQL:
```sql
update users set is_admin = true where email = 'you@example.com' or phone = '9000000000';
```

## Scripts
`dev`, `build`, `lint`, `typecheck`, `test`, `db:migrate`, `db:seed`, `db:local`, `make-admin`.

## Demo limits
- Double booking is prevented by a Postgres exclusion constraint. Patients can book up to 30 days ahead, at least 1 hour before the slot, and cancel or reschedule until 2 hours before.
- Reminders are only logged, never sent. Data is fictional and is reset periodically.
- Supabase free plan (checked 2026-12-25 on supabase.com/pricing and the billing docs): 500 MB database per project; 2 active free projects (paused projects do not count); free projects are paused after 1 week of inactivity (can be unpaused manually); 5 GB egress; no automatic backups. Check current limits before relying on them.

## CI and deploys
GitHub Actions runs typegen, `tsc`, lint, tests (against a `postgres:17` service) and build. Preview deploys on PRs and production deploys on `main` use the Vercel CLI and are skipped with a notice when `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (and `MIGRATION_DATABASE_URL` for production) are not set.
