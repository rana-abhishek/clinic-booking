import Link from "next/link";
import { canChangeAppointment } from "@/lib/cancel-rule";
import { formatRupees, formatVisit } from "@/lib/format";
import { requireUser } from "@/server/auth";
import { listAppointments, TOO_LATE, type AppointmentRow } from "@/server/booking-service";
import { getSql } from "@/server/db";
import { cancelMine } from "./actions";
import { StatusLabel } from "./StatusLabel";
import { TrackFlash } from "./TrackFlash";

export const metadata = { title: "My appointments" };
export const dynamic = "force-dynamic";

function Item({ a, now }: { a: AppointmentRow; now: Date }) {
  const live = a.status === "booked" && a.end > now;
  const canChange = live && canChangeAppointment(a.start, now);
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-heading text-lg">{a.serviceName}</h3>
        <StatusLabel status={a.status} />
      </div>
      <p>{a.doctorName}</p>
      <p>{formatVisit(a.start)}</p>
      <p className="text-secondary">{formatRupees(a.feePaise)}, pay at clinic</p>
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <Link href={`/appointments/${a.id}`} className="inline-flex min-h-11 items-center">View details</Link>
        {canChange && (
          <>
            <Link href={`/book?reschedule=${a.id}`} className="btn-secondary no-underline">Reschedule</Link>
            <details>
              <summary className="btn-secondary cursor-pointer">Cancel</summary>
              <form action={cancelMine} className="mt-2">
                <input type="hidden" name="id" value={a.id} />
                <p className="mb-2">Cancel this appointment?</p>
                <button className="btn-primary">Yes, cancel it</button>
              </form>
            </details>
          </>
        )}
      </div>
      {live && !canChange && <p className="mt-3 border-l-4 border-accent bg-tint p-3">{TOO_LATE}</p>}
    </li>
  );
}

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser("/appointments");
  const sp = await searchParams;
  const now = new Date();
  const all = await listAppointments(getSql(), user.id);
  const upcoming = all.filter((a) => a.status === "booked" && a.end > now);
  const past = all.filter((a) => !upcoming.includes(a)).reverse();
  const n = Number(sp.n);
  return (
    <div className="max-w-2xl">
      {sp.cancelled && <TrackFlash event="appointment_cancelled" service={sp.s} doctor={sp.d} daysAhead={Number.isFinite(n) ? n : undefined} />}
      <h1 className="font-heading text-3xl">My appointments</h1>
      {sp.cancelled && <p role="status" className="mt-4 border-l-4 border-accent bg-tint p-3">Your appointment is cancelled. That time is free again.</p>}
      {sp.late && <p role="alert" className="mt-4 border-l-4 border-danger bg-tint p-3">{TOO_LATE}</p>}
      <h2 className="mt-8 font-heading text-2xl">Upcoming</h2>
      {upcoming.length === 0 ? (
        <p className="mt-3 text-secondary">Nothing booked. <Link href="/book">Book an appointment</Link>.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line border-y border-line">{upcoming.map((a) => <Item key={a.id} a={a} now={now} />)}</ul>
      )}
      <h2 className="mt-10 font-heading text-2xl">Past</h2>
      {past.length === 0 ? (
        <p className="mt-3 text-secondary">No past visits yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line border-y border-line">{past.map((a) => <Item key={a.id} a={a} now={now} />)}</ul>
      )}
    </div>
  );
}
