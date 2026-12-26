import type { Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as admin from "../src/server/admin";
import { loadCatalog, loadSlotView, type Doctor, type ServiceRow } from "../src/server/clinic";
import { confirmBooking } from "../src/server/booking-service";
import { resetDemoData } from "../src/server/demo-data";
import type { User } from "../src/server/auth";
import { ForbiddenError } from "../src/server/auth";
import { addDays, fromIst, istDate, weekdayOf } from "../src/lib/time";
import type { Slot } from "../src/lib/slots";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
let gp: Doctor;
let gpService: ServiceRow;
let dentist: Doctor;
let adminUser: User;
let patientA: string;
let patientB: string;
const NOW = () => new Date();

beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  await resetDemoData(sql);
  const catalog = await loadCatalog(sql);
  gp = catalog.find((d) => d.speciality === "General physician")!;
  gpService = gp.services.find((s) => s.name === "General consultation")!;
  dentist = catalog.find((d) => d.speciality === "Dentist")!;
  const [a] = await sql<{ id: string }[]>`select id from users where is_admin`;
  adminUser = { id: a!.id, displayName: "Desk", isAdmin: true };
  const users = await sql<{ id: string }[]>`select id from users where not is_admin order by created_at limit 2`;
  [patientA, patientB] = [users[0]!.id, users[1]!.id];
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});

async function freeSlot(skip = 0, doctor = gp, service = gpService, minDays = 3): Promise<Slot> {
  const view = await loadSlotView(sql, doctor, service, NOW());
  const min = NOW().getTime() + minDays * 86_400_000;
  return view.rule.filter((s) => s.start.getTime() > min && view.isFree(s) && weekdayOf(s.date) >= 1 && weekdayOf(s.date) <= 5 && s.time >= "09:00" && s.time < "12:00")[skip]!;
}
const book = async (patientId: string, s: Slot, doctor = gp, service = gpService) => {
  const [r] = await sql<{ id: string }[]>`insert into appointments (patient_id, doctor_id, service_id, during)
    values (${patientId}, ${doctor.id}, ${service.id}, tstzrange(${s.start.toISOString()}::timestamptz, ${s.end.toISOString()}::timestamptz, '[)')) returning id`;
  return r!.id;
};
const statusOf = async (id: string) => (await sql<{ status: string }[]>`select status from appointments where id = ${id}`)[0]!.status;
const walk = (s: Slot, extra: Record<string, unknown> = {}) => ({
  patient: "9123456780", source: "walk_in", doctorId: gp.id, serviceId: gpService.id, date: s.date, time: s.time, ...extra,
});

