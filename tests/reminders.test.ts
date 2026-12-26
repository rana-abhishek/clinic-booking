import { describe, expect, it } from "vitest";
import { fromIst } from "../src/lib/time";
import { planReminders, renderMessage, splitMessage, REMINDER_KINDS, type ReminderAppointment } from "../src/lib/reminders";

const appt = (start: Date): ReminderAppointment => ({
  patientName: "Asha Patil", doctorName: "Dr. Meera Kulkarni", serviceName: "General consultation", feePaise: 50000, start,
});
const start = fromIst("2026-03-10", "09:20"); // Tue 10 Mar 2026, 9:20 am IST

describe("templates", () => {
  it("every kind and channel names the clinic, shows IST time, rupees and pay at clinic, and has no medical detail", () => {
    for (const kind of REMINDER_KINDS) {
      for (const channel of ["sms", "email"] as const) {
        const text = renderMessage(kind, channel, appt(start));
        expect(text, `${kind}/${channel}`).toContain("Tulsi Court Clinic");
        expect(text).toContain("Tue, 10 Mar, 2026, 9:20 am IST");
        expect(text).toContain("Dr. Meera Kulkarni");
        if (kind !== "cancelled") expect(text).toContain("₹500, pay at clinic");
        expect(text).not.toMatch(/symptom|diagnos|prescription/i);
      }
    }
  });

  it("SMS is short and email has a subject", () => {
    for (const kind of REMINDER_KINDS) {
      expect(renderMessage(kind, "sms", appt(start)).length).toBeLessThan(260);
      const { subject, body } = splitMessage("email", renderMessage(kind, "email", appt(start)));
      expect(subject).toBeTruthy();
      expect(body.startsWith("Hello Asha,")).toBe(true);
    }
  });

  it("does not put a phone number or email in any message", () => {
    expect(renderMessage("booking_confirmed", "email", appt(start))).not.toMatch(/@|\d{10}/);
  });
});

describe("planReminders", () => {
  const now = new Date("2026-03-05T04:00:00Z");

  it("booking: confirmation now plus 24h and 2h reminders, each on both channels", () => {
    const rows = planReminders("booked", appt(start), now);
    expect(rows.map((r) => `${r.kind}/${r.channel}`)).toEqual([
      "booking_confirmed/sms", "booking_confirmed/email", "reminder_24h/sms", "reminder_24h/email", "reminder_2h/sms", "reminder_2h/email",
    ]);
    expect(rows[0]!.scheduledFor).toEqual(now);
    expect(rows[2]!.scheduledFor).toEqual(new Date(start.getTime() - 24 * 3_600_000));
    expect(rows[4]!.scheduledFor).toEqual(new Date(start.getTime() - 2 * 3_600_000));
  });

  it("skips the 24h reminder when it is already in the past", () => {
    const soon = fromIst("2026-03-05", "15:00"); // 5.5 hours after `now`
    const kinds = planReminders("booked", appt(soon), now).map((r) => r.kind);
    expect(kinds).not.toContain("reminder_24h");
    expect(kinds).toContain("reminder_2h");
  });

  it("skips both reminders for a visit less than 2 hours away", () => {
    const kinds = planReminders("booked", appt(new Date(now.getTime() + 90 * 60_000)), now).map((r) => r.kind);
    expect([...new Set(kinds)]).toEqual(["booking_confirmed"]);
  });

  it("reschedule writes a rescheduled message and the new reminders", () => {
    const kinds = [...new Set(planReminders("rescheduled", appt(start), now).map((r) => r.kind))];
    expect(kinds).toEqual(["rescheduled", "reminder_24h", "reminder_2h"]);
  });

  it("cancel writes only the cancelled message", () => {
    const rows = planReminders("cancelled", appt(start), now);
    expect([...new Set(rows.map((r) => r.kind))]).toEqual(["cancelled"]);
    expect(rows).toHaveLength(2);
  });
});
