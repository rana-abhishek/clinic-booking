"use server";
import { notFound, redirect } from "next/navigation";
import { bookPath } from "@/lib/format";
import { getUser, loginPath } from "@/server/auth";
import { confirmBooking, rescheduleForPatient } from "@/server/booking-service";
import { getSql } from "@/server/db";

export type BookState = { error?: string; reason?: "slot_taken" | "invalid" | "too_late"; n?: number };

const flash = (a: { service: string; doctor: string; days_ahead: number }, key: string) =>
  `${key}=1&s=${a.service}&d=${a.doctor}&n=${a.days_ahead}`;

export async function submitBooking(prev: BookState, form: FormData): Promise<BookState> {
  const raw: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string") raw[k] = v;
  const pick = (k: string) => (typeof raw[k] === "string" && raw[k].length <= 100 ? (raw[k] as string) : undefined);
  const selection = { service: pick("service"), doctor: pick("doctor"), date: pick("date"), time: pick("time"), reschedule: pick("reschedule") };

  const user = await getUser();
  if (!user) redirect(loginPath(bookPath(selection)));

  const sql = getSql();
  const now = new Date();
  if (selection.reschedule) {
    const res = await rescheduleForPatient(sql, user.id, selection.reschedule, raw, now);
    if (res.ok) redirect(`/appointments/${selection.reschedule}?${flash(res.analytics, "moved")}`);
    if (res.reason === "not_found") notFound();
    return { error: res.message, reason: res.reason, n: (prev.n ?? 0) + 1 };
  }
  const res = await confirmBooking(sql, user.id, raw, now);
  if (res.ok) redirect(`/appointments/${res.id}?${flash(res.analytics!, "booked")}`);
  return { error: res.message, reason: res.reason, n: (prev.n ?? 0) + 1 };
}
