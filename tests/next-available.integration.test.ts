import type { Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, istDate } from "../src/lib/time";
import { loadCatalog, loadNextAvailable, loadSlotView, type Doctor } from "../src/server/clinic";
import { resetDemoData } from "../src/server/demo-data";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
let doctors: Doctor[];

beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  await resetDemoData(sql);
  doctors = await loadCatalog(sql);
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});

describe("loadNextAvailable", () => {
  it("returns the same first free slot as the per-doctor slot view, using the same rules", async () => {
    const now = new Date();
    const limit = addDays(istDate(now), 7);
    const next = await loadNextAvailable(sql, doctors, now, 7);
    for (const d of doctors) {
      const service = d.services[0]!;
      const view = await loadSlotView(sql, d, service, now);
      const expected = view.rule.find((s) => s.date <= limit && view.isFree(s));
      expect(next.get(d.id)?.slot.start.getTime()).toBe(expected?.start.getTime());
      if (expected) expect(next.get(d.id)?.service.id).toBe(service.id);
    }
  });

  it("skips a slot that is already booked", async () => {
    const now = new Date();
    const gp = doctors.find((d) => d.speciality === "General physician")!;
    const first = (await loadNextAvailable(sql, doctors, now, 7)).get(gp.id)!;
    const [patient] = await sql<{ id: string }[]>`select id from users where not is_admin limit 1`;
    await sql`insert into appointments (patient_id, doctor_id, service_id, during, status)
      values (${patient!.id}, ${gp.id}, ${first.service.id}, tstzrange(${first.slot.start.toISOString()}::timestamptz, ${first.slot.end.toISOString()}::timestamptz, '[)'), 'booked')`;
    const after = (await loadNextAvailable(sql, doctors, now, 7)).get(gp.id);
    expect(after?.slot.start.getTime()).not.toBe(first.slot.start.getTime());
  });

  it("returns an empty map with no doctors", async () => {
    expect((await loadNextAvailable(sql, [], new Date(), 7)).size).toBe(0);
  });
});
