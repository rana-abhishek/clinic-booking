import "server-only";
import type { Sql } from "postgres";
import { canTransition, checkService, checkWeeklyHours, escapeLike, isRealDate, SOURCES, STATUSES, type Status } from "../lib/admin-rules";
import { slugify } from "../lib/format";
import { CHANNELS, REMINDER_KINDS } from "../lib/reminders";
import { MIN_LEAD_MINUTES, type WeeklyHours } from "../lib/slots";
import { addDays, fromIst, istDate } from "../lib/time";
import { ForbiddenError, type User } from "./auth";
import { bookAppointment, cancelAppointment, rescheduleAppointment, SLOT_TAKEN } from "./booking";
import { isChosen, isUuid, resolveSlot } from "./booking-service";
import { loadCatalog, loadSlotView } from "./clinic";
import { resetDemoData } from "./demo-data";
import { findOrCreatePatient, parseIdentifier } from "./login";

/**
 * Admin server logic. Every function takes the admin returned by `requireAdmin()` (called first in each server
 * action) and re-checks it, so these functions can never be reached with a patient or anonymous caller.
 * All dates are IST "YYYY-MM-DD". Nothing here cancels or deletes an appointment unless the admin asked for it.
 */
function assertAdmin(admin: User): void {
  if (!admin || admin.isAdmin !== true) throw new ForbiddenError();
}

export type Fail = { ok: false; reason: "invalid" | "not_found" | "slot_taken" | "conflict"; message: string; field?: "name" | "phone" | "doctor" | "service" | "slot" };
const fail = (reason: Fail["reason"], message: string, field?: Fail["field"]): Fail => (field ? { ok: false, reason, message, field } : { ok: false, reason, message });
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const text = (v: unknown, max = 200) => (typeof v === "string" && v.trim().length <= max ? v.trim() : "");

export type AdminAppointment = {
  id: string; status: Status; source: string; start: Date; end: Date;
  patientId: string; patientName: string; patientPhone: string | null; patientEmail: string | null;
  doctorId: string; doctorName: string; serviceId: string; serviceName: string; feePaise: number;
};

type Row = {
  id: string; status: Status; source: string; s: Date; e: Date; patient_id: string; pname: string; phone: string | null; email: string | null;
  doctor_id: string; dname: string; service_id: string; sname: string; fee: number;
};
const mapRow = (r: Row): AdminAppointment => ({
  id: r.id, status: r.status, source: r.source, start: r.s, end: r.e, patientId: r.patient_id, patientName: r.pname,
  patientPhone: r.phone, patientEmail: r.email, doctorId: r.doctor_id, doctorName: r.dname, serviceId: r.service_id,
  serviceName: r.sname, feePaise: r.fee,
});
const SELECT = (sql: Sql) => sql`
  select a.id, a.status, a.source, lower(a.during) as s, upper(a.during) as e, a.patient_id, u.display_name as pname,
    u.phone, u.email, a.doctor_id, d.name as dname, a.service_id, sv.name as sname, sv.fee_paise as fee
  from appointments a join users u on u.id = a.patient_id join doctors d on d.id = a.doctor_id join services sv on sv.id = a.service_id`;

/** Half-open instant range covering IST dates [from, to]. */
const range = (from: string, to: string) => ({ lo: fromIst(from, "00:00").toISOString(), hi: fromIst(addDays(to, 1), "00:00").toISOString() });

// ---------- 1. Today ----------
export type TodayGroup = {
  doctorId: string; doctorName: string; counts: Record<Status, number>; appointments: AdminAppointment[];
};

export async function getToday(sql: Sql, admin: User, rawDate: unknown): Promise<{ ok: true; date: string; groups: TodayGroup[] } | Fail> {
  assertAdmin(admin);
  if (!isRealDate(rawDate)) return fail("invalid", "Choose a valid date.");
  const { lo, hi } = range(rawDate, rawDate);
  const doctors = await sql<{ id: string; name: string }[]>`select id, name from doctors where active order by name`;
  const rows = await sql<Row[]>`${SELECT(sql)} where lower(a.during) >= ${lo}::timestamptz and lower(a.during) < ${hi}::timestamptz order by lower(a.during)`;
  const appts = rows.map(mapRow);
  const groups = doctors.map((d) => {
    const mine = appts.filter((a) => a.doctorId === d.id);
    const counts: Record<Status, number> = { booked: 0, completed: 0, cancelled: 0, no_show: 0 };
    for (const a of mine) counts[a.status]++;
    return { doctorId: d.id, doctorName: d.name, counts, appointments: mine };
  });
  return { ok: true, date: rawDate, groups };
}

