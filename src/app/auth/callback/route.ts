import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { safeNextPath } from "@/lib/next-path";
import { getSql } from "@/server/db";
import { OAUTH_COOKIE, exchangeCode, findOrCreateGooglePatient, googleConfig, verifiedGoogleProfile } from "@/server/google-auth";
import { setSessionCookie } from "@/server/session";

export const dynamic = "force-dynamic";

/** Exchanges the Supabase code on the server, then signs in a PATIENT with our own session cookie. */
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const fail = (code: string) => {
    const res = NextResponse.redirect(`${origin}/login?error=${code}`);
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/auth" });
    return res;
  };
  const jar = await cookies();
  let saved: { v?: unknown; n?: unknown } = {};
  try {
    saved = JSON.parse(jar.get(OAUTH_COOKIE)?.value ?? "{}");
  } catch {}
  const code = searchParams.get("code");
  const cfg = googleConfig();
  if (!cfg) return fail("google_unavailable");
  if (!code || typeof saved.v !== "string") return fail("google_failed");

  const profile = verifiedGoogleProfile(await exchangeCode(cfg, code, saved.v));
  if (!profile) return fail("google_failed");
  const userId = await findOrCreateGooglePatient(getSql(), profile);
  if (!userId) return fail("google_failed");

  await setSessionCookie(userId);
  const res = NextResponse.redirect(`${origin}${safeNextPath(saved.n)}`);
  res.cookies.delete({ name: OAUTH_COOKIE, path: "/auth" });
  return res;
}
