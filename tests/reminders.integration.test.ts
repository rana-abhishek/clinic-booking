import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = { userId: null as string | null, sql: null as unknown as Sql };
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); } }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("../src/server/session", () => ({ currentUserId: async () => state.userId, clearSessionCookie: async () => {} }));
vi.mock("../src/server/db", () => ({ getSql: () => state.sql }));

import { adminResetDemo } from "../src/app/admin/actions";
import { GET } from "../src/app/api/cron/reset/route";
import { weekdayOf } from "../src/lib/time";
import { cancelByAdmin, listReminders, rescheduleByAdmin } from "../src/server/admin";
import { cancelForPatient, confirmBooking, listAppointmentReminders, rescheduleForPatient } from "../src/server/booking-service";
import { loadCatalog, loadSlotView, type Doctor, type ServiceRow } from "../src/server/clinic";
import { resetDemoData } from "../src/server/demo-data";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
let gp: Doctor;
let svc: ServiceRow;
let patientId: string;
let admin: { id: string; displayName: string; isAdmin: true };

const TABLES = ["users", "doctors", "services", "weekly_hours", "days_off", "appointments", "reminder_log"] as const;
const counts = async () => Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, (await sql.unsafe(`select count(*)::int as n from ${t}`))[0]!.n])));

/** A reset recreates every row with new ids, so look the sample doctor, service and users up again. */
async function refresh() {
  gp = (await loadCatalog(sql)).find((d) => d.speciality === "General physician")!;
  svc = gp.services[0]!;
  patientId = (await sql<{ id: string }[]>`select id from users where not is_admin order by created_at limit 1`)[0]!.id;
  const a = (await sql<{ id: string; display_name: string }[]>`select id, display_name from users where is_admin`)[0]!;
  admin = { id: a.id, displayName: a.display_name, isAdmin: true };
}

beforeAll(async () => {
  db = await startTestDb();
  sql = state.sql = await freshSchema(db.url);
  await resetDemoData(sql);
  await refresh();
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});
beforeEach(() => { state.userId = null; });

async function freeSlot(skip = 0) {
  const view = await loadSlotView(sql, gp, svc, new Date());
  const min = Date.now() + 5 * 86_400_000;
  return view.rule.filter((s) => s.start.getTime() > min && view.isFree(s) && weekdayOf(s.date) >= 1 && weekdayOf(s.date) <= 5 && s.time >= "09:00" && s.time < "12:00")[skip]!;
}
const book = async (skip: number) => {
  await refresh();
  const slot = await freeSlot(skip);
  const res = await confirmBooking(sql, patientId, { service: svc.slug, doctor: gp.slug, date: slot.date, time: slot.time });
  expect(res.ok).toBe(true);
  return { id: (res as { id: string }).id, slot };
};
const log = (id: string) => sql<{ kind: string; channel: string; scheduled_for: Date; body: string }[]>`
  select kind, channel, scheduled_for, body from reminder_log where appointment_id = ${id} order by scheduled_for, kind, channel`;
const kinds = async (id: string) => [...new Set((await log(id)).map((r) => r.kind))];

