"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { Status } from "@/lib/admin-rules";
import { trackEvent } from "@/lib/analytics";
import { adminRescheduleAppointment } from "../actions";
import { DONE, RowActions } from "../RowActions";
import { SlotPicker, type Slot } from "../SlotPicker";
import { StatusMark } from "../StatusMark";

export type ApptRowData = {
  id: string; when: string; status: Status; patientName: string; patientPhone: string | null;
  doctorName: string; serviceName: string; fee: string; source: string;
};

const SOURCE: Record<string, string> = { online: "Online", walk_in: "Walk-in", phone: "Phone" };

export function ApptList({ rows }: { rows: ApptRowData[] }) {
  const [notice, setNotice] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLLIElement>());
  const rescheduleBtns = useRef(new Map<string, HTMLButtonElement>());

  // Rows stay in place after an action with their new status: keep keyboard focus on the row.
  useEffect(() => {
    if (focusId && refs.current.has(focusId)) {
      refs.current.get(focusId)!.focus();
      setFocusId(null);
    }
  }, [focusId, rows]);

  const closePanel = (id: string) => {
    setOpen(null);
    requestAnimationFrame(() => rescheduleBtns.current.get(id)?.focus());
  };

  return (
    <>
      <p role="status" className="sr-only">{notice}</p>
      <ul className="a-adm-rows a-adm-appts">
        {rows.map((r) => (
          <li
            key={r.id}
            tabIndex={-1}
            ref={(el) => { if (el) refs.current.set(r.id, el); else refs.current.delete(r.id); }}
            className="a-adm-row"
            data-status={r.status}
          >
            <div className="a-adm-rowhead">
              <time className="a-adm-time">{r.when}</time>
              <StatusMark status={r.status} />
            </div>
            <p className="a-adm-patient">{r.patientName}{r.patientPhone && <span className="a-muted a-num"> · {r.patientPhone}</span>}</p>
            <p className="a-muted">{r.doctorName} · {r.serviceName} · <span className="a-num">{r.fee}</span> · {SOURCE[r.source] ?? r.source}</p>
            {r.status === "booked" && (
              <>
                <RowActions
                  id={r.id}
                  label={`${r.when} appointment for ${r.patientName}`}
                  onDone={(act) => { setNotice(DONE[act]); setFocusId(r.id); setOpen(null); }}
                  extra={
                    <button
                      ref={(el) => { if (el) rescheduleBtns.current.set(r.id, el); else rescheduleBtns.current.delete(r.id); }}
                      className="a-btn a-btn-ghost a-btn-sm"
                      aria-expanded={open === r.id}
                      onClick={() => setOpen(open === r.id ? null : r.id)}
                    >Reschedule</button>
                  }
                />
                {open === r.id && (
                  <ReschedulePanel
                    id={r.id}
                    onClose={() => closePanel(r.id)}
                    onDone={() => { setNotice("Appointment rescheduled."); setOpen(null); setFocusId(r.id); }}
                  />
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function ReschedulePanel({ id, onClose, onDone }: { id: string; onClose: () => void; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [slot, setSlot] = useState<Slot | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const errId = useId();
  const first = useRef<HTMLDivElement>(null);
  useEffect(() => { first.current?.querySelector<HTMLElement>("select, button")?.focus(); }, []);

  function save() {
    if (!slot?.time) { setError("Choose a date and a time."); return; }
    setError("");
    start(async () => {
      const res = await adminRescheduleAppointment(id, slot);
      if (res.ok) {
        trackEvent("admin_appointment_action", { action: "rescheduled" });
        onDone();
        return;
      }
      setError(res.reason === "slot_taken" ? "That time was just taken. Choose another." : res.message);
      if (res.reason === "slot_taken" || res.reason === "invalid") { setSlot(null); setRefresh((n) => n + 1); }
    });
  }

  return (
    <div role="group" aria-label="Reschedule" className="a-adm-panel" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <div ref={first}>
        <SlotPicker query={{ appointmentId: id }} value={slot} onChange={(s) => { setSlot(s); setError(""); }} refreshKey={refresh} describedBy={error ? errId : undefined} invalid={!!error} />
      </div>
      {error && <p id={errId} role="alert" className="a-errtext">{error}</p>}
      <div className="a-adm-actions">
        <button className="a-btn a-btn-sm" disabled={pending} onClick={save}>Save new time</button>
        <button className="a-btn a-btn-ghost a-btn-sm" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
