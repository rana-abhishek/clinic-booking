import postgres, { type Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getCalendar, listDoctors } from "../src/server/admin";
import { resetDemoData } from "../src/server/demo-data";
import type { User } from "../src/server/auth";
import { ForbiddenError } from "../src/server/auth";
import { istDate } from "../src/lib/time";
import { weekStart } from "../src/lib/admin-view";
import { freshSchema, startTestDb, type TestDb } from "./db";

/** The Calendar page's data path (doctor list, then calendar) on a pool as small as production's (max 3). A hang fails fast. */
let db: TestDb;
let seed: Sql;
let sql: Sql;
let admin: User;

beforeAll(async () => {
  db = await startTestDb();
  seed = await freshSchema(db.url);
  await resetDemoData(seed);
  const [a] = await seed<{ id: string }[]>`select id from users where is_admin`;
  admin = { id: a!.id, displayName: "Desk", isAdmin: true };
  sql = postgres(db.url, { prepare: false, max: 3, connect_timeout: 10, onnotice: () => {} });
});
afterAll(async () => {
  await sql?.end();
  await seed?.end();
  await db?.stop();
});

const within = <T>(p: Promise<T>, ms = 10_000) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`hung > ${ms}ms`)), ms))]);

describe("calendar data path", () => {
  const today = istDate(new Date());

  it("loads doctors and the day view promptly", async () => {
    const doctors = await within(listDoctors(sql, admin));
    expect(doctors.filter((d) => d.active).length).toBeGreaterThan(0);
    const res = await within(getCalendar(sql, admin, { date: today, view: "day", doctorId: null }));
    expect(res.ok).toBe(true);
  });

  it("loads the week view for one doctor promptly, using res.to as the last day", async () => {
    const [d] = await within(listDoctors(sql, admin));
    const from = weekStart(today);
    const res = await within(getCalendar(sql, admin, { date: from, view: "week", doctorId: d!.id }));
    if (!res.ok) throw new Error(res.message);
    expect(res.from).toBe(from);
    expect(res.to > res.from).toBe(true);
  });

  it("survives repeated concurrent page loads", async () => {
    await within(Promise.all(Array.from({ length: 10 }, async () => {
      await listDoctors(sql, admin);
      return getCalendar(sql, admin, { date: today, view: "day", doctorId: null });
    })));
  });

  it("refuses non-admins", async () => {
    await expect(listDoctors(sql, { ...admin, isAdmin: false })).rejects.toBeInstanceOf(ForbiddenError);
  });
});
