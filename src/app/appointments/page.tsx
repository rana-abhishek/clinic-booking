import Link from "next/link";
import { canChangeAppointment } from "@/lib/cancel-rule";
import { formatRupees, formatVisit } from "@/lib/format";
import { requireUser } from "@/server/auth";
import { listAppointments, TOO_LATE, type AppointmentRow } from "@/server/booking-service";
import { getSql } from "@/server/db";
import { CourtyardArt } from "../_components/Art";
import { cancelMine } from "./actions";
import { StatusLabel } from "./StatusLabel";
import { TrackFlash } from "./TrackFlash";

export const metadata = { title: "My appointments" };
export const dynamic = "force-dynamic";

function Item({ a, now }: { a: AppointmentRow; now: Date }) {
  const live = a.status === "booked" && a.end > now;
  const canChange = live && canChangeAppointment(a.start, now);
  return (
    <li>
      <div>
        <h3>{a.serviceName}</h3>
        <p>{a.doctorName}</p>
        <p className="a-meta">{formatVisit(a.start)}</p>
        <p className="a-meta">{formatRupees(a.feePaise)}, pay at clinic</p>
      </div>
      <div />
      <div className="a-list-end">
        <StatusLabel status={a.status} />
        <Link href={`/appointments/${a.id}`} prefetch={false} className="a-link">View details</Link>
      </div>
      {canChange && (
        <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>
          <Link href={`/book?reschedule=${a.id}`} prefetch={false} className="a-btn a-btn-ghost">Reschedule</Link>
          <details className="a-cancel-box" style={{ margin: 0, padding: 0, border: 0 }}>
            <summary className="a-btn a-btn-danger">Cancel</summary>
            <form action={cancelMine} style={{ marginTop: 12 }}>
              <input type="hidden" name="id" value={a.id} />
              <p style={{ marginBottom: 8 }}>Cancel this appointment?</p>
              <button className="a-btn a-btn-danger">Yes, cancel it</button>
            </form>
          </details>
        </div>
      )}
      {live && !canChange && <p className="a-notice" style={{ gridColumn: "1 / -1" }}>{TOO_LATE}</p>}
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
    <div className="a-wrap a-page">
      {sp.cancelled && <TrackFlash event="appointment_cancelled" service={sp.s} doctor={sp.d} daysAhead={Number.isFinite(n) ? n : undefined} />}
      <div className="a-pagehead"><h1>My appointments</h1></div>
      {sp.cancelled && <p role="status" className="a-notice" style={{ marginBottom: 24 }}>Your appointment is cancelled. That time is free again.</p>}
      {sp.late && <p role="alert" className="a-alert" style={{ marginBottom: 24 }}>{TOO_LATE}</p>}
      <h2 style={{ marginBottom: 16 }}>Upcoming</h2>
      {upcoming.length === 0 ? (
        <div className="a-empty">
          <CourtyardArt />
          <div>
            <h2>Nothing booked</h2>
            <p>When you book a visit it will appear here.</p>
            <Link href="/book" className="a-btn">Book an appointment</Link>
          </div>
        </div>
      ) : (
        <ul className="a-list">{upcoming.map((a) => <Item key={a.id} a={a} now={now} />)}</ul>
      )}
      <h2 style={{ margin: "48px 0 16px" }}>Past</h2>
      {past.length === 0 ? (
        <p className="a-muted">No past visits yet.</p>
      ) : (
        <ul className="a-list">{past.map((a) => <Item key={a.id} a={a} now={now} />)}</ul>
      )}
    </div>
  );
}
