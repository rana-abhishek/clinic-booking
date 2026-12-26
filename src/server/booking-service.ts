import "server-only";
import type { Sql } from "postgres";
import { canChangeAppointment } from "../lib/cancel-rule";
import { daysAhead, slugify } from "../lib/format";
import { fromIst } from "../lib/time";
import { bookAppointment, cancelAppointment, rescheduleAppointment, type BookResult } from "./booking";
import { findOffering, loadCatalog, loadSlotView, type Doctor, type ServiceRow } from "./clinic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const SLUG = /^[a-z0-9-]{1,80}$/;

export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const invalid = (message: string): BookResult => ({ ok: false, reason: "invalid", message });
const NOT_A_SLOT = "That time is not available. Please choose another.";

export type Chosen = { doctor: Doctor; service: ServiceRow; start: Date; end: Date };

/**
 * Re-runs the slot rules on the server for one chosen day and time.
 * Taken times pass here on purpose: the database constraint is what rejects them.
 * Only `date` and `time` are read from the client; the end always comes from the service duration.
 */
export async function resolveSlot(
  sql: Sql, doctor: Doctor, service: ServiceRow, rawDate: unknown, rawTime: unknown, now: Date, excludeAppointmentId?: string,
): Promise<Chosen | BookResult> {
  const date = str(rawDate);
  const time = str(rawTime);
  if (!DATE.test(date) || !TIME.test(time)) return invalid(NOT_A_SLOT);
  const view = await loadSlotView(sql, doctor, service, now, excludeAppointmentId);
  const slot = view.rule.find((s) => s.date === date && s.time === time);
  if (!slot) return invalid(NOT_A_SLOT);
  const start = fromIst(date, time);
  return { doctor, service, start, end: new Date(start.getTime() + service.durationMinutes * 60_000) };
}

export const isChosen = (v: Chosen | BookResult): v is Chosen => "doctor" in v;

export type ConfirmResult = BookResult & { analytics?: { service: string; doctor: string; days_ahead: number } };

/** Validates a booking request from the browser and books it. Nothing from `raw` is trusted beyond the choice itself. */
export async function confirmBooking(sql: Sql, patientId: string, raw: Record<string, unknown>, now: Date = new Date()): Promise<ConfirmResult> {
  const serviceSlug = str(raw.service);
  const doctorSlug = str(raw.doctor);
  if (!SLUG.test(serviceSlug) || !SLUG.test(doctorSlug)) return invalid("Please choose a service and a doctor.");
  const offering = findOffering(await loadCatalog(sql), serviceSlug, doctorSlug);
  if (!offering) return invalid("That doctor does not offer that service.");
  const chosen = await resolveSlot(sql, offering.doctor, offering.service, raw.date, raw.time, now);
  if (!isChosen(chosen)) return chosen;
  const res = await bookAppointment(sql, {
    patientId, doctorId: chosen.doctor.id, serviceId: chosen.service.id, start: chosen.start, end: chosen.end, now,
  });
  return res.ok ? { ...res, analytics: analyticsFor(chosen, now) } : res;
}

const analyticsFor = (c: Chosen, now: Date) => ({ service: c.service.slug, doctor: c.doctor.slug, days_ahead: daysAhead(c.start, now) });

export type OwnAppointment = {
  id: string; patientId: string; status: string; start: Date; end: Date;
  doctorId: string; serviceId: string;
};

/** The appointment, only if it belongs to `patientId`. Anyone else's id looks the same as a missing one. */
export async function getOwnAppointment(sql: Sql, patientId: string, id: string): Promise<OwnAppointment | null> {
  if (!isUuid(id)) return null;
  const [r] = await sql<{ id: string; patient_id: string; status: string; s: Date; e: Date; doctor_id: string; service_id: string }[]>`
    select id, patient_id, status, lower(during) as s, upper(during) as e, doctor_id, service_id
    from appointments where id = ${id} and patient_id = ${patientId}`;
  return r ? { id: r.id, patientId: r.patient_id, status: r.status, start: r.s, end: r.e, doctorId: r.doctor_id, serviceId: r.service_id } : null;
}

