import type { Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cancelForPatient, confirmBooking, getOwnAppointment, rescheduleForPatient } from "../src/server/booking-service";
import { loadCatalog, loadSlotView, type Doctor, type ServiceRow } from "../src/server/clinic";
import { resetDemoData } from "../src/server/demo-data";
import type { Slot } from "../src/lib/slots";
import { weekdayOf } from "../src/lib/time";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let sql: Sql;
let gp: Doctor;
let gpService: ServiceRow;
let dentist: Doctor;
let userA: string;
let userB: string;
const NOW = () => new Date();

beforeAll(async () => {
  db = await startTestDb();
  sql = await freshSchema(db.url);
  await resetDemoData(sql);
  const catalog = await loadCatalog(sql);
  gp = catalog.find((d) => d.speciality === "General physician")!;
  gpService = gp.services.find((s) => s.name === "General consultation")!;
  dentist = catalog.find((d) => d.speciality === "Dentist")!;
  const users = await sql<{ id: string }[]>`select id from users where not is_admin order by created_at limit 2`;
  [userA, userB] = [users[0]!.id, users[1]!.id];
});
afterAll(async () => {
  await sql?.end();
  await db?.stop();
});

/** A free weekday slot (Mon to Fri) at least 3 days out, so cutoffs never interfere. `skip` picks later ones. */
async function freeSlot(skip = 0, doctor = gp, service = gpService): Promise<Slot> {
  const view = await loadSlotView(sql, doctor, service, NOW());
  const min = NOW().getTime() + 3 * 86_400_000;
  const found = view.rule.filter((s) => s.start.getTime() > min && view.isFree(s) && weekdayOf(s.date) >= 1 && weekdayOf(s.date) <= 5 && s.time >= "09:00" && s.time < "12:00");
  return found[skip]!;
}
const form = (s: Pick<Slot, "date" | "time">, extra: Record<string, unknown> = {}) => ({
  service: gpService.slug, doctor: gp.slug, date: s.date, time: s.time, ...extra,
});
const count = async () => (await sql`select count(*)::int as n from appointments`)[0]!.n as number;

