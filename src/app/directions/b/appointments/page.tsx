import type { Metadata } from "next";
import Link from "next/link";
import { APPOINTMENTS, rupees } from "../../_shared/data";
import { StatusPill } from "../_components/StatusPill";
import { BASE } from "../_components/lib";

export const metadata: Metadata = { title: { absolute: "My appointments · Tulsi Court Clinic" } };

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  const { empty } = await searchParams;
  const isEmpty = empty === "1";
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>My appointments</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href={isEmpty ? `${BASE}/appointments` : `${BASE}/appointments?empty=1`} className="btn secondary">
            {isEmpty ? "Show my appointments" : "Show empty state"}
          </Link>
          <Link href={`${BASE}/book`} className="btn">Book a visit</Link>
        </div>
      </div>

      {isEmpty ? (
        <section className="panel" aria-labelledby="empty-h">
          <div className="panel-body" style={{ maxWidth: 560, padding: 24 }}>
            <h2 id="empty-h">No appointments yet</h2>
            <p className="muted" style={{ margin: "8px 0 16px" }}>
              When you book a visit it shows up here, with its time, doctor and fee. Most visits can be booked in under a minute.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link href={`${BASE}/book`} className="btn">Book your first visit</Link>
              <Link href={BASE} className="btn secondary">See doctors and times</Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="tablebox">
          <table className="data">
            <caption className="sr-only">Your appointments</caption>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Service</th>
                <th scope="col" className="hide-sm">Doctor</th>
                <th scope="col" className="num hide-sm">Fee</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {APPOINTMENTS.map((a) => (
                <tr key={a.id}>
                  <td><strong style={{ fontWeight: 500 }}>{a.day}</strong><span className="mono" style={{ display: "block" }}>{a.time}</span></td>
                  <td>{a.service}<span className="muted small only-sm" aria-hidden="true">{a.doctor}</span></td>
                  <td className="hide-sm">{a.doctor}</td>
                  <td className="num mono hide-sm">{rupees(a.fee)}</td>
                  <td><StatusPill status={a.status} /></td>
                  <td><Link href={`${BASE}/appointments/detail?id=${a.id}`} style={{ display: "inline-flex", minHeight: 44, alignItems: "center", padding: "0 4px" }}>View<span className="sr-only"> {a.service}, {a.day}</span></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted small" style={{ marginTop: 12 }}>Fees are paid at the clinic.</p>
    </div>
  );
}
