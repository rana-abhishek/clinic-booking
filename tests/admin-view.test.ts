import { describe, expect, it } from "vitest";
import { gridBounds, parseDateParam, parseViewParam, placeSpans, weekDays, weekStart } from "../src/lib/admin-view";

describe("admin view helpers", () => {
  it("falls back for missing or impossible dates", () => {
    expect(parseDateParam("2026-03-04", "2026-01-01")).toBe("2026-03-04");
    expect(parseDateParam("2026-02-30", "2026-01-01")).toBe("2026-01-01");
    expect(parseDateParam(undefined, "2026-01-01")).toBe("2026-01-01");
    expect(parseDateParam(["2026-03-04", "x"], "2026-01-01")).toBe("2026-03-04");
  });

  it("defaults the view to day", () => {
    expect(parseViewParam("week")).toBe("week");
    expect(parseViewParam("month")).toBe("day");
    expect(parseViewParam(undefined)).toBe("day");
  });

  it("finds the Monday of a week, including Sundays and month ends", () => {
    expect(weekStart("2026-03-04")).toBe("2026-03-02"); // Wednesday
    expect(weekStart("2026-03-02")).toBe("2026-03-02"); // Monday
    expect(weekStart("2026-03-08")).toBe("2026-03-02"); // Sunday
    expect(weekStart("2026-03-01")).toBe("2026-02-23"); // Sunday across a month
    expect(weekDays("2026-03-04")).toHaveLength(7);
    expect(weekDays("2026-03-04")[6]).toBe("2026-03-08");
  });

  it("widens the grid to whole hours around early and late appointments", () => {
    expect(gridBounds([])).toEqual({ startMin: 540, endMin: 1080 });
    expect(gridBounds([{ id: "a", startMin: 8 * 60 + 30, endMin: 9 * 60 }])).toEqual({ startMin: 480, endMin: 1080 });
    expect(gridBounds([{ id: "a", startMin: 17 * 60, endMin: 18 * 60 + 20 }])).toEqual({ startMin: 540, endMin: 1140 });
  });

  it("places spans by time and puts overlapping ones in lanes", () => {
    const placed = placeSpans(
      [
        { id: "a", startMin: 600, endMin: 620 },
        { id: "b", startMin: 610, endMin: 630 },
        { id: "c", startMin: 700, endMin: 715 },
      ],
      540,
      2,
    );
    const by = Object.fromEntries(placed.map((p) => [p.id, p]));
    expect(by.a).toEqual({ id: "a", top: 120, height: 40, lane: 0, lanes: 2 });
    expect(by.b).toMatchObject({ top: 140, lane: 1, lanes: 2 });
    expect(by.c).toMatchObject({ top: 320, height: 30, lane: 0, lanes: 1 });
  });

  it("gives very short spans a minimum height", () => {
    expect(placeSpans([{ id: "a", startMin: 600, endMin: 605 }], 540, 2)[0]!.height).toBe(30);
  });
});
