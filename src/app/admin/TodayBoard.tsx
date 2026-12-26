"use client";
import { useEffect, useRef, useState } from "react";
import type { Status } from "@/lib/admin-rules";
import { DONE, RowActions } from "./RowActions";
import { StatusMark } from "./StatusMark";

export type TodayRow = { id: string; time: string; patientName: string; serviceName: string; status: Status };
export type TodayColumn = { doctorId: string; doctorName: string; rows: TodayRow[] };

export function TodayBoard({ columns }: { columns: TodayColumn[] }) {
  const [notice, setNotice] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());

  // After an action the row stays in the list with its new status: put focus on it so keyboard users keep their place.
  useEffect(() => {
    if (focusId && rows.current.has(focusId)) {
      rows.current.get(focusId)!.focus();
      setFocusId(null);
    }
  }, [focusId, columns]);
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
                      <RowActions
                        id={r.id}
                        label={`${r.time} appointment`}
                        onDone={(act) => { setNotice(DONE[act]); setFocusId(r.id); }}
                      />
                    )}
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
