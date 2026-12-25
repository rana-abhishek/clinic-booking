"use client";
import Link from "next/link";
import { useState } from "react";
import { rupees, type Appointment } from "../../_shared/data";
import { StatusPill } from "./StatusPill";
import { BASE, bookHref, serviceIdByName } from "./lib";

export function DetailPanel({ a }: { a: Appointment }) {
  const [status, setStatus] = useState<string>(a.status);
  const [confirming, setConfirming] = useState(false);
  const sid = serviceIdByName(a.service);

  return (
    <div className="book-grid">
      <section className="panel" aria-labelledby="d-h">
        <div className="panel-head" style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <h2 id="d-h">{a.service}</h2>
          <StatusPill status={status} />
        </div>
        <div className="panel-body" style={{ paddingTop: 4, paddingBottom: 4 }}>
          <dl className="kv">
            <dt>Reference</dt><dd className="mono">TC-{a.id.toUpperCase()}</dd>
            <dt>Doctor</dt><dd>{a.doctor}</dd>
            <dt>When</dt><dd>{a.when}</dd>
            <dt>Where</dt><dd>Tulsi Court Clinic, Pune</dd>
            <dt>Fee</dt><dd className="mono">{rupees(a.fee)}, pay at the clinic</dd>
          </dl>
        </div>
      </section>

      <aside className="panel" aria-labelledby="act-h">
        <div className="panel-head"><h2 id="act-h" style={{ fontSize: 15 }}>Change this visit</h2></div>
        <div className="panel-body">
          {status === "Booked" ? (
            confirming ? (
              <div role="alert">
                <p style={{ fontWeight: 500 }}>Cancel this appointment?</p>
                <p className="muted small" style={{ margin: "4px 0 12px" }}>The time is released for other patients. You can book again at any time.</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="btn solid-danger" onClick={() => { setStatus("Cancelled"); setConfirming(false); }}>Yes, cancel it</button>
                  <button type="button" className="btn secondary" onClick={() => setConfirming(false)}>Keep appointment</button>
                </div>
              </div>
            ) : (
              <div className="stack">
                <Link href={bookHref({ service: sid })} className="btn" style={{ width: "100%" }}>Reschedule</Link>
                <button type="button" className="btn danger" style={{ width: "100%" }} onClick={() => setConfirming(true)}>Cancel appointment</button>
              </div>
            )
          ) : (
            <div className="stack">
              <p role="status">{status === "Cancelled" ? "This appointment is cancelled." : "This visit is complete."}</p>
              <Link href={bookHref({ service: sid })} className="btn" style={{ width: "100%" }}>Book again</Link>
            </div>
          )}
          <p className="small" style={{ marginTop: 16 }}><Link href={`${BASE}/appointments`}>Back to My appointments</Link></p>
        </div>
      </aside>
    </div>
  );
}
