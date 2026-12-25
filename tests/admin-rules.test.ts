import { describe, expect, it } from "vitest";
import { canTransition, checkService, checkWeeklyHours, escapeLike, isRealDate, STATUSES, TRANSITIONS } from "../src/lib/admin-rules";

describe("status transitions", () => {
  it("allows exactly the table", () => {
    for (const from of STATUSES) for (const to of STATUSES) expect(canTransition(from, to)).toBe(TRANSITIONS[from].includes(to));
  });
  it("keeps cancelled final and never goes back to booked", () => {
    for (const to of STATUSES) expect(canTransition("cancelled", to)).toBe(false);
    for (const from of STATUSES) expect(canTransition(from, "booked")).toBe(false);
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(canTransition("booked", "completed")).toBe(true);
    expect(canTransition("nonsense", "completed")).toBe(false);
  });
});

describe("service validation", () => {
  const ok = { name: "  Check  up ", durationMinutes: 5, feeRupees: 0 };
  it("accepts the edges and converts rupees to paise", () => {
    expect(checkService(ok)).toEqual({ ok: true, value: { name: "Check up", durationMinutes: 5, feePaise: 0 } });
    expect(checkService({ ...ok, durationMinutes: 120, feeRupees: 100000 })).toMatchObject({ ok: true, value: { feePaise: 10_000_000 } });
  });
  it("rejects values just outside", () => {
    for (const bad of [{ durationMinutes: 4 }, { durationMinutes: 121 }, { durationMinutes: 20.5 }, { durationMinutes: "20" }, { feeRupees: -1 }, { feeRupees: 100001 },
      { feeRupees: 99.5 }, { feeRupees: NaN }, { name: "" }, { name: "   " }, { name: "x".repeat(81) }, { name: 5 }])
      expect(checkService({ ...ok, ...bad }).ok).toBe(false);
  });
});

describe("weekly hours validation", () => {
  const day = { weekday: 1, start: "09:00", end: "18:00", lunchStart: "13:00", lunchEnd: "14:00" };
  it("accepts valid hours, with or without lunch, lunch touching the edges", () => {
    expect(checkWeeklyHours([day, { weekday: 0, start: "09:00", end: "13:00" }]).ok).toBe(true);
    expect(checkWeeklyHours([{ ...day, lunchStart: "09:00", lunchEnd: "18:00" }]).ok).toBe(true);
    expect(checkWeeklyHours([]).ok).toBe(true);
  });
  it("rejects start >= end, lunch outside or inverted, half a lunch, duplicates and bad values", () => {
    for (const bad of [
      [{ ...day, start: "18:00" }], [{ ...day, end: "09:00" }], [{ ...day, lunchStart: "08:00" }], [{ ...day, lunchEnd: "18:30" }],
      [{ ...day, lunchStart: "14:00", lunchEnd: "13:00" }], [{ ...day, lunchStart: "13:00", lunchEnd: "13:00" }],
      [{ ...day, lunchEnd: null }], [{ ...day, start: "9:00" }], [{ ...day, end: "24:00" }], [{ ...day, weekday: 7 }],
      [{ ...day, weekday: 1.5 }], [day, day], "x", [null],
    ]) expect(checkWeeklyHours(bad).ok).toBe(false);
  });
});

describe("helpers", () => {
  it("validates real dates", () => {
    expect(isRealDate("2026-02-28")).toBe(true);
    for (const d of ["2026-02-30", "2026-13-01", "26-01-01", "2026-1-1", 5, null]) expect(isRealDate(d)).toBe(false);
  });
  it("escapes like wildcards", () => expect(escapeLike("a%b_c\\d'")).toBe("a\\%b\\_c\\\\d'"));
});
