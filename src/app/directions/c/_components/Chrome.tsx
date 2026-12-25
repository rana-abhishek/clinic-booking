import Link from "next/link";
import { CLINIC } from "../../_shared/data";
import { Mark } from "./Art";

const B = "/directions/c";

export function SiteHeader() {
  return (
    <header className="c-header">
      <div className="c-wrap">
        <Link href={B} className="c-brand"><Mark />{CLINIC.name}</Link>
        <nav aria-label="Main" className="c-nav">
          <Link href={`${B}/book`}>Book</Link>
          <Link href={`${B}/appointments`}>My appointments</Link>
          <Link href={`${B}/login`}>Log in</Link>
          <Link href={`${B}/admin`}>Admin</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="c-footer c-dark">
      <div className="c-wrap">
        <div>
          <p className="c-display" style={{ fontSize: "2.2rem" }}>{CLINIC.name}</p>
          <address style={{ fontStyle: "normal", marginTop: "0.8rem" }}>
            {CLINIC.addressLines.map((l) => <span key={l} style={{ display: "block" }}>{l}</span>)}
          </address>
          <p style={{ marginTop: "0.8rem" }}>{CLINIC.phone}<br />{CLINIC.email}</p>
        </div>
        <div>
          <h2>Visit</h2>
          <ul>
            <li><Link href={`${B}/book`}>Book an appointment</Link></li>
            <li><Link href={`${B}/appointments`}>My appointments</Link></li>
            <li><Link href={`${B}/login`}>Log in</Link></li>
          </ul>
        </div>
        <div>
          <h2>Good to know</h2>
          <p>{CLINIC.payNote}</p>
          <p style={{ marginTop: "0.6rem" }}>Your details are used only to manage your booking and are not shared.</p>
        </div>
      </div>
    </footer>
  );
}
