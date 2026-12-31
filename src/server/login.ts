import "server-only";
import type { Sql } from "postgres";
import { DEMO_ADMIN_EMAIL, DEMO_PATIENT_EMAIL } from "./demo-data";

export type Identifier = { email: string } | { phone: string };

/** Used by the admin walk-in form only (not a login path). Accepts an email or an Indian mobile number. Returns null if it looks like neither. */
export function parseIdentifier(raw: string): Identifier | null {
  const v = raw.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254) return { email: v.toLowerCase() };
  const digits = v.replace(/[\s-]/g, "").replace(/^(\+91|0)/, "");
  if (/^[6-9]\d{9}$/.test(digits)) return { phone: digits };
  return null;
}

/** Walk-in booking: finds the user, or creates a PATIENT. Never creates or promotes an admin. */
export async function findOrCreatePatient(sql: Sql, id: Identifier, name?: string): Promise<string> {
  const [email, phone] = "email" in id ? [id.email, null] : [null, id.phone];
  const [found] = await sql<{ id: string }[]>`
    select id from users where (${email}::text is not null and email = ${email}) or (${phone}::text is not null and phone = ${phone})`;
  if (found) return found.id;
  const label = email ?? `…${phone!.slice(-4)}`;
  const display = name || `Patient ${label}`;
  const [row] = await sql<{ id: string }[]>`
    insert into users (email, phone, display_name, is_admin) values (${email}, ${phone}, ${display}, false)
    on conflict do nothing returning id`;
  if (row) return row.id;
  const [again] = await sql<{ id: string }[]>`select id from users where email = ${email} or phone = ${phone}`;
  return again!.id;
}

export async function sampleAccountId(sql: Sql, who: "patient" | "admin"): Promise<string | null> {
  const email = who === "admin" ? DEMO_ADMIN_EMAIL : DEMO_PATIENT_EMAIL;
  const [row] = await sql<{ id: string }[]>`select id from users where email = ${email}`;
  return row?.id ?? null;
}
