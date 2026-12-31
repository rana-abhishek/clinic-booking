import type { Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const state = { sql: null as unknown as Sql, cookie: null as string | null, session: null as string | null, profile: null as unknown };
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (state.cookie ? { value: state.cookie } : undefined) }) }));
vi.mock("../src/server/db", () => ({ getSql: () => state.sql }));
vi.mock("../src/server/session", () => ({ setSessionCookie: async (id: string) => { state.session = id; } }));
vi.mock("../src/server/google-auth", async (orig) => ({
  ...(await orig<object>()),
  googleConfig: () => ({ url: "https://x.supabase.co", key: "k" }),
  exchangeCode: async () => state.profile,
}));

import { GET } from "../src/app/auth/callback/route";
import { deleteNonSamplePatients } from "../src/server/cleanup";
import { DEMO_ADMIN_EMAIL, resetDemoData } from "../src/server/demo-data";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
const googleUser = (email: string, verified = true) => ({ identities: [{ provider: "google", identity_data: { email, email_verified: verified, full_name: "G User" } }] });
const callback = async (profile: unknown) => {
  state.profile = profile;
  state.session = null;
  state.cookie = JSON.stringify({ v: "verifier", n: "/appointments" });
  return GET(new Request("https://app.test/auth/callback?code=abc"));
};

beforeAll(async () => {
  db = await startTestDb();
  state.sql = await freshSchema(db.url);
  await resetDemoData(state.sql);
}, 120_000);
afterAll(async () => {
  await state.sql?.end();
  await db?.stop();
});

describe("/auth/callback", () => {
  it("creates a patient for a verified Google email and signs them in", async () => {
    const res = await callback(googleUser("new.person@gmail.test"));
    expect(res.headers.get("location")).toBe("https://app.test/appointments");
    const [u] = await state.sql<{ id: string; is_admin: boolean }[]>`select id, is_admin from users where email = 'new.person@gmail.test'`;
    expect(u!.is_admin).toBe(false);
    expect(state.session).toBe(u!.id);
  });

  it("never signs into an admin account, even when the Google email matches it", async () => {
    const res = await callback(googleUser(DEMO_ADMIN_EMAIL.toUpperCase()));
    expect(res.headers.get("location")).toContain("/login?error=google_failed");
    expect(state.session).toBeNull();
    const [a] = await state.sql<{ is_admin: boolean }[]>`select is_admin from users where email = ${DEMO_ADMIN_EMAIL}`;
    expect(a!.is_admin).toBe(true);
    expect(await state.sql`select 1 from users where is_admin`).toHaveLength(1);
  });

  it("rejects an unverified email and a missing verifier cookie", async () => {
    expect((await callback(googleUser("unverified@gmail.test", false))).headers.get("location")).toContain("google_failed");
    expect(state.session).toBeNull();
    state.cookie = null;
    expect((await GET(new Request("https://app.test/auth/callback?code=abc"))).headers.get("location")).toContain("google_failed");
  });
});

describe("deleteNonSamplePatients", () => {
  it("removes only non-sample patients and their appointments", async () => {
    const sql = state.sql;
    const adminsBefore = (await sql<{ n: number }[]>`select count(*)::int n from users where is_admin`)[0]!.n;
    const apptsBefore = (await sql<{ n: number }[]>`select count(*)::int n from appointments`)[0]!.n;
    const samplesBefore = (await sql<{ n: number }[]>`select count(*)::int n from users where not is_admin and coalesce(email, '') not like 'new.person%'`)[0]!.n;
    const [stranger] = await sql<{ id: string }[]>`select id from users where email = 'new.person@gmail.test'`;
    const [svc] = await sql<{ id: string; doctor_id: string }[]>`select id, doctor_id from services limit 1`;
    await sql`insert into appointments (patient_id, doctor_id, service_id, during) values (${stranger!.id}, ${svc!.doctor_id}, ${svc!.id}, tstzrange('2031-01-01 10:00+00', '2031-01-01 10:30+00'))`;

    const r = await deleteNonSamplePatients(sql);
    expect(r).toEqual({ patients: 1, appointments: 1 });
    expect(await sql`select 1 from users where id = ${stranger!.id}`).toHaveLength(0);
    expect((await sql<{ n: number }[]>`select count(*)::int n from users where is_admin`)[0]!.n).toBe(adminsBefore);
    expect((await sql<{ n: number }[]>`select count(*)::int n from users where not is_admin`)[0]!.n).toBe(samplesBefore);
    expect((await sql<{ n: number }[]>`select count(*)::int n from appointments`)[0]!.n).toBe(apptsBefore);
  });
});
