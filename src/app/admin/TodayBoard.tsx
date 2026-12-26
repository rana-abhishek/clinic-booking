"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Status } from "@/lib/admin-rules";
import { trackEvent } from "@/lib/analytics";
import { adminCancelAppointment, adminMarkCompleted, adminMarkNoShow } from "./actions";
import { StatusMark } from "./StatusMark";

export type TodayRow = { id: string; time: string; patientName: string; serviceName: string; status: Status };
export type TodayColumn = { doctorId: string; doctorName: string; rows: TodayRow[] };

type Act = "completed" | "no_show" | "cancelled";
const RUN = { completed: adminMarkCompleted, no_show: adminMarkNoShow, cancelled: adminCancelAppointment } as const;
const DONE: Record<Act, string> = { completed: "Marked as completed.", no_show: "Marked as no-show.", cancelled: "Appointment cancelled." };

export function TodayBoard({ columns }: { columns: TodayColumn[] }) {
  const [pending, start] = useTransition();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const keepBtn = useRef<HTMLButtonElement>(null);
  const cancelBtns = useRef(new Map<string, HTMLButtonElement>());

  // After an action the row stays in the list with its new status: put focus on it so keyboard users keep their place.
  useEffect(() => {
    if (focusId && rows.current.has(focusId)) {
      rows.current.get(focusId)!.focus();
      setFocusId(null);
    }
  }, [focusId, columns]);
  useEffect(() => { if (confirmId) keepBtn.current?.focus(); }, [confirmId]);

  function run(id: string, act: Act) {
    setError(null);
    setNotice("");
    setBusyId(id);
    start(async () => {
      const res = await RUN[act](id);
      setBusyId(null);
      if (res.ok) {
        setConfirmId(null);
        setNotice(DONE[act]);
        setFocusId(id);
        trackEvent("admin_appointment_action", { action: act });
      } else {
        setError({ id, message: res.message });
      }
    });
  }

  function dismissConfirm(id: string) {
    setConfirmId(null);
    requestAnimationFrame(() => cancelBtns.current.get(id)?.focus());
  }

  return (
    <>
      <p role="status" className="sr-only">{notice}</p>
      <div className="a-adm-cols">
        {columns.map((c) => (
          <section key={c.doctorId} aria-labelledby={`doc-${c.doctorId}`} className="a-adm-col">
            <h2 id={`doc-${c.doctorId}`}>{c.doctorName}</h2>
            {c.rows.length === 0 ? (
              <p className="a-muted a-adm-empty">No appointments.</p>
            ) : (
              <ul className="a-adm-rows">
                {c.rows.map((r) => (
                  <li
                    key={r.id}
                    tabIndex={-1}
                    ref={(el) => { if (el) rows.current.set(r.id, el); else rows.current.delete(r.id); }}
                    className="a-adm-row"
                    data-status={r.status}
                  >
                    <div className="a-adm-rowhead">
                      <time className="a-adm-time">{r.time}</time>
                      <StatusMark status={r.status} />
                    </div>
                    <p className="a-adm-patient">{r.patientName}</p>
                    <p className="a-muted">{r.serviceName}</p>
                    {r.status === "booked" && (
                      confirmId === r.id ? (
                        <div
                          role="group"
                          aria-label={`Cancel ${r.time} appointment`}
                          className="a-adm-confirm"
                          onKeyDown={(e) => { if (e.key === "Escape") dismissConfirm(r.id); }}
                        >
                          <p>Cancel this appointment?</p>
                          <div className="a-adm-actions">
                            <button className="a-btn a-btn-danger a-btn-sm" disabled={pending} onClick={() => run(r.id, "cancelled")}>Yes, cancel it</button>
                            <button ref={keepBtn} className="a-btn a-btn-ghost a-btn-sm" onClick={() => dismissConfirm(r.id)}>Keep it</button>
                          </div>
                        </div>
                      ) : (
                        <div className="a-adm-actions">
                          <button className="a-btn a-btn-sm" disabled={pending} onClick={() => run(r.id, "completed")}>Mark completed</button>
                          <button className="a-btn a-btn-ghost a-btn-sm" disabled={pending} onClick={() => run(r.id, "no_show")}>No-show</button>
                          <button
                            ref={(el) => { if (el) cancelBtns.current.set(r.id, el); else cancelBtns.current.delete(r.id); }}
                            className="a-btn a-btn-danger a-btn-sm"
                            disabled={pending}
                            onClick={() => setConfirmId(r.id)}
                          >Cancel</button>
                        </div>
                      )
                    )}
                    {busyId === r.id && <p className="a-muted" aria-hidden="true">Saving…</p>}
                    {error?.id === r.id && <p role="alert" className="a-errtext">{error.message}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
