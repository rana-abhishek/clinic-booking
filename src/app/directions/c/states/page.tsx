import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: { absolute: "Loading and errors · Tulsi Court Clinic" }, description: "How Tulsi Court Clinic shows loading and error messages." };

const B = "/directions/c";

export default function StatesPage() {
  return (
    <div className="c-wrap c-pagehead">
      <h1 className="c-h1" style={{ fontSize: "clamp(2.8rem, 8vw, 5.5rem)" }}>Loading and errors</h1>
      <section style={{ marginTop: "3rem" }} aria-labelledby="ld">
        <h2 id="ld" className="c-sub" style={{ marginTop: 0 }}>Loading</h2>
        <div role="status" aria-label="Loading your appointments">
          <div className="c-skel" style={{ height: 120, borderRadius: 20 }} />
          <div className="c-skel" style={{ height: 120, borderRadius: 20, marginTop: "1rem", width: "85%" }} />
          <div className="c-skel" style={{ height: 120, borderRadius: 20, marginTop: "1rem", width: "70%" }} />
          <span className="c-sr">Loading</span>
        </div>
      </section>
      <section style={{ marginTop: "3rem" }} aria-labelledby="er">
        <h2 id="er" className="c-sub" style={{ marginTop: 0 }}>Something went wrong</h2>
        <div className="c-terra" style={{ borderRadius: 20, padding: "2rem" }}>
          <div role="alert">
            <p className="c-display" style={{ fontSize: "clamp(1.8rem, 5vw, 3rem)" }}>We could not load your appointments.</p>
            <p style={{ marginTop: "0.8rem", fontSize: "1.1rem" }}>Nothing has changed on your bookings. Check your connection and try again.</p>
          </div>
          <div className="c-actions">
            <Link href={`${B}/states`} className="c-btn c-btn-ink">Try again</Link>
            <Link href={B} className="c-btn c-btn-line">Back to home</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
