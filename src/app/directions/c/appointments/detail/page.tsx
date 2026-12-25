import type { Metadata } from "next";
import Link from "next/link";
import { APPOINTMENTS, CLINIC, rupees } from "../../../_shared/data";
import { CancelPanel } from "../../_components/CancelPanel";

export const metadata: Metadata = { title: { absolute: "Appointment details · Tulsi Court Clinic" }, description: "Details of your visit at Tulsi Court Clinic." };

const B = "/directions/c";

export default function DetailPage() {
  const a = APPOINTMENTS[0]!;
  return (
    <div className="c-wrap c-pagehead">
      <Link href={`${B}/appointments`} className="c-link">All appointments</Link>
      <div className="c-hero-grid" style={{ marginTop: "1rem", alignItems: "start" }}>
        <div className="c-dark" style={{ borderRadius: 20, padding: "2rem" }}>
          <p className="c-eyebrow" style={{ color: "#E8A87C" }}>Your visit</p>
          <h1 className="c-h1" style={{ fontSize: "clamp(2.6rem, 7vw, 4.8rem)", marginTop: "0.8rem" }}>{a.service}</h1>
          <p className="c-display" style={{ fontSize: "clamp(1.6rem, 4vw, 2.4rem)", marginTop: "1.2rem", color: "#E8A87C" }}>{a.day}, {a.time}</p>
          <dl className="c-hours" style={{ marginTop: "1.8rem" }}>
            <div><dt>Doctor</dt><dd>{a.doctor}</dd></div>
            <div><dt>Fee</dt><dd>{rupees(a.fee)}, pay at the clinic</dd></div>
            <div><dt>Place</dt><dd>{CLINIC.name}, {CLINIC.addressLines.join(", ")}</dd></div>
          </dl>
        </div>
        <CancelPanel />
      </div>
    </div>
  );
}
