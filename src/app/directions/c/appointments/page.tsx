import type { Metadata } from "next";
import Link from "next/link";
import { APPOINTMENTS } from "../../_shared/data";
import { EmptyArt, StatusShape } from "../_components/Art";

export const metadata: Metadata = { title: { absolute: "My appointments · Tulsi Court Clinic" }, description: "See your upcoming and past visits at Tulsi Court Clinic." };

const B = "/directions/c";
const tone = { Booked: "t-sage", Completed: "t-apricot", Cancelled: "t-ink" } as const;

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  const empty = (await searchParams).empty === "1";
  return (
    <div className="c-wrap c-pagehead">
      <h1 className="c-h1" style={{ fontSize: "clamp(2.8rem, 8vw, 5.5rem)" }}>My appointments</h1>
      <nav aria-label="View" className="c-toggle">
        <Link href={`${B}/appointments`} aria-current={!empty}>My visits</Link>
        <Link href={`${B}/appointments?empty=1`} aria-current={empty}>No visits yet</Link>
      </nav>
      <div style={{ marginTop: "2.5rem" }}>
        {empty ? (
          <div className="c-empty">
            <div>
              <h2 className="c-h2">Nothing booked yet.</h2>
              <p className="c-lead">When you book a visit it will show up here, with the day, time and doctor. It takes about a minute.</p>
              <div className="c-actions"><Link href={`${B}/book`} className="c-btn">Book your first visit</Link></div>
            </div>
            <EmptyArt />
          </div>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {APPOINTMENTS.map((a) => (
              <li key={a.id}>
                <Link href={`${B}/appointments/detail`} className={`c-appt ${tone[a.status]}`}>
                  <span className="c-appt-date">{a.day.split(", ")[1]}</span>
                  <h2>{a.service}</h2>
                  <span>{a.day.split(", ")[0]}, {a.time} with {a.doctor}</span>
                  <span className="c-status"><StatusShape status={a.status} />{a.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
