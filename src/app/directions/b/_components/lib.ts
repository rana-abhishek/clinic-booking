import { DAYS, DOCTORS, SERVICES, SLOTS, type Day } from "../../_shared/data";

export const BASE = "/directions/b";

const ALL_WORKING = ["d1", "d2", "d3", "d4", "d5", "d6"];
export const WORKING: Record<string, string[]> = {
  mk: ALL_WORKING,
  ad: ALL_WORKING,
  fs: ["d1", "d3", "d5"],
  nj: ["d2", "d4", "d6"],
};

export type Slot = { time: string; taken: boolean };

/** Slots for one doctor on one day. Empty when the clinic is closed or the doctor is off. */
export function slotsFor(doctorId: string, dayId: string): Slot[] {
  const day = DAYS.find((d) => d.id === dayId);
  if (!day || day.closed || !WORKING[doctorId]?.includes(dayId)) return [];
  const dayIndex = DAYS.findIndex((d) => d.id === dayId);
  const docIndex = DOCTORS.findIndex((d) => d.id === doctorId);
  return SLOTS.map((s, i) => ({ time: s.time, taken: Boolean(s.taken) || (i + dayIndex + docIndex) % 7 === 0 }))
    .filter((s) => day.id !== "d6" || s.time.endsWith("am") || s.time.startsWith("12"));
}

export function dayAvailable(doctorId: string, dayId: string): boolean {
  return slotsFor(doctorId, dayId).some((s) => !s.taken);
}

export function nextTimes(doctorId: string, n = 4): { day: Day; times: string[] } | null {
  for (const day of DAYS) {
    const times = slotsFor(doctorId, day.id).filter((s) => !s.taken).map((s) => s.time);
    if (times.length) return { day, times: times.slice(0, n) };
  }
  return null;
}

export function firstServiceId(doctorId: string): string {
  return SERVICES.find((s) => s.doctorIds.includes(doctorId))?.id ?? SERVICES[0]!.id;
}

export function serviceIdByName(name: string): string | undefined {
  return SERVICES.find((s) => s.name === name)?.id;
}

export function bookHref(p: { service?: string; doctor?: string; day?: string; slot?: string } = {}): string {
  const q = new URLSearchParams();
  if (p.service) q.set("service", p.service);
  if (p.doctor) q.set("doctor", p.doctor);
  if (p.day) q.set("day", p.day);
  if (p.slot) q.set("slot", p.slot);
  const s = q.toString();
  return s ? `${BASE}/book?${s}` : `${BASE}/book`;
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^+\d]/g, "")}`;
