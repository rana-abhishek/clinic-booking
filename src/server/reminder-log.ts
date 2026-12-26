import type { TransactionSql } from "postgres";
import { planReminders, type ReminderEvent } from "../lib/reminders";

/**
 * Writes the simulated reminders for one appointment inside the caller's transaction. Nothing is ever sent.
 * On reschedule or cancel the appointment's pending future reminders are dropped first, so only the new ones remain.
 * Past (already "sent") log rows are kept as history.
 */
export async function recordReminders(tx: TransactionSql, appointmentId: string, event: ReminderEvent, now: Date): Promise<void> {
  const [a] = await tx<{ start: Date; patient: string; doctor: string; service: string; fee: number }[]>`
    select lower(a.during) as start, u.display_name as patient, d.name as doctor, sv.name as service, sv.fee_paise as fee
    from appointments a join users u on u.id = a.patient_id join doctors d on d.id = a.doctor_id join services sv on sv.id = a.service_id
    where a.id = ${appointmentId}`;
  if (!a) return;
  if (event !== "booked") {
    await tx`delete from reminder_log where appointment_id = ${appointmentId} and scheduled_for > ${now.toISOString()}::timestamptz`;
  }
  const rows = planReminders(event, { patientName: a.patient, doctorName: a.doctor, serviceName: a.service, feePaise: a.fee, start: a.start }, now);
  for (const r of rows) {
    await tx`insert into reminder_log (appointment_id, kind, channel, scheduled_for, body)
      values (${appointmentId}, ${r.kind}, ${r.channel}, ${r.scheduledFor.toISOString()}::timestamptz, ${r.body})`;
  }
}
