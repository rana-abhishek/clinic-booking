"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { trackEvent } from "@/lib/analytics";
import { adminResetDemo } from "./actions";

/** Admin-only "Reset demo" with a confirm step. On success the server action sends everyone to the login page. */
export function ResetDemo() {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const keep = useRef<HTMLButtonElement>(null);
  const open = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirming) keep.current?.focus(); }, [confirming]);

  function dismiss() {
    setConfirming(false);
    requestAnimationFrame(() => open.current?.focus());
  }
  function run() {
    setError("");
    start(async () => {
      try {
        trackEvent("admin_reset_demo", {});
        await adminResetDemo(); // redirects to /login when done
      } catch {
        setError("The reset did not finish. Please try again.");
      }
    });
  }

  return (
    <section aria-labelledby="reset-h" className="a-adm-reset">
      <h2 id="reset-h">Demo tools</h2>
      <p className="a-muted">Put the sample clinic back as it was: all doctors, appointments and reminders. This also runs every night. You will be logged out.</p>
      {confirming ? (
        <div role="group" aria-label="Confirm reset" className="a-adm-confirm" onKeyDown={(e) => { if (e.key === "Escape") dismiss(); }}>
          <p>Reset all demo data now? Your changes will be lost.</p>
          <div className="a-adm-actions">
            <button className="a-btn a-btn-danger a-btn-sm" disabled={pending} onClick={run}>{pending ? "Resetting..." : "Yes, reset"}</button>
            <button ref={keep} className="a-btn a-btn-ghost a-btn-sm" disabled={pending} onClick={dismiss}>Keep my data</button>
          </div>
        </div>
      ) : (
        <button ref={open} className="a-btn a-btn-danger a-btn-sm" onClick={() => setConfirming(true)}>Reset demo</button>
      )}
      {error && <p role="alert" className="a-alert">{error}</p>}
    </section>
  );
}
