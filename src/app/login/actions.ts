"use server";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/next-path";
import { getSql } from "@/server/db";
import { sampleAccountId } from "@/server/login";
import { clearSessionCookie, setSessionCookie } from "@/server/session";

export async function quickLogin(form: FormData) {
  const who = form.get("as") === "admin" ? "admin" : "patient";
  const userId = await sampleAccountId(getSql(), who);
  if (!userId) redirect("/login?error=unavailable");
  await setSessionCookie(userId);
  redirect(who === "admin" ? "/admin" : safeNextPath(form.get("next")));
}

export async function logout() {
  await clearSessionCookie();
  redirect("/");
}
