"use client";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { adminCancelAppointment, adminMarkCompleted, adminMarkNoShow } from "./actions";

export type Act = "completed" | "no_show" | "cancelled";
const RUN = { completed: adminMarkCompleted, no_show: adminMarkNoShow, cancelled: adminCancelAppointment } as const;
export const DONE: Record<Act, string> = { completed: "Marked as completed.", no_show: "Marked as no-show.", cancelled: "Appointment cancelled." };

/**
 * Mark completed / no-show / cancel (with confirmation) for one booked appointment, shared by Today and Appointments.
 * `label` names the appointment for the confirmation group. `extra` renders more buttons (e.g. Reschedule) in the row.
 */
export function RowActions({ id, label, onDone, extra, disabled }: {
  id: string; label: string; onDone?: (act: Act) => void; extra?: ReactNode; disabled?: boolean;
}) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const keepBtn = useRef<HTMLButtonElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirming) keepBtn.current?.focus(); }, [confirming]);

  function run(act: Act) {
    setError("");
    start(async () => {
      const res = await RUN[act](id);
      if (res.ok) {
        setConfirming(false);
        trackEvent("admin_appointment_action", { action: act });
        onDone?.(act);
      } else {
        setError(res.message);
      }
    });
  }

  function dismiss() {
    setConfirming(false);
    requestAnimationFrame(() => cancelBtn.current?.focus());
  }

  return (
    <>
      {confirming ? (
        <div role="group" aria-label={`Cancel ${label}`} className="a-adm-confirm" onKeyDown={(e) => { if (e.key === "Escape") dismiss(); }}>
          <p>Cancel this appointment?</p>
          <div className="a-adm-actions">
            <button className="a-btn a-btn-danger a-btn-sm" disabled={pending} onClick={() => run("cancelled")}>Yes, cancel it</button>
            <button ref={keepBtn} className="a-btn a-btn-ghost a-btn-sm" onClick={dismiss}>Keep it</button>
          </div>
        </div>
      ) : (
        <div className="a-adm-actions">
          <button className="a-btn a-btn-sm" disabled={pending || disabled} onClick={() => run("completed")}>Mark completed</button>
          <button className="a-btn a-btn-ghost a-btn-sm" disabled={pending || disabled} onClick={() => run("no_show")}>No-show</button>
          {extra}
          <button ref={cancelBtn} className="a-btn a-btn-danger a-btn-sm" disabled={pending || disabled} onClick={() => setConfirming(true)}>Cancel</button>
        </div>
      )}
      {pending && <p className="a-muted" aria-hidden="true">Saving…</p>}
      {error && <p role="alert" className="a-errtext">{error}</p>}
    </>
  );
}