// ---------- 2. Calendar ----------
export async function getCalendar(sql: Sql, admin: User, raw: unknown) {
  assertAdmin(admin);
  const r = rec(raw);
  const date = r.date;
  if (!isRealDate(date)) return fail("invalid", "Choose a valid date.");
  if (r.view !== "day" && r.view !== "week") return fail("invalid", "View must be day or week.");
  if (r.doctorId != null && !isUuid(r.doctorId)) return fail("invalid", "Unknown doctor.");
  const doctorId = (r.doctorId as string | null | undefined) ?? null;
  const to = r.view === "day" ? date : addDays(date, 6);
  const { lo, hi } = range(date, to);
  const rows = await sql<Row[]>`${SELECT(sql)} where lower(a.during) >= ${lo}::timestamptz and lower(a.during) < ${hi}::timestamptz
      and (${doctorId}::uuid is null or a.doctor_id = ${doctorId}::uuid) order by lower(a.during)`;
  const off = await sql<{ doctor_id: string; d: string; note: string | null }[]>`
      select doctor_id, to_char(date, 'YYYY-MM-DD') as d, note from days_off
      where date between ${date}::date and ${to}::date and (${doctorId}::uuid is null or doctor_id = ${doctorId}::uuid) order by date`;
  return {
    ok: true as const, view: r.view, from: date, to, appointments: rows.map(mapRow),
    daysOff: off.map((o) => ({ doctorId: o.doctor_id, date: o.d, note: o.note })),
  };
}

// ---------- 3. Appointments ----------
const MAX_PAGE_SIZE = 50;

export async function searchAppointments(sql: Sql, admin: User, raw: unknown) {
  assertAdmin(admin);
  const r = rec(raw);
  const q = text(r.q, 100);
  const from = r.from ?? null;
  const to = r.to ?? null;
  if ((from !== null && !isRealDate(from)) || (to !== null && !isRealDate(to))) return fail("invalid", "Choose valid dates.");
  if (r.doctorId != null && !isUuid(r.doctorId)) return fail("invalid", "Unknown doctor.");
  if (r.status != null && !STATUSES.includes(r.status as Status)) return fail("invalid", "Unknown status.");
  if (r.source != null && !(SOURCES as readonly unknown[]).includes(r.source)) return fail("invalid", "Unknown source.");
  const page = Number.isInteger(r.page) && (r.page as number) >= 1 ? (r.page as number) : 1;
  const pageSize = Number.isInteger(r.pageSize) ? Math.min(MAX_PAGE_SIZE, Math.max(1, r.pageSize as number)) : 20;
  const like = q ? `%${escapeLike(q)}%` : null;
  const lo = from ? fromIst(from as string, "00:00").toISOString() : null;
  const hi = to ? fromIst(addDays(to as string, 1), "00:00").toISOString() : null;
  const doctorId = (r.doctorId as string | null | undefined) ?? null;
  const status = (r.status as string | null | undefined) ?? null;
  const source = (r.source as string | null | undefined) ?? null;

  const where = sql`where (${like}::text is null or u.display_name ilike ${like} escape '\\' or u.phone ilike ${like} escape '\\' or u.email ilike ${like} escape '\\')
    and (${lo}::timestamptz is null or lower(a.during) >= ${lo}::timestamptz)
    and (${hi}::timestamptz is null or lower(a.during) < ${hi}::timestamptz)
    and (${doctorId}::uuid is null or a.doctor_id = ${doctorId}::uuid)
    and (${status}::text is null or a.status = ${status}::text)
    and (${source}::text is null or a.source = ${source}::text)`;
  const rows = await sql<Row[]>`${SELECT(sql)} ${where} order by lower(a.during) desc, a.id limit ${pageSize} offset ${(page - 1) * pageSize}`;
  const [count] = await sql<{ n: number }[]>`select count(*)::int as n from appointments a join users u on u.id = a.patient_id ${where}`;
  return { ok: true as const, page, pageSize, total: count!.n, appointments: rows.map(mapRow) };
}

