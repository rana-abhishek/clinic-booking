import type { Sql } from "postgres";
import { generateSlots, type WeeklyHours } from "../lib/slots";
import { addDays, fromIst, istDate } from "../lib/time";
import { recordReminders } from "./reminder-log";

// Seed data: reserved example.com emails and 000000000x phone numbers. The numbers start with 0, so they are not valid
// Indian mobiles (login accepts only 6-9 first) and cannot belong to anyone. The login screen stays on the demo code.
export const CLINIC = {
  name: "Tulsi Court Clinic",
  address: ["Ground floor, Tulsi Court", "12 Example Road", "Pune 000000"],
  hours: [
    { days: "Monday to Friday", hours: "9:00 am to 1:00 pm, 2:00 pm to 6:00 pm" },
    { days: "Saturday", hours: "9:00 am to 1:00 pm" },
    { days: "Sunday", hours: "Closed" },
  ],
} as const;

export const DEMO_PATIENT_EMAIL = "asha@example.com";
export const DEMO_ADMIN_EMAIL = "frontdesk@example.com";

type DoctorSeed = {
  key: string;
  name: string;
  speciality: string;
  initials: string;
  days: readonly number[];
  services: readonly (readonly [name: string, minutes: number, feeRupees: number])[];
  dayOffAfterDays: number;
};

export const DOCTORS: readonly DoctorSeed[] = [
  { key: "gp", name: "Dr. Meera Kulkarni", speciality: "General physician", initials: "MK", days: [1, 2, 3, 4, 5, 6], dayOffAfterDays: 9,
    services: [["General consultation", 20, 500], ["Follow-up visit", 15, 300]] },
  { key: "dentist", name: "Dr. Arjun Deshpande", speciality: "Dentist", initials: "AD", days: [1, 2, 3, 4, 5, 6], dayOffAfterDays: 12,
    services: [["Dental check-up", 30, 400], ["Scaling and polishing", 30, 1200]] },
  { key: "skin", name: "Dr. Farah Siddiqui", speciality: "Skin doctor", initials: "FS", days: [1, 3, 5], dayOffAfterDays: 15,
    services: [["Skin consultation", 20, 700]] },
  { key: "physio", name: "Dr. Nikhil Joshi", speciality: "Physiotherapist", initials: "NJ", days: [2, 4, 6], dayOffAfterDays: 7,
    services: [["Physiotherapy session", 45, 600]] },
];

export const PATIENTS = [
  { name: "Asha Patil", email: DEMO_PATIENT_EMAIL, phone: "0000000001" },
  { name: "Ravi Kale", email: null, phone: "0000000002" },
  { name: "Sneha Rao", email: "sneha@example.com", phone: null },
  { name: "Imran Shaikh", email: null, phone: "0000000004" },
];

const hoursFor = (days: readonly number[]): WeeklyHours[] =>
  days.map((weekday) =>
    weekday === 6
      ? { weekday, start: "09:00", end: "13:00" }
      : { weekday, start: "09:00", end: "18:00", lunchStart: "13:00", lunchEnd: "14:00" },
  );

/** Truncates every table and reseeds the demo clinic (with sample reminder log rows), in one transaction. */
export async function resetDemoData(sql: Sql, now: Date = new Date()) {
  await sql.begin(async (tx) => {
    await tx`truncate reminder_log, appointments, days_off, weekly_hours, services, doctors, users restart identity cascade`;

    await tx`insert into users (email, display_name, is_admin) values (${DEMO_ADMIN_EMAIL}, 'Front Desk', true)`;
    const patientIds: string[] = [];
    for (const p of PATIENTS) {
      const [row] = await tx<{ id: string }[]>`
        insert into users (email, phone, display_name) values (${p.email}, ${p.phone}, ${p.name}) returning id`;
      patientIds.push(row!.id);
    }

    const today = istDate(now);
    const seeded: { doctorId: string; serviceId: string; minutes: number; hours: WeeklyHours[]; first: boolean }[] = [];
    for (const d of DOCTORS) {
      const [doc] = await tx<{ id: string }[]>`
        insert into doctors (name, speciality, initials) values (${d.name}, ${d.speciality}, ${d.initials}) returning id`;
      const doctorId = doc!.id;
      const hours = hoursFor(d.days);
      for (const h of hours) {
        await tx`insert into weekly_hours (doctor_id, weekday, start_time, end_time, lunch_start, lunch_end)
          values (${doctorId}, ${h.weekday}, ${h.start}, ${h.end}, ${h.lunchStart ?? null}, ${h.lunchEnd ?? null})`;
      }
      await tx`insert into days_off (doctor_id, date, note) values (${doctorId}, ${addDays(today, d.dayOffAfterDays)}, 'Day off')`;
      for (const [name, minutes, rupees] of d.services) {
        const [svc] = await tx<{ id: string }[]>`
          insert into services (doctor_id, name, duration_minutes, fee_paise) values (${doctorId}, ${name}, ${minutes}, ${rupees * 100}) returning id`;
        seeded.push({ doctorId, serviceId: svc!.id, minutes, hours, first: !seeded.some((x) => x.doctorId === doctorId) });
      }
    }

    // Upcoming sample bookings: the 2nd, 5th ... open slot of each doctor's first service.
    const firsts = seeded.filter((s) => s.first);
    const booked: { start: Date; end: Date }[][] = firsts.map(() => []);
    let n = 0;
    for (const [i, s] of firsts.entries()) {
      const slots = generateSlots({ hours: s.hours, daysOff: [], durationMinutes: s.minutes, booked: [], now });
      for (const idx of [2, 7, 12]) {
        const slot = slots[idx];
        if (!slot) continue;
        const [appt] = await tx<{ id: string }[]>`insert into appointments (patient_id, doctor_id, service_id, during, status, source)
          values (${patientIds[n++ % patientIds.length]!}, ${s.doctorId}, ${s.serviceId},
                  tstzrange(${slot.start.toISOString()}::timestamptz, ${slot.end.toISOString()}::timestamptz, '[)'),
                  'booked', ${idx === 7 ? "phone" : "online"}) returning id`;
        await recordReminders(tx, appt!.id, "booked", now); // sample messages so the Reminder log is not empty after a reset
        booked[i]!.push(slot);
      }
    }
    // Past visits (completed, no-show) and one cancelled booking.
    const g = firsts[0]!;
    const past: [number, string, string][] = [[-3, "10:00", "completed"], [-2, "11:00", "no_show"], [-1, "09:20", "completed"]];
    for (const [off, time, status] of past) {
      const start = fromIst(addDays(today, off), time);
      await tx`insert into appointments (patient_id, doctor_id, service_id, during, status, source)
        values (${patientIds[0]!}, ${g.doctorId}, ${g.serviceId},
                tstzrange(${start.toISOString()}::timestamptz, ${new Date(start.getTime() + 20 * 60_000).toISOString()}::timestamptz, '[)'),
                ${status}, 'walk_in')`;
    }
    const open = generateSlots({ hours: g.hours, daysOff: [], durationMinutes: g.minutes, booked: booked[0]!, now })[3];
    if (open) {
      await tx`insert into appointments (patient_id, doctor_id, service_id, during, status)
        values (${patientIds[1]!}, ${g.doctorId}, ${g.serviceId},
                tstzrange(${open.start.toISOString()}::timestamptz, ${open.end.toISOString()}::timestamptz, '[)'), 'cancelled')`;
    }
  });
}
