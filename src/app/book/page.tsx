import Link from "next/link";
import { notFound } from "next/navigation";
import { canChangeAppointment } from "@/lib/cancel-rule";
import { bookPath, formatDay, formatRupees, formatTime12, formatVisit } from "@/lib/format";
import { addDays, istDate, istTime, weekdayOf } from "@/lib/time";
import { BOOKING_WINDOW_DAYS } from "@/lib/slots";
import { getUser, loginPath } from "@/server/auth";
import { getOwnAppointment, isUuid, TOO_LATE } from "@/server/booking-service";
import { findOffering, loadCatalog, loadSlotView, serviceChoices, type Doctor, type ServiceRow } from "@/server/clinic";
import { getSql } from "@/server/db";
import { redirect } from "next/navigation";
import { BookingForm, type Opt, type Step } from "./BookingForm";

export const metadata = { title: "Book an appointment" };
export const dynamic = "force-dynamic";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function BookPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const sql = getSql();
  const now = new Date();
  const user = await getUser();
  const catalog = await loadCatalog(sql);

  let doctor: Doctor | undefined;
  let service: ServiceRow | undefined;
  let rescheduleId: string | undefined;
  let was: string | undefined;
  const wantedReschedule = first(sp.reschedule);

  if (wantedReschedule) {
    if (!isUuid(wantedReschedule)) notFound();
    if (!user) redirect(loginPath(bookPath({ reschedule: wantedReschedule, date: first(sp.date), time: first(sp.time) })));
    const appt = await getOwnAppointment(sql, user.id, wantedReschedule);
    if (!appt) notFound();
    if (appt.status !== "booked") redirect("/appointments");
    if (!canChangeAppointment(appt.start, now)) {
      return (
        <div className="a-wrap a-page">
          <div className="a-pagehead">
            <h1>Change your appointment</h1>
          </div>
          <p className="a-notice" role="status" style={{ maxWidth: "34rem" }}>{TOO_LATE}</p>
          <p style={{ marginTop: 24 }}><Link href="/appointments" className="a-link">Back to my appointments</Link></p>
        </div>
      );
    }
    doctor = catalog.find((d) => d.id === appt.doctorId);
    service = doctor?.services.find((s) => s.id === appt.serviceId);
    if (!doctor || !service) notFound();
    rescheduleId = appt.id;
    was = formatVisit(appt.start);
  }

  const choices = serviceChoices(catalog);
  const serviceChoice = choices.find((c) => c.slug === first(sp.service));
  const doctorOptions = serviceChoice?.doctors ?? [];
  if (!rescheduleId && serviceChoice) {
    const wantedDoctor = doctorOptions.length === 1 ? doctorOptions[0]!.doctor.slug : first(sp.doctor);
    const found = wantedDoctor ? findOffering(catalog, serviceChoice.slug, wantedDoctor) : null;
    doctor = found?.doctor;
    service = found?.service;
  }

  // Day and time, from live data read on this request.
  const today = istDate(now);
  const view = doctor && service ? await loadSlotView(sql, doctor, service, now, rescheduleId) : null;
  const dayOptions: Opt[] = [];
  if (doctor && view) {
    for (let i = 0; i <= BOOKING_WINDOW_DAYS; i++) {
      const date = addDays(today, i);
      const rule = view.rule.filter((s) => s.date === date);
      const free = rule.filter((s) => view.isFree(s)).length;
      const reason = view.daysOff.has(date) ? "Doctor is away"
        : !doctor.hours.some((h) => h.weekday === weekdayOf(date)) ? "Closed"
        : rule.length === 0 ? "No times left"
        : free === 0 ? "Fully booked" : null;
      dayOptions.push({
        value: date, label: formatDay(date), selected: first(sp.date) === date && !reason,
        disabled: reason !== null, note: reason ?? `${free} free`,
      });
    }
  }
  const date = dayOptions.find((d) => d.selected)?.value;
  const timeSlots = view && date ? view.rule.filter((s) => s.date === date) : [];
  const timeOptions: Opt[] = timeSlots.map((s) => {
    const free = view!.isFree(s);
    return { value: s.time, label: formatTime12(s.time), note: free ? undefined : "Taken", disabled: !free, taken: !free, selected: free && first(sp.time) === s.time };
  });
  const time = timeOptions.find((t) => t.selected)?.value;
  const picked = timeSlots.find((s) => s.time === time);

  const steps: Step[] = [];
  if (!rescheduleId) {
    steps.push({
      key: "service", title: "Choose a service",
      options: choices.map((c) => ({ value: c.slug, label: c.name, note: `${formatRupees(c.doctors[0]!.service.feePaise)}, ${c.doctors[0]!.service.durationMinutes} min`, selected: c.slug === serviceChoice?.slug })),
    });
    steps.push({
      key: "doctor", title: "Choose a doctor", empty: "Choose a service first.",
      options: doctorOptions.map(({ doctor: d }) => ({ value: d.slug, label: d.name, note: d.speciality, selected: d.slug === doctor?.slug })),
    });
  }
  steps.push({ key: "date", title: "Choose a day", empty: "Choose a service and doctor first.", hint: "Up to 30 days ahead. Days we cannot offer say why.", options: dayOptions });
  steps.push({ key: "time", title: "Choose a time", empty: "Choose a day first.", options: timeOptions });

  return (
    <div className="a-wrap a-page">
      <div className="a-pagehead">
        <h1>{rescheduleId ? "Change your appointment" : "Book an appointment"}</h1>
        <p className="a-lede">
          {rescheduleId ? "Same doctor and service. Pick a new day and time. Times are in IST." : "Four short steps. No symptoms or medical details needed. Times are in IST."}
        </p>
      </div>
      <BookingForm
        steps={steps}
        current={{ service: service?.slug, doctor: doctor?.slug, date, time, reschedule: rescheduleId }}
        summary={{
          service: service?.name, doctor: doctor?.name, when: date ? formatDay(date, true) : undefined,
          time: picked ? formatTime12(istTime(picked.start)) : undefined, fee: service ? formatRupees(service.feePaise) : undefined, was,
        }}
        complete={Boolean(service && doctor && date && time)} loggedIn={Boolean(user)} reschedule={rescheduleId}
      />
    </div>
  );
}