/** Moves a booked appointment to `to` if the transition table allows it. The update is guarded by the status we read. */
export async function changeStatus(sql: Sql, admin: User, rawId: unknown, to: Status, now: Date = new Date()): Promise<{ ok: true } | Fail> {
  assertAdmin(admin);
  if (!isUuid(rawId)) return fail("not_found", "Appointment not found.");
  const [cur] = await sql<{ status: string; s: Date }[]>`select status, lower(during) as s from appointments where id = ${rawId}`;
  if (!cur) return fail("not_found", "Appointment not found.");
  if (!canTransition(cur.status, to)) return fail("conflict", `A ${cur.status.replace("_", " ")} appointment cannot become ${to.replace("_", " ")}.`);
  if ((to === "completed" || to === "no_show") && cur.s > now) return fail("invalid", "The visit has not started yet.");
  if (to === "cancelled") {
    if (await cancelAppointment(sql, rawId, now)) return { ok: true };
    return fail("conflict", "The appointment was changed by someone else. Reload and try again.");
  }
  const rows = await sql`update appointments set status = ${to}, updated_at = now() where id = ${rawId} and status = ${cur.status} returning id`;
  return rows[0] ? { ok: true } : fail("conflict", "The appointment was changed by someone else. Reload and try again.");
}
export const markCompleted = (sql: Sql, admin: User, id: unknown, now?: Date) => changeStatus(sql, admin, id, "completed", now);
export const markNoShow = (sql: Sql, admin: User, id: unknown, now?: Date) => changeStatus(sql, admin, id, "no_show", now);
export const cancelByAdmin = (sql: Sql, admin: User, id: unknown, now?: Date) => changeStatus(sql, admin, id, "cancelled", now);

/** Admins have no 2 hour cutoff and no 1 hour lead: slots are generated as if it were an hour earlier. */
const adminNow = (now: Date) => new Date(now.getTime() - MIN_LEAD_MINUTES * 60_000);

export async function rescheduleByAdmin(sql: Sql, admin: User, rawId: unknown, raw: unknown, now: Date = new Date()): Promise<{ ok: true; id: string } | Fail> {
  assertAdmin(admin);
  if (!isUuid(rawId)) return fail("not_found", "Appointment not found.");
  const [appt] = await sql<{ patient_id: string; doctor_id: string; service_id: string }[]>`
    select patient_id, doctor_id, service_id from appointments where id = ${rawId} and status = 'booked'`;
  if (!appt) return fail("not_found", "Appointment not found or no longer booked.");
  const doctor = (await loadCatalog(sql)).find((d) => d.id === appt.doctor_id);
  const service = doctor?.services.find((s) => s.id === appt.service_id);
  if (!doctor || !service) return fail("invalid", "This doctor or service is no longer available.");
  const r = rec(raw);
  const chosen = await resolveSlot(sql, doctor, service, r.date, r.time, adminNow(now), rawId);
  if (!isChosen(chosen)) return fail("invalid", (chosen as { message?: string }).message ?? "That time is not available.");
  const res = await rescheduleAppointment(sql, { id: rawId, patientId: appt.patient_id, start: chosen.start, end: chosen.end, now });
  return res.ok ? { ok: true, id: res.id } : fail(res.reason, res.message);
}

/** Walk-in or phone booking for a patient found (or created as a patient) by mobile or email. */
export async function addWalkIn(sql: Sql, admin: User, raw: unknown, now: Date = new Date()): Promise<{ ok: true; id: string; patientId: string } | Fail> {
  assertAdmin(admin);
  const r = rec(raw);
  if (r.source !== "walk_in" && r.source !== "phone") return fail("invalid", "Source must be walk-in or phone.");
  const ident = typeof r.patient === "string" ? parseIdentifier(r.patient) : null;
  if (!ident) return fail("invalid", "Enter a valid mobile number or email.");
  if (!isUuid(r.doctorId) || !isUuid(r.serviceId)) return fail("invalid", "Choose a doctor and a service.");
  if (r.name != null && (typeof r.name !== "string" || r.name.trim().length > 80)) return fail("invalid", "Enter a patient name of 80 characters or fewer.", "name");
  const name = text(r.name, 80);
  const doctor = (await loadCatalog(sql)).find((d) => d.id === r.doctorId);
  const service = doctor?.services.find((s) => s.id === r.serviceId);
  if (!doctor || !service) return fail("invalid", "That doctor does not offer that service.", "service");
  const chosen = await resolveSlot(sql, doctor, service, r.date, r.time, adminNow(now));
  if (!isChosen(chosen)) return fail("invalid", (chosen as { message?: string }).message ?? "That time is not available.", "slot");
  const patientId = await findOrCreatePatient(sql, ident, name || undefined);
  const res = await bookAppointment(sql, { patientId, doctorId: doctor.id, serviceId: service.id, start: chosen.start, end: chosen.end, source: r.source, now });
  return res.ok ? { ok: true, id: res.id, patientId } : fail(res.reason, res.reason === "slot_taken" ? SLOT_TAKEN : res.message);
}

