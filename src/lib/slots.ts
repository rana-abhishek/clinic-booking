import { addDays, fromIst, istDate, istTime, minutesOf, weekdayOf } from "./time";

export const BOOKING_WINDOW_DAYS = 30;
export const MIN_LEAD_MINUTES = 60;

export type WeeklyHours = {
  weekday: number; // 0 = Sunday
  start: string; // "HH:MM", IST
  end: string;
  lunchStart?: string | null;
  lunchEnd?: string | null;
};
export type Busy = { start: Date; end: Date };
export type Slot = { start: Date; end: Date; date: string; time: string };

export type SlotInput = {
  hours: readonly WeeklyHours[];
  daysOff: readonly string[]; // "YYYY-MM-DD"
  durationMinutes: number;
  /** Existing non-cancelled appointments for this doctor. */
  booked: readonly Busy[];
  now: Date;
};

/**
 * Bookable slots for one doctor and one service, today through 30 days ahead (IST).
 * Slots are back to back from opening time, as long as the service duration,
 * never cross lunch or closing, and start at least one hour from `now`.
 */
export function generateSlots({ hours, daysOff, durationMinutes, booked, now }: SlotInput): Slot[] {
  const today = istDate(now);
  const earliest = now.getTime() + MIN_LEAD_MINUTES * 60_000;
  const latest = now.getTime() + BOOKING_WINDOW_DAYS * 86_400_000;
  const off = new Set(daysOff);
  const slots: Slot[] = [];

  for (let i = 0; i <= BOOKING_WINDOW_DAYS; i++) {
    const date = addDays(today, i);
    if (off.has(date)) continue;
    const day = hours.find((h) => h.weekday === weekdayOf(date));
    if (!day) continue;
    const open = minutesOf(day.start);
    const close = minutesOf(day.end);
    const lunch =
      day.lunchStart && day.lunchEnd ? ([minutesOf(day.lunchStart), minutesOf(day.lunchEnd)] as const) : null;

    for (let m = open; m + durationMinutes <= close; m += durationMinutes) {
      const e = m + durationMinutes;
      if (lunch && m < lunch[1] && e > lunch[0]) continue;
      const start = fromIst(date, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
      if (start.getTime() < earliest || start.getTime() > latest) continue;
      const end = new Date(start.getTime() + durationMinutes * 60_000);
      if (booked.some((b) => start < b.end && end > b.start)) continue;
      slots.push({ start, end, date, time: istTime(start) });
    }
  }
  return slots;
}
