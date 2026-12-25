"use client";
import Link from "next/link";
import { useState } from "react";
import { CLINIC } from "../../_shared/data";
import { BASE, telHref } from "./lib";

export function StatesDemo() {
  const [retried, setRetried] = useState(false);
  return (
    <div className="two">
      <section aria-labelledby="load-h">
        <h2 id="load-h">Loading</h2>
        <div className="tablebox" style={{ marginTop: 12 }} role="status" aria-live="polite">
          <span className="sr-only">Loading your appointments</span>
          <div aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "28% 1fr 20%", gap: 16, padding: "16px 12px", borderTop: i ? "1px solid var(--line)" : 0 }}>
                <span className="skel" />
                <span className="skel" style={{ width: `${70 - i * 8}%` }} />
                <span className="skel" />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section aria-labelledby="err-h">
        <h2 id="err-h">Error</h2>
        <div style={{ marginTop: 12 }}>
          <p role="alert" className="error" style={{ marginTop: 0 }}>
            {retried
              ? "We still could not load your appointments. Please call the front desk and we will help."
              : "We could not load your appointments. Check your connection and try again."}
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            <button type="button" className="btn" onClick={() => setRetried(true)}>Try again</button>
            <a className="btn secondary mono" href={telHref(CLINIC.phone)}>Call {CLINIC.phone}</a>
            <Link href={BASE} className="btn secondary">Back to home</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