/**
 * Free slots the admin may pick for a new walk-in (`doctorId` + `serviceId`) or a reschedule (`appointmentId`, same doctor
 * and service, its own time counts as free). Same rules and live read as `addWalkIn` / `rescheduleByAdmin`.
 */
export async function freeSlots(sql: Sql, admin: User, raw: unknown, now: Date = new Date()): Promise<{ ok: true; slots: { date: string; time: string }[] } | Fail> {
  assertAdmin(admin);
  const r = rec(raw);
  let doctorId = r.doctorId;
  let serviceId = r.serviceId;
  let exclude: string | undefined;
  if (r.appointmentId != null) {
    if (!isUuid(r.appointmentId)) return fail("not_found", "Appointment not found.");
    const [a] = await sql<{ doctor_id: string; service_id: string }[]>`select doctor_id, service_id from appointments where id = ${r.appointmentId} and status = 'booked'`;
    if (!a) return fail("not_found", "Appointment not found or no longer booked.");
    [doctorId, serviceId, exclude] = [a.doctor_id, a.service_id, r.appointmentId];
  }
  if (!isUuid(doctorId) || !isUuid(serviceId)) return fail("invalid", "Choose a doctor and a service.");
  const doctor = (await loadCatalog(sql)).find((d) => d.id === doctorId);
  const service = doctor?.services.find((s) => s.id === serviceId);
  if (!doctor || !service) return fail("invalid", "That doctor does not offer that service.");
  const view = await loadSlotView(sql, doctor, service, adminNow(now), exclude);
  return { ok: true, slots: view.rule.filter((s) => view.isFree(s)).map((s) => ({ date: s.date, time: s.time })) };
}

// ---------- 4. Doctors, services, hours, days off ----------
export type AdminDoctor = {
  id: string; name: string; speciality: string; active: boolean; hours: WeeklyHours[];
  services: { id: string; name: string; durationMinutes: number; feeRupees: number }[]; daysOff: { date: string; note: string | null }[];
};

/** Doctors only (no services, hours or days off): the small query the Calendar page needs. */
export async function listDoctors(sql: Sql, admin: User): Promise<{ id: string; name: string; speciality: string; active: boolean }[]> {
  assertAdmin(admin);
  return sql`select id, name, speciality, active from doctors order by name`;
}

export async function loadClinicAdmin(sql: Sql, admin: User): Promise<{ ok: true; doctors: AdminDoctor[] }> {
  assertAdmin(admin);
  // Queries run one at a time: concurrent queries on the Supabase transaction pooler have hung pages on preview.
  const docs = await sql<{ id: string; name: string; speciality: string; active: boolean }[]>`select id, name, speciality, active from doctors order by name`;
  const svcs = await sql<{ id: string; doctor_id: string; name: string; duration_minutes: number; fee_paise: number }[]>`select id, doctor_id, name, duration_minutes, fee_paise from services order by name`;
  const hrs = await sql<{ doctor_id: string; weekday: number; start_time: string; end_time: string; lunch_start: string | null; lunch_end: string | null }[]>`
      select doctor_id, weekday, start_time::text, end_time::text, lunch_start::text, lunch_end::text from weekly_hours order by weekday`;
  const off = await sql<{ doctor_id: string; d: string; note: string | null }[]>`select doctor_id, to_char(date, 'YYYY-MM-DD') as d, note from days_off order by date`;
  return {
    ok: true,
    doctors: docs.map((d) => ({
      ...d,
      services: svcs.filter((s) => s.doctor_id === d.id).map((s) => ({ id: s.id, name: s.name, durationMinutes: s.duration_minutes, feeRupees: s.fee_paise / 100 })),
      hours: hrs.filter((h) => h.doctor_id === d.id).map((h) => ({
        weekday: h.weekday, start: h.start_time.slice(0, 5), end: h.end_time.slice(0, 5),
        lunchStart: h.lunch_start?.slice(0, 5) ?? null, lunchEnd: h.lunch_end?.slice(0, 5) ?? null,
      })),
      daysOff: off.filter((o) => o.doctor_id === d.id).map((o) => ({ date: o.d, note: o.note })),
    })),
  };
}

/**
 * Creates or edits one service (identified by `originalName`, or `name` for a new one) and sets exactly which doctors offer it.
 * A doctor is dropped from a service only if no appointment uses it; appointments are never deleted.
 */
