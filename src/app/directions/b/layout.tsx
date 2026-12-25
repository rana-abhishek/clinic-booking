import type { Metadata } from "next";
import Link from "next/link";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { BANNER_TEXT, CLINIC } from "../_shared/data";
import { NavLinks } from "./_components/NavLinks";
import { BASE, telHref } from "./_components/lib";
import "./b.css";

const plexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-sans", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "Tulsi Court Clinic" },
  description: "Book a visit with a doctor, dentist, skin doctor or physiotherapist at Tulsi Court Clinic in Pune. Pay at the clinic.",
};

export default function DirectionBLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-b ${plexSans.variable} ${plexMono.variable}`}>
      <a href="#content" className="skip">Skip to content</a>
      <div className="banner" role="note">
        <div className="wrap">{BANNER_TEXT}</div>
      </div>
      <div className="strip">
        <div className="wrap">
          <span>Mon to Fri 9:00 am to 6:00 pm (closed 1 to 2 pm) · Sat 9:00 am to 1:00 pm · Sun closed</span>
          <a href={telHref(CLINIC.phone)} className="mono">{CLINIC.phone}</a>
        </div>
      </div>
      <header className="site-header">
        <div className="wrap">
          <Link href={BASE} className="brand">
            <span className="brand-mark" aria-hidden="true" />
            {CLINIC.name}
          </Link>
          <Link href={`${BASE}/book`} className="findbar">
            <span>Find a service, doctor or time</span>
            <span className="mono">Book a visit</span>
          </Link>
          <NavLinks />
        </div>
      </header>
      <main id="content" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <h2>{CLINIC.name}</h2>
              <address style={{ fontStyle: "normal" }}>
                {CLINIC.addressLines.map((l) => <div key={l}>{l}</div>)}
              </address>
              <p style={{ marginTop: 8 }}>
                <a href={telHref(CLINIC.phone)} className="mono">{CLINIC.phone}</a>
                <br />
                <a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a>
              </p>
            </div>
            <div>
              <h2>Hours</h2>
              <dl className="kv" style={{ fontSize: 14 }}>
                {CLINIC.hours.map((h) => (
                  <div key={h.days} style={{ display: "contents" }}>
                    <dt>{h.days}</dt>
                    <dd>{h.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h2>Patients</h2>
              <ul>
                <li><Link href={`${BASE}/book`}>Book a visit</Link></li>
                <li><Link href={`${BASE}/appointments`}>My appointments</Link></li>
                <li><Link href={`${BASE}/login`}>Log in</Link></li>
                <li><Link href={`${BASE}/admin`}>Front desk</Link></li>
              </ul>
            </div>
          </div>
          <p className="legal">{CLINIC.payNote} We use your details only to manage your appointment and do not share them.</p>
        </div>
      </footer>
    </div>
  );
}
