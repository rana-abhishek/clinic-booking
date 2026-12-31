import type { Sql } from "postgres";
import { PATIENTS } from "./demo-data";

/**
 * One-off: permanently deletes every non-admin patient that is not one of the sample patients, with their appointments
 * and reminder rows (foreign keys cascade). Admins, doctors, services and hours are untouched.
 * The owner approved this because anyone could create or open those records with the old shared code.
 */
export async function deleteNonSamplePatients(sql: Sql): Promise<{ patients: number; appointments: number }> {
  const emails = PATIENTS.map((p) => p.email).filter((e): e is string => !!e);
  const phones = PATIENTS.map((p) => p.phone).filter((p): p is string => !!p);
  return sql.begin(async (tx) => {
    const [row] = await tx<{ n: string }[]>`select count(*)::text as n from appointments a join users u on u.id = a.patient_id
      where not u.is_admin and coalesce(u.email, '') <> all(${emails}::text[]) and coalesce(u.phone, '') <> all(${phones}::text[])`;
    const gone = await tx`delete from users where not is_admin
      and coalesce(email, '') <> all(${emails}::text[]) and coalesce(phone, '') <> all(${phones}::text[]) returning id`;
    return { patients: gone.length, appointments: Number(row?.n ?? 0) };
  });
}
