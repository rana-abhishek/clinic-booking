import Link from "next/link";
import { notFound } from "next/navigation";
import { formatRupees, formatVisit } from "@/lib/format";
import { requireUser } from "@/server/auth";
import { getOwnAppointment, isUuid } from "@/server/booking-service";
import { loadCatalog } from "@/server/clinic";
import { getSql } from "@/server/db";
import { Check } from "../../_components/Art";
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
    <div className="a-wrap a-page">
      {event && <TrackFlash event={event} service={sp.s} doctor={sp.d} daysAhead={Number.isFinite(n) ? n : undefined} />}
      <div className="a-pagehead">
        {(sp.booked || sp.moved) && <Check />}
        <h1>{sp.booked ? "You are booked" : sp.moved ? "Your appointment is moved" : "Your appointment"}</h1>
      </div>
      <div className="a-detail">
        <dl className="a-dl">
          <div><dt>Status</dt><dd><StatusLabel status={appt.status} /></dd></div>
          <div><dt>Service</dt><dd>{service?.name ?? "Service"}</dd></div>
          <div><dt>Doctor</dt><dd>{doctor?.name ?? "Doctor"}</dd></div>
          <div><dt>When</dt><dd>{formatVisit(appt.start)}</dd></div>
          <div><dt>Fee</dt><dd>{service ? `${formatRupees(service.feePaise)}, pay at clinic` : "Pay at clinic"}</dd></div>
        </dl>
        <div className="a-actions">
          {/* STAGE 5: reminder preview goes here (reminder templates and preview are built in stage 5). */}
          <div data-slot="reminder-preview" />
          <Link href="/appointments" className="a-link">All my appointments</Link>
        </div>
      </div>
    </div>
  );
}
