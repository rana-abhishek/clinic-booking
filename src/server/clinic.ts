import type { Sql } from "postgres";
import { slugify } from "../lib/format";
import { retryRead } from "./retry";
import { addDays, istDate } from "../lib/time";
import { generateSlots, type Busy, type Slot, type WeeklyHours } from "../lib/slots";

export type ServiceRow = { id: string; doctorId: string; name: string; slug: string; durationMinutes: number; feePaise: number };
export type Doctor = {
  id: string; name: string; slug: string; speciality: string; initials: string;
  services: ServiceRow[]; hours: WeeklyHours[];
};

/** Active doctors with their services and weekly hours, read fresh from the database. */
export async function loadCatalog(sql: Sql): Promise<Doctor[]> {
  const [docs, services, hours] = await retryRead(() => Promise.all([
    sql<{ id: string; name: string; speciality: string; initials: string }[]>`
      select id, name, speciality, initials from doctors where active order by name`,
    sql<{ id: string; doctor_id: string; name: string; duration_minutes: number; fee_paise: number }[]>`
      select id, doctor_id, name, duration_minutes, fee_paise from services order by fee_paise, name`,
    sql<{ doctor_id: string; weekday: number; start_time: string; end_time: string; lunch_start: string | null; lunch_end: string | null }[]>`
      select doctor_id, weekday, start_time::text, end_time::text, lunch_start::text, lunch_end::text
      from weekly_hours order by weekday`,
  ]));
  return docs.map((d) => ({
    id: d.id, name: d.name, slug: slugify(d.name), speciality: d.speciality, initials: d.initials,
    services: services.filter((s) => s.doctor_id === d.id).map((s) => ({
      id: s.id, doctorId: s.doctor_id, name: s.name, slug: slugify(s.name),
      durationMinutes: s.duration_minutes, feePaise: s.fee_paise,
    })),
    hours: hours.filter((h) => h.doctor_id === d.id).map((h) => ({
      weekday: h.weekday, start: h.start_time.slice(0, 5), end: h.end_time.slice(0, 5),
      lunchStart: h.lunch_start?.slice(0, 5) ?? null, lunchEnd: h.lunch_end?.slice(0, 5) ?? null,
    })),
  }));
}

/** Distinct service names, each with the doctors who offer it. */
export function serviceChoices(catalog: readonly Doctor[]) {
  const map = new Map<string, { slug: string; name: string; doctors: { doctor: Doctor; service: ServiceRow }[] }>();
  for (const doctor of catalog) {
    for (const service of doctor.services) {
      const entry = map.get(service.slug) ?? { slug: service.slug, name: service.name, doctors: [] };
      entry.doctors.push({ doctor, service });
      map.set(service.slug, entry);
    }
  }
  return [...map.values()];
}

export function findOffering(catalog: readonly Doctor[], serviceSlug: string, doctorSlug: string) {
  const doctor = catalog.find((d) => d.slug === doctorSlug);
  const service = doctor?.services.find((s) => s.slug === serviceSlug);
  return doctor && service ? { doctor, service } : null;
}

export type SlotView = {
  daysOff: Set<string>;
  /** Every slot the rules allow, including ones already taken. */
  rule: Slot[];
  isFree: (s: Slot) => boolean;
};

/**
 * Live slot data for one doctor, read on every call (never cached, so a just-blocked day disappears at once).
 * `excludeAppointmentId` ignores one appointment, so a reschedule sees its own old time as free.
 */
export async function loadSlotView(sql: Sql, doctor: Doctor, service: ServiceRow, now: Date, excludeAppointmentId?: string): Promise<SlotView> {
  const [off, busy] = await retryRead(() => Promise.all([
    sql<{ d: string }[]>`select to_char(date, 'YYYY-MM-DD') as d from days_off where doctor_id = ${doctor.id}`,
    sql<{ s: Date; e: Date }[]>`
      select lower(during) as s, upper(during) as e from appointments
      where doctor_id = ${doctor.id} and status <> 'cancelled' and upper(during) > ${now.toISOString()}::timestamptz
        and (${excludeAppointmentId ?? null}::uuid is null or id <> ${excludeAppointmentId ?? null}::uuid)`,
  ]));
  const daysOff = off.map((r) => r.d);
  const base = { hours: doctor.hours, daysOff, durationMinutes: service.durationMinutes, now };
  const booked: Busy[] = busy.map((b) => ({ start: b.s, end: b.e }));
  const free = new Set(generateSlots({ ...base, booked }).map((s) => s.start.getTime()));
  return {
    daysOff: new Set(daysOff),
    rule: generateSlots({ ...base, booked: [] }),
    isFree: (s) => free.has(s.start.getTime()),
  };
}

/**
 * Earliest free slot within `windowDays` for each doctor's first service, from two queries in total (not two per doctor).
 * Same rules as `loadSlotView`: it reads the same tables and feeds the same `generateSlots`. Read only.
 */
export async function loadNextAvailable(sql: Sql, doctors: readonly Doctor[], now: Date, windowDays: number) {
  const ids = doctors.map((d) => d.id);
  if (ids.length === 0) return new Map<string, { slot: Slot; service: ServiceRow }>();
  const [off, busy] = await retryRead(() => Promise.all([
    sql<{ doctor_id: string; d: string }[]>`
      select doctor_id, to_char(date, 'YYYY-MM-DD') as d from days_off where doctor_id in ${sql(ids)}`,
    sql<{ doctor_id: string; s: Date; e: Date }[]>`
      select doctor_id, lower(during) as s, upper(during) as e from appointments
      where doctor_id in ${sql(ids)} and status <> 'cancelled' and upper(during) > ${now.toISOString()}::timestamptz`,
  ]));
  const limit = addDays(istDate(now), windowDays);
  const result = new Map<string, { slot: Slot; service: ServiceRow }>();
  for (const doctor of doctors) {
    const service = doctor.services[0];
    if (!service) continue;
    const slot = generateSlots({
      hours: doctor.hours,
      daysOff: off.filter((r) => r.doctor_id === doctor.id).map((r) => r.d),
      durationMinutes: service.durationMinutes,
      booked: busy.filter((b) => b.doctor_id === doctor.id).map((b): Busy => ({ start: b.s, end: b.e })),
      now,
    }).find((x) => x.date <= limit);
    if (slot) result.set(doctor.id, { slot, service });
  }
  return result;
}
