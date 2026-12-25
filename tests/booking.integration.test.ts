import postgres, { type Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bookAppointment, cancelAppointment } from "../src/server/booking";
import { resetDemoData } from "../src/server/demo-data";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
const connections: Sql[] = [];

beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  await resetDemoData(sql);
});
afterAll(async () => {
  await Promise.all(connections.map((c) => c.end()));
  await sql?.end();
  await db?.stop();
});

async function ids() {
  const [doc] = await sql<{ id: string; sid: string }[]>`select d.id, s.id as sid from doctors d join services s on s.doctor_id = d.id order by d.name limit 1`;
  const patients = await sql<{ id: string }[]>`select id from users where not is_admin order by created_at limit 2`;
  return { doctorId: doc!.id, serviceId: doc!.sid, p1: patients[0]!.id, p2: patients[1]!.id };
}

describe("double-booking guard (real Postgres)", () => {
  it("lets exactly one of two simultaneous bookings win, and a cancel frees the slot", async () => {
    const { doctorId, serviceId, p1, p2 } = await ids();
    const start = new Date("2031-03-03T05:00:00Z"); // far future, no seed overlap
    const end = new Date(start.getTime() + 20 * 60_000);
    // Separate connections so the two inserts really race.
    const a = postgres(db.url, { prepare: false, max: 1, onnotice: () => {} });
    const b = postgres(db.url, { prepare: false, max: 1, onnotice: () => {} });
    connections.push(a, b);

    const results = await Promise.all([
      bookAppointment(a, { patientId: p1, doctorId, serviceId, start, end }),
      bookAppointment(b, { patientId: p2, doctorId, serviceId, start, end }),
    ]);

    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const lost = results.find((r) => !r.ok);
    expect(lost).toMatchObject({ ok: false, reason: "slot_taken" });
    const [{ count }] = (await sql`select count(*)::int as count from appointments where doctor_id = ${doctorId} and lower(during) = ${start}`) as unknown as [{ count: number }];
    expect(count).toBe(1);

    // overlapping (not identical) is also rejected
    const overlap = await bookAppointment(sql, { patientId: p2, doctorId, serviceId, start: new Date(start.getTime() + 10 * 60_000), end: new Date(end.getTime() + 10 * 60_000) });
    expect(overlap).toMatchObject({ ok: false, reason: "slot_taken" });

    const won = results.find((r) => r.ok) as { ok: true; id: string };
    await cancelAppointment(sql, won.id);
    const again = await bookAppointment(sql, { patientId: p2, doctorId, serviceId, start, end });
    expect(again.ok).toBe(true);
  });

  it("locks down the tables: RLS on, no policies", async () => {
    const rls = await sql`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`;
    expect(rls).toHaveLength(0);
    const open = await sql`select r.rolname, c.relname from pg_roles r, pg_class c where r.rolname in ('anon', 'authenticated') and c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and has_table_privilege(r.rolname, c.oid, 'SELECT,INSERT,UPDATE,DELETE')`;
    expect(open).toHaveLength(0);
    const policies = await sql`select 1 from pg_policies where schemaname = 'public'`;
    expect(policies).toHaveLength(0);
  });

  it("seeds a usable demo clinic", async () => {
    const [{ docs, admins }] = (await sql`select (select count(*) from doctors)::int as docs, (select count(*) from users where is_admin)::int as admins`) as unknown as [{ docs: number; admins: number }];
    expect(docs).toBe(4);
    expect(admins).toBeGreaterThanOrEqual(1);
    await resetDemoData(sql); // idempotent
  });
});