export type ChangeResult =
  | { ok: true; analytics: { service: string; doctor: string; days_ahead: number } }
  | { ok: false; reason: "not_found" | "too_late" | "slot_taken" | "invalid"; message: string };

export const TOO_LATE = "Changes close 2 hours before your visit. Please call the clinic.";

const fail = (reason: "not_found" | "too_late" | "invalid", message: string): ChangeResult => ({ ok: false, reason, message });

async function changeable(sql: Sql, patientId: string, id: string, now: Date) {
  const appt = await getOwnAppointment(sql, patientId, id);
  if (!appt || appt.status !== "booked") return fail("not_found", "Appointment not found.");
  if (!canChangeAppointment(appt.start, now)) return fail("too_late", TOO_LATE);
  const catalog = await loadCatalog(sql);
  const doctor = catalog.find((d) => d.id === appt.doctorId);
  const service = doctor?.services.find((s) => s.id === appt.serviceId);
  if (!doctor || !service) return fail("invalid", "This appointment can no longer be changed.");
  return { appt, doctor, service };
}

export async function cancelForPatient(sql: Sql, patientId: string, id: string, now: Date = new Date()): Promise<ChangeResult> {
  const c = await changeable(sql, patientId, id, now);
  if ("ok" in c) return c;
  if (!(await cancelAppointment(sql, id, now, patientId))) return { ok: false, reason: "not_found", message: "Appointment not found." };
  return { ok: true, analytics: analyticsFor({ ...c, start: c.appt.start, end: c.appt.end }, now) };
}

export async function rescheduleForPatient(
  sql: Sql, patientId: string, id: string, raw: Record<string, unknown>, now: Date = new Date(),
): Promise<ChangeResult> {
  const c = await changeable(sql, patientId, id, now);
  if ("ok" in c) return c;
  const chosen = await resolveSlot(sql, c.doctor, c.service, raw.date, raw.time, now, id);
  if (!isChosen(chosen)) return chosen as ChangeResult;
  const res = await rescheduleAppointment(sql, { id, patientId, start: chosen.start, end: chosen.end, now });
  return res.ok ? { ok: true, analytics: analyticsFor(chosen, now) } : { ok: false, reason: res.reason, message: res.message };
}

export type AppointmentRow = {
  id: string; status: string; start: Date; end: Date; doctorName: string; doctorSlug: string; serviceName: string; serviceSlug: string; feePaise: number;
};

export async function listAppointments(sql: Sql, patientId: string): Promise<AppointmentRow[]> {
  const rows = await sql<{ id: string; status: string; s: Date; e: Date; doctor: string; service: string; fee: number }[]>`
    select a.id, a.status, lower(a.during) as s, upper(a.during) as e, d.name as doctor, sv.name as service, sv.fee_paise as fee
    from appointments a join doctors d on d.id = a.doctor_id join services sv on sv.id = a.service_id
    where a.patient_id = ${patientId} order by lower(a.during)`;
  return rows.map((r) => ({
    id: r.id, status: r.status, start: r.s, end: r.e, doctorName: r.doctor, doctorSlug: slugify(r.doctor),
    serviceName: r.service, serviceSlug: slugify(r.service), feePaise: r.fee,
  }));
}

export type OwnReminder = { kind: string; channel: string; scheduledFor: Date; body: string };

/** The simulated messages logged for one appointment. Call only after `getOwnAppointment` has confirmed ownership. */
export async function listAppointmentReminders(sql: Sql, appointmentId: string): Promise<OwnReminder[]> {
  const rows = await sql<{ kind: string; channel: string; scheduled_for: Date; body: string }[]>`
    select kind, channel, scheduled_for, body from reminder_log where appointment_id = ${appointmentId}
    order by scheduled_for, kind, channel`;
  return rows.map((r) => ({ kind: r.kind, channel: r.channel, scheduledFor: r.scheduled_for, body: r.body }));
}
