// Asia/Kolkata is a fixed UTC+05:30 with no daylight saving, so plain offset maths is exact.
export const IST_OFFSET_MINUTES = 330;
const MS_MIN = 60_000;

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" of the calendar day this instant falls on in IST. */
export function istDate(d: Date): string {
  const s = new Date(d.getTime() + IST_OFFSET_MINUTES * MS_MIN);
  return `${s.getUTCFullYear()}-${pad(s.getUTCMonth() + 1)}-${pad(s.getUTCDate())}`;
}

/** "HH:MM" wall-clock time of this instant in IST. */
export function istTime(d: Date): string {
  const s = new Date(d.getTime() + IST_OFFSET_MINUTES * MS_MIN);
  return `${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
}

/** 0 = Sunday ... 6 = Saturday, for a "YYYY-MM-DD" calendar date. */
export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function minutesOf(hhmm: string): number {
  const [h = "0", m = "0"] = hhmm.split(":");
  return Number(h) * 60 + Number(m);
}

/** The instant at which IST wall-clock `date` + `hhmm` happens. */
export function fromIst(date: string, hhmm: string): Date {
  const [y = 0, mo = 1, d = 1] = date.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d) + (minutesOf(hhmm) - IST_OFFSET_MINUTES) * MS_MIN);
}
