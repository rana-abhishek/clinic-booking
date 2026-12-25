"use client";
import Link from "next/link";
import { useState } from "react";
import { DOCTORS, SERVICES, rupees } from "../../_shared/data";
import { bookHref, firstServiceId, nextTimes } from "./lib";

export function FindVisit() {
  const [serviceId, setServiceId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const service = SERVICES.find((s) => s.id === serviceId);
  const doctorOptions = service ? DOCTORS.filter((d) => service.doctorIds.includes(d.id)) : DOCTORS;
  const shown = doctorOptions.filter((d) => !doctorId || d.id === doctorId);

  return (
    <section className="panel" aria-labelledby="find-h">
      <div className="panel-head">
        <h1 id="find-h">Book a visit</h1>
        <p className="muted">Pick a service to see which doctor and times are free. Pay at the clinic, nothing to pay online.</p>
      </div>
      <div className="panel-body">
        <div className="find-grid">
          <div>
            <label htmlFor="f-service">Service</label>
            <select
              id="f-service"
              className="field"
              value={serviceId}
              onChange={(e) => {
                const next = SERVICES.find((s) => s.id === e.target.value);
                setServiceId(e.target.value);
                if (next && doctorId && !next.doctorIds.includes(doctorId)) setDoctorId("");
              }}
            >
              <option value="">Any service</option>
              {SERVICES.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({rupees(s.fee)})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-doctor">Doctor</label>
            <select id="f-doctor" className="field" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">Any doctor</option>
              {doctorOptions.map((d) => (
                <option key={d.id} value={d.id}>{d.name}, {d.speciality}</option>
              ))}
            </select>
          </div>
          <Link
            className="btn"
            href={bookHref({ service: serviceId || undefined, doctor: doctorId || undefined })}
          >
            Choose a time
          </Link>
        </div>
      </div>
      <h2 className="sr-only">Next free times</h2>
      <ul className="rows" aria-live="polite">
        {shown.map((d) => {
          const next = nextTimes(d.id);
          const sid = service?.id ?? firstServiceId(d.id);
          return (
            <li key={d.id} className="row">
              <span className="avatar" aria-hidden="true">{d.initials}</span>
              <div>
                <h3>{d.name}</h3>
                <p className="muted small">{d.speciality} · {d.days}</p>
              </div>
              <div className="times">
                {next ? (
                  <>
                    <p className="small muted" style={{ marginBottom: 4 }}>Next free: {next.day.weekday} {next.day.label}</p>
                    <div className="chips">
                      {next.times.map((t) => (
                        <Link key={t} className="chip" href={bookHref({ service: sid, doctor: d.id, day: next.day.id, slot: t })}>{t}</Link>
                      ))}
                      <Link className="chip plain" href={bookHref({ service: sid, doctor: d.id })}>More times</Link>
                    </div>
                  </>
                ) : (
                  <p className="muted">No free times this week.</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