describe("reminder_log writes", () => {
  it("booking writes confirmation plus 24h and 2h reminders, on both channels, with the appointment's time", async () => {
    const { id, slot } = await book(0);
    const rows = await log(id);
    expect(rows).toHaveLength(6);
    expect(await kinds(id)).toEqual(["booking_confirmed", "reminder_24h", "reminder_2h"]);
    const r24 = rows.find((r) => r.kind === "reminder_24h")!;
    expect(r24.scheduled_for.getTime()).toBe(slot.start.getTime() - 24 * 3_600_000);
    expect(rows.every((r) => r.body.includes("Tulsi Court Clinic") && r.body.includes("pay at clinic"))).toBe(true);
    expect((await listAppointmentReminders(sql, id))).toHaveLength(6);
  });

  it("a failed booking (slot taken) writes no reminders", async () => {
    const { slot } = await book(1);
    const before = (await sql`select count(*)::int as n from reminder_log`)[0]!.n;
    const again = await confirmBooking(sql, patientId, { service: svc.slug, doctor: gp.slug, date: slot.date, time: slot.time });
    expect(again).toMatchObject({ ok: false, reason: "slot_taken" });
    expect((await sql`select count(*)::int as n from reminder_log`)[0]!.n).toBe(before);
  });

  it("patient reschedule replaces the pending reminders", async () => {
    const { id } = await book(2);
    const next = await freeSlot(3);
    expect(await rescheduleForPatient(sql, patientId, id, { date: next.date, time: next.time })).toMatchObject({ ok: true });
    const rows = await log(id);
    expect(await kinds(id)).toEqual(["booking_confirmed", "rescheduled", "reminder_24h", "reminder_2h"]);
    const r2 = rows.filter((r) => r.kind === "reminder_2h");
    expect(r2).toHaveLength(2);
    expect(r2.every((r) => r.scheduled_for.getTime() === next.start.getTime() - 2 * 3_600_000)).toBe(true);
  });

  it("patient cancel writes a cancelled message and drops pending reminders", async () => {
    const { id } = await book(4);
    expect(await cancelForPatient(sql, patientId, id)).toMatchObject({ ok: true });
    expect(await kinds(id)).toEqual(["booking_confirmed", "cancelled"]);
  });

  it("admin cancel and admin reschedule do the same", async () => {
    const a = await book(5);
    const b = await book(6);
    expect(await cancelByAdmin(sql, admin, a.id)).toEqual({ ok: true });
    expect(await kinds(a.id)).toEqual(["booking_confirmed", "cancelled"]);
    const next = await freeSlot(7);
    expect(await rescheduleByAdmin(sql, admin, b.id, { date: next.date, time: next.time })).toMatchObject({ ok: true });
    expect(await kinds(b.id)).toEqual(["booking_confirmed", "rescheduled", "reminder_24h", "reminder_2h"]);
  });

  it("the admin log lists them with a channel filter and rejects unknown values", async () => {
    const all = await listReminders(sql, admin, { channel: "email", pageSize: 50 });
    expect(all).toMatchObject({ ok: true });
    if (all.ok) {
      expect(all.reminders.length).toBeGreaterThan(0);
      expect(all.reminders.every((r) => r.channel === "email" && r.patientName)).toBe(true);
    }
    expect(await listReminders(sql, admin, { channel: "pigeon" })).toMatchObject({ ok: false });
    expect(await listReminders(sql, admin, { kind: "nope" })).toMatchObject({ ok: false });
  });
});

describe("resetDemoData", () => {
  it("a fresh seed has sample reminders for its booked appointments", async () => {
    const n = (await sql<{ n: number }[]>`select count(*)::int as n from reminder_log`)[0]!.n;
    expect(n).toBeGreaterThan(0);
  });

  it("restores the sample data via the admin action, then the session is stale and goes to login", async () => {
    const fresh = await (async () => { await resetDemoData(sql); return counts(); })();
    await book(0);
    expect(await counts()).not.toEqual(fresh);
    state.userId = (await sql<{ id: string }[]>`select id from users where is_admin`)[0]!.id;
    await expect(adminResetDemo()).rejects.toThrow("REDIRECT:/login");
    expect(await counts()).toEqual(fresh);
  });

  describe("cron route", () => {
    const req = (auth?: string) => new Request("http://localhost/api/cron/reset", { headers: auth ? { authorization: auth } : {} });

    it("returns 401 without or with a wrong secret and changes nothing", async () => {
      vi.stubEnv("CRON_SECRET", "s3cret-value-for-tests");
      await book(8);
      const before = await counts();
      expect((await GET(req())).status).toBe(401);
      expect((await GET(req("Bearer wrong"))).status).toBe(401);
      expect((await GET(req("s3cret-value-for-tests"))).status).toBe(401);
      expect(await counts()).toEqual(before);
      vi.unstubAllEnvs();
    });

    it("refuses when CRON_SECRET is unset, even with an empty bearer", async () => {
      vi.stubEnv("CRON_SECRET", "");
      expect((await GET(req("Bearer "))).status).toBe(401);
      expect((await GET(req("Bearer undefined"))).status).toBe(401);
      vi.unstubAllEnvs();
    });

    it("with the right secret restores the sample data", async () => {
      vi.stubEnv("CRON_SECRET", "s3cret-value-for-tests");
      const fresh = await (async () => { await resetDemoData(sql); return counts(); })();
      await book(9);
      const res = await GET(req("Bearer s3cret-value-for-tests"));
      expect(res.status).toBe(200);
      expect(await counts()).toEqual(fresh);
      vi.unstubAllEnvs();
    });
  });
});
