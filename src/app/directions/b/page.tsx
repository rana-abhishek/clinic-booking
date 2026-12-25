import Link from "next/link";
import { CLINIC, DOCTORS, SERVICES, doctorById, rupees } from "../_shared/data";
import { FindVisit } from "./_components/FindVisit";
import { BASE, WORKING, bookHref } from "./_components/lib";

const WEEK = [
  { id: "d1", label: "Mon" }, { id: "d2", label: "Tue" }, { id: "d3", label: "Wed" },
  { id: "d4", label: "Thu" }, { id: "d5", label: "Fri" }, { id: "d6", label: "Sat" },
];

export default function Home() {
  return (
    <div className="wrap page">
      <FindVisit />

      <section className="section" aria-labelledby="fees-h">
        <h2 id="fees-h">Services and fees</h2>
        <div className="tablebox">
          <table className="data">
            <thead>
              <tr><th scope="col">Service</th><th scope="col">Doctor</th><th scope="col" className="num">Length</th><th scope="col" className="num">Fee</th><th scope="col"><span className="sr-only">Book</span></th></tr>
            </thead>
            <tbody>
              {SERVICES.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{s.name}<span className="muted small" style={{ display: "block", fontWeight: 400 }}>{s.blurb}</span></th>
                  <td>{doctorById(s.doctorIds[0]!)?.name}</td>
                  <td className="num mono">{s.minutes} min</td>
                  <td className="num mono">{rupees(s.fee)}</td>
                  <td><Link href={bookHref({ service: s.id, doctor: s.doctorIds[0] })} style={{ display: "inline-flex", minHeight: 44, alignItems: "center" }}>Book<span className="sr-only"> {s.name}</span></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>{CLINIC.payNote}</p>
      </section>

      <section className="section" aria-labelledby="week-h">
        <h2 id="week-h">Weekly timetable</h2>
        <div className="tablebox">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Doctor</th>
                {WEEK.map((d) => <th key={d.id} scope="col">{d.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {DOCTORS.map((d) => (
                <tr key={d.id}>
                  <th scope="row">{d.name}<span className="muted small" style={{ display: "block", fontWeight: 400 }}>{d.speciality}</span></th>
                  {WEEK.map((w) => {
                    const on = WORKING[d.id]?.includes(w.id);
                    return (
                      <td key={w.id} className="mono">
                        {on ? <><span aria-hidden="true">{w.id === "d6" ? "9-1" : "9-6"}</span><span className="sr-only">{w.id === "d6" ? "9 to 1" : "9 to 6"}</span></> : <><span aria-hidden="true">-</span><span className="sr-only">Off</span></>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>Times shown are clinic hours. Closed 1 to 2 pm on weekdays and all day Sunday.</p>
      </section>

      <div className="section two">
        <section aria-labelledby="loc-h">
          <h2 id="loc-h">Location and hours</h2>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>Address</dt>
            <dd>{CLINIC.addressLines.join(", ")}</dd>
            <dt>Phone</dt>
            <dd className="mono">{CLINIC.phone}</dd>
            <dt>Email</dt>
            <dd>{CLINIC.email}</dd>
            {CLINIC.hours.map((h) => (
              <div key={h.days} style={{ display: "contents" }}>
                <dt>{h.days}</dt>
                <dd>{h.hours}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="bring-h">
          <h2 id="bring-h">What to bring</h2>
          <ul className="plainlist" style={{ marginTop: 12 }}>
            <li>Earlier prescriptions, reports and scans for the same problem</li>
            <li>The medicines you take now, or a list of them</li>
            <li>A way to pay: cash, UPI or card</li>
            <li>Arrive 10 minutes early for your first visit</li>
          </ul>
          <p className="muted small" style={{ marginTop: 12 }}>
            Your details are used only to manage your appointment. Need to change a booking? <Link href={`${BASE}/appointments`}>Go to My appointments</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
