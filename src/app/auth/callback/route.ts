import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/next-path";
import { getSql } from "@/server/db";
import { PKCE_COOKIE, exchangeCode, googleConfig, signInGoogleUser, unpackPkce } from "@/server/google-auth";
import { setSessionCookie } from "@/server/session";

export const dynamic = "force-dynamic";

/** Redirects are built on the request origin, which Supabase's redirect allow list already constrains. */
function back(req: NextRequest, path: string) {
  const res = NextResponse.redirect(new URL(path, req.nextUrl.origin), 303);
  res.cookies.delete(PKCE_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const pkce = unpackPkce(req.cookies.get(PKCE_COOKIE)?.value);
  const code = req.nextUrl.searchParams.get("code");
  const cfg = googleConfig();
  if (!cfg) return back(req, "/login?error=unavailable");
  if (!code) return back(req, "/login?error=cancelled");
  if (!pkce) return back(req, "/login?error=unavailable");
  const profile = await exchangeCode(cfg, code, pkce.verifier).catch(() => undefined);
  if (profile === undefined) return back(req, "/login?error=unavailable");
  if (!profile) return back(req, "/login?error=unverified");
  const result = await signInGoogleUser(getSql(), profile);
  if (!result.ok) return back(req, `/login?error=${result.reason === "admin" ? "admin" : "unavailable"}`);
  await setSessionCookie(result.userId);
  return back(req, safeNextPath(pkce.next));
}
