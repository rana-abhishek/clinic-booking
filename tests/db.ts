import postgres, { type Sql } from "postgres";
import { migrate } from "../src/server/migrate";

export type TestDb = { url: string; stop: () => Promise<void> };

/**
 * Real Postgres for integration tests. CI must provide TEST_DATABASE_URL (missing = hard failure).
 * Locally, with no URL, a throwaway embedded-postgres is started.
 */
export async function startTestDb(): Promise<TestDb> {
  const given = process.env.TEST_DATABASE_URL;
  if (given) return { url: given, stop: async () => {} };
  if (process.env.CI) throw new Error("TEST_DATABASE_URL is required in CI; integration tests must not be skipped.");
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "clinic-pg-"));
  const port = 54000 + Math.floor(Math.random() * 1000);
  const pg = new EmbeddedPostgres({ databaseDir: dir, user: "postgres", password: "postgres", port, persistent: false });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("clinic_test");
  return { url: `postgres://postgres:postgres@localhost:${port}/clinic_test`, stop: () => pg.stop() };
}

export async function freshSchema(url: string): Promise<Sql> {
  const admin = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  await admin.unsafe("drop schema public cascade; create schema public;");
  for (const role of ["anon", "authenticated"]) {
    await admin.unsafe(`do $$ begin if not exists (select 1 from pg_roles where rolname = '${role}') then create role ${role} nologin; end if; end $$;`);
  }
  await migrate(admin);
  await admin.end();
  return postgres(url, { prepare: false, max: 6, onnotice: () => {} });
}
