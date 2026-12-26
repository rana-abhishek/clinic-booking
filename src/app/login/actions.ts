"use server";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/next-path";
import { getSql } from "@/server/db";
import { DEMO_CODE, findOrCreatePatient, parseIdentifier, sampleAccountId } from "@/server/login";
import { clearSessionCookie, setSessionCookie } from "@/server/session";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const id = parseIdentifier(String(form.get("identifier") ?? ""));
  if (!id) return { error: "Enter a 10-digit mobile number or an email address." };
  if (String(form.get("code") ?? "").trim() !== DEMO_CODE) return { error: `That code is not right. Enter ${DEMO_CODE}.` };
  await setSessionCookie(await findOrCreatePatient(getSql(), id));
  redirect(safeNextPath(form.get("next")));
}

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
