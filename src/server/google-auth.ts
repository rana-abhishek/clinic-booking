import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Sql } from "postgres";
import { PATIENTS } from "./demo-data";

/**
 * Supabase Auth is used only for the Google step (PKCE, server-side exchange). No Supabase session is kept:
 * the app's own signed `clinic_session` cookie is set afterwards. Docs:
 * https://supabase.com/docs/guides/auth/social-login/auth-google
 * https://supabase.com/docs/guides/auth/sessions/pkce-flow
 */
export const PKCE_COOKIE = "clinic_pkce";
export const PKCE_MAX_AGE_SECONDS = 600;

export function googleConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && key ? { url, key } : null;
}

const b64url = (b: Buffer) => b.toString("base64url");

export function newPkce() {
  const verifier = b64url(randomBytes(48));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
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

/** Cookie value: verifier.next(base64url). The verifier is base64url so "." is a safe separator. */
export const packPkce = (verifier: string, next: string) => `${verifier}.${Buffer.from(next).toString("base64url")}`;
export function unpackPkce(v: string | undefined): { verifier: string; next: string } | null {
  const parts = v?.split(".");
  if (!parts || parts.length !== 2 || !parts[0]) return null;
  return { verifier: parts[0], next: Buffer.from(parts[1]!, "base64url").toString() };
}

export type GoogleProfile = { email: string; name: string };

/** Pure check on the user object returned by Supabase. Only a verified email is accepted. */
export function profileFromUser(user: unknown): GoogleProfile | null {
  const u = user as { email?: unknown; email_confirmed_at?: unknown; user_metadata?: Record<string, unknown> } | null;
  if (!u || typeof u.email !== "string" || !u.email.includes("@")) return null;
  const meta = u.user_metadata ?? {};
  if (!u.email_confirmed_at || meta.email_verified === false) return null;
  const raw = meta.full_name ?? meta.name;
  const email = u.email.trim().toLowerCase();
  const name = (typeof raw === "string" ? raw.trim().slice(0, 80) : "") || email.split("@")[0]!;
  return { email, name };
}

/** null = email not verified; undefined = exchange failed. */
export async function exchangeCode(cfg: { url: string; key: string }, code: string, verifier: string): Promise<GoogleProfile | null | undefined> {
  const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=pkce`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: cfg.key },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    cache: "no-store",
  });
  if (!res.ok) return undefined; // bad code, wrong verifier or Supabase down
  return profileFromUser(((await res.json()) as { user?: unknown }).user);
}

export type GoogleSignIn = { ok: true; userId: string } | { ok: false; reason: "admin" | "sample" };

/** Finds or creates a PATIENT by email. Never signs into an admin or a seeded sample account and never creates an admin. */
export async function signInGoogleUser(sql: Sql, p: GoogleProfile): Promise<GoogleSignIn> {
  if (p.email.endsWith("@example.com") || PATIENTS.some((x) => x.email === p.email)) return { ok: false, reason: "sample" };
  const [found] = await sql<{ id: string; is_admin: boolean }[]>`select id, is_admin from users where email = ${p.email}`;
  if (found) return found.is_admin ? { ok: false, reason: "admin" } : { ok: true, userId: found.id };
  const [row] = await sql<{ id: string }[]>`
    insert into users (email, display_name, is_admin) values (${p.email}, ${p.name}, false) on conflict do nothing returning id`;
  if (row) return { ok: true, userId: row.id };
  const [again] = await sql<{ id: string; is_admin: boolean }[]>`select id, is_admin from users where email = ${p.email}`;
  return again && !again.is_admin ? { ok: true, userId: again.id } : { ok: false, reason: "admin" };
}
