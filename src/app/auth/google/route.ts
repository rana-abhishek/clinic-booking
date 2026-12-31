import { NextResponse } from "next/server";
import { safeNextPath } from "@/lib/next-path";
import { OAUTH_COOKIE, OAUTH_MAX_AGE_SECONDS, authorizeUrl, googleConfig, newPkce } from "@/server/google-auth";

export const dynamic = "force-dynamic";

/** Starts Google sign-in: stores the PKCE verifier in a short-lived cookie and sends the visitor to Supabase. */
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const cfg = googleConfig();
  if (!cfg) return NextResponse.redirect(`${origin}/login?error=google_unavailable`);
  const { verifier, challenge } = newPkce();
  const next = safeNextPath(searchParams.get("next"));
  const res = NextResponse.redirect(authorizeUrl(cfg, `${origin}/auth/callback`, challenge));
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({ v: verifier, n: next }), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/auth", maxAge: OAUTH_MAX_AGE_SECONDS,
  });
  return res;
}
