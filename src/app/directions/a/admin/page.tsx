import type { Metadata } from "next";
import Link from "next/link";
import { SCHEDULE } from "../../_shared/data";
import { PageHead, Status } from "../_components/Bits";

export const metadata: Metadata = {
  title: { absolute: "Front desk · Tulsi Court Clinic" },
  description: "Today's schedule for the front desk at Tulsi Court Clinic.",
};

export default function AdminPage() {
  return (
    <div className="a-wrap a-page">
      <PageHead eyebrow="Front desk" title="Today's schedule">Monday, 28 December. Times, patients and doctors in order.</PageHead>
      <div className="a-toolbar">
        <div className="a-legend" aria-label="Status key">
          {(["Booked", "Arrived", "Free", "Cancelled"] as const).map((s) => <Status key={s} value={s} />)}
        </div>
        <Link href="/directions/a/book" className="a-btn">Add a booking</Link>
      </div>
      <div className="a-table-wrap">
        <table className="a-table">
          <caption className="sr-only">Appointments for Monday, 28 December</caption>
          <thead>
            <tr><th scope="col">Time</th><th scope="col">Patient</th><th scope="col">Service</th><th scope="col">Doctor</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Action</span></th></tr>
          </thead>
          <tbody>
            {SCHEDULE.map((r) => (
              <tr key={r.time} data-status={r.status}>
                <th scope="row" className="a-time" style={{ textAlign: "left", fontWeight: 500, color: "var(--a-ink)" }}>{r.time}</th>
                <td className="a-pt">{r.patient || "Open"}</td>
                <td className="a-svc">{r.service || "-"}</td>
                <td className="a-dr">{r.doctor}</td>
                <td className="a-st"><Status value={r.status} /></td>
                <td className="a-act">
                  {r.status === "Free" ? <Link href="/directions/a/book" className="a-btn a-btn-ghost">Book<span className="sr-only"> {r.time}</span></Link> : r.status === "Booked" ? <Link href="/directions/a/appointments/detail" className="a-btn a-btn-ghost">Open<span className="sr-only"> {r.time}</span></Link> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
