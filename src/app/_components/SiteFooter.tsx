import Link from "next/link";
import { CLINIC } from "@/server/demo-data";

export function SiteFooter() {
  return (
    <footer className="a-footer">
      <div className="a-wrap">
        <div className="a-footer-grid">
          <div>
            <h2>{CLINIC.name}</h2>
            <address className="a-address">
              {CLINIC.address.map((l) => <span key={l} style={{ display: "block" }}>{l}</span>)}
            </address>
          </div>
          <div>
            <h2>Opening hours</h2>
            <ul>
              {CLINIC.hours.map((h) => <li key={h.days}>{h.days}: {h.hours}</li>)}
            </ul>
          </div>
          <div>
            <h2>Visit</h2>
            <ul>
              <li><Link href="/book" className="a-footer-link">Book an appointment</Link></li>
              <li><Link href="/appointments" className="a-footer-link">My appointments</Link></li>
              <li><Link href="/login?next=%2Fadmin" className="a-footer-link">Staff sign in</Link></li>
            </ul>
          </div>
        </div>
        <div className="a-footer-bottom"><small>Pay at the clinic. Nothing to pay online.</small>
          <small>Built by <a className="a-footer-link" href="https://abhishekrana.dev/#contact" target="_blank" rel="noopener noreferrer">Abhishek Rana<span className="sr-only"> (opens in a new tab)</span></a></small>
        </div>
      </div>
    </footer>
  );
}
