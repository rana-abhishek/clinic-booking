import Link from "next/link";
import { CLINIC } from "../../_shared/data";

export function SiteFooter() {
  return (
    <footer className="a-footer">
      <div className="a-wrap">
        <div className="a-footer-grid">
          <div>
            <h2>{CLINIC.name}</h2>
            <address className="a-address">
              {CLINIC.addressLines.map((l) => (
                <span key={l}>{l}<br /></span>
              ))}
            </address>
            <p><a href={`tel:${CLINIC.phone.replace(/\s/g, "")}`}>{CLINIC.phone}</a></p>
            <p><a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a></p>
          </div>
          <div>
            <h2>Opening hours</h2>
            <ul>
              {CLINIC.hours.map((h) => (
                <li key={h.days}><strong>{h.days}</strong><br />{h.hours}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Patients</h2>
            <ul>
              <li><Link href="/directions/a/book">Book an appointment</Link></li>
              <li><Link href="/directions/a/appointments">My appointments</Link></li>
              <li><Link href="/directions/a/login">Log in</Link></li>
            </ul>
            <p className="a-muted">{CLINIC.payNote}</p>
          </div>
        </div>
        <small>Your details are used only to manage your appointment and are never shared.</small>
      </div>
    </footer>
  );
}
