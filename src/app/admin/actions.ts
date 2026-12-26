"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as admin from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getSql } from "@/server/db";
import { clearSessionCookie } from "@/server/session";

/**
 * Server actions for the admin screens. No UI yet. EVERY export must start with `requireAdmin()`
 * (tests/admin-authorization.test.ts calls every export as anonymous and as a patient).
 * Inputs are `unknown` on purpose: the server validates everything.
 */
const done = <T extends { ok: boolean }>(res: T): T => {
  if (res.ok) revalidatePath("/admin", "layout");
  return res;
};

export async function adminToday(date: unknown) {
  const user = await requireAdmin();
  return admin.getToday(getSql(), user, date);
}
export async function adminCalendar(input: unknown) {
  const user = await requireAdmin();
  return admin.getCalendar(getSql(), user, input);
}
export async function adminSearchAppointments(input: unknown) {
  const user = await requireAdmin();
  return admin.searchAppointments(getSql(), user, input);
}
export async function adminMarkCompleted(id: unknown) {
  const user = await requireAdmin();
  return done(await admin.markCompleted(getSql(), user, id));
}
export async function adminMarkNoShow(id: unknown) {
  const user = await requireAdmin();
  return done(await admin.markNoShow(getSql(), user, id));
}
export async function adminCancelAppointment(id: unknown) {
  const user = await requireAdmin();
  return done(await admin.cancelByAdmin(getSql(), user, id));
}
export async function adminRescheduleAppointment(id: unknown, input: unknown) {
  const user = await requireAdmin();
  return done(await admin.rescheduleByAdmin(getSql(), user, id, input));
}
export async function adminAddWalkIn(input: unknown) {
  const user = await requireAdmin();
  return done(await admin.addWalkIn(getSql(), user, input));
}
export async function adminFreeSlots(input: unknown) {
  const user = await requireAdmin();
  return admin.freeSlots(getSql(), user, input);
}
export async function adminLoadClinic() {
  const user = await requireAdmin();
  return admin.loadClinicAdmin(getSql(), user);
}
export async function adminSaveService(input: unknown) {
  const user = await requireAdmin();
  return done(await admin.saveService(getSql(), user, input));
}
export async function adminSaveWeeklyHours(doctorId: unknown, hours: unknown) {
  const user = await requireAdmin();
  return done(await admin.saveWeeklyHours(getSql(), user, doctorId, hours));
}
export async function adminAddDayOff(input: unknown) {
  const user = await requireAdmin();
  return done(await admin.addDayOff(getSql(), user, input));
}
export async function adminRemoveDayOff(input: unknown) {
  const user = await requireAdmin();
  return done(await admin.removeDayOff(getSql(), user, input));
}
export async function adminListReminders(input: unknown) {
  const user = await requireAdmin();
  return admin.listReminders(getSql(), user, input);
}
/** Restores the sample data. Everyone, including this admin, is then logged out because all users were recreated. */
export async function adminResetDemo() {
  const user = await requireAdmin();
  await admin.resetDemo(getSql(), user);
  await clearSessionCookie();
  redirect("/login");
}
