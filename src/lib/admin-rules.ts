import { fromIst, istDate, minutesOf } from "./time";
import type { WeeklyHours } from "./slots";

export type Status = "booked" | "completed" | "cancelled" | "no_show";
export const STATUSES: readonly Status[] = ["booked", "completed", "cancelled", "no_show"];
export const SOURCES = ["online", "walk_in", "phone"] as const;

/** The only status changes an admin may make. Cancelled is final; completed and no_show can correct each other. */
export const TRANSITIONS: Record<Status, readonly Status[]> = {
  booked: ["completed", "no_show", "cancelled"],
  completed: ["no_show"],
  no_show: ["completed"],
  cancelled: [],
};

export const canTransition = (from: string, to: string): boolean =>
  (TRANSITIONS[from as Status] ?? []).includes(to as Status);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A real calendar date "YYYY-MM-DD" (rejects 2026-02-30). */
export const isRealDate = (v: unknown): v is string =>
  typeof v === "string" && DATE.test(v) && istDate(fromIst(v, "00:00")) === v;

export const isTime = (v: unknown): v is string => typeof v === "string" && TIME.test(v);

export type Checked<T> = { ok: true; value: T } | { ok: false; message: string };

export const SERVICE_LIMITS = { minMinutes: 5, maxMinutes: 120, minRupees: 0, maxRupees: 100_000, maxName: 80 } as const;

export function checkService(raw: { name: unknown; durationMinutes: unknown; feeRupees: unknown }): Checked<{ name: string; durationMinutes: number; feePaise: number }> {
  const name = typeof raw.name === "string" ? raw.name.trim().replace(/\s+/g, " ") : "";
  if (!name || name.length > SERVICE_LIMITS.maxName) return { ok: false, message: "Service name must be 1 to 80 characters." };
  const { durationMinutes: d, feeRupees: f } = raw;
  if (typeof d !== "number" || !Number.isInteger(d) || d < SERVICE_LIMITS.minMinutes || d > SERVICE_LIMITS.maxMinutes)
    return { ok: false, message: "Duration must be a whole number of minutes from 5 to 120." };
  if (typeof f !== "number" || !Number.isInteger(f) || f < SERVICE_LIMITS.minRupees || f > SERVICE_LIMITS.maxRupees)
    return { ok: false, message: "Fee must be whole rupees from 0 to 100000." };
  return { ok: true, value: { name, durationMinutes: d, feePaise: f * 100 } };
}

/** One weekday per entry, each with start < end and an optional lunch break inside the hours. Missing days are closed. */
export function checkWeeklyHours(raw: unknown): Checked<WeeklyHours[]> {
  if (!Array.isArray(raw) || raw.length > 7) return { ok: false, message: "Hours must be a list of up to 7 days." };
  const seen = new Set<number>();
  const out: WeeklyHours[] = [];
  for (const h of raw as Record<string, unknown>[]) {
    if (!h || typeof h !== "object") return { ok: false, message: "Invalid hours entry." };
    const { weekday, start, end } = h;
    if (typeof weekday !== "number" || !Number.isInteger(weekday) || weekday < 0 || weekday > 6 || seen.has(weekday))
      return { ok: false, message: "Each weekday (0 to 6) may appear once." };
    seen.add(weekday);
    if (!isTime(start) || !isTime(end) || minutesOf(start) >= minutesOf(end))
      return { ok: false, message: "Opening time must be before closing time (HH:MM)." };
    const ls = h.lunchStart ?? null;
    const le = h.lunchEnd ?? null;
    if (ls === null && le === null) {
      out.push({ weekday, start, end, lunchStart: null, lunchEnd: null });
      continue;
    }
    if (!isTime(ls) || !isTime(le) || !(minutesOf(start) <= minutesOf(ls) && minutesOf(ls) < minutesOf(le) && minutesOf(le) <= minutesOf(end)))
      return { ok: false, message: "Lunch must start before it ends and sit inside opening hours." };
    out.push({ weekday, start, end, lunchStart: ls, lunchEnd: le });
  }
  return { ok: true, value: out.sort((a, b) => a.weekday - b.weekday) };
}

/** Escapes LIKE wildcards so user text is matched literally (the value is still passed as a parameter). */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
