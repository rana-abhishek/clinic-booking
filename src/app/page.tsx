import Link from "next/link";
import { bookPath, formatDay, formatRupees, formatTime12 } from "@/lib/format";
import { addDays, istDate } from "@/lib/time";
import { getSql } from "@/server/db";
import { loadCatalog, loadSlotView, type Doctor } from "@/server/clinic";
import { CLINIC } from "@/server/demo-data";
import { CourtyardArt } from "./_components/Art";
import { Avatar } from "./_components/Avatar";

export const dynamic = "force-dynamic";

const WINDOW_DAYS = 7;
const STEPS = [
  { t: "Choose a service and doctor", d: "Pick what you need. If only one doctor offers it, we choose them for you." },
  { t: "Pick a day and time", d: "See open times for the coming month. Taken times are marked." },
  { t: "Log in and confirm", d: "Use your mobile number or email. You see your confirmation straight away." },
];
const BRING = ["Any earlier prescriptions or reports", "A list of the medicines you take now", "Your phone, so we can find your booking"];

async function nextAvailable(sql: ReturnType<typeof getSql>, d: Doctor, now: Date) {
  const service = d.services[0];
  if (!service) return null;
  const view = await loadSlotView(sql, d, service, now);
  const limit = addDays(istDate(now), WINDOW_DAYS);
  const slot = view.rule.find((s) => s.date <= limit && view.isFree(s));
  return slot ? { slot, service } : null;
}

export default async function Home() {
  const sql = getSql();
  const now = new Date();
  const doctors = await loadCatalog(sql);
  const next = await Promise.all(doctors.map((d) => nextAvailable(sql, d, now)));
  const fees = doctors.flatMap((d) => d.services.map((s) => ({ doctor: d, service: s })));
  return (
    <div className="a-wrap">
      <section className="a-hero" aria-labelledby="hero-title">
        <div>
          <p className="a-eyebrow">Pune · Family clinic</p>
          <h1 id="hero-title">Unhurried care, close to home.</h1>
          <p className="a-lede">General medicine, dental, skin and physiotherapy under one roof. Choose a time that suits you and pay when you arrive.</p>
          <div className="a-hero-actions">
            <Link href="/book" className="a-btn">Book an appointment</Link>
            <Link href="/appointments" className="a-link">View my appointments</Link>
          </div>
          <dl className="a-hours">
            {CLINIC.hours.map((h) => (
              <div key={h.days}><dt>{h.days}</dt><dd>{h.hours}</dd></div>
            ))}
          </dl>
        </div>
        <CourtyardArt className="a-hero-art" />
      </section>

      <section className="a-section" aria-labelledby="services-title">
        <header>
          <h2 id="services-title">Services and fees</h2>
          <p>Pay at the clinic by cash, UPI or card. Nothing to pay online.</p>
        </header>
        <ul className="a-fees">
          {fees.map(({ doctor, service }) => (
            <li key={service.id}>
              <strong>{service.name}</strong>
              <span className="a-fee">{formatRupees(service.feePaise)}</span>
              <small>{service.durationMinutes} minutes with {doctor.name}.</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="a-section" aria-labelledby="doctors-title">
        <header>
          <h2 id="doctors-title">Our doctors</h2>
          <p>Each doctor has set days at the clinic.</p>
        </header>
        <ul className="a-doctors">
          {doctors.map((d, i) => {
            const n = next[i];
            return (
              <li key={d.id}>
                <Avatar initials={d.initials} size={64} />
                <div>
                  <h3>{d.name}</h3>
                  <p>{d.speciality}</p>
                  {n ? (
                    <>
                      <p className="a-next">Next available: <strong>{formatDay(n.slot.date)}, {formatTime12(n.slot.time)}</strong></p>
                      <Link className="a-link" href={bookPath({ service: n.service.slug, doctor: d.slug, date: n.slot.date, time: n.slot.time })} aria-label={`Book ${d.name}, ${formatDay(n.slot.date)} at ${formatTime12(n.slot.time)}`}>Book</Link>
                    </>
                  ) : (
                    <p className="a-next">No times this week</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="a-section" aria-labelledby="how-title">
        <header>
          <h2 id="how-title">How booking works</h2>
          <p>It takes about two minutes.</p>
        </header>
        <ol className="a-steps">
          {STEPS.map((s) => (
            <li key={s.t}><div><h3>{s.t}</h3><p>{s.d}</p></div></li>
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
            <ul>{BRING.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>
          <div>
            <h3>Find us</h3>
            <address className="a-address">
              <strong>{CLINIC.name}</strong><br />
              {CLINIC.address.map((l) => <span key={l}>{l}<br /></span>)}
            </address>
          </div>
        </div>
      </section>

      <div className="a-cta">
        <h2>Ready when you are.</h2>
        <Link href="/book" className="a-btn">Book an appointment</Link>
      </div>
    </div>
  );
}
