import "server-only";
import type { Sql } from "postgres";
import { PostgresError } from "postgres";

export type BookResult =
  | { ok: true; id: string }
  | { ok: false; reason: "slot_taken"; message: string }
  | { ok: false; reason: "invalid"; message: string };

export const SLOT_TAKEN = "That slot was just taken. Please choose another.";

type BookInput = {
  patientId: string;
  doctorId: string;
  serviceId: string;
  start: Date;
  end: Date;
  source?: "online" | "walk_in" | "phone";
};

/** Inserts an appointment. The database exclusion constraint decides who wins a race. */
export async function bookAppointment(sql: Sql, i: BookInput): Promise<BookResult> {
  if (!(i.end > i.start)) return { ok: false, reason: "invalid", message: "Invalid time range." };
  try {
    const [row] = await sql<{ id: string }[]>`
      insert into appointments (patient_id, doctor_id, service_id, during, source)
      values (${i.patientId}, ${i.doctorId}, ${i.serviceId},
              tstzrange(${i.start.toISOString()}::timestamptz, ${i.end.toISOString()}::timestamptz, '[)'),
              ${i.source ?? "online"})
      returning id`;
    return { ok: true, id: row!.id };
  } catch (e) {
    if (e instanceof PostgresError && e.code === "23P01") {
      return { ok: false, reason: "slot_taken", message: SLOT_TAKEN };
    }
    throw e;
  }
}

export async function cancelAppointment(sql: Sql, id: string) {
  await sql`update appointments set status = 'cancelled', updated_at = now() where id = ${id}`;
}
