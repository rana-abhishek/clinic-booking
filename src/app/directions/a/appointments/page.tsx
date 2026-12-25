import type { Metadata } from "next";
import Link from "next/link";
import { APPOINTMENTS } from "../../_shared/data";
import { CourtyardArt } from "../_components/Art";
import { Avatar, PageHead, Status } from "../_components/Bits";

export const metadata: Metadata = {
  title: { absolute: "My appointments · Tulsi Court Clinic" },
  description: "See, reschedule or cancel your appointments at Tulsi Court Clinic.",
};

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  const empty = (await searchParams).empty === "1";
  return (
    <div className="a-wrap a-page">
      <PageHead eyebrow="Your account" title="My appointments">Upcoming and past visits in one place.</PageHead>
      <div className="a-tabs" role="group" aria-label="Preview of this page">
        <Link href="/directions/a/appointments" className={`a-btn ${empty ? "a-btn-ghost" : ""}`} aria-current={empty ? undefined : "page"}>With appointments</Link>
        <Link href="/directions/a/appointments?empty=1" className={`a-btn ${empty ? "" : "a-btn-ghost"}`} aria-current={empty ? "page" : undefined}>No appointments yet</Link>
      </div>
      {empty ? (
        <div className="a-empty">
          <CourtyardArt />
          <div>
            <h2>Nothing booked yet</h2>
            <p>When you book a visit it will appear here, with the time, doctor and fee. It takes about two minutes.</p>
            <Link href="/directions/a/book" className="a-btn">Book an appointment</Link>
          </div>
        </div>
      ) : (
        <ul className="a-list">
          {APPOINTMENTS.map((a) => (
            <li key={a.id}>
              <Avatar initials={a.initials} size={48} />
              <div>
                <h2><Link href="/directions/a/appointments/detail">{a.service}</Link></h2>
                <p className="a-meta">{a.doctor}</p>
                <p className="a-meta">{a.when}</p>
              </div>
              <div className="a-list-end">
                <Status value={a.status} />
                <Link href="/directions/a/appointments/detail" className="a-link">View details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!empty && <p style={{ marginTop: 32 }}><Link href="/directions/a/book" className="a-btn">Book another appointment</Link></p>}
    </div>
  );
}
