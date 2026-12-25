export const CHANGE_CUTOFF_HOURS = 2;

/** Patients may cancel or reschedule until 2 hours before the visit. */
export function canChangeAppointment(visitStart: Date, now: Date): boolean {
  return visitStart.getTime() - now.getTime() >= CHANGE_CUTOFF_HOURS * 3_600_000;
}
