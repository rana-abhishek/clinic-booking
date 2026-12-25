// Static sample data for the redesign direction pages. Never imported by real routes.

export const CLINIC = {
  name: "Tulsi Court Clinic",
  city: "Pune",
  addressLines: ["Ground floor, Tulsi Court", "12 Example Road", "Pune 000000"],
  phone: "+91 00000 00000",
  email: "frontdesk@tulsicourt.example",
  hours: [
    { days: "Monday to Friday", hours: "9:00 am to 1:00 pm, 2:00 pm to 6:00 pm" },
    { days: "Saturday", hours: "9:00 am to 1:00 pm" },
    { days: "Sunday", hours: "Closed" },
  ],
  payNote: "Pay at the clinic by cash, UPI or card. Nothing to pay online.",
} as const;

export const BANNER_TEXT = "This site is for demonstration purposes only. Please do not enter real personal details.";
export const LOGIN_CODE = "246810";

export type Doctor = { id: string; name: string; speciality: string; initials: string; days: string; blurb: string };
export type Service = { id: string; name: string; minutes: number; fee: number; doctorIds: string[]; blurb: string };

export const DOCTORS: Doctor[] = [
  { id: "mk", name: "Dr. Meera Kulkarni", speciality: "General physician", initials: "MK", days: "Mon to Sat", blurb: "Everyday illness, long-term conditions, health checks." },
  { id: "ad", name: "Dr. Arjun Deshpande", speciality: "Dentist", initials: "AD", days: "Mon to Sat", blurb: "Check-ups, cleaning and dental care for all ages." },
  { id: "fs", name: "Dr. Farah Siddiqui", speciality: "Skin doctor", initials: "FS", days: "Mon, Wed, Fri", blurb: "Skin, hair and nail concerns." },
  { id: "nj", name: "Dr. Nikhil Joshi", speciality: "Physiotherapist", initials: "NJ", days: "Tue, Thu, Sat", blurb: "Recovery from injury, back and joint pain." },
];

export const SERVICES: Service[] = [
  { id: "gen", name: "General consultation", minutes: 20, fee: 500, doctorIds: ["mk"], blurb: "A first visit for any concern." },
  { id: "fup", name: "Follow-up visit", minutes: 15, fee: 300, doctorIds: ["mk"], blurb: "Review after an earlier visit." },
  { id: "den", name: "Dental check-up", minutes: 30, fee: 400, doctorIds: ["ad"], blurb: "Examination of teeth and gums." },
  { id: "sca", name: "Scaling and polishing", minutes: 30, fee: 1200, doctorIds: ["ad"], blurb: "Professional cleaning." },
  { id: "ski", name: "Skin consultation", minutes: 20, fee: 700, doctorIds: ["fs"], blurb: "Assessment and treatment plan." },
  { id: "phy", name: "Physiotherapy session", minutes: 45, fee: 600, doctorIds: ["nj"], blurb: "Hands-on and guided exercise." },
];

export type Day = { id: string; weekday: string; label: string; note?: string; closed?: boolean };
export const DAYS: Day[] = [
  { id: "d1", weekday: "Mon", label: "28 Dec" },
  { id: "d2", weekday: "Tue", label: "29 Dec" },
  { id: "d3", weekday: "Wed", label: "30 Dec" },
  { id: "d4", weekday: "Thu", label: "31 Dec" },
  { id: "d5", weekday: "Fri", label: "1 Jan" },
  { id: "d6", weekday: "Sat", label: "2 Jan", note: "Morning only" },
  { id: "d7", weekday: "Sun", label: "3 Jan", note: "Closed", closed: true },
];

export const SLOTS: { time: string; taken?: boolean }[] = [
  { time: "9:00 am" }, { time: "9:30 am", taken: true }, { time: "10:00 am" }, { time: "10:30 am" },
  { time: "11:00 am", taken: true }, { time: "11:30 am" }, { time: "12:00 pm" }, { time: "12:30 pm", taken: true },
  { time: "2:00 pm" }, { time: "2:30 pm" }, { time: "3:00 pm", taken: true }, { time: "3:30 pm" },
  { time: "4:00 pm" }, { time: "4:30 pm" }, { time: "5:00 pm" }, { time: "5:30 pm", taken: true },
];

export type Appointment = {
  id: string; service: string; doctor: string; initials: string; when: string; day: string; time: string;
  fee: number; status: "Booked" | "Completed" | "Cancelled";
};
export const APPOINTMENTS: Appointment[] = [
  { id: "a1", service: "Dental check-up", doctor: "Dr. Arjun Deshpande", initials: "AD", when: "Mon, 28 Dec 2026, 10:30 am", day: "Mon, 28 Dec", time: "10:30 am", fee: 400, status: "Booked" },
  { id: "a2", service: "General consultation", doctor: "Dr. Meera Kulkarni", initials: "MK", when: "Tue, 15 Dec 2026, 4:00 pm", day: "Tue, 15 Dec", time: "4:00 pm", fee: 500, status: "Completed" },
  { id: "a3", service: "Skin consultation", doctor: "Dr. Farah Siddiqui", initials: "FS", when: "Fri, 4 Dec 2026, 11:00 am", day: "Fri, 4 Dec", time: "11:00 am", fee: 700, status: "Cancelled" },
];

export const SCHEDULE: { time: string; patient: string; service: string; doctor: string; status: "Booked" | "Arrived" | "Free" | "Cancelled" }[] = [
  { time: "9:00 am", patient: "Ravi Kale", service: "General consultation", doctor: "Dr. Meera Kulkarni", status: "Arrived" },
  { time: "9:30 am", patient: "Sneha Rao", service: "Dental check-up", doctor: "Dr. Arjun Deshpande", status: "Booked" },
  { time: "10:00 am", patient: "", service: "", doctor: "Dr. Meera Kulkarni", status: "Free" },
  { time: "10:30 am", patient: "Asha Patil", service: "Dental check-up", doctor: "Dr. Arjun Deshpande", status: "Booked" },
  { time: "11:00 am", patient: "Imran Shaikh", service: "Physiotherapy session", doctor: "Dr. Nikhil Joshi", status: "Booked" },
  { time: "11:30 am", patient: "Kavya Menon", service: "Skin consultation", doctor: "Dr. Farah Siddiqui", status: "Cancelled" },
  { time: "12:00 pm", patient: "", service: "", doctor: "Dr. Arjun Deshpande", status: "Free" },
  { time: "2:00 pm", patient: "Rohan Gupta", service: "Follow-up visit", doctor: "Dr. Meera Kulkarni", status: "Booked" },
];

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const doctorById = (id: string) => DOCTORS.find((d) => d.id === id);