export async function saveService(sql: Sql, admin: User, raw: unknown): Promise<{ ok: true } | Fail> {
  assertAdmin(admin);
  const r = rec(raw);
  const checked = checkService({ name: r.name, durationMinutes: r.durationMinutes, feeRupees: r.feeRupees });
  if (!checked.ok) return fail("invalid", checked.message);
  const { name, durationMinutes, feePaise } = checked.value;
  const slug = slugify(name);
  if (!slug) return fail("invalid", "Service name must contain letters or digits.");
  const original = r.originalName == null ? null : text(r.originalName, 80);
  if (r.originalName != null && !original) return fail("invalid", "Unknown service.");
  const ids = r.doctorIds;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 50 || !ids.every(isUuid)) return fail("invalid", "Choose at least one doctor.");
  const doctorIds = [...new Set(ids as string[])];

  try {
    return await sql.begin(async (tx): Promise<{ ok: true } | Fail> => {
      const existing = await tx<{ id: string; doctor_id: string; name: string }[]>`select id, doctor_id, name from services`;
      const key = original ? slugify(original) : slug;
      const mine = existing.filter((s) => slugify(s.name) === key);
      if (original && mine.length === 0) return fail("not_found", "Service not found.");
      if (!original && mine.length > 0) return fail("conflict", "A service with that name already exists. Edit it instead.");
      if (slugify(name) !== key && existing.some((s) => slugify(s.name) === slug)) return fail("conflict", "Another service already has that name.");
      const found = await tx<{ id: string }[]>`select id from doctors where id in ${tx(doctorIds)}`;
      if (found.length !== doctorIds.length) return fail("invalid", "Unknown doctor.");
      for (const s of mine.filter((s) => !doctorIds.includes(s.doctor_id))) {
        const [used] = await tx`select 1 from appointments where service_id = ${s.id} limit 1`;
        if (used) return fail("conflict", "That doctor has appointments for this service, so it cannot be removed from them.");
        await tx`delete from services where id = ${s.id}`;
      }
      for (const doctorId of doctorIds) {
        const row = mine.find((s) => s.doctor_id === doctorId);
        if (row) await tx`update services set name = ${name}, duration_minutes = ${durationMinutes}, fee_paise = ${feePaise} where id = ${row.id}`;
        else await tx`insert into services (doctor_id, name, duration_minutes, fee_paise) values (${doctorId}, ${name}, ${durationMinutes}, ${feePaise})`;
      }
      return { ok: true };
    });
  } catch (e) {
    // Rolled back; surface a typed failure rather than a raw error.
    if (e instanceof Error && "code" in e && (e as { code?: string }).code === "23503") return fail("conflict", "That service is in use.");
    throw e;
  }
}

/** Replaces a doctor's whole week. Days not listed are closed. Existing appointments are left alone. */
export async function saveWeeklyHours(sql: Sql, admin: User, rawDoctorId: unknown, rawHours: unknown): Promise<{ ok: true } | Fail> {
  assertAdmin(admin);
  if (!isUuid(rawDoctorId)) return fail("invalid", "Unknown doctor.");
  const checked = checkWeeklyHours(rawHours);
  if (!checked.ok) return fail("invalid", checked.message);
  return sql.begin(async (tx): Promise<{ ok: true } | Fail> => {
    const [doc] = await tx`select 1 from doctors where id = ${rawDoctorId} for update`;
    if (!doc) return fail("not_found", "Doctor not found.");
    await tx`delete from weekly_hours where doctor_id = ${rawDoctorId}`;
    for (const h of checked.value) {
      await tx`insert into weekly_hours (doctor_id, weekday, start_time, end_time, lunch_start, lunch_end)
        values (${rawDoctorId}, ${h.weekday}, ${h.start}, ${h.end}, ${h.lunchStart ?? null}, ${h.lunchEnd ?? null})`;
    }
    return { ok: true };
  });
}