describe("confirmBooking validation", () => {
  it("books a real slot, with the end computed from the service duration and any client end ignored", async () => {
    const slot = await freeSlot(0);
    const res = await confirmBooking(sql, userA, form(slot, { end: new Date(slot.start.getTime() + 5 * 3_600_000).toISOString(), price: 1, duration: 300 }));
    expect(res.ok).toBe(true);
    const [row] = await sql<{ mins: number }[]>`select extract(epoch from upper(during) - lower(during))::int / 60 as mins from appointments where id = ${(res as { id: string }).id}`;
    expect(row!.mins).toBe(gpService.durationMinutes);
    await sql`delete from appointments where id = ${(res as { id: string }).id}`;
  });

  it("rejects an unknown service and a doctor who does not offer the service", async () => {
    const slot = await freeSlot(1);
    const before = await count();
    expect(await confirmBooking(sql, userA, form(slot, { service: "no-such-service" }))).toMatchObject({ ok: false, reason: "invalid" });
    const dentalSlug = dentist.services[0]!.slug;
    expect(await confirmBooking(sql, userA, form(slot, { service: dentalSlug }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(await confirmBooking(sql, userA, form(slot, { doctor: "dr-nobody" }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(await count()).toBe(before);
  });

  it("rejects a start that is not on a slot boundary, or inside lunch", async () => {
    const slot = await freeSlot(1);
    const before = await count();
    const [h, m] = slot.time.split(":").map(Number);
    const off = `${String(h).padStart(2, "0")}:${String((m! + 5) % 60).padStart(2, "0")}`;
    expect(await confirmBooking(sql, userA, form(slot, { time: off }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(await confirmBooking(sql, userA, form(slot, { time: "13:00" }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(await confirmBooking(sql, userA, form(slot, { time: "13:20" }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(await confirmBooking(sql, userA, form(slot, { time: "9am" }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(await count()).toBe(before);
  });

  it("rejects less than 1 hour ahead and more than 30 days ahead", async () => {
    const slot = await freeSlot(2);
    const before = await count();
    const thirtyMinBefore = new Date(slot.start.getTime() - 30 * 60_000);
    expect(await confirmBooking(sql, userA, form(slot), thirtyMinBefore)).toMatchObject({ ok: false, reason: "invalid" });
    const day31 = new Date(slot.start.getTime() - 31 * 86_400_000);
    expect(await confirmBooking(sql, userA, form(slot), day31)).toMatchObject({ ok: false, reason: "invalid" });
    expect(await count()).toBe(before);
    // Positive controls: the same slot is fine with 2 hours and 29 days of notice.
    for (const now of [new Date(slot.start.getTime() - 2 * 3_600_000), new Date(slot.start.getTime() - 29 * 86_400_000)]) {
      const ok = await confirmBooking(sql, userA, form(slot), now);
      expect(ok.ok).toBe(true);
      await sql`delete from appointments where id = ${(ok as { id: string }).id}`;
    }
  });

  it("blocking a doctor's day removes those slots and rejects a confirm for that day", async () => {
    const slot = await freeSlot(3);
    const before = await loadSlotView(sql, gp, gpService, NOW());
    expect(before.rule.some((s) => s.date === slot.date)).toBe(true);
    await sql`insert into days_off (doctor_id, date, note) values (${gp.id}, ${slot.date}, 'test block')`;
    const after = await loadSlotView(sql, gp, gpService, NOW());
    expect(after.rule.filter((s) => s.date === slot.date)).toEqual([]);
    expect(await confirmBooking(sql, userA, form(slot))).toMatchObject({ ok: false, reason: "invalid" });
    await sql`delete from days_off where doctor_id = ${gp.id} and date = ${slot.date}`;
  });
});

describe("own appointments only, and the 2 hour cutoff", () => {
  it("user B cannot cancel or reschedule user A's appointment", async () => {
    const [s1, s2] = [await freeSlot(4), await freeSlot(5)];
    const booked = (await confirmBooking(sql, userA, form(s1))) as { ok: true; id: string };
    expect(booked.ok).toBe(true);
    expect(await getOwnAppointment(sql, userB, booked.id)).toBeNull();
    expect(await cancelForPatient(sql, userB, booked.id)).toMatchObject({ ok: false, reason: "not_found" });
    expect(await rescheduleForPatient(sql, userB, booked.id, { date: s2.date, time: s2.time })).toMatchObject({ ok: false, reason: "not_found" });
    const [row] = await sql<{ status: string; s: Date }[]>`select status, lower(during) as s from appointments where id = ${booked.id}`;
    expect(row!.status).toBe("booked");
    expect(row!.s.getTime()).toBe(s1.start.getTime());
    await sql`delete from appointments where id = ${booked.id}`;
  });

  it("rejects cancel and reschedule less than 2 hours before, allows them before", async () => {
    const [s1, s2] = [await freeSlot(4), await freeSlot(5)];
    const booked = (await confirmBooking(sql, userA, form(s1))) as { ok: true; id: string };
    const late = new Date(s1.start.getTime() - 90 * 60_000);
    expect(await cancelForPatient(sql, userA, booked.id, late)).toMatchObject({ ok: false, reason: "too_late" });
    expect(await rescheduleForPatient(sql, userA, booked.id, { date: s2.date, time: s2.time }, late)).toMatchObject({ ok: false, reason: "too_late" });
    const [row] = await sql<{ status: string; s: Date }[]>`select status, lower(during) as s from appointments where id = ${booked.id}`;
    expect(row!.status).toBe("booked");
    expect(row!.s.getTime()).toBe(s1.start.getTime());
    const early = new Date(s1.start.getTime() - 3 * 3_600_000);
    expect(await cancelForPatient(sql, userA, booked.id, early)).toMatchObject({ ok: true });
    expect(await cancelForPatient(sql, userA, booked.id, early)).toMatchObject({ ok: false, reason: "not_found" }); // no longer booked
  });
});

describe("reschedule and cancel", () => {
  it("moves the booking, frees the old time at once, and a taken target leaves the original unchanged", async () => {
    const [s1, s2, s3] = [await freeSlot(6), await freeSlot(7), await freeSlot(8)];
    const a = (await confirmBooking(sql, userA, form(s1))) as { ok: true; id: string };
    const b = (await confirmBooking(sql, userB, form(s2))) as { ok: true; id: string };
    expect(a.ok && b.ok).toBe(true);

    const clash = await rescheduleForPatient(sql, userA, a.id, { date: s2.date, time: s2.time });
    expect(clash).toMatchObject({ ok: false, reason: "slot_taken", message: "That slot was just taken. Please choose another." });
    const [unchanged] = await sql<{ s: Date; status: string }[]>`select lower(during) as s, status from appointments where id = ${a.id}`;
    expect(unchanged).toMatchObject({ status: "booked" });
    expect(unchanged!.s.getTime()).toBe(s1.start.getTime());

    const moved = await rescheduleForPatient(sql, userA, a.id, { date: s3.date, time: s3.time });
    expect(moved.ok).toBe(true);
    const [after] = await sql<{ s: Date }[]>`select lower(during) as s from appointments where id = ${a.id}`;
    expect(after!.s.getTime()).toBe(s3.start.getTime());
    const view = await loadSlotView(sql, gp, gpService, NOW());
    expect(view.rule.filter((s) => s.start.getTime() === s1.start.getTime()).every((s) => view.isFree(s))).toBe(true);
    expect((await confirmBooking(sql, userB, form(s1))).ok).toBe(true); // the old time is bookable by someone else

    // Cancelling frees the slot for someone else too.
    expect(await cancelForPatient(sql, userA, a.id)).toMatchObject({ ok: true });
    expect((await confirmBooking(sql, userB, form(s3))).ok).toBe(true);
  });

  it("reports slot_taken (not an error) when a taken time is confirmed", async () => {
    const s = await freeSlot(9);
    expect((await confirmBooking(sql, userA, form(s))).ok).toBe(true);
    expect(await confirmBooking(sql, userB, form(s))).toMatchObject({ ok: false, reason: "slot_taken" });
  });
});
