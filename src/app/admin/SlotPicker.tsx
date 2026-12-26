"use client";
import { useEffect, useId, useMemo, useState } from "react";
import { formatDay, formatTime12 } from "@/lib/format";
import { adminFreeSlots } from "./actions";

export type Slot = { date: string; time: string };
export type SlotQuery = { doctorId: string; serviceId: string } | { appointmentId: string } | null;

/**
 * Date select plus time chips for the free slots of one doctor and service (the same rules patients get, minus the
 * 1 hour lead). `refreshKey` forces a re-read, e.g. after "slot taken". `describedBy` links the field to an error.
 */
export function SlotPicker({ query, value, onChange, refreshKey = 0, describedBy, invalid }: {
  query: SlotQuery; value: Slot | null; onChange: (s: Slot | null) => void; refreshKey?: number; describedBy?: string; invalid?: boolean;
}) {
  const id = useId();
  const key = JSON.stringify([query, refreshKey]);
  // The result is tagged with the request it answers, so a stale answer reads as "loading" without setState in the effect.
  const [result, setResult] = useState<{ key: string; slots: Slot[] | null; error: string } | null>(null);
  const current = result?.key === key ? result : null;
  const slots = current?.slots ?? null;
  const error = current?.error ?? "";

  useEffect(() => {
    let live = true;
    const [q] = JSON.parse(key) as [SlotQuery, number];
    if (!q) return;
    adminFreeSlots(q).then(
      (res) => { if (live) setResult({ key, slots: res.ok ? res.slots : null, error: res.ok ? "" : res.message }); },
      () => { if (live) setResult({ key, slots: null, error: "Could not load times. Try again." }); },
    );
    return () => { live = false; };
  }, [key]);

  const dates = useMemo(() => [...new Set((slots ?? []).map((s) => s.date))], [slots]);
  const times = (slots ?? []).filter((s) => s.date === value?.date);

  if (!query) return <p className="a-hint">Choose a doctor and service to see free times.</p>;
  if (error) return <p role="alert" className="a-errtext">{error}</p>;
  if (!slots) return <p className="a-muted" role="status">Loading free times…</p>;
  if (dates.length === 0) return <p className="a-muted" role="status">No free times in the next 30 days.</p>;

  return (
    <div>
      <div className="a-field">
        <label htmlFor={`${id}-date`}>Date</label>
        <select
          id={`${id}-date`}
          className="a-input"
          value={value?.date ?? ""}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value ? { date: e.target.value, time: "" } : null)}
        >
          <option value="">Choose a date</option>
          {dates.map((d) => <option key={d} value={d}>{formatDay(d, true)}</option>)}
        </select>
      </div>
      {value?.date && (
        <fieldset className="a-fieldset" aria-describedby={describedBy}>
          <legend className="a-label">Time</legend>
          <ul className="a-slots">
            {times.map((s) => (
              <li key={s.time}>
                <button
                  type="button"
                  className="a-chip"
                  aria-pressed={value.time === s.time}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                  onClick={() => onChange(s)}
                >{formatTime12(s.time)}</button>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
    </div>
  );
}
