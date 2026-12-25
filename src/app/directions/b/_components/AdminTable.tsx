"use client";
import { useState } from "react";
import { DOCTORS, SCHEDULE } from "../../_shared/data";
import { StatusPill } from "./StatusPill";

type Row = (typeof SCHEDULE)[number];

export function AdminTable() {
  const [rows, setRows] = useState<Row[]>(SCHEDULE);
  const [doctor, setDoctor] = useState<string>("all");
  const [note, setNote] = useState("");

  const update = (i: number, patch: Partial<Row>, msg: string) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setNote(msg);
  };
  const shown = rows.map((r, i) => ({ r, i })).filter(({ r }) => doctor === "all" || r.doctor === doctor);

  return (
    <div>
      <div className="filters" role="group" aria-label="Filter by doctor">
        <button type="button" className="chip plain" aria-pressed={doctor === "all"} onClick={() => setDoctor("all")}>All doctors</button>
        {DOCTORS.map((d) => (
          <button key={d.id} type="button" className="chip plain" aria-pressed={doctor === d.name} onClick={() => setDoctor(d.name)}>{d.name}</button>
        ))}
      </div>
      <div className="scroller" tabIndex={0} role="region" aria-label="Day schedule, scrollable">
        <table className="data">
          <caption className="sr-only">Schedule for Monday 28 December 2026</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Patient</th>
              <th scope="col" className="hide-sm">Service</th>
              <th scope="col" className="hide-sm">Doctor</th>
              <th scope="col" className="hide-sm">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ r, i }) => {
              const who = r.patient || "free slot";
              return (
                <tr key={`${r.time}-${r.doctor}`} className={r.status === "Cancelled" ? "is-cancelled" : r.status === "Free" ? "is-free" : undefined}>
                  <td className="mono">{r.time}</td>
                  <td>
                    {r.patient || <span className="muted">-</span>}
                    <span className="only-sm" style={{ marginTop: 4 }}><StatusPill status={r.status} /></span>
                    <span className="muted small only-sm" aria-hidden="true">{[r.service, r.doctor.replace("Dr. ", "Dr ")].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td className="hide-sm">{r.service || "-"}</td>
                  <td className="hide-sm">{r.doctor}</td>
                  <td className="hide-sm"><StatusPill status={r.status} /></td>
                  <td className="act">
                    <div className="rowacts">
                      {r.status === "Booked" && (
                        <>
                          <button type="button" className="btn secondary small" onClick={() => update(i, { status: "Arrived" }, `${r.patient} checked in.`)}>Check in<span className="sr-only"> {who}</span></button>
                          <button type="button" className="btn danger small" onClick={() => update(i, { status: "Cancelled" }, `${r.patient} cancelled.`)}>Cancel<span className="sr-only"> {who}</span></button>
                        </>
                      )}
                      {r.status === "Arrived" && (
                        <button type="button" className="btn secondary small" onClick={() => update(i, { status: "Booked" }, `Check-in undone for ${r.patient}.`)}>Undo check-in<span className="sr-only"> {who}</span></button>
                      )}
                      {r.status === "Free" && (
                        <button type="button" className="btn secondary small" onClick={() => update(i, { status: "Booked", patient: "Walk-in patient", service: "General consultation" }, `Walk-in added at ${r.time}.`)}>Add walk-in<span className="sr-only"> at {r.time}</span></button>
                      )}
                      {r.status === "Cancelled" && (
                        <button type="button" className="btn secondary small" onClick={() => update(i, { status: "Booked" }, `${r.patient} restored.`)}>Restore<span className="sr-only"> {who}</span></button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small" role="status" style={{ marginTop: 8, minHeight: 20 }}>{note}</p>
    </div>
  );
}
