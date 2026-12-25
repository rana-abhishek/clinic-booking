"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { CLINIC, DAYS, SERVICES, SLOTS, rupees } from "../../_shared/data";
import { useBooking } from "../../_shared/useBooking";
import { Check } from "./Art";
import { Avatar } from "./Bits";

const RAIL = ["Service and doctor", "Day and time", "Your details", "Confirmation"];

export function BookingWizard() {
  const b = useBooking();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ name?: string; mobile?: string }>({});
  const headingRef = useRef<HTMLHeadingElement>(null);

  const go = (n: 0 | 1 | 2 | 3) => {
    b.setStep(n);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: { name?: string; mobile?: string } = {};
    if (!name.trim()) next.name = "Enter your full name.";
    if (!/^[+\d][\d\s-]{7,}$/.test(mobile.trim())) next.mobile = "Enter a mobile number with at least 8 digits.";
    setErrors(next);
    if (Object.keys(next).length === 0) go(3);
  }

  const morningOnly = b.day?.note === "Morning only";
  const done = b.step === 3;

  return (
    <div className="a-book">
      <nav className="a-rail" aria-label="Booking progress">
        <ol>
          {RAIL.map((label, i) => (
            <li key={label} aria-current={i === b.step ? "step" : undefined} data-done={i < b.step}>
              {label}
            </li>
          ))}
        </ol>
      </nav>

      <div className="a-step">
        {b.step === 0 && (
          <>
            <p className="a-eyebrow">Step 1 of 4</p>
            <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: "clamp(2rem, 4vw, 2.6rem)" }}>What do you need?</h1>
            <p className="a-lede" style={{ margin: "12px 0 32px", fontSize: "1.05rem" }}>Choose a service, then the doctor you would like to see.</p>
            <fieldset className="a-fieldset">
              <legend>Service</legend>
              <ul className="a-choices">
                {SERVICES.map((s) => (
                  <li key={s.id}>
                    <button type="button" className="a-choice" aria-pressed={b.service?.id === s.id} onClick={() => b.chooseService(s.id)}>
                      <strong>{s.name}</strong>
                      <span className="a-fee">{rupees(s.fee)}</span>
                      <small>{s.minutes} minutes</small>
                    </button>
                  </li>
                ))}
              </ul>
            </fieldset>
            <fieldset className="a-fieldset">
              <legend>Doctor</legend>
              {!b.service ? <p className="a-muted">Choose a service first.</p> : (
                <ul className="a-choices">
                  {b.doctorOptions.map((d) => (
                    <li key={d.id}>
                      <button type="button" className="a-choice" aria-pressed={b.doctor?.id === d.id} onClick={() => b.chooseDoctor(d.id)}>
                        <span style={{ display: "flex", gap: 16, alignItems: "center" }}>
                          <Avatar initials={d.initials} size={44} />
                          <span><strong>{d.name}</strong><br /><small>{d.speciality}, {d.days}</small></span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          </>
        )}

        {b.step === 1 && (
          <>
            <p className="a-eyebrow">Step 2 of 4</p>
            <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: "clamp(2rem, 4vw, 2.6rem)" }}>Pick a day and time</h1>
            <p className="a-lede" style={{ margin: "12px 0 32px", fontSize: "1.05rem" }}>Struck-through times are already booked.</p>
            <fieldset className="a-fieldset">
              <legend>Day</legend>
              <div className="a-days-row">
                {DAYS.map((d) => (
                  <button key={d.id} type="button" className="a-chip" disabled={d.closed} aria-pressed={b.day?.id === d.id} onClick={() => b.chooseDay(d.id)}>
                    <span>{d.weekday} {d.label}</span>
                    {d.note ? <small>{d.note}</small> : null}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="a-fieldset">
              <legend>Time</legend>
              {!b.day ? <p className="a-muted">Choose a day to see open times.</p> : (
                <div className="a-slots">
                  {SLOTS.filter((s) => !(morningOnly && /pm$/.test(s.time) && !s.time.startsWith("12"))).map((s) => (
                    <button key={s.time} type="button" className={`a-chip${s.taken ? " a-taken" : ""}`} disabled={s.taken} aria-pressed={b.slot === s.time} onClick={() => b.chooseSlot(s.time)}>
                      {s.time}{s.taken ? <span className="sr-only"> (booked)</span> : null}
                    </button>
                  ))}
                </div>
              )}
            </fieldset>
          </>
        )}

        {b.step === 2 && (
          <form onSubmit={submit} noValidate>
            <p className="a-eyebrow">Step 3 of 4</p>
            <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: "clamp(2rem, 4vw, 2.6rem)" }}>Your details</h1>
            <p className="a-lede" style={{ margin: "12px 0 32px", fontSize: "1.05rem" }}>So the front desk can reach you if plans change.</p>
            <div style={{ maxWidth: "28rem" }}>
              <div className="a-field">
                <label htmlFor="b-name">Full name</label>
                <input id="b-name" className="a-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "b-name-err" : undefined} />
                {errors.name ? <p id="b-name-err" role="alert" className="a-alert" style={{ marginTop: 8, padding: "8px 14px" }}>{errors.name}</p> : null}
              </div>
              <div className="a-field">
                <label htmlFor="b-mobile">Mobile number</label>
                <input id="b-mobile" className="a-input" type="tel" autoComplete="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} aria-invalid={Boolean(errors.mobile)} aria-describedby={errors.mobile ? "b-mobile-err" : "b-mobile-hint"} />
                {errors.mobile ? <p id="b-mobile-err" role="alert" className="a-alert" style={{ marginTop: 8, padding: "8px 14px" }}>{errors.mobile}</p> : <p id="b-mobile-hint" className="a-hint">Used only for this appointment.</p>}
              </div>
              <div className="a-field">
                <label htmlFor="b-reason">Reason for visit (optional)</label>
                <textarea id="b-reason" className="a-input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
            </div>
            <div className="a-nav-row">
              <button type="button" className="a-btn a-btn-ghost" onClick={() => go(1)}>Back</button>
              <button type="submit" className="a-btn">Confirm booking</button>
            </div>
          </form>
        )}

        {done && (
          <div className="a-done" role="status">
            <Check />
            <h1 ref={headingRef} tabIndex={-1} style={{ fontSize: "clamp(2rem, 4vw, 2.6rem)", margin: "16px 0 12px" }}>You are booked in</h1>
            <p className="a-lede" style={{ fontSize: "1.05rem" }}>
              {b.service?.name} with {b.doctor?.name} on {b.day?.weekday} {b.day?.label} at {b.slot}. {CLINIC.payNote}
            </p>
            <div className="a-nav-row">
              <Link href="/directions/a/appointments" className="a-btn">View my appointments</Link>
              <button type="button" className="a-btn a-btn-ghost" onClick={() => { b.reset(); setName(""); setMobile(""); setReason(""); }}>Book another</button>
            </div>
          </div>
        )}

        {b.step < 2 && (
          <div className="a-nav-row">
            {b.step > 0 ? <button type="button" className="a-btn a-btn-ghost" onClick={() => go((b.step - 1) as 0 | 1)}>Back</button> : <Link href="/directions/a" className="a-btn a-btn-ghost">Cancel</Link>}
            <button type="button" className="a-btn" disabled={!b.canContinue} onClick={() => go((b.step + 1) as 1 | 2)}>Continue</button>
          </div>
        )}
      </div>

      <aside className="a-summary" aria-label="Booking summary">
        <h2>Your appointment</h2>
        <dl>
          <dt>Service</dt>
          <dd>{b.service?.name ?? "Not chosen yet"}</dd>
          <dt>Doctor</dt>
          <dd>{b.doctor?.name ?? "Not chosen yet"}</dd>
          <dt>When</dt>
          <dd>{b.day && b.slot ? `${b.day.weekday} ${b.day.label}, ${b.slot}` : "Not chosen yet"}</dd>
        </dl>
        <div className="a-total">
          <span>Fee</span>
          <strong>{b.service ? rupees(b.service.fee) : "-"}</strong>
        </div>
        <p className="a-pay">{CLINIC.payNote}</p>
      </aside>
    </div>
  );
}
