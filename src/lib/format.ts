import { istDate, istTime } from "./time";

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function formatRupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

/** "13:05" -> "1:05 pm" */
export function formatTime12(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** "2026-01-12" -> "Mon 12 Jan" (or with the year). */
export function formatDay(date: string, withYear = false): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC",
  });
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** Instant -> "Mon 12 Jan 2026, 9:20 am IST" */
export function formatVisit(start: Date): string {
  return `${formatDay(istDate(start), true)}, ${formatTime12(istTime(start))} IST`;
}

export function daysAhead(start: Date, now: Date): number {
  return Math.max(0, Math.round((Date.parse(`${istDate(start)}T00:00:00Z`) - Date.parse(`${istDate(now)}T00:00:00Z`)) / 86_400_000));
}

const BOOK_KEYS = ["service", "doctor", "date", "time", "reschedule"] as const;
/** "/book?..." for the given selection, keeping only known keys. */
export function bookPath(sel: Partial<Record<(typeof BOOK_KEYS)[number], string | undefined>>): string {
  const qs = new URLSearchParams();
  for (const k of BOOK_KEYS) if (sel[k]) qs.set(k, sel[k]!);
  const s = qs.toString();
  return s ? `/book?${s}` : "/book";
}
