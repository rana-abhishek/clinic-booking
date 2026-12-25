// All data here is fictional. No real people, buildings or phone numbers.

export const clinic = {
  name: "Tulsi Court Clinic",
  tagline: "Four doctors under one roof, on one street in Sample Nagar.",
  address: ["Ground floor, Tulsi Court (fictional)", "12 Example Road, Sample Nagar", "Pune 000000"],
  payNote: "Pay at clinic. Cash, UPI or card at the front desk.",
  bring: [
    "A photo ID",
    "Old prescriptions and test reports for this problem",
    "A list of medicines you take now",
    "Your child's vaccination card, for child visits",
  ],
  timings: [
    { days: "Monday to Friday", hours: "9:00 am to 1:00 pm, 2:00 pm to 6:00 pm" },
    { days: "Saturday", hours: "9:00 am to 1:00 pm" },
    { days: "Sunday", hours: "Closed" },
  ],
  lunch: "Lunch break 1:00 pm to 2:00 pm. No appointments in this hour.",
} as const;

export type DoctorId = "gp" | "dentist" | "skin" | "physio";

export type Doctor = {
  id: DoctorId;
  name: string;
  initials: string;
  role: string;
  degree: string;
  years: number;
  days: string;
  slotMinutes: number;
  /** weekdays worked, 0 = Sunday */
  works: readonly number[];
  saturdayMorningOnly: boolean;
};

export const doctors: readonly Doctor[] = [
  { id: "gp", name: "Dr. Meera Kulkarni", initials: "MK", role: "General physician", degree: "MBBS, MD (Medicine)", years: 14, days: "Monday to Saturday", slotMinutes: 20, works: [1, 2, 3, 4, 5, 6], saturdayMorningOnly: true },
  { id: "dentist", name: "Dr. Arjun Deshpande", initials: "AD", role: "Dentist", degree: "BDS, MDS", years: 9, days: "Monday to Saturday", slotMinutes: 30, works: [1, 2, 3, 4, 5, 6], saturdayMorningOnly: true },
  { id: "skin", name: "Dr. Farah Siddiqui", initials: "FS", role: "Skin doctor (dermatologist)", degree: "MBBS, MD (Dermatology)", years: 11, days: "Monday, Wednesday, Friday", slotMinutes: 20, works: [1, 3, 5], saturdayMorningOnly: false },
  { id: "physio", name: "Dr. Nikhil Joshi", initials: "NJ", role: "Physiotherapist", degree: "BPT, MPT (Orthopaedics)", years: 7, days: "Tuesday, Thursday, Saturday", slotMinutes: 45, works: [2, 4, 6], saturdayMorningOnly: true },
] as const;

export type Service = { id: string; name: string; fee: number; minutes: number; doctorIds: readonly DoctorId[] };

export const services: readonly Service[] = [
  { id: "consult", name: "General consultation", fee: 500, minutes: 20, doctorIds: ["gp"] },
  { id: "followup", name: "Follow-up visit (within 7 days)", fee: 300, minutes: 20, doctorIds: ["gp", "dentist", "skin", "physio"] },
  { id: "dental", name: "Dental check-up", fee: 400, minutes: 30, doctorIds: ["dentist"] },
  { id: "scaling", name: "Scaling and polishing", fee: 1200, minutes: 30, doctorIds: ["dentist"] },
  { id: "skinconsult", name: "Skin consultation", fee: 700, minutes: 20, doctorIds: ["skin"] },
  { id: "physiosession", name: "Physiotherapy session", fee: 600, minutes: 45, doctorIds: ["physio"] },
] as const;

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export type DayOption = { id: string; weekday: number; short: string; day: string; month: string; long: string };

