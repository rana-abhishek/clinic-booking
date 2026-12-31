import { readFileSync } from "node:fs";
import type { Sql } from "postgres";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = { sql: null as unknown as Sql, session: null as string | null, fetchOk: true, user: null as unknown };
vi.mock("../src/server/db", () => ({ getSql: () => state.sql }));
vi.mock("../src/server/session", () => ({ setSessionCookie: async (id: string) => { state.session = id; } }));

import { GET } from "../src/app/auth/callback/route";
import { PKCE_COOKIE, packPkce, signInGoogleUser } from "../src/server/google-auth";
import { resetDemoData } from "../src/server/demo-data";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
const verified = (email: string) => ({ email, email_confirmed_at: "2026-01-01T00:00:00Z", user_metadata: { full_name: "Gia Test" } });
const count = async (q: string) => (await sql.unsafe(q))[0]!.n as number;

beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  state.sql = sql;
  process.env.SUPABASE_URL = "https://example.supabase.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "pk";
  vi.stubGlobal("fetch", vi.fn(async (_u: string, init: { body: string }) => {
    const { code_verifier } = JSON.parse(init.body);
    // The fake Supabase accepts only the verifier it was started with.
    if (!state.fetchOk || code_verifier !== "good-verifier") return new Response("{}", { status: 400 });
    return Response.json({ user: state.user });
  }));
});
afterAll(async () => { await sql.end(); await db.stop(); });
beforeEach(async () => { await resetDemoData(sql); state.session = null; state.fetchOk = true; });

const call = (code: string | null, cookie?: string) =>
  GET(new NextRequest(`https://clinic.test/auth/callback${code ? `?code=${code}` : ""}`, { headers: cookie ? { cookie: `${PKCE_COOKIE}=${cookie}` } : {} }));
const loc = (r: Response) => new URL(r.headers.get("location")!).pathname + new URL(r.headers.get("location")!).search;

describe("google callback", () => {
  it("creates a non-admin patient for a new verified email, lowercased, no phone", async () => {
    state.user = verified("New.Person@Gmail.com");
    const r = await call("c", packPkce("good-verifier", "/appointments"));
    expect(loc(r)).toBe("/appointments");
    const [u] = await sql`select * from users where email = 'new.person@gmail.com'`;
    expect(u).toMatchObject({ is_admin: false, phone: null, display_name: "Gia Test" });
    expect(state.session).toBe(u!.id);
  });
  it("finds an existing patient", async () => {
    state.user = verified("again@gmail.com");
    await call("c", packPkce("good-verifier", "/"));
    const first = state.session;
    state.session = null;
    await call("c", packPkce("good-verifier", "/"));
    expect(state.session).toBe(first);
    expect(await count("select count(*)::int n from users where email = 'again@gmail.com'")).toBe(1);
  });
  it("rejects an unverified email", async () => {
    state.user = { ...verified("u@gmail.com"), email_confirmed_at: null };
    expect(loc(await call("c", packPkce("good-verifier", "/")))).toBe("/login?error=unverified");
    expect(state.session).toBeNull();
    expect(await count("select count(*)::int n from users where email = 'u@gmail.com'")).toBe(0);
  });
  it("refuses an admin account and sets no session", async () => {
    await sql`insert into users (email, display_name, is_admin) values ('boss@gmail.com', 'Boss', true)`;
    state.user = verified("Boss@gmail.com");
    expect(loc(await call("c", packPkce("good-verifier", "/")))).toBe("/login?error=admin");
    state.user = verified("frontdesk@example.com");
    expect(loc(await call("c", packPkce("good-verifier", "/")))).toBe("/login?error=unavailable");
    expect(state.session).toBeNull();
  });
  it("rejects a missing or mismatched verifier and a missing code", async () => {
    state.user = verified("z@gmail.com");
    expect(loc(await call("c"))).toBe("/login?error=unavailable");
    expect(loc(await call("c", packPkce("wrong", "/")))).toBe("/login?error=unavailable");
    expect(loc(await call(null, packPkce("good-verifier", "/")))).toBe("/login?error=cancelled");
    expect(state.session).toBeNull();
  });
  it("never signs into a seeded patient email", async () => {
    expect(await signInGoogleUser(sql, { email: "asha@example.com", name: "x" })).toEqual({ ok: false, reason: "sample" });
  });
});

describe("003_remove_shared_code_patients", () => {
  it("deletes only non-sample patients and their data", async () => {
    const [doc] = await sql`select d.id doctor, s.id service from doctors d join services s on s.doctor_id = d.id limit 1`;
    const mk = async (email: string | null, phone: string | null) => (await sql`insert into users (email, phone, display_name) values (${email}, ${phone}, 'X') returning id`)[0]!.id as string;
    const a = await mk("old@gmail.com", null);
    const b = await mk(null, "9000000009");
    const appt = (await sql`insert into appointments (patient_id, doctor_id, service_id, during)
      values (${a}, ${doc!.doctor}, ${doc!.service}, tstzrange(now() + interval '400 days', now() + interval '400 days 20 minutes')) returning id`)[0]!.id;
    await sql`insert into reminder_log (appointment_id, kind, channel, scheduled_for, body) values (${appt}, 'booking', 'email', now(), 'x')`;
    const before = {
      admins: await count("select count(*)::int n from users where is_admin"),
      samples: await count("select count(*)::int n from users where not is_admin") - 2,
      sampleAppts: await count(`select count(*)::int n from appointments where patient_id not in ('${a}','${b}')`),
      doctors: await count("select count(*)::int n from doctors"),
    };
    await sql.unsafe(readFileSync("db/migrations/003_remove_shared_code_patients.sql", "utf8"));
    expect(await count(`select count(*)::int n from users where id in ('${a}','${b}')`)).toBe(0);
    expect(await count(`select count(*)::int n from appointments where id = '${appt}'`)).toBe(0);
    expect(await count(`select count(*)::int n from reminder_log where appointment_id = '${appt}'`)).toBe(0);
    expect(await count("select count(*)::int n from users where is_admin")).toBe(before.admins);
    expect(await count("select count(*)::int n from users where not is_admin")).toBe(before.samples);
    expect(await count("select count(*)::int n from appointments")).toBe(before.sampleAppts);
    expect(await count("select count(*)::int n from doctors")).toBe(before.doctors);
  });
});
