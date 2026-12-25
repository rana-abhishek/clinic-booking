"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DAYS, SERVICES, doctorById, rupees } from "../../_shared/data";
import { useBooking } from "../../_shared/useBooking";
import { BASE, dayAvailable, slotsFor } from "./lib";

export type Initial = { service?: string; doctor?: string; day?: string; slot?: string };
const STEPS = ["Visit", "Time", "Details", "Confirmed"];

export function BookWizard({ initial }: { initial: Initial }) {
  const b = useBooking();
  const { step, setStep, service, doctor, day, slot } = b;
  const applied = useRef(false);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (applied.current) return;
    applied.current = true;
    const s = SERVICES.find((x) => x.id === initial.service);
    if (!s) return;
    b.chooseService(s.id);
    const did = initial.doctor && s.doctorIds.includes(initial.doctor) ? initial.doctor : s.doctorIds[0]!;
    b.chooseDoctor(did);
    const d = DAYS.find((x) => x.id === initial.day);
    if (d && initial.slot && slotsFor(did, d.id).some((x) => x.time === initial.slot && !x.taken)) {
      b.chooseDay(d.id);
      b.chooseSlot(initial.slot);
      setStep(2);
    } else if (initial.slot || initial.day) {
      setStep(1);
    }
  });

  const slots = doctor && day ? slotsFor(doctor.id, day.id) : [];

  const submit = () => {
    if (!name.trim()) { setError("Enter the patient's full name."); return; }
    if (mobile.replace(/\D/g, "").length < 10) { setError("Enter a mobile number with at least 10 digits."); return; }
    setError("");
    setStep(3);
  };

  return (
    <div>
      <ol className="steps" aria-label="Booking steps">
        {STEPS.map((t, i) => (
          <li key={t} className={i < step ? "done" : undefined} aria-current={i === step ? "step" : undefined}>
            <span className="n">{i + 1}</span><span className="t">{t}</span>
          </li>
        ))}
      </ol>
      <div className="book-grid">
        <div>
          {step === 0 && (
            <section aria-labelledby="s0">
              <h2 id="s0">Choose a service</h2>
              <ul className="choices" style={{ marginTop: 12 }}>
                {SERVICES.map((s) => (
                  <li key={s.id}>
                    <button type="button" className="choice" aria-pressed={service?.id === s.id} onClick={() => b.chooseService(s.id)}>
                      <span><strong style={{ fontWeight: 500 }}>{s.name}</strong><span className="muted small" style={{ display: "block" }}>{doctorById(s.doctorIds[0]!)?.name} · {s.minutes} min</span></span>
                      <span className="mono">{rupees(s.fee)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <h2 style={{ marginTop: 24 }}>Doctor</h2>
              {service ? (
                <ul className="choices" style={{ marginTop: 12 }}>
                  {b.doctorOptions.map((d) => (
                    <li key={d.id}>
                      <button type="button" className="choice" aria-pressed={doctor?.id === d.id} onClick={() => b.chooseDoctor(d.id)}>
                        <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                          <span className="avatar" aria-hidden="true">{d.initials}</span>
                          <span><strong style={{ fontWeight: 500 }}>{d.name}</strong><span className="muted small" style={{ display: "block" }}>{d.speciality} · {d.days}</span></span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted" style={{ marginTop: 8 }}>Choose a service first and the doctor appears here.</p>
              )}
            </section>
          )}

          {step === 1 && doctor && (
            <section aria-labelledby="s1">
              <h2 id="s1">Choose a day and time</h2>
              <p className="muted small" style={{ margin: "4px 0 12px" }}>Showing times for {doctor.name}.</p>
              <div className="daystrip" role="group" aria-label="Day">
                {DAYS.map((d) => {
                  const ok = dayAvailable(doctor.id, d.id);
                  return (
                    <button key={d.id} type="button" className="day" disabled={!ok} aria-pressed={day?.id === d.id} onClick={() => b.chooseDay(d.id)} aria-label={`${d.weekday} ${d.label}${ok ? "" : d.closed ? ", closed" : ", not available"}`}>
                      <span className="wd">{d.weekday}</span>
                      <span className="dt">{d.label}</span>
                    </button>
                  );
                })}
              </div>
              <div style={{ marginTop: 20 }}>
                {day ? (
                  <>
                    <h3 id="slots-h" style={{ marginBottom: 8 }}>{day.weekday} {day.label}{day.note ? `, ${day.note.toLowerCase()}` : ""}</h3>
                    <div className="slotgrid" role="group" aria-labelledby="slots-h">
                      {slots.map((s) => (
                        <button key={s.time} type="button" className="chip" disabled={s.taken} aria-pressed={slot === s.time} onClick={() => b.chooseSlot(s.time)}>
                          {s.time}{s.taken ? <span className="sr-only"> (taken)</span> : null}
                        </button>
                      ))}
                    </div>
                    <p className="hint">Struck-through times are taken.</p>
                  </>
                ) : (
                  <p className="muted">Choose a day to see times. Greyed days are closed or the doctor is off.</p>
                )}
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="s2">
              <h2 id="s2">Patient details</h2>
              <form id="b-form" className="stack" style={{ marginTop: 12 }} noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
                <div>
                  <label htmlFor="b-name">Full name</label>
                  <input id="b-name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="b-mobile">Mobile number</label>
                  <input id="b-mobile" className="field mono" type="tel" autoComplete="tel" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} aria-describedby="b-mobile-h" />
                  <p id="b-mobile-h" className="hint">The front desk calls this number only if your visit needs to change.</p>
                </div>
                <div>
                  <label htmlFor="b-reason">Reason for visit (optional)</label>
                  <textarea id="b-reason" className="field" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
                </div>
                {error ? <p role="alert" className="error">{error}</p> : null}
              </form>
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="s3">
              <div className="notice" role="status">
                <h2 id="s3" style={{ color: "var(--green-fg)" }}>Your visit is booked</h2>
                <p style={{ marginTop: 4 }}>Reference <strong className="mono">TC-48F2A9</strong>. Pay at the clinic by cash, UPI or card.</p>
              </div>
              <p style={{ marginTop: 16 }}>Please arrive 10 minutes early. You can change or cancel from My appointments.</p>
              <div className="actions" style={{ borderTop: 0, paddingTop: 0 }}>
                <Link href={`${BASE}/appointments`} className="btn">View my appointments</Link>
                <button type="button" className="btn secondary" onClick={() => { b.reset(); setName(""); setMobile(""); setReason(""); }}>Book another visit</button>
              </div>
            </section>
          )}

          {step < 3 && (
            <div className="actions">
              {step > 0 ? <button type="button" className="btn secondary" onClick={() => { setError(""); setStep((step - 1) as 0 | 1); }}>Back</button> : <Link href={BASE} className="btn secondary">Cancel</Link>}
              <span className="spacer" />
              {step < 2 ? (
                <button type="button" className="btn" disabled={!b.canContinue} onClick={() => setStep((step + 1) as 1 | 2)}>
                  {step === 0 ? "Continue to time" : "Continue to details"}
                </button>
              ) : (
                <button type="submit" form="b-form" className="btn">Confirm booking</button>
              )}
            </div>
          )}
        </div>

        <aside className="summary panel" aria-labelledby="sum-h">
          <div className="panel-head"><h2 id="sum-h" style={{ fontSize: 15 }}>Your visit</h2></div>
          <div className="panel-body" style={{ paddingTop: 4, paddingBottom: 4 }}>
            <dl className="kv" style={{ gridTemplateColumns: "auto 1fr" }}>
              <dt>Service</dt><dd>{service?.name ?? <span className="muted">Not chosen</span>}</dd>
              <dt>Doctor</dt><dd>{doctor?.name ?? <span className="muted">Not chosen</span>}</dd>
              <dt>Day</dt><dd>{day ? `${day.weekday} ${day.label}` : <span className="muted">Not chosen</span>}</dd>
              <dt>Time</dt><dd className="mono">{slot ?? <span className="muted" style={{ fontFamily: "inherit" }}>Not chosen</span>}</dd>
              <dt>Length</dt><dd className="mono">{service ? `${service.minutes} min` : "-"}</dd>
              <dt>Fee</dt><dd className="mono">{service ? rupees(service.fee) : "-"}</dd>
            </dl>
            <p className="muted small" style={{ padding: "8px 0" }}>Pay at the clinic. Nothing to pay online.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