export const days: readonly DayOption[] = [
  { id: "2026-12-28", weekday: 1, short: "Mon", day: "28", month: "Dec", long: "Monday 28 December" },
  { id: "2026-12-29", weekday: 2, short: "Tue", day: "29", month: "Dec", long: "Tuesday 29 December" },
  { id: "2026-12-30", weekday: 3, short: "Wed", day: "30", month: "Dec", long: "Wednesday 30 December" },
  { id: "2026-12-31", weekday: 4, short: "Thu", day: "31", month: "Dec", long: "Thursday 31 December" },
  { id: "2027-01-01", weekday: 5, short: "Fri", day: "1", month: "Jan", long: "Friday 1 January" },
  { id: "2027-01-02", weekday: 6, short: "Sat", day: "2", month: "Jan", long: "Saturday 2 January" },
] as const;

export const todayLabel = "Monday 28 December";

export type ApptStatus = "booked" | "completed" | "cancelled" | "no-show";

export type Appt = { time: string; patient: string; service: string; status: ApptStatus; doctorId: DoctorId };

export const statusLabel: Record<ApptStatus, string> = {
  booked: "Booked",
  completed: "Completed",
  cancelled: "Cancelled",
  "no-show": "No-show",
};

export const todaysAppointments: readonly Appt[] = [
  { doctorId: "gp", time: "9:00 am", patient: "Ravi M.", service: "General consultation", status: "completed" },
  { doctorId: "gp", time: "9:20 am", patient: "Sunita P.", service: "General consultation", status: "completed" },
  { doctorId: "gp", time: "9:40 am", patient: "Imran K.", service: "Follow-up visit", status: "no-show" },
  { doctorId: "gp", time: "10:20 am", patient: "Lata G.", service: "General consultation", status: "completed" },
  { doctorId: "gp", time: "11:00 am", patient: "Dev S.", service: "General consultation", status: "cancelled" },
  { doctorId: "gp", time: "11:40 am", patient: "Anita R.", service: "General consultation", status: "booked" },
  { doctorId: "gp", time: "2:20 pm", patient: "Mohan T.", service: "Follow-up visit", status: "booked" },
  { doctorId: "gp", time: "3:00 pm", patient: "Kavya N.", service: "General consultation", status: "booked" },
  { doctorId: "dentist", time: "9:30 am", patient: "Zoya A.", service: "Dental check-up", status: "completed" },
  { doctorId: "dentist", time: "10:00 am", patient: "Harish V.", service: "Scaling and polishing", status: "completed" },
  { doctorId: "dentist", time: "11:00 am", patient: "Pooja D.", service: "Dental check-up", status: "booked" },
  { doctorId: "dentist", time: "11:30 am", patient: "Tarun B.", service: "Scaling and polishing", status: "booked" },
  { doctorId: "dentist", time: "2:30 pm", patient: "Neha L.", service: "Follow-up visit", status: "booked" },
  { doctorId: "skin", time: "9:20 am", patient: "Rekha S.", service: "Skin consultation", status: "completed" },
  { doctorId: "skin", time: "10:00 am", patient: "Aman J.", service: "Skin consultation", status: "no-show" },
  { doctorId: "skin", time: "10:40 am", patient: "Divya C.", service: "Skin consultation", status: "booked" },
  { doctorId: "skin", time: "3:20 pm", patient: "Farhan Q.", service: "Follow-up visit", status: "booked" },
] as const;

/** Physiotherapist does not work on Mondays, so has no list today. */
export function groupToday() {
  return doctors.map((d) => {
    const list = todaysAppointments.filter((a) => a.doctorId === d.id);
    const count = (s: ApptStatus) => list.filter((a) => a.status === s).length;
    return {
      doctor: d,
      list,
      off: !d.works.includes(1),
      counts: { booked: count("booked"), completed: count("completed"), cancelled: count("cancelled"), "no-show": count("no-show") } as Record<ApptStatus, number>,
    };
  });
}

export function totalsToday() {
  const t: Record<ApptStatus, number> = { booked: 0, completed: 0, cancelled: 0, "no-show": 0 };
  for (const a of todaysAppointments) t[a.status] += 1;
  return t;
}
