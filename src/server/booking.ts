import "server-only";
import type { Sql } from "postgres";
import { PostgresError } from "postgres";

export type BookResult =
  | { ok: true; id: string }
  | { ok: false; reason: "slot_taken"; message: string }
  | { ok: false; reason: "invalid"; message: string };

export const SLOT_TAKEN = "That slot was just taken. Please choose another.";

/** 23P01 = exclusion violation. 40P01 = deadlock, which Postgres can raise for two racing inserts of the same range; the loser is equally "slot taken". */
const isSlotConflict = (e: unknown) => e instanceof PostgresError && (e.code === "23P01" || e.code === "40P01");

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
    if (isSlotConflict(e)) {
      return { ok: false, reason: "slot_taken", message: SLOT_TAKEN };
    }
    throw e;
  }
}

/**
 * Moves an appointment by changing `during` in one update, so the exclusion constraint still decides races.
 * Only the owner's still-booked appointment is touched; anything else is "invalid".
 */
export async function rescheduleAppointment(
  sql: Sql, i: { id: string; patientId: string; start: Date; end: Date },
): Promise<BookResult> {
  if (!(i.end > i.start)) return { ok: false, reason: "invalid", message: "Invalid time range." };
  try {
    const rows = await sql<{ id: string }[]>`
      update appointments
      set during = tstzrange(${i.start.toISOString()}::timestamptz, ${i.end.toISOString()}::timestamptz, '[)'), updated_at = now()
      where id = ${i.id} and patient_id = ${i.patientId} and status = 'booked'
      returning id`;
    return rows[0] ? { ok: true, id: rows[0].id } : { ok: false, reason: "invalid", message: "This appointment can no longer be changed." };
  } catch (e) {
    if (isSlotConflict(e)) {
      return { ok: false, reason: "slot_taken", message: SLOT_TAKEN };
    }
    throw e;
  }
}

export async function cancelAppointment(sql: Sql, id: string) {
  await sql`update appointments set status = 'cancelled', updated_at = now() where id = ${id}`;
}