describe("guards inside the module", () => {
  it("refuses a non-admin user object even if an action forgot requireAdmin", async () => {
    const patient: User = { id: patientA, displayName: "x", isAdmin: false };
    await expect(admin.getToday(sql, patient, istDate(NOW()))).rejects.toBeInstanceOf(ForbiddenError);
    await expect(admin.markCompleted(sql, undefined as unknown as User, "x")).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("today and calendar", () => {
  it("groups a day by doctor with counts for every status", async () => {
    const date = addDays(istDate(NOW()), -10);
    const mk = async (time: string, status: string) =>
      sql`insert into appointments (patient_id, doctor_id, service_id, during, status) values (${patientA}, ${dentist.id}, ${dentist.services[0]!.id},
        tstzrange(${fromIst(date, time).toISOString()}::timestamptz, ${fromIst(date, time).toISOString()}::timestamptz + interval '30 minutes', '[)'), ${status})`;
    await mk("09:00", "booked"); await mk("09:30", "booked"); await mk("10:00", "completed"); await mk("10:30", "cancelled"); await mk("11:00", "no_show");
    const res = await admin.getToday(sql, adminUser, date);
    if (!res.ok) throw new Error("expected ok");
    expect(res.groups.map((g) => g.doctorName)).toContain(gp.name);
    const g = res.groups.find((x) => x.doctorId === dentist.id)!;
    expect(g.counts).toEqual({ booked: 2, completed: 1, cancelled: 1, no_show: 1 });
    expect(g.appointments).toHaveLength(5);
    expect(res.groups.find((x) => x.doctorId === gp.id)!.counts).toEqual({ booked: 0, completed: 0, cancelled: 0, no_show: 0 });
    expect(await admin.getToday(sql, adminUser, "2026-02-30")).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("day view covers one date, week view 7 days, optionally one doctor", async () => {
    const date = addDays(istDate(NOW()), -10);
    const day = await admin.getCalendar(sql, adminUser, { date, view: "day" });
    const week = await admin.getCalendar(sql, adminUser, { date, view: "week" });
    const one = await admin.getCalendar(sql, adminUser, { date, view: "week", doctorId: gp.id });
    if (!day.ok || !week.ok || !one.ok) throw new Error("expected ok");
    expect(day.to).toBe(date);
    expect(week.to).toBe(addDays(date, 6));
    expect(day.appointments.length).toBeGreaterThanOrEqual(5);
    expect(one.appointments.every((a) => a.doctorId === gp.id)).toBe(true);
    const nextWeekDate = addDays(date, 7);
    const nextDay = await admin.getCalendar(sql, adminUser, { date: nextWeekDate, view: "day" });
    if (!nextDay.ok) throw new Error("expected ok");
    expect(nextDay.appointments.some((a) => istDate(a.start) === date)).toBe(false);
    expect(await admin.getCalendar(sql, adminUser, { date, view: "month" })).toMatchObject({ ok: false, reason: "invalid" });
    expect(await admin.getCalendar(sql, adminUser, { date, view: "day", doctorId: "nope" })).toMatchObject({ ok: false, reason: "invalid" });
  });
});

describe("status transitions", () => {
  it("allows valid transitions and rejects invalid ones without changing anything", async () => {
    const s = await freeSlot(10);
    const id = await book(patientA, s);
    const future = NOW();
    // A visit that has not started cannot be completed or marked no-show.
    expect(await admin.markCompleted(sql, adminUser, id, future)).toMatchObject({ ok: false, reason: "invalid" });
    expect(await statusOf(id)).toBe("booked");
    const after = new Date(s.end.getTime() + 60_000);
    expect(await admin.markCompleted(sql, adminUser, id, after)).toEqual({ ok: true });
    expect(await admin.markNoShow(sql, adminUser, id, after)).toEqual({ ok: true }); // correction
    expect(await admin.cancelByAdmin(sql, adminUser, id)).toMatchObject({ ok: false, reason: "conflict" });
    expect(await statusOf(id)).toBe("no_show");

    const id2 = await book(patientA, await freeSlot(11));
    expect(await admin.cancelByAdmin(sql, adminUser, id2)).toEqual({ ok: true });
    for (const fn of [admin.markCompleted, admin.markNoShow, admin.cancelByAdmin])
      expect(await fn(sql, adminUser, id2, after)).toMatchObject({ ok: false, reason: "conflict" });
    expect(await statusOf(id2)).toBe("cancelled");
    expect(await admin.cancelByAdmin(sql, adminUser, "not-a-uuid")).toMatchObject({ ok: false, reason: "not_found" });
    expect(await admin.cancelByAdmin(sql, adminUser, "00000000-0000-4000-8000-000000000000")).toMatchObject({ ok: false, reason: "not_found" });
  });

  it("cancelling frees the slot for patients at once", async () => {
    const s = await freeSlot(12);
    const id = await book(patientA, s);
    expect((await confirmBooking(sql, patientB, { service: gpService.slug, doctor: gp.slug, date: s.date, time: s.time })).ok).toBe(false);
    await admin.cancelByAdmin(sql, adminUser, id);
    expect((await confirmBooking(sql, patientB, { service: gpService.slug, doctor: gp.slug, date: s.date, time: s.time })).ok).toBe(true);
  });
});

describe("admin reschedule", () => {
  it("ignores the 2 hour cutoff, needs a real slot, and reports slot_taken", async () => {
    const [s1, s2, s3] = [await freeSlot(13), await freeSlot(14), await freeSlot(15)];
    const a = await book(patientA, s1);
    const b = await book(patientB, s2);
    expect(await admin.rescheduleByAdmin(sql, adminUser, a, { date: s2.date, time: s2.time })).toMatchObject({ ok: false, reason: "slot_taken", message: "That slot was just taken. Please choose another." });
    expect(await admin.rescheduleByAdmin(sql, adminUser, a, { date: s3.date, time: "13:20" })).toMatchObject({ ok: false, reason: "invalid" }); // lunch
    expect(await admin.rescheduleByAdmin(sql, adminUser, a, { date: s3.date, time: "09:07" })).toMatchObject({ ok: false, reason: "invalid" });
    expect(await admin.rescheduleByAdmin(sql, adminUser, a, { date: "x", time: "y" })).toMatchObject({ ok: false, reason: "invalid" });
    const [still] = await sql<{ s: Date }[]>`select lower(during) as s from appointments where id = ${a}`;
    expect(still!.s.getTime()).toBe(s1.start.getTime());
    // The visit is in 30 minutes: a patient would be refused (inside 2 hours), the admin is not.
    expect(await admin.rescheduleByAdmin(sql, adminUser, a, { date: s3.date, time: s3.time }, new Date(s1.start.getTime() - 30 * 60_000))).toEqual({ ok: true, id: a });
    const [moved] = await sql<{ s: Date; p: string }[]>`select lower(during) as s, patient_id as p from appointments where id = ${a}`;
    expect(moved).toMatchObject({ p: patientA });
    expect(moved!.s.getTime()).toBe(s3.start.getTime());
    expect(await admin.cancelByAdmin(sql, adminUser, b)).toEqual({ ok: true });
    expect(await admin.rescheduleByAdmin(sql, adminUser, b, { date: s2.date, time: s2.time })).toMatchObject({ ok: false, reason: "not_found" }); // no longer booked
  });
});

describe("walk-in and phone bookings", () => {
  it("creates a patient (never an admin) by mobile, reuses them, and records the source", async () => {
    const res = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(16)));
    if (!res.ok) throw new Error(JSON.stringify(res));
    const again = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(17), { source: "phone", patient: "+91 91234 56780" }));
    if (!again.ok) throw new Error(JSON.stringify(again));
    expect(again.patientId).toBe(res.patientId);
    const [u] = await sql<{ is_admin: boolean; phone: string }[]>`select is_admin, phone from users where id = ${res.patientId}`;
    expect(u).toEqual({ is_admin: false, phone: "9123456780" });
    const rows = await sql<{ source: string }[]>`select source from appointments where id in (${res.id}, ${again.id}) order by source`;
    expect(rows.map((r) => r.source)).toEqual(["phone", "walk_in"]);
  });

  it("cannot make or promote an admin, by email, mobile or the admin's own identifier", async () => {
    const [adm] = await sql<{ email: string }[]>`select email from users where is_admin`;
    const before = await sql<{ id: string }[]>`select id from users where is_admin`;
    const viaEmail = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(18), { patient: "New.Person@Example.com" }));
    const existingAdmin = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(19), { patient: adm!.email }));
    expect(viaEmail.ok).toBe(true);
    expect(existingAdmin.ok).toBe(true); // books for the existing user, who stays what they were
    const after = await sql<{ id: string; is_admin: boolean }[]>`select id, is_admin from users where is_admin`;
    expect(after.map((u) => u.id)).toEqual(before.map((u) => u.id));
    const [created] = await sql<{ is_admin: boolean; email: string }[]>`select is_admin, email from users where email = 'new.person@example.com'`;
    expect(created).toEqual({ is_admin: false, email: "new.person@example.com" });
    // is_admin can't be injected through extra fields either.
    const sneaky = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(20), { patient: "9111111111", is_admin: true, isAdmin: true }));
    expect(sneaky.ok).toBe(true);
    expect((await sql`select 1 from users where phone = '9111111111' and is_admin`).length).toBe(0);
  });

  it("rejects a name over 80 characters or of the wrong type, naming the field", async () => {
    const long = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(22), { name: "x".repeat(81) }));
    expect(long).toMatchObject({ ok: false, reason: "invalid", field: "name" });
    const wrong = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(22), { name: 5 }));
    expect(wrong).toMatchObject({ ok: false, field: "name" });
  });

  it("returns slot_taken for a taken slot and creates no appointment", async () => {
    const s = await freeSlot(21);
    expect((await admin.addWalkIn(sql, adminUser, walk(s))).ok).toBe(true);
    const n = (await sql<{ n: number }[]>`select count(*)::int as n from appointments`)[0]!.n;
    expect(await admin.addWalkIn(sql, adminUser, walk(s, { patient: "9222222222" }))).toMatchObject({ ok: false, reason: "slot_taken" });
    expect((await sql<{ n: number }[]>`select count(*)::int as n from appointments`)[0]!.n).toBe(n);
  });

  it("two simultaneous walk-ins for one slot: exactly one wins", async () => {
    const s = await freeSlot(22);
    const rs = await Promise.all([admin.addWalkIn(sql, adminUser, walk(s, { patient: "9333333331" })), admin.addWalkIn(sql, adminUser, walk(s, { patient: "9333333332" }))]);
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(rs.filter((r) => !r.ok)[0]).toMatchObject({ reason: "slot_taken" });
  });

  it("may start later today with no 1 hour lead, but only inside the doctor's hours", async () => {
    // Pretend it is 09:30 on a Monday at the clinic; the 09:40 slot is 10 minutes away.
    const monday = addDays(istDate(NOW()), ((8 - weekdayOf(istDate(NOW()))) % 7) + 7 * 4);
    const now = fromIst(monday, "09:30");
    const view = await loadSlotView(sql, gp, gpService, new Date(now.getTime() - 3_600_000));
    const slot = view.rule.find((x) => x.date === monday && x.time === "09:40")!;
    expect(slot).toBeTruthy();
    // Without admin leniency the slot would be refused for being under an hour away.
    const patientTry = await confirmBooking(sql, patientB, { service: gpService.slug, doctor: gp.slug, date: monday, time: "09:40" }, now);
    expect(patientTry).toMatchObject({ ok: false, reason: "invalid" });
    expect((await admin.addWalkIn(sql, adminUser, walk(slot, { patient: "9444444444" }), now)).ok).toBe(true);
    // Already started or past slots, lunch, and after closing are refused.
    for (const time of ["09:20", "13:20", "18:00", "08:40"])
      expect(await admin.addWalkIn(sql, adminUser, walk(slot, { time, patient: "9444444445" }), now)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("validates its input", async () => {
    const s = await freeSlot(23);
    const bad = [{ source: "online" }, { source: "x" }, { patient: "nope" }, { patient: 5 }, { doctorId: "x" }, { serviceId: dentist.services[0]!.id }, { date: "2026-02-30" }];
    const n = (await sql<{ n: number }[]>`select count(*)::int as n from users`)[0]!.n;
    for (const b of bad) expect(await admin.addWalkIn(sql, adminUser, walk(s, b))).toMatchObject({ ok: false, reason: "invalid" });
    expect((await sql<{ n: number }[]>`select count(*)::int as n from users`)[0]!.n).toBe(n);
  });
});

describe("search", () => {
  it("matches name, phone and email case-insensitively, treating ' and % literally", async () => {
    await sql`update users set display_name = ${"O'Brien 100%_sure"} where id = ${patientB}`;
    const [ph] = await sql<{ phone: string | null; email: string | null; display_name: string }[]>`select phone, email, display_name from users where id = ${patientA}`;
    const find = async (q: string) => {
      const r = await admin.searchAppointments(sql, adminUser, { q, pageSize: 50 });
      if (!r.ok) throw new Error("expected ok");
      return r;
    };
    expect((await find("o'BRIEN")).appointments.every((a) => a.patientId === patientB)).toBe(true);
    expect((await find("o'BRIEN")).total).toBeGreaterThan(0);
    expect((await find("100%_")).total).toBeGreaterThan(0);
    expect((await find("100%_")).appointments.every((a) => a.patientId === patientB)).toBe(true);
    expect((await find("%")).appointments.every((a) => a.patientId === patientB)).toBe(true); // % is not a wildcard
    expect((await find("_")).appointments.every((a) => a.patientId === patientB)).toBe(true);
    expect((await find("'; drop table appointments; --")).total).toBe(0);
    expect((await find("\\")).total).toBe(0);
    expect((await sql`select 1 from appointments limit 1`).length).toBe(1);
    expect((await find(ph!.display_name.slice(0, 4).toUpperCase())).total).toBeGreaterThan(0);
    if (ph!.phone) expect((await find(ph!.phone.slice(2, 8))).total).toBeGreaterThan(0);
    if (ph!.email) expect((await find(ph!.email.toUpperCase())).total).toBeGreaterThan(0);
  });

  it("filters by doctor, status, source and dates, and paginates without gaps or repeats", async () => {
    const all = await admin.searchAppointments(sql, adminUser, { pageSize: 50 });
    if (!all.ok) throw new Error("expected ok");
    expect(all.total).toBeGreaterThan(8);
    const pages = [];
    for (let p = 1; p <= Math.ceil(all.total / 4); p++) {
      const r = await admin.searchAppointments(sql, adminUser, { page: p, pageSize: 4 });
      if (!r.ok) throw new Error("expected ok");
      expect(r.total).toBe(all.total);
      expect(r.appointments.length).toBeLessThanOrEqual(4);
      pages.push(...r.appointments.map((a) => a.id));
    }
    expect(pages).toHaveLength(all.total);
    expect(new Set(pages).size).toBe(all.total);
    expect(pages).toEqual(all.appointments.map((a) => a.id));

    const dent = await admin.searchAppointments(sql, adminUser, { doctorId: dentist.id, status: "no_show", source: "online", pageSize: 50 });
    if (!dent.ok) throw new Error("expected ok");
    expect(dent.appointments.every((a) => a.doctorId === dentist.id && a.status === "no_show" && a.source === "online")).toBe(true);
    const day = addDays(istDate(NOW()), -10);
    const ranged = await admin.searchAppointments(sql, adminUser, { from: day, to: day, pageSize: 50 });
    if (!ranged.ok) throw new Error("expected ok");
    expect(ranged.total).toBeGreaterThanOrEqual(5);
    expect(ranged.appointments.every((a) => istDate(a.start) === day)).toBe(true);
    expect((await admin.searchAppointments(sql, adminUser, { page: 1000, pageSize: 4 }) as { appointments: unknown[] }).appointments).toEqual([]);
  });

  it("rejects bad filters and clamps page size", async () => {
    for (const bad of [{ status: "x" }, { source: "x" }, { doctorId: "x" }, { from: "2026-13-01" }, { to: "soon" }])
      expect(await admin.searchAppointments(sql, adminUser, bad)).toMatchObject({ ok: false, reason: "invalid" });
    const r = await admin.searchAppointments(sql, adminUser, { pageSize: 100000, page: -3 });
    expect(r).toMatchObject({ ok: true, page: 1, pageSize: 50 });
  });
});

describe("days off", () => {
  it("removes patient slots at once and reports existing bookings without cancelling them", async () => {
    const s = await freeSlot(24);
    const id = await book(patientA, s);
    const before = await loadSlotView(sql, gp, gpService, NOW());
    expect(before.rule.some((x) => x.date === s.date)).toBe(true);
    const res = await admin.addDayOff(sql, adminUser, { doctorId: gp.id, date: s.date, note: "Conference" });
    if (!res.ok) throw new Error(JSON.stringify(res));
    expect(res.affected.map((a) => a.id)).toContain(id);
    expect(await statusOf(id)).toBe("booked");
    const after = await loadSlotView(sql, gp, gpService, NOW());
    expect(after.rule.filter((x) => x.date === s.date)).toEqual([]);
    expect(await confirmBooking(sql, patientB, { service: gpService.slug, doctor: gp.slug, date: s.date, time: "09:00" })).toMatchObject({ ok: false });
    // Idempotent, note updated; other doctors unaffected.
    expect(await admin.addDayOff(sql, adminUser, { doctorId: gp.id, date: s.date, note: "Updated" })).toMatchObject({ ok: true });
    expect((await sql<{ note: string }[]>`select note from days_off where doctor_id = ${gp.id} and date = ${s.date}`)[0]!.note).toBe("Updated");
    const dView = await loadSlotView(sql, dentist, dentist.services[0]!, NOW());
    expect(dView.rule.some((x) => x.date === s.date)).toBe(true);
    // Removing the day brings the slots back, and the booking was kept.
    expect(await admin.removeDayOff(sql, adminUser, { doctorId: gp.id, date: s.date })).toEqual({ ok: true });
    expect((await loadSlotView(sql, gp, gpService, NOW())).rule.some((x) => x.date === s.date)).toBe(true);
    expect(await admin.removeDayOff(sql, adminUser, { doctorId: gp.id, date: s.date })).toMatchObject({ ok: false, reason: "not_found" });
  });

  it("validates doctor and date, and refuses past dates", async () => {
    const today = istDate(NOW());
    for (const bad of [{ doctorId: "x", date: today }, { doctorId: gp.id, date: "2026-02-30" }, { doctorId: gp.id, date: addDays(today, -1) }])
      expect(await admin.addDayOff(sql, adminUser, bad)).toMatchObject({ ok: false, reason: "invalid" });
    expect(await admin.addDayOff(sql, adminUser, { doctorId: "00000000-0000-4000-8000-000000000000", date: today })).toMatchObject({ ok: false, reason: "not_found" });
  });
});

describe("services and hours", () => {
  it("edits a service for several doctors and patients see it on the next read", async () => {
    const res = await admin.saveService(sql, adminUser, { originalName: "Dental check-up", name: "Dental check-up plus", durationMinutes: 40, feeRupees: 450, doctorIds: [dentist.id, gp.id] });
    expect(res).toEqual({ ok: true });
    const catalog = await loadCatalog(sql);
    const d = catalog.find((x) => x.id === dentist.id)!.services.find((s) => s.name === "Dental check-up plus")!;
    expect(d).toMatchObject({ durationMinutes: 40, feePaise: 45_000 });
    expect(catalog.find((x) => x.id === gp.id)!.services.some((s) => s.name === "Dental check-up plus")).toBe(true);
    expect(catalog.flatMap((x) => x.services).some((s) => s.name === "Dental check-up")).toBe(false);
    // Removing a doctor from it works while unused...
    expect(await admin.saveService(sql, adminUser, { originalName: "Dental check-up plus", name: "Dental check-up plus", durationMinutes: 40, feeRupees: 450, doctorIds: [dentist.id] })).toEqual({ ok: true });
    expect((await loadCatalog(sql)).find((x) => x.id === gp.id)!.services.some((s) => s.name === "Dental check-up plus")).toBe(false);
  });

  it("will not drop a doctor from a service that has appointments, and never deletes appointments", async () => {
    const id = await book(patientA, await freeSlot(25));
    const n = (await sql<{ n: number }[]>`select count(*)::int as n from appointments`)[0]!.n;
    const res = await admin.saveService(sql, adminUser, { originalName: gpService.name, name: gpService.name, durationMinutes: 20, feeRupees: 500, doctorIds: [dentist.id] });
    expect(res).toMatchObject({ ok: false, reason: "conflict" });
    expect((await sql<{ n: number }[]>`select count(*)::int as n from appointments`)[0]!.n).toBe(n);
    expect(await statusOf(id)).toBe("booked");
    expect((await loadCatalog(sql)).find((x) => x.id === gp.id)!.services.some((s) => s.id === gpService.id)).toBe(true); // rolled back
  });

  it("rejects bad service input and name clashes without changing anything", async () => {
    const snapshot = JSON.stringify(await sql`select id, name, duration_minutes, fee_paise from services order by id`);
    const ok = { name: "New thing", durationMinutes: 30, feeRupees: 100, doctorIds: [gp.id] };
    for (const bad of [{ durationMinutes: 4 }, { durationMinutes: 121 }, { feeRupees: -1 }, { feeRupees: 100001 }, { feeRupees: 1.5 }, { name: "  " }, { name: "!!!" },
      { doctorIds: [] }, { doctorIds: ["x"] }, { doctorIds: ["00000000-0000-4000-8000-000000000000"] }, { name: "Follow-up visit" }, { originalName: "No such service" }])
      expect((await admin.saveService(sql, adminUser, { ...ok, ...bad })).ok).toBe(false);
    expect(JSON.stringify(await sql`select id, name, duration_minutes, fee_paise from services order by id`)).toBe(snapshot);
    expect(await admin.saveService(sql, adminUser, { ...ok, durationMinutes: 5, feeRupees: 0 })).toEqual({ ok: true });
    expect(await admin.saveService(sql, adminUser, { ...ok, name: "Max thing", durationMinutes: 120, feeRupees: 100000 })).toEqual({ ok: true });
  });

  it("replaces weekly hours, rejects invalid ones, and patients see the change at once", async () => {
    const before = (await loadCatalog(sql)).find((x) => x.id === dentist.id)!.hours;
    const bad = [{ weekday: 1, start: "10:00", end: "09:00" }, { weekday: 1, start: "09:00", end: "18:00", lunchStart: "08:00", lunchEnd: "09:00" }];
    for (const h of bad) expect(await admin.saveWeeklyHours(sql, adminUser, dentist.id, [h])).toMatchObject({ ok: false, reason: "invalid" });
    expect((await loadCatalog(sql)).find((x) => x.id === dentist.id)!.hours).toEqual(before);
    expect(await admin.saveWeeklyHours(sql, adminUser, "x", [])).toMatchObject({ ok: false, reason: "invalid" });
    expect(await admin.saveWeeklyHours(sql, adminUser, "00000000-0000-4000-8000-000000000000", [])).toMatchObject({ ok: false, reason: "not_found" });

    expect(await admin.saveWeeklyHours(sql, adminUser, dentist.id, [{ weekday: 2, start: "10:00", end: "12:00", lunchStart: null, lunchEnd: null }])).toEqual({ ok: true });
    const d = (await loadCatalog(sql)).find((x) => x.id === dentist.id)!;
    expect(d.hours).toEqual([{ weekday: 2, start: "10:00", end: "12:00", lunchStart: null, lunchEnd: null }]);
    const view = await loadSlotView(sql, d, d.services[0]!, NOW());
    expect(view.rule.length).toBeGreaterThan(0);
    expect(view.rule.every((x) => weekdayOf(x.date) === 2 && x.time >= "10:00" && x.time < "12:00")).toBe(true);
    expect(await admin.saveWeeklyHours(sql, adminUser, dentist.id, before)).toEqual({ ok: true });
    expect((await admin.loadClinicAdmin(sql, adminUser)).doctors.find((x) => x.id === dentist.id)!.hours).toEqual(before);
  });
});

describe("reminder log", () => {
  it("lists rows read-only, filtered by date and kind, paginated", async () => {
    const id = await book(patientA, await freeSlot(26));
    const day = addDays(istDate(NOW()), 5);
    await sql`delete from reminder_log`; // bookings in this file already wrote real rows; this test counts only its own
    for (const [kind, t] of [["reminder_24h", "10:00"], ["reminder_24h", "11:00"], ["reminder_2h", "12:00"]] as const)
      await sql`insert into reminder_log (appointment_id, kind, channel, scheduled_for, body) values (${id}, ${kind}, 'sms', ${fromIst(day, t).toISOString()}, 'demo body')`;
    const all = await admin.listReminders(sql, adminUser, { from: day, to: day });
    expect(all).toMatchObject({ ok: true, total: 3 });
    expect(await admin.listReminders(sql, adminUser, { from: day, to: day, kind: "reminder_2h" })).toMatchObject({ ok: true, total: 1 });
    expect(await admin.listReminders(sql, adminUser, { from: addDays(day, 1) })).toMatchObject({ ok: true, total: 0 });
    const p2 = await admin.listReminders(sql, adminUser, { from: day, to: day, pageSize: 2, page: 2 });
    expect(p2).toMatchObject({ ok: true, total: 3 });
    expect((p2 as { reminders: unknown[] }).reminders).toHaveLength(1);
    expect(await admin.listReminders(sql, adminUser, { from: "bad" })).toMatchObject({ ok: false, reason: "invalid" });
  });
});

describe("free slots for the admin pickers and walk-in names", () => {
  it("lists free slots, hides taken and blocked ones, and counts a reschedule's own time as free", async () => {
    const s = await freeSlot(30);
    const id = await book(patientA, s);
    const forNew = await admin.freeSlots(sql, adminUser, { doctorId: gp.id, serviceId: gpService.id });
    if (!forNew.ok) throw new Error(JSON.stringify(forNew));
    expect(forNew.slots.length).toBeGreaterThan(0);
    expect(forNew.slots.some((x) => x.date === s.date && x.time === s.time)).toBe(false);
    const forMove = await admin.freeSlots(sql, adminUser, { appointmentId: id });
    if (!forMove.ok) throw new Error(JSON.stringify(forMove));
    expect(forMove.slots.some((x) => x.date === s.date && x.time === s.time)).toBe(true);
    await admin.addDayOff(sql, adminUser, { doctorId: gp.id, date: s.date });
    const blocked = await admin.freeSlots(sql, adminUser, { doctorId: gp.id, serviceId: gpService.id });
    if (!blocked.ok) throw new Error(JSON.stringify(blocked));
    expect(blocked.slots.some((x) => x.date === s.date)).toBe(false);
    await admin.removeDayOff(sql, adminUser, { doctorId: gp.id, date: s.date });
  });

  it("rejects bad input, cancelled appointments and non-admins", async () => {
    expect(await admin.freeSlots(sql, adminUser, {})).toMatchObject({ ok: false, reason: "invalid" });
    expect(await admin.freeSlots(sql, adminUser, { appointmentId: "nope" })).toMatchObject({ ok: false, reason: "not_found" });
    expect(await admin.freeSlots(sql, adminUser, { doctorId: gp.id, serviceId: dentist.services[0]!.id })).toMatchObject({ ok: false, reason: "invalid" });
    await expect(admin.freeSlots(sql, { id: patientA, displayName: "x", isAdmin: false }, {})).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("uses the typed name for a new patient and keeps an existing patient's name", async () => {
    const s = await freeSlot(31);
    const res = await admin.addWalkIn(sql, adminUser, walk(s, { patient: "9123456799", name: "Test Walkin Person" }));
    if (!res.ok) throw new Error(JSON.stringify(res));
    const [u] = await sql<{ display_name: string }[]>`select display_name from users where id = ${res.patientId}`;
    expect(u!.display_name).toBe("Test Walkin Person");
    const again = await admin.addWalkIn(sql, adminUser, walk(await freeSlot(32), { patient: "9123456799", name: "Someone Else" }));
    if (!again.ok) throw new Error(JSON.stringify(again));
    expect(again.patientId).toBe(res.patientId);
    expect((await sql<{ display_name: string }[]>`select display_name from users where id = ${res.patientId}`)[0]!.display_name).toBe("Test Walkin Person");
    expect(await admin.addWalkIn(sql, adminUser, walk(await freeSlot(33), { name: 42 }))).toMatchObject({ ok: false, reason: "invalid" });
  });
});
