"use server";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth";
import { cancelForPatient } from "@/server/booking-service";
import { getSql } from "@/server/db";

export async function cancelMine(form: FormData) {
  const user = await requireUser("/appointments");
  const id = String(form.get("id") ?? "");
  const res = await cancelForPatient(getSql(), user.id, id);
  if (res.ok) redirect(`/appointments?cancelled=1&s=${res.analytics.service}&d=${res.analytics.doctor}&n=${res.analytics.days_ahead}`);
  if (res.reason === "not_found") notFound();
  redirect(`/appointments?late=1`);
}
