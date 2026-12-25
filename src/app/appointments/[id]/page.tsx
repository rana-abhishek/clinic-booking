import Link from "next/link";
import { notFound } from "next/navigation";
import { formatRupees, formatVisit } from "@/lib/format";
import { requireUser } from "@/server/auth";
import { getOwnAppointment, isUuid } from "@/server/booking-service";
import { loadCatalog } from "@/server/clinic";
import { getSql } from "@/server/db";
import { StatusLabel } from "../StatusLabel";
import { TrackFlash } from "../TrackFlash";

export const metadata = { title: "Appointment" };
export const dynamic = "force-dynamic";

export default async function AppointmentPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const user = await requireUser(`/appointments/${id}`);
  const sql = getSql();
  const appt = await getOwnAppointment(sql, user.id, id);
  if (!appt) notFound();
  const catalog = await loadCatalog(sql);
  const doctor = catalog.find((d) => d.id === appt.doctorId);
  const service = doctor?.services.find((s) => s.id === appt.serviceId);
  const sp = await searchParams;
  const event = sp.booked ? "booking_confirmed" : sp.moved ? "appointment_rescheduled" : null;
  const n = Number(sp.n);
  return (
    <div className="max-w-xl">
      {event && <TrackFlash event={event} service={sp.s} doctor={sp.d} daysAhead={Number.isFinite(n) ? n : undefined} />}
      <h1 className="font-heading text-3xl">{sp.booked ? "You are booked" : sp.moved ? "Your appointment is moved" : "Your appointment"}</h1>
      <dl className="mt-6 space-y-3 bg-tint p-5">
        <div><dt className="text-secondary">Status</dt><dd><StatusLabel status={appt.status} /></dd></div>
        <div><dt className="text-secondary">Service</dt><dd className="font-medium">{service?.name ?? "Service"}</dd></div>
        <div><dt className="text-secondary">Doctor</dt><dd className="font-medium">{doctor?.name ?? "Doctor"}</dd></div>
        <div><dt className="text-secondary">When</dt><dd className="font-medium">{formatVisit(appt.start)}</dd></div>
        <div><dt className="text-secondary">Fee</dt><dd className="font-medium">{service ? `${formatRupees(service.feePaise)}, pay at clinic` : "Pay at clinic"}</dd></div>
      </dl>
      {/* STAGE 5: reminder preview goes here (reminder templates and preview are built in stage 5). */}
      <div data-slot="reminder-preview" />
      <p className="mt-6"><Link href="/appointments" className="inline-flex min-h-11 items-center">All my appointments</Link></p>
    </div>
  );
}
