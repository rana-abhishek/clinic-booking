import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "../_components/Bits";

export const metadata: Metadata = {
  title: { absolute: "Loading and error states · Tulsi Court Clinic" },
  description: "How Tulsi Court Clinic pages look while loading and when something goes wrong.",
};

export default function StatesPage() {
  return (
    <div className="a-wrap a-page">
      <PageHead eyebrow="Page states" title="Loading and errors" />
      <section className="a-section" aria-labelledby="loading-title" style={{ paddingTop: 40 }}>
        <header>
          <h2 id="loading-title">While loading</h2>
          <p>Placeholders keep the layout steady until the list arrives.</p>
        </header>
        <div role="status" aria-busy="true">
          <span className="sr-only">Loading your appointments</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="a-skel-row" aria-hidden="true">
              <span className="a-skel" style={{ width: 48, height: 48, borderRadius: 999 }} />
              <span>
                <span className="a-skel" style={{ height: 18, width: "60%", marginBottom: 8 }} />
                <span className="a-skel" style={{ height: 14, width: "40%" }} />
              </span>
              <span className="a-skel" style={{ height: 28, width: 88, borderRadius: 999 }} />
            </div>
          ))}
        </div>
      </section>
      <section className="a-section" aria-labelledby="error-title">
        <header>
          <h2 id="error-title">When something goes wrong</h2>
          <p>Plain words, and a clear way forward.</p>
        </header>
        <div>
          <div role="alert" className="a-alert">
            <strong>We could not load your appointments.</strong>
            Check your connection and try again. If it keeps happening, call the front desk.
          </div>
          <p style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/directions/a/states" className="a-btn">Try again</Link>
            <Link href="/directions/a" className="a-btn a-btn-ghost">Back to home</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
