import "server-only";
import type { Sql } from "postgres";
import { PostgresError } from "postgres";
import { recordReminders } from "./reminder-log";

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
  now?: Date;
};

/** Inserts an appointment. The database exclusion constraint decides who wins a race. */
export async function bookAppointment(sql: Sql, i: BookInput): Promise<BookResult> {
  if (!(i.end > i.start)) return { ok: false, reason: "invalid", message: "Invalid time range." };
  // The reminders are written in the same transaction; a deadlock or 23P01 rolls everything back, and the retry reruns it all.
  const now = i.now ?? new Date();
  const res = await runSlotStatement(() => sql.begin(async (tx) => {
    const [row] = await tx<{ id: string }[]>`
      insert into appointments (patient_id, doctor_id, service_id, during, source)
      values (${i.patientId}, ${i.doctorId}, ${i.serviceId},
              tstzrange(${i.start.toISOString()}::timestamptz, ${i.end.toISOString()}::timestamptz, '[)'),
              ${i.source ?? "online"})
      returning id`;
    await recordReminders(tx, row!.id, "booked", now);
    return [row!];
  }));
  return res.ok ? { ok: true, id: res.value[0]!.id } : { ok: false, reason: "slot_taken", message: SLOT_TAKEN };
}

/**
 * Moves an appointment by changing `during` in one update, so the exclusion constraint still decides races.
 * Only the owner's still-booked appointment is touched; anything else is "invalid".
 */
export async function rescheduleAppointment(
  sql: Sql, i: { id: string; patientId: string; start: Date; end: Date; now?: Date },
): Promise<BookResult> {
  if (!(i.end > i.start)) return { ok: false, reason: "invalid", message: "Invalid time range." };
  const now = i.now ?? new Date();
  const res = await runSlotStatement(() => sql.begin(async (tx) => {
    const rows = await tx<{ id: string }[]>`
      update appointments
      set during = tstzrange(${i.start.toISOString()}::timestamptz, ${i.end.toISOString()}::timestamptz, '[)'), updated_at = now()
      where id = ${i.id} and patient_id = ${i.patientId} and status = 'booked'
      returning id`;
    if (rows[0]) await recordReminders(tx, i.id, "rescheduled", now);
    return rows;
  }));
  if (!res.ok) return { ok: false, reason: "slot_taken", message: SLOT_TAKEN };
  const row = res.value[0];
  return row ? { ok: true, id: row.id } : { ok: false, reason: "invalid", message: "This appointment can no longer be changed." };
}

/** Cancels a booked appointment, drops its pending reminders and logs the cancellation message. False if it was not booked. */
export async function cancelAppointment(sql: Sql, id: string, now: Date = new Date(), patientId?: string): Promise<boolean> {
  return sql.begin(async (tx) => {
    const rows = await tx`update appointments set status = 'cancelled', updated_at = now()
      where id = ${id} and status = 'booked' and (${patientId ?? null}::uuid is null or patient_id = ${patientId ?? null}::uuid) returning id`;
    if (!rows[0]) return false;
    await recordReminders(tx, id, "cancelled", now);
    return true;
  });
}
