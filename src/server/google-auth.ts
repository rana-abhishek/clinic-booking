import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Sql } from "postgres";

/** Supabase Auth is used for the Google step only. Our own signed cookie stays the session. */
export const OAUTH_COOKIE = "clinic_oauth";
export const OAUTH_MAX_AGE_SECONDS = 600;

export function googleConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

export function newPkce() {
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function authorizeUrl(cfg: { url: string }, redirectTo: string, challenge: string): string {
  const u = new URL(`${cfg.url}/auth/v1/authorize`);
  u.searchParams.set("provider", "google");
  u.searchParams.set("redirect_to", redirectTo);
  u.searchParams.set("code_challenge", challenge);
  u.searchParams.set("code_challenge_method", "s256");
  return u.toString();
}

export type GoogleProfile = { email: string; name: string };

/** Accepts only a user with a Google identity whose email Google reports as verified. Pure, so it is unit tested. */
export function verifiedGoogleProfile(user: unknown): GoogleProfile | null {
  const identities = (user as { identities?: unknown })?.identities;
  if (!Array.isArray(identities)) return null;
  for (const i of identities as { provider?: unknown; identity_data?: Record<string, unknown> }[]) {
    const d = i?.identity_data;
    if (i?.provider !== "google" || !d) continue;
    const verified = d.email_verified === true || d.email_verified === "true";
    const email = typeof d.email === "string" ? d.email.trim().toLowerCase() : "";
    if (!verified || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    const raw = typeof d.full_name === "string" ? d.full_name : typeof d.name === "string" ? d.name : "";
    return { email, name: raw.trim().slice(0, 80) || "Patient" };
  }
  return null;
}

/** Server-side PKCE code exchange. Returns the Supabase user object, or null on any failure. */
export async function exchangeCode(cfg: { url: string; key: string }, code: string, verifier: string): Promise<unknown> {
  try {
    const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: cfg.key },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return ((await res.json()) as { user?: unknown }).user ?? null;
  } catch {
    return null;
  }
}

/**
 * Finds the patient with this email, or creates one. Never creates or promotes an admin, and returns null
 * (no session) when the email belongs to an admin account.
 */
export async function findOrCreateGooglePatient(sql: Sql, p: GoogleProfile): Promise<string | null> {
  const find = () => sql<{ id: string; is_admin: boolean }[]>`select id, is_admin from users where email = ${p.email}`;
  let [row] = await find();
  if (!row) {
    await sql`insert into users (email, display_name, is_admin) values (${p.email}, ${p.name}, false) on conflict do nothing`;
    [row] = await find();
  }
  return row && !row.is_admin ? row.id : null;
}
