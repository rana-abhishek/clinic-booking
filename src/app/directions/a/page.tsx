import type { Metadata } from "next";
import Link from "next/link";
import { CLINIC, DOCTORS, SERVICES, rupees } from "../_shared/data";
import { CourtyardArt } from "./_components/Art";
import { Avatar } from "./_components/Bits";

export const metadata: Metadata = {
  title: { absolute: "Tulsi Court Clinic · Family clinic in Pune" },
  description: "Tulsi Court Clinic in Pune. General medicine, dental, skin and physiotherapy. Book an appointment online and pay at the clinic.",
};

const STEPS = [
  { t: "Choose a service and doctor", d: "Pick what you need. If only one doctor offers it, we choose them for you." },
  { t: "Pick a day and time", d: "See open times for the coming week. Booked times are marked." },
  { t: "Add your details", d: "Your name and a contact number. You will see a confirmation straight away." },
];

export default function Home() {
  return (
    <div className="a-wrap">
      <section className="a-hero" aria-labelledby="hero-title">
        <div>
          <p className="a-eyebrow">{CLINIC.city} · Family clinic</p>
          <h1 id="hero-title">Unhurried care, close to home.</h1>
          <p className="a-lede">General medicine, dental, skin and physiotherapy under one roof. Choose a time that suits you and pay when you arrive.</p>
          <div className="a-hero-actions">
            <Link href="/directions/a/book" className="a-btn">Book an appointment</Link>
            <Link href="/directions/a/appointments" className="a-link">View my appointments</Link>
          </div>
          <dl className="a-hours">
            {CLINIC.hours.map((h) => (
              <div key={h.days}>
                <dt>{h.days}</dt>
                <dd>{h.hours}</dd>
              </div>
            ))}
          </dl>
        </div>
        <CourtyardArt className="a-hero-art" />
      </section>

      <section className="a-section" aria-labelledby="services-title">
        <header>
          <h2 id="services-title">Services and fees</h2>
          <p>{CLINIC.payNote}</p>
        </header>
        <ul className="a-fees">
          {SERVICES.map((s) => (
            <li key={s.id}>
              <strong>{s.name}</strong>
              <span className="a-fee">{rupees(s.fee)}</span>
              <small>{s.minutes} minutes. {s.blurb}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="a-section" aria-labelledby="doctors-title">
        <header>
          <h2 id="doctors-title">Our doctors</h2>
          <p>Four practitioners, each with set days at the clinic.</p>
        </header>
        <ul className="a-doctors">
          {DOCTORS.map((d) => (
            <li key={d.id}>
              <Avatar initials={d.initials} size={64} />
              <div>
                <h3>{d.name}</h3>
                <p>{d.speciality}. {d.blurb}</p>
                <p className="a-days">{d.days}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="a-section" aria-labelledby="how-title">
        <header>
          <h2 id="how-title">How booking works</h2>
          <p>It takes about two minutes.</p>
        </header>
        <ol className="a-steps">
          {STEPS.map((s) => (
            <li key={s.t}>
              <div>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="a-section" aria-labelledby="visit-title">
        <header>
          <h2 id="visit-title">Your visit</h2>
          <p>Arrive a few minutes early so we can start on time.</p>
        </header>
        <div className="a-visit">
          <div>
            <h3>What to bring</h3>
            <ul>
              <li>Any earlier reports or prescriptions</li>
              <li>A list of medicines you take</li>
              <li>Your booking confirmation</li>
            </ul>
          </div>
          <div>
            <h3>Payment and privacy</h3>
            <ul>
              <li>{CLINIC.payNote}</li>
              <li>Your details are used only to manage your appointment.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="a-section" aria-labelledby="find-title">
        <header>
          <h2 id="find-title">Find us</h2>
        </header>
        <div className="a-visit">
          <address className="a-address">
            <strong>{CLINIC.name}</strong><br />
            {CLINIC.addressLines.map((l) => (
              <span key={l}>{l}<br /></span>
            ))}
          </address>
          <div>
            <p><a href={`tel:${CLINIC.phone.replace(/\s/g, "")}`}>{CLINIC.phone}</a></p>
            <p><a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a></p>
          </div>
        </div>
      </section>

      <div className="a-cta">
        <h2>Ready when you are.</h2>
        <Link href="/directions/a/book" className="a-btn">Book an appointment</Link>
      </div>
    </div>
  );
}
