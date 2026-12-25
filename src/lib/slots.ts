import { days, doctors, type DoctorId } from "@/data/clinic";

export type Slot = { time: string; session: "Morning" | "Afternoon"; taken: boolean };
export type DayState = "open" | "full" | "off";

function fmt(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h > 12 ? h - 12 : h;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function hash(s: string) {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return h;
}

export function slotsFor(doctorId: DoctorId, dayId: string): Slot[] {
  const doc = doctors.find((d) => d.id === doctorId);
  const day = days.find((d) => d.id === dayId);
  if (!doc || !day || !doc.works.includes(day.weekday)) return [];
  const out: Slot[] = [];
  const blocks: [number, number, Slot["session"]][] = [[540, 780, "Morning"]];
  if (!(day.weekday === 6 && doc.saturdayMorningOnly)) blocks.push([840, 1080, "Afternoon"]);
  const everyoneBusy = doctorId === "dentist" && dayId === "2026-12-29";
  for (const [start, end, session] of blocks) {
    for (let t = start; t + doc.slotMinutes <= end; t += doc.slotMinutes) {
      const taken = everyoneBusy || hash(`${doctorId}${dayId}${t}`) % 100 < 38;
      out.push({ time: fmt(t), session, taken });
    }
  }
  return out;
}

export function dayState(doctorId: DoctorId, dayId: string): DayState {
  const s = slotsFor(doctorId, dayId);
  if (s.length === 0) return "off";
  return s.every((x) => x.taken) ? "full" : "open";
}
