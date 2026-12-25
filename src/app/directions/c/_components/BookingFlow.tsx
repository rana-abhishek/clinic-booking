"use client";
import Link from "next/link";
import { useState } from "react";
import { CLINIC, DAYS, SERVICES, SLOTS, rupees } from "../../_shared/data";
import { useBooking } from "../../_shared/useBooking";

const B = "/directions/c";
const titles = ["What do you need?", "When suits you?", "Who is coming?", "You are booked."];

export function BookingFlow() {
  const b = useBooking();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState("");
  const { step } = b;

  const next = () => {
    if (step === 2) {
      if (!name.trim() || mobile.replace(/\D/g, "").length < 8) { setError("Enter your name and a mobile number so the front desk can reach you."); return; }
      setError("");
    }
    b.setStep((step + 1) as 0 | 1 | 2 | 3);
    window.scrollTo({ top: 0 });
  };
  const back = () => { setError(""); b.setStep((step - 1) as 0 | 1 | 2); window.scrollTo({ top: 0 }); };

  const summary = b.service && (
    <section className="c-summary" aria-label="Booking summary">
      <p className="c-eyebrow">{step === 3 ? "Your visit" : "So far"}</p>
      <dl>
        <dt>Service</dt><dd>{b.service.name}, {b.service.minutes} minutes</dd>
        {b.doctor && (<><dt>Doctor</dt><dd>{b.doctor.name}</dd></>)}
        {b.day && b.slot && (<><dt>When</dt><dd>{b.day.weekday}, {b.day.label}, {b.slot}</dd></>)}
        <dt>Fee</dt><dd>{rupees(b.service.fee)}, pay at the clinic</dd>
      </dl>
    </section>
  );

  return (
    <div className="c-focus">
      <div className="c-wrap" style={{ paddingTop: "1.5rem" }}>
        <ol className="c-progress" aria-label="Progress">
          {[0, 1, 2, 3].map((i) => <li key={i} data-done={i <= step} aria-current={i === step ? "step" : undefined}><span className="c-sr">Step {i + 1}{i <= step ? ", reached" : ""}</span></li>)}
        </ol>
        <div className="c-progress-label">
          <p className="c-step">Step {step + 1} of 4</p>
          {step < 3 && (step === 0
            ? <Link href={B} className="c-link">Back to home</Link>
            : <button type="button" className="c-btn c-btn-line" style={{ minHeight: 48, padding: "0 1.2rem" }} onClick={back}>Back</button>)}
        </div>

        <h1 className="c-q">{titles[step]}</h1>

        {step === 0 && (
          <fieldset className="c-tiles c-cols">
            <legend>Choose a service</legend>
            {SERVICES.map((s) => (
              <button key={s.id} type="button" className="c-tile" aria-pressed={b.service?.id === s.id} onClick={() => b.chooseService(s.id)}>
                <span className="c-tile-name">{s.name}</span>
                <span className="c-tile-fee">{rupees(s.fee)}</span>
                <span>{s.minutes} minutes. {s.blurb}</span>
              </button>
            ))}
          </fieldset>
        )}
        {step === 0 && b.service && b.doctorOptions.length > 1 && (
          <>
            <h2 className="c-sub">Which doctor?</h2>
            <fieldset className="c-tiles c-cols">
              <legend>Choose a doctor</legend>
              {b.doctorOptions.map((d) => (
                <button key={d.id} type="button" className="c-tile" aria-pressed={b.doctor?.id === d.id} onClick={() => b.chooseDoctor(d.id)}>
                  <span className="c-tile-name">{d.name}</span><span>{d.speciality}</span>
                </button>
              ))}
            </fieldset>
          </>
        )}
        {step === 0 && b.service && b.doctor && <p style={{ marginTop: "1.5rem", fontSize: "1.15rem", fontWeight: 600 }}>You will see {b.doctor.name}, {b.doctor.speciality.toLowerCase()}.</p>}

        {step === 1 && (
          <>
            {summary}
            <fieldset className="c-tiles" style={{ display: "block" }}>
              <legend>Choose a day</legend>
              <div className="c-days">
                {DAYS.map((d) => (
                  <button key={d.id} type="button" className="c-tile c-day" style={{ display: "block", padding: "0.7rem 0.5rem", opacity: d.closed ? 0.6 : 1 }} disabled={d.closed} aria-pressed={b.day?.id === d.id} onClick={() => b.chooseDay(d.id)}>
                    <span className="c-tile-name">{d.weekday}</span>
                    <span style={{ display: "block" }}>{d.label}</span>
                    {d.note && <span style={{ display: "block", fontSize: "0.85rem", fontWeight: 700 }}>{d.note}</span>}
                  </button>
                ))}
              </div>
            </fieldset>
            {b.day && (
              <>
                <h2 className="c-sub">Pick a time on {b.day.weekday}, {b.day.label}</h2>
                <fieldset className="c-tiles" style={{ display: "block" }}>
                  <legend>Choose a time</legend>
                  <div className="c-slots">
                    {SLOTS.map((s) => (
                      <button key={s.time} type="button" className="c-slot" disabled={s.taken} aria-pressed={b.slot === s.time} onClick={() => b.chooseSlot(s.time)}>
                        {s.time}{s.taken && <span className="c-sr"> (taken)</span>}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
          </>
        )}

        {step === 2 && (
          <>
            {summary}
            <form onSubmit={(e) => { e.preventDefault(); next(); }} noValidate style={{ maxWidth: "34rem" }} id="c-details">
              <label className="c-field"><span>Full name</span><input className="c-input" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="c-field"><span>Mobile number</span><input className="c-input" name="mobile" type="tel" autoComplete="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} /></label>
              <label className="c-field"><span>Anything the doctor should know (optional)</span><textarea className="c-input" name="note" /></label>
              {error && <p role="alert" className="c-error">{error}</p>}
            </form>
          </>
        )}

        {step === 3 && (
          <>
            {summary}
            <p style={{ fontSize: "1.2rem", maxWidth: "36rem" }}>Please arrive a few minutes early and bring any earlier reports. {CLINIC.payNote}</p>
            <div className="c-actions">
              <Link href={`${B}/appointments`} className="c-btn">View my appointments</Link>
              <button type="button" className="c-btn c-btn-line" onClick={() => { b.reset(); setName(""); setMobile(""); }}>Book another visit</button>
            </div>
          </>
        )}
      </div>

      {step < 3 && (
        <div className="c-bar">
          <div className="c-wrap">
            <p style={{ fontWeight: 600 }}>{b.service ? `${b.service.name}, ${rupees(b.service.fee)}` : "Choose a service to continue"}</p>
            {step === 2
              ? <button type="submit" form="c-details" className="c-btn">Confirm booking</button>
              : <button type="button" className="c-btn" disabled={!b.canContinue} onClick={next}>Continue</button>}
          </div>
        </div>
      )}
    </div>
  );
}
