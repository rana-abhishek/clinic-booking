import "server-only";
import type { Sql } from "postgres";
import { PostgresError } from "postgres";

export type BookResult =
  | { ok: true; id: string }
  | { ok: false; reason: "slot_taken"; message: string }
  | { ok: false; reason: "invalid"; message: string };

export const SLOT_TAKEN = "That slot was just taken. Please choose another.";

const code = (e: unknown) => (e instanceof PostgresError ? e.code : undefined);

/**
 * Runs one racing statement. 23P01 (exclusion violation) means the slot is taken.
 * 40P01 (deadlock) can also be raised for two concurrent inserts of the same range while Postgres checks the
 * exclusion constraint. The deadlock victim's transaction is rolled back, so retrying once is safe: the retry
 * then sees the winner's row and gets 23P01, or succeeds. A second deadlock is also reported as "slot taken",
 * so the patient never sees a raw error. Anything else is rethrown.
 */
export async function runSlotStatement<T>(run: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false }> {
  for (let attempt = 0; ; attempt++) {
    try {
      return { ok: true, value: await run() };
    } catch (e) {
      const c = code(e);
      if (c === "23P01" || (c === "40P01" && attempt > 0)) return { ok: false };
      if (c !== "40P01") throw e;
    }
  }
}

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
  const res = await runSlotStatement(() => sql<{ id: string }[]>`
      insert into appointments (patient_id, doctor_id, service_id, during, source)
      values (${i.patientId}, ${i.doctorId}, ${i.serviceId},
              tstzrange(${i.start.toISOString()}::timestamptz, ${i.end.toISOString()}::timestamptz, '[)'),
              ${i.source ?? "online"})
      returning id`);
  return res.ok ? { ok: true, id: res.value[0]!.id } : { ok: false, reason: "slot_taken", message: SLOT_TAKEN };
}

/**
 * Moves an appointment by changing `during` in one update, so the exclusion constraint still decides races.
 * Only the owner's still-booked appointment is touched; anything else is "invalid".
 */
export async function rescheduleAppointment(
  sql: Sql, i: { id: string; patientId: string; start: Date; end: Date },
): Promise<BookResult> {
  if (!(i.end > i.start)) return { ok: false, reason: "invalid", message: "Invalid time range." };
  const res = await runSlotStatement(() => sql<{ id: string }[]>`
      update appointments
      set during = tstzrange(${i.start.toISOString()}::timestamptz, ${i.end.toISOString()}::timestamptz, '[)'), updated_at = now()
      where id = ${i.id} and patient_id = ${i.patientId} and status = 'booked'
      returning id`);
  if (!res.ok) return { ok: false, reason: "slot_taken", message: SLOT_TAKEN };
  const row = res.value[0];
  return row ? { ok: true, id: row.id } : { ok: false, reason: "invalid", message: "This appointment can no longer be changed." };
}

export async function cancelAppointment(sql: Sql, id: string) {
  await sql`update appointments set status = 'cancelled', updated_at = now() where id = ${id}`;
}
