"use client";
import Link from "next/link";
import { useState } from "react";
import { APPOINTMENTS, CLINIC, rupees } from "../../_shared/data";
import { Avatar, Status } from "./Bits";

export function AppointmentDetail() {
  const a = APPOINTMENTS[0]!;
  const [confirming, setConfirming] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const status = cancelled ? "Cancelled" : a.status;
  return (
    <>
      <p className="a-eyebrow"><Link href="/directions/a/appointments" className="a-link">Back to my appointments</Link></p>
      <div style={{ display: "flex", gap: 20, alignItems: "center", marginBottom: 40 }}>
        <Avatar initials={a.initials} size={72} />
        <div>
          <h1 style={{ fontSize: "clamp(1.9rem, 4vw, 2.6rem)" }}>{a.service}</h1>
          <p className="a-muted">with {a.doctor}</p>
        </div>
      </div>
      <div className="a-detail">
        <dl className="a-dl">
          <div><dt>Status</dt><dd><Status value={status} /></dd></div>
          <div><dt>Date and time</dt><dd>{a.when}</dd></div>
          <div><dt>Fee</dt><dd>{rupees(a.fee)}, pay at the clinic</dd></div>
          <div><dt>Where</dt><dd>{CLINIC.addressLines.join(", ")}</dd></div>
          <div><dt>Bring</dt><dd>Earlier reports and a list of your medicines</dd></div>
        </dl>
        <div className="a-actions">
          {cancelled ? (
            <div role="status">
              <h2>Appointment cancelled</h2>
              <p>The time is free for someone else. You can book a new visit whenever you like.</p>
              <Link href="/directions/a/book" className="a-btn">Book an appointment</Link>
            </div>
          ) : (
            <>
              <h2>Need to change this?</h2>
              <p>You can move or cancel up to 2 hours before your appointment.</p>
              <Link href="/directions/a/book" className="a-btn a-btn-ghost">Reschedule</Link>
              {confirming ? (
                <div role="alertdialog" aria-labelledby="cancel-title" style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid var(--a-rule)" }}>
                  <h3 id="cancel-title">Cancel this appointment?</h3>
                  <p style={{ margin: "4px 0" }}>This frees the time for other patients.</p>
                  <button type="button" className="a-btn a-btn-danger" onClick={() => setCancelled(true)}>Yes, cancel appointment</button>
                  <button type="button" className="a-btn a-btn-ghost" onClick={() => setConfirming(false)}>Keep appointment</button>
                </div>
              ) : (
                <button type="button" className="a-btn a-btn-danger" onClick={() => setConfirming(true)}>Cancel appointment</button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
