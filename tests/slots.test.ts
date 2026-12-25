import { describe, expect, it } from "vitest";
import { canChangeAppointment } from "../src/lib/cancel-rule";
import { generateSlots, type WeeklyHours } from "../src/lib/slots";
import { fromIst, istDate, istTime } from "../src/lib/time";

const weekdays: WeeklyHours[] = [1, 2, 3, 4, 5].map((weekday) => ({
  weekday, start: "09:00", end: "18:00", lunchStart: "13:00", lunchEnd: "14:00",
}));
// Monday 2030-01-07, 07:00 IST (01:30 UTC)
const MON = "2030-01-07";
const now = fromIst(MON, "07:00");
const base = { hours: weekdays, daysOff: [] as string[], booked: [], now };
const onDay = (date: string, input: Parameters<typeof generateSlots>[0]) => generateSlots(input).filter((s) => s.date === date);

describe("IST conversion", () => {
  it("maps IST wall clock to the right UTC instant and back", () => {
    expect(fromIst(MON, "09:00").toISOString()).toBe("2030-01-07T03:30:00.000Z");
    expect(istDate(new Date("2030-01-06T20:00:00Z"))).toBe(MON); // 01:30 IST next day
    expect(istTime(new Date("2030-01-07T03:30:00Z"))).toBe("09:00");
  });
});

describe("generateSlots", () => {
  it("never offers a slot that overlaps lunch", () => {
    const times = onDay(MON, { ...base, durationMinutes: 30 }).map((s) => s.time);
    expect(times).toContain("12:30");
    expect(times).not.toContain("13:00");
    expect(times).not.toContain("13:30");
    expect(times).toContain("14:00");
  });

  it("drops a slot that would run into lunch", () => {
    const times = onDay(MON, { ...base, durationMinutes: 45 }).map((s) => s.time);
    expect(times).not.toContain("12:45"); // 12:45-13:30 overlaps lunch
  });

  it("skips days off and days with no hours", () => {
    const slots = generateSlots({ ...base, daysOff: ["2030-01-08"], durationMinutes: 30 });
    expect(slots.some((s) => s.date === "2030-01-08")).toBe(false);
    expect(slots.some((s) => s.date === "2030-01-12")).toBe(false); // Saturday
    expect(slots.some((s) => s.date === "2030-01-09")).toBe(true);
  });

  it("uses the service duration as slot length and step", () => {
    for (const d of [15, 20, 30, 45]) {
      const slots = onDay(MON, { ...base, durationMinutes: d });
      expect(slots.length).toBeGreaterThan(0);
      for (const s of slots) expect(s.end.getTime() - s.start.getTime()).toBe(d * 60_000);
    }
    expect(onDay(MON, { ...base, durationMinutes: 45 }).slice(0, 3).map((s) => s.time)).toEqual(["09:00", "09:45", "10:30"]);
  });

  it("enforces the 1 hour minimum lead time", () => {
    const at = (t: string) => generateSlots({ ...base, now: fromIst(MON, t), durationMinutes: 30 }).filter((s) => s.date === MON).map((s) => s.time);
    expect(at("09:00")).not.toContain("09:30");
    expect(at("09:00")).toContain("10:00");
    expect(at("09:10")).not.toContain("10:00");
    expect(at("09:10")).toContain("10:30");
  });

  it("stops 30 days after now", () => {
    const slots = generateSlots({ ...base, durationMinutes: 30 });
    // 30 days after Mon 07:00 is Wed 2030-02-06 07:00, before opening, so Tue 02-05 is the last day.
    expect(slots[slots.length - 1]!.date).toBe("2030-02-05");
    expect(slots.some((s) => s.date === "2030-02-06")).toBe(false);
  });

  it("hides slots that overlap existing appointments", () => {
    const booked = [{ start: fromIst(MON, "10:00"), end: fromIst(MON, "10:30") }];
    const times = onDay(MON, { ...base, booked, durationMinutes: 30 }).map((s) => s.time);
    expect(times).not.toContain("10:00");
    expect(times).toContain("10:30");
  });
});

describe("cancel / reschedule rule", () => {
  const visit = fromIst(MON, "12:00");
  it("allows up to 2 hours before", () => {
    expect(canChangeAppointment(visit, fromIst(MON, "09:00"))).toBe(true);
    expect(canChangeAppointment(visit, fromIst(MON, "10:00"))).toBe(true);
  });
  it("blocks inside 2 hours and after the visit", () => {
    expect(canChangeAppointment(visit, fromIst(MON, "10:01"))).toBe(false);
    expect(canChangeAppointment(visit, fromIst(MON, "13:00"))).toBe(false);
  });
});
