"use client";
import Link from "next/link";
import { useState } from "react";
import { StatusShape } from "./Art";

const B = "/directions/c";

export function CancelPanel() {
  const [stage, setStage] = useState<"booked" | "confirm" | "cancelled">("booked");
  return (
    <div className="c-sage" style={{ borderRadius: 20, padding: "2rem" }}>
      <p className="c-status"><StatusShape status={stage === "cancelled" ? "Cancelled" : "Booked"} />{stage === "cancelled" ? "Cancelled" : "Booked"}</p>
      {stage === "cancelled" ? (
        <>
          <h2 className="c-h2" style={{ fontSize: "2.4rem", marginTop: "1rem" }}>This visit is cancelled.</h2>
          <p style={{ marginTop: "0.8rem" }}>The time has been released. You can book a new one whenever you are ready.</p>
          <div className="c-stack"><Link href={`${B}/book`} className="c-btn">Book a new visit</Link></div>
        </>
      ) : (
        <>
          <h2 className="c-h2" style={{ fontSize: "2.4rem", marginTop: "1rem" }}>Plans changed?</h2>
          <p style={{ marginTop: "0.8rem" }}>Pick another time, or cancel if you no longer need the visit.</p>
          <div className="c-stack">
            <Link href={`${B}/book`} className="c-btn c-btn-ink">Reschedule</Link>
            {stage === "booked" && <button type="button" className="c-btn c-btn-line" onClick={() => setStage("confirm")}>Cancel appointment</button>}
          </div>
          {stage === "confirm" && (
            <div role="alertdialog" aria-label="Confirm cancellation" className="c-error">
              <p><strong>Cancel this visit?</strong> The time will be given to someone else.</p>
              <div className="c-actions" style={{ marginTop: "1rem" }}>
                <button type="button" className="c-btn" onClick={() => setStage("cancelled")}>Yes, cancel it</button>
                <button type="button" className="c-btn c-btn-line" onClick={() => setStage("booked")}>Keep my visit</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
