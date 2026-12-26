import { createHash, timingSafeEqual } from "node:crypto";
import { getSql } from "@/server/db";
import { resetDemoData } from "@/server/demo-data";

export const dynamic = "force-dynamic";

/** Constant-time comparison: both sides are hashed first so the lengths always match. */
function sameSecret(given: string, expected: string): boolean {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(given), h(expected));
}

/** Nightly demo reset, called by Vercel Cron (`vercel.json`). Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("CRON_SECRET is not set", { status: 401 });
  const header = request.headers.get("authorization") ?? "";
  if (!sameSecret(header, `Bearer ${secret}`)) return new Response("Unauthorized", { status: 401 });
  await resetDemoData(getSql());
  return Response.json({ ok: true });
}
