import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = { userId: null as string | null, sql: null as unknown as Sql };
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("../src/server/session", () => ({ currentUserId: async () => state.userId, clearSessionCookie: async () => {} }));
vi.mock("../src/server/db", () => ({ getSql: () => state.sql }));

import * as actions from "../src/app/admin/actions";
import { ForbiddenError } from "../src/server/auth";
import { resetDemoData } from "../src/server/demo-data";
import { loadCatalog } from "../src/server/clinic";
import { istDate, addDays } from "../src/lib/time";
import { freshSchema, startTestDb, type TestDb } from "./db";

let db: TestDb;
let patientId: string;
let adminId: string;

beforeAll(async () => {
  db = await startTestDb();
  state.sql = await freshSchema(db.url);
  await resetDemoData(state.sql);
  patientId = (await state.sql<{ id: string }[]>`select id from users where not is_admin limit 1`)[0]!.id;
  adminId = (await state.sql<{ id: string }[]>`select id from users where is_admin`)[0]!.id;
});
afterAll(async () => {
  await state.sql?.end();
  await db?.stop();
});
beforeEach(() => {
  state.userId = null;
});

const snapshot = async () => {
  const s = state.sql;
  return JSON.stringify(await Promise.all([
    s`select * from appointments order by id`, s`select * from users order by id`, s`select * from services order by id`,
    s`select * from weekly_hours order by doctor_id, weekday`, s`select * from days_off order by doctor_id, date`, s`select * from reminder_log`,
  ]));
};

describe("every admin server action is admin-only", () => {
  it("exports the expected list (a new action must be reviewed here)", () => {
    expect(Object.keys(actions).sort()).toEqual([
      "adminAddDayOff", "adminAddWalkIn", "adminCalendar", "adminCancelAppointment", "adminFreeSlots", "adminListReminders", "adminLoadClinic",
      "adminMarkCompleted", "adminMarkNoShow", "adminRemoveDayOff", "adminRescheduleAppointment", "adminResetDemo", "adminSaveService",
      "adminSaveWeeklyHours", "adminSearchAppointments", "adminToday",
    ]);
  });

  /** Valid-looking arguments, so a missing guard would really change data rather than fail validation. */
  async function argsFor() {
    const [doc] = await loadCatalog(state.sql);
    const [appt] = await state.sql<{ id: string }[]>`select id from appointments where status = 'booked' limit 1`;
    const date = addDays(istDate(new Date()), 3);
    return {
      adminToday: [date],
      adminCalendar: [{ date, view: "week" }],
      adminSearchAppointments: [{}],
      adminMarkCompleted: [appt!.id],
      adminMarkNoShow: [appt!.id],
      adminCancelAppointment: [appt!.id],
      adminRescheduleAppointment: [appt!.id, { date, time: "09:00" }],
      adminAddWalkIn: [{ patient: "9876543210", source: "walk_in", doctorId: doc!.id, serviceId: doc!.services[0]!.id, date, time: "09:00" }],
      adminFreeSlots: [{ doctorId: doc!.id, serviceId: doc!.services[0]!.id }],
      adminLoadClinic: [],
      adminSaveService: [{ name: "Sneaky", durationMinutes: 20, feeRupees: 100, doctorIds: [doc!.id] }],
      adminSaveWeeklyHours: [doc!.id, []],
      adminAddDayOff: [{ doctorId: doc!.id, date }],
      adminRemoveDayOff: [{ doctorId: doc!.id, date }],
      adminListReminders: [{}],
      adminResetDemo: [],
    } satisfies Record<keyof typeof actions, unknown[]>;
  }

  it("rejects a logged-out caller and changes nothing", async () => {
    const args = await argsFor();
    const before = await snapshot();
    for (const [name, fn] of Object.entries(actions) as [keyof typeof args, (...a: unknown[]) => Promise<unknown>][]) {
      await expect(fn(...args[name]), name).rejects.toThrow("REDIRECT:/login");
    }
    expect(await snapshot()).toBe(before);
  });

  it("rejects a patient with ForbiddenError and changes nothing", async () => {
    state.userId = patientId;
    const args = await argsFor();
    const before = await snapshot();
    for (const [name, fn] of Object.entries(actions) as [keyof typeof args, (...a: unknown[]) => Promise<unknown>][]) {
      await expect(fn(...args[name]), name).rejects.toBeInstanceOf(ForbiddenError);
    }
    expect(await snapshot()).toBe(before);
  });

  it("rejects a stale session whose user was deleted", async () => {
    state.userId = "00000000-0000-4000-8000-000000000000";
    await expect(actions.adminToday("2026-01-01")).rejects.toThrow("REDIRECT:/login");
  });

  it("lets a real admin through (control, so the rejections above are meaningful)", async () => {
    state.userId = adminId;
    const res = await actions.adminToday(istDate(new Date()));
    expect(res).toMatchObject({ ok: true });
    expect(await actions.adminLoadClinic()).toMatchObject({ ok: true });
  });
});