/** Blocks a day. Patient slots vanish at once (slots are read live). Existing booked appointments that day are returned, not cancelled. */
export async function addDayOff(sql: Sql, admin: User, raw: unknown, now: Date = new Date()): Promise<{ ok: true; affected: AdminAppointment[] } | Fail> {
  assertAdmin(admin);
  const r = rec(raw);
  if (!isUuid(r.doctorId)) return fail("invalid", "Unknown doctor.");
  if (!isRealDate(r.date)) return fail("invalid", "Choose a valid date.");
  if (r.date < istDate(now)) return fail("invalid", "Choose today or a later date.");
  const note = text(r.note, 200) || null;
  const [doc] = await sql`select 1 from doctors where id = ${r.doctorId}`;
  if (!doc) return fail("not_found", "Doctor not found.");
  await sql`insert into days_off (doctor_id, date, note) values (${r.doctorId}, ${r.date}::date, ${note})
    on conflict (doctor_id, date) do update set note = excluded.note`;
  const { lo, hi } = range(r.date, r.date);
  const rows = await sql<Row[]>`${SELECT(sql)} where a.doctor_id = ${r.doctorId} and a.status = 'booked'
    and lower(a.during) >= ${lo}::timestamptz and lower(a.during) < ${hi}::timestamptz order by lower(a.during)`;
  return { ok: true, affected: rows.map(mapRow) };
}

export async function removeDayOff(sql: Sql, admin: User, raw: unknown): Promise<{ ok: true } | Fail> {
  assertAdmin(admin);
  const r = rec(raw);
  if (!isUuid(r.doctorId) || !isRealDate(r.date)) return fail("invalid", "Choose a doctor and a valid date.");
  const rows = await sql`delete from days_off where doctor_id = ${r.doctorId} and date = ${r.date}::date returning date`;
  return rows[0] ? { ok: true } : fail("not_found", "That day off does not exist.");
}

// ---------- 5. Reminder log (read only) ----------
export async function listReminders(sql: Sql, admin: User, raw: unknown) {
  assertAdmin(admin);
  const r = rec(raw);
  const from = r.from ?? null;
  const to = r.to ?? null;
  if ((from !== null && !isRealDate(from)) || (to !== null && !isRealDate(to))) return fail("invalid", "Choose valid dates.");
  if (r.kind != null && !(REMINDER_KINDS as readonly unknown[]).includes(r.kind)) return fail("invalid", "Unknown message kind.");
  if (r.channel != null && !(CHANNELS as readonly unknown[]).includes(r.channel)) return fail("invalid", "Unknown channel.");
  const kind = (r.kind as string | null | undefined) ?? null;
  const channel = (r.channel as string | null | undefined) ?? null;
  const page = Number.isInteger(r.page) && (r.page as number) >= 1 ? (r.page as number) : 1;
  const pageSize = Number.isInteger(r.pageSize) ? Math.min(MAX_PAGE_SIZE, Math.max(1, r.pageSize as number)) : 20;
  const lo = from ? fromIst(from as string, "00:00").toISOString() : null;
  const hi = to ? fromIst(addDays(to as string, 1), "00:00").toISOString() : null;
  const where = sql`where (${lo}::timestamptz is null or l.scheduled_for >= ${lo}::timestamptz)
    and (${hi}::timestamptz is null or l.scheduled_for < ${hi}::timestamptz) and (${kind}::text is null or l.kind = ${kind}::text)
    and (${channel}::text is null or l.channel = ${channel}::text)`;
  const rows = await sql<{ appointment_id: string; kind: string; channel: string; scheduled_for: Date; body: string; patient: string; doctor: string; service: string; start: Date }[]>`
      select l.appointment_id, l.kind, l.channel, l.scheduled_for, l.body, u.display_name as patient, d.name as doctor, sv.name as service, lower(a.during) as start
      from reminder_log l join appointments a on a.id = l.appointment_id join users u on u.id = a.patient_id
      join doctors d on d.id = a.doctor_id join services sv on sv.id = a.service_id ${where}
      order by l.scheduled_for desc, l.appointment_id, l.channel limit ${pageSize} offset ${(page - 1) * pageSize}`;
  const [count] = await sql<{ n: number }[]>`select count(*)::int as n from reminder_log l ${where}`;
  return {
    ok: true as const, page, pageSize, total: count!.n,
    reminders: rows.map((x) => ({
      appointmentId: x.appointment_id, kind: x.kind, channel: x.channel, scheduledFor: x.scheduled_for, body: x.body,
      patientName: x.patient, doctorName: x.doctor, serviceName: x.service, appointmentStart: x.start,
    })),
  };
}

// ---------- 6. Reset demo ----------
/** Restores the sample clinic (the same data as `npm run db:seed`). Every session cookie then points at a deleted user. */
export async function resetDemo(sql: Sql, admin: User, now: Date = new Date()): Promise<{ ok: true }> {
  assertAdmin(admin);
  await resetDemoData(sql, now);
  return { ok: true };
}
