import { CLINIC } from "../server/demo-data";
import { formatRupees, formatVisit } from "./format";

/**
 * Simulated reminder messages. Nothing is ever sent: the rows returned by `planReminders` are only written to
 * `reminder_log`. Pure module (no database, no clock): callers pass `now`. No symptoms or medical details appear in any text.
 */
export const REMINDER_KINDS = ["booking_confirmed", "reminder_24h", "reminder_2h", "rescheduled", "cancelled"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];
export const CHANNELS = ["sms", "email"] as const;
export type Channel = (typeof CHANNELS)[number];

export const KIND_LABEL: Record<ReminderKind, string> = {
  booking_confirmed: "Booking confirmed",
  reminder_24h: "Reminder, 24 hours before",
  reminder_2h: "Reminder, 2 hours before",
  rescheduled: "Rescheduled",
  cancelled: "Cancelled",
};
export const CHANNEL_LABEL: Record<Channel, string> = { sms: "WhatsApp / SMS", email: "Email" };

export type ReminderAppointment = {
  patientName: string; doctorName: string; serviceName: string; feePaise: number; start: Date;
};
export type ReminderRow = { kind: ReminderKind; channel: Channel; scheduledFor: Date; body: string };
export type ReminderEvent = "booked" | "rescheduled" | "cancelled";

const HOUR = 3_600_000;
const SUBJECT_PREFIX = "Subject: ";

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

type Parts = { sms: string; subject: string; email: string };

function parts(kind: ReminderKind, a: ReminderAppointment): Parts {
  const who = firstName(a.patientName);
  const when = formatVisit(a.start);
  const fee = `${formatRupees(a.feePaise)}, pay at clinic`;
  const what = `${a.serviceName} with ${a.doctorName}`;
  const where = `${CLINIC.name}, ${CLINIC.address.join(", ")}`; // read lazily: demo-data imports this module too
  const sign = `Regards,\n${CLINIC.name}`;
  switch (kind) {
    case "booking_confirmed":
      return {
        sms: `${CLINIC.name}: Hi ${who}, your appointment is confirmed for ${when} (${what}). Fee ${fee}. To change it, do so up to 2 hours before.`,
        subject: `Your appointment is confirmed: ${when}`,
        email: `Hello ${who},\n\nYour appointment is confirmed.\n\nWhen: ${when}\nService: ${what}\nFee: ${fee}\nWhere: ${where}\n\nYou can reschedule or cancel up to 2 hours before your visit.\n\n${sign}`,
      };
    case "reminder_24h":
      return {
        sms: `${CLINIC.name}: Hi ${who}, a reminder of your appointment tomorrow, ${when} (${what}). Fee ${fee}.`,
        subject: `Reminder: your appointment is tomorrow, ${when}`,
        email: `Hello ${who},\n\nThis is a reminder of your appointment in about 24 hours.\n\nWhen: ${when}\nService: ${what}\nFee: ${fee}\nWhere: ${where}\n\nPlease arrive 10 minutes early.\n\n${sign}`,
      };
    case "reminder_2h":
      return {
        sms: `${CLINIC.name}: Hi ${who}, your appointment starts in about 2 hours, at ${when} (${what}). Fee ${fee}.`,
        subject: `Reminder: your appointment is in 2 hours, ${when}`,
        email: `Hello ${who},\n\nYour appointment starts in about 2 hours.\n\nWhen: ${when}\nService: ${what}\nFee: ${fee}\nWhere: ${where}\n\n${sign}`,
      };
    case "rescheduled":
      return {
        sms: `${CLINIC.name}: Hi ${who}, your appointment has moved to ${when} (${what}). Fee ${fee}.`,
        subject: `Your appointment has moved to ${when}`,
        email: `Hello ${who},\n\nYour appointment has been rescheduled.\n\nNew time: ${when}\nService: ${what}\nFee: ${fee}\nWhere: ${where}\n\n${sign}`,
      };
    case "cancelled":
      return {
        sms: `${CLINIC.name}: Hi ${who}, your appointment on ${when} (${what}) is cancelled. You can book a new time anytime.`,
        subject: `Your appointment on ${when} is cancelled`,
        email: `Hello ${who},\n\nYour appointment is cancelled.\n\nWas: ${when}\nService: ${what}\n\nYou can book a new time at any time.\n\n${sign}`,
      };
  }
}

/** The stored text of one message. Email is "Subject: ...", a blank line, then the body. */
export function renderMessage(kind: ReminderKind, channel: Channel, a: ReminderAppointment): string {
  const p = parts(kind, a);
  return channel === "sms" ? p.sms : `${SUBJECT_PREFIX}${p.subject}\n\n${p.email}`;
}

/** Splits a stored message into subject (email only) and body. */
export function splitMessage(channel: string, text: string): { subject: string | null; body: string } {
  if (channel === "email" && text.startsWith(SUBJECT_PREFIX)) {
    const i = text.indexOf("\n\n");
    if (i > 0) return { subject: text.slice(SUBJECT_PREFIX.length, i), body: text.slice(i + 2) };
  }
  return { subject: null, body: text };
}

/**
 * The `reminder_log` rows to write after a booking change. The immediate message goes out `now`; the 24 hour and
 * 2 hour reminders are due at the slot start minus 24 / 2 hours and are skipped when that moment has already passed.
 * Cancelling writes only the "cancelled" message.
 */
export function planReminders(event: ReminderEvent, a: ReminderAppointment, now: Date): ReminderRow[] {
  const rows: { kind: ReminderKind; at: Date }[] = [];
  if (event === "cancelled") {
    rows.push({ kind: "cancelled", at: now });
  } else {
    rows.push({ kind: event === "booked" ? "booking_confirmed" : "rescheduled", at: now });
    for (const [kind, hours] of [["reminder_24h", 24], ["reminder_2h", 2]] as const) {
      const at = new Date(a.start.getTime() - hours * HOUR);
      if (at > now) rows.push({ kind, at });
    }
  }
  return rows.flatMap(({ kind, at }) =>
    CHANNELS.map((channel) => ({ kind, channel, scheduledFor: at, body: renderMessage(kind, channel, a) })));
}
