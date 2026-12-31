# Clinic booking demo: agent rules

Public demo of an appointment booking site for a small clinic. Next.js 16 (App Router), React 19, strict TypeScript, Tailwind CSS 4, Postgres (Supabase) via the `postgres` driver, Vitest. See `README.md` and `DESIGN.md`.

## Working rules
- Run every repo command on Node 22: `source ~/.nvm/nvm.sh && nvm use 22.17.0` (`.nvmrc`, `engine-strict`).
- Read the relevant guide in `node_modules/next/dist/docs/` before using a Next.js 16 API you are unsure of.
- Follow `.editorconfig` (UTF-8, LF, 2 spaces, final newline). Do the smallest change that solves the task; no unrelated refactors.
- The repo is public. Never commit secrets, `.env*` (only `.env.example`, empty values), real personal data or private notes.
- Before handoff run all of: `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`. Fix root causes; never disable rules or skip tests to pass.

## Repo invariants
1. **Server-only DB access.** Only server code (`src/server/**`, server actions, route handlers) touches the database, always through `src/server/db.ts`. No browser or Supabase-client access.
2. **RLS on, no policies.** Every table has row level security enabled, zero policies, and all grants revoked from `anon` and `authenticated`. New tables must do the same in their migration.
3. **Double booking is prevented by the database.** The `appointments_no_overlap` exclusion constraint is the source of truth. Booking code catches SQLSTATE `23P01` and returns the typed "slot taken" result. Never replace it with check-then-insert.
4. **Analytics never sends names, phone numbers or emails.** Use `trackEvent()` from `src/lib/analytics.ts`; autocapture of inputs stays off.
5. **No messages are ever sent.** No SMS, WhatsApp, email or push. Reminders are only rows in `reminder_log`.
6. **Login.** Google sign-in (Supabase Auth, Google step only; server-side PKCE exchange in `/auth/callback`, verified email required) plus one-click sample patient and admin logins. Our signed cookie is the session. Google sign-in may only find or create a PATIENT and must never sign into an admin account. Not safe for production. The only demo notice is the single top banner on every page (see DESIGN.md). Nothing in the UI or any action may create or promote an admin; admins come only from the seed or `npm run make-admin`. `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are public; if unset the Google button is disabled.
7. **Admin checks.** Every admin page and every admin server action calls `requireAdmin()`, which re-reads `is_admin` from the database. The session cookie holds only the user id and expiry.

## Testing
- Vitest. Slot engine and cancel rule are pure and unit tested. Booking is tested against real Postgres (`TEST_DATABASE_URL`; locally `embedded-postgres` starts automatically). In CI missing `TEST_DATABASE_URL` must fail, never skip.
- Authorization changes need a test showing a non-admin is rejected.

## Security
- Validate all input in server actions. Never trust the client for role, price or time.
- Do not log personal details.

## Review and merge
- Builders never merge and never approve their own work.
- Code Reviewer merges only when CI is green, Visual QA is PASS and the review verdict is APPROVE_FOR_MERGE, all on the same head SHA. A new push resets all three.
- After `CHANGES_REQUESTED`, fix on the same PR branch, re-run checks, push, and hand back (max 3 rounds, then escalate to the human owner).
- **Protected files** need explicit human approval to change: `.github/workflows/*`, `vercel.json`, `.env*`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
