import Link from "next/link";
import { CLINIC, DOCTORS, SERVICES, rupees } from "../_shared/data";
import { HeroArt } from "./_components/Art";

const B = "/directions/c";
const tones = ["t-sage", "t-terra", "t-ink", "t-apricot"];
const bring = [
  "Any earlier reports or prescriptions",
  "A list of medicines you take now",
  "Photo ID",
  "Cash, UPI or a card for the fee",
];

export default function Home() {
  return (
    <>
      <section className="c-hero">
        <div className="c-wrap c-hero-grid">
          <div>
            <p className="c-eyebrow">{CLINIC.city}, family clinic</p>
            <h1 className="c-h1" style={{ marginTop: "1rem" }}>See a doctor without the waiting room guess.</h1>
            <p className="c-lead">Pick what you need, choose a time that suits you and pay at the clinic. Nothing to pay online.</p>
            <div className="c-actions">
              <Link href={`${B}/book`} className="c-btn">Book an appointment</Link>
              <Link href="#hours" className="c-btn c-btn-line">Opening hours</Link>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      <section className="c-sec c-dark" aria-labelledby="needs">
        <div className="c-wrap">
          <p className="c-eyebrow" style={{ color: "#E8A87C" }}>Book by need</p>
          <h2 id="needs" className="c-h2" style={{ marginTop: "0.8rem", maxWidth: "40rem" }}>What do you need today?</h2>
          <div className="c-rows">
            {SERVICES.map((s) => (
              <Link key={s.id} href={`${B}/book`} className="c-row">
                <span className="c-row-name">{s.name}</span>
                <span className="c-row-fee">{rupees(s.fee)}</span>
                <span className="c-muted">{s.minutes} minutes. {s.blurb}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="c-sec" aria-labelledby="docs">
        <div className="c-wrap">
          <p className="c-eyebrow c-muted">Our doctors</p>
          <h2 id="docs" className="c-h2" style={{ marginTop: "0.8rem" }}>Four doctors, one front desk.</h2>
          <div className="c-docs">
            {DOCTORS.map((d, i) => (
              <article key={d.id} className={`c-doc ${tones[i % 4]}`}>
                <span className="c-doc-ini" aria-hidden="true">{d.initials}</span>
                <div>
                  <h3>{d.name}</h3>
                  <p style={{ fontWeight: 700, marginTop: "0.3rem" }}>{d.speciality}, {d.days}</p>
                  <p style={{ marginTop: "0.3rem" }}>{d.blurb}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="c-split">
        <div id="hours" className="c-terra">
          <h2 className="c-h2">Opening hours</h2>
          <dl className="c-hours">
            {CLINIC.hours.map((h) => (
              <div key={h.days}><dt>{h.days}</dt><dd>{h.hours}</dd></div>
            ))}
          </dl>
        </div>
        <div className="c-sage">
          <h2 className="c-h2">Find us</h2>
          <address style={{ fontStyle: "normal", fontSize: "1.3rem", marginTop: "1.75rem", fontWeight: 500 }}>
            {CLINIC.addressLines.map((l) => <span key={l} style={{ display: "block" }}>{l}</span>)}
          </address>
          <p style={{ marginTop: "1.2rem" }}>{CLINIC.phone}<br />{CLINIC.email}</p>
        </div>
      </section>

      <section className="c-sec" aria-labelledby="bring">
        <div className="c-wrap">
          <h2 id="bring" className="c-h2">What to bring</h2>
          <div className="c-bring">
            {bring.map((b, i) => (
              <div key={b}><span className="c-label-num" aria-hidden="true">{i + 1}</span><p>{b}</p></div>
            ))}
          </div>
          <p style={{ marginTop: "2.5rem", fontWeight: 600 }}>{CLINIC.payNote} Your details are used only to manage your booking.</p>
        </div>
      </section>

      <section className="c-sec c-dark">
        <div className="c-wrap c-cta">
          <h2 className="c-h2">Ready when you are.</h2>
          <div className="c-actions" style={{ marginTop: 0 }}>
            <Link href={`${B}/book`} className="c-btn">Book an appointment</Link>
            <Link href={`${B}/appointments`} className="c-btn c-btn-line">My appointments</Link>
          </div>
        </div>
      </section>
    </>
  );
}
