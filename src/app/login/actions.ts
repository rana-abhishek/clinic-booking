"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/next-path";
import { getSql } from "@/server/db";
import { PKCE_COOKIE, PKCE_MAX_AGE_SECONDS, authorizeUrl, googleConfig, newPkce, packPkce } from "@/server/google-auth";
import { sampleAccountId } from "@/server/login";
import { clearSessionCookie, setSessionCookie } from "@/server/session";

export async function googleLogin(form: FormData) {
  const cfg = googleConfig();
  if (!cfg) redirect("/login?error=unavailable");
  const origin = await requestOrigin();
  const { verifier, challenge } = newPkce();
  (await cookies()).set(PKCE_COOKIE, packPkce(verifier, safeNextPath(form.get("next"))), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: PKCE_MAX_AGE_SECONDS,
  });
  redirect(authorizeUrl(cfg, `${origin}/auth/callback`, challenge));
}

/** Origin of this request. Supabase only honours redirect_to values on its allow list, so a forged Host cannot send anyone elsewhere. */
async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return new URL(`${proto}://${host}`).origin;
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
