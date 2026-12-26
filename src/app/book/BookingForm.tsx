"use client";
import { useActionState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { trackEvent, initAnalytics } from "@/lib/analytics";
import { bookPath } from "@/lib/format";
import { submitBooking, type BookState } from "./actions";

export type Opt = { value: string; label: string; note?: string; disabled?: boolean; selected: boolean; taken?: boolean };
export type Step = { key: "service" | "doctor" | "date" | "time"; title: string; hint?: string; empty?: string; options: Opt[] };
export type Summary = { service?: string; doctor?: string; when?: string; time?: string; fee?: string; was?: string };

const ORDER = ["service", "doctor", "date", "time"] as const;
type Key = (typeof ORDER)[number];

function Status({ state, id }: { state: BookState; id: string }) {
  return state.error ? <p id={id} role="alert" className="a-alert" style={{ marginBottom: 12 }}>{state.error}</p> : <p id={id} className="a-errtext" aria-hidden="true" style={{ minHeight: 0 }} />;
}

export function BookingForm({ steps, current, summary, complete, loggedIn, reschedule }: {
  steps: Step[]; current: Partial<Record<Key | "reschedule", string>>; summary: Summary;
  complete: boolean; loggedIn: boolean; reschedule?: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [state, action, pending] = useActionState<BookState, FormData>(submitBooking, {});

  const startedSent = useRef(false);
  useEffect(() => {
    if (reschedule || startedSent.current) return;
    startedSent.current = true;
    void initAnalytics().then(() => trackEvent("booking_started", { service: current.service, doctor: current.doctor }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state.reason !== "slot_taken") return;
    void initAnalytics().then(() => trackEvent("booking_slot_taken", { service: current.service, doctor: current.doctor }));
    startTransition(() => router.replace(bookPath({ ...current, time: undefined }), { scroll: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function choose(key: Key, value: string) {
    const next: Partial<Record<Key | "reschedule", string>> = { ...current, [key]: value };
    for (const k of ORDER.slice(ORDER.indexOf(key) + 1)) delete next[k];
    startTransition(() => router.push(bookPath(next), { scroll: false }));
  }

  const submit = (
    <button type="submit" className="a-btn a-fullwidth" disabled={!complete || pending}>
      {pending ? "Confirming…" : reschedule ? "Confirm new time" : "Confirm booking"}
    </button>
  );
  const firstOpen = steps.findIndex((st) => !st.options.some((o) => o.selected));

  return (
    <form action={action} className="a-book">
      <input type="hidden" name="service" value={current.service ?? ""} />
      <input type="hidden" name="doctor" value={current.doctor ?? ""} />
      <input type="hidden" name="date" value={current.date ?? ""} />
      <input type="hidden" name="time" value={current.time ?? ""} />
      {reschedule && <input type="hidden" name="reschedule" value={reschedule} />}

      <nav className="a-rail" aria-label="Booking progress">
        <ol>
          {steps.map((s, i) => (
            <li key={s.key} data-done={firstOpen === -1 || i < firstOpen} aria-current={i === firstOpen ? "step" : undefined}>
              <a href={`#step-${s.key}`}>{s.title.replace(/^Choose a /, "")}</a>
            </li>
          ))}
        </ol>
      </nav>

      <div>
        {steps.map((s, i) => (
          <fieldset key={s.key} id={`step-${s.key}`} className="a-fieldset a-step">
            <legend>{i + 1}. {s.title}</legend>
            {s.hint && <p className="a-hint" style={{ marginTop: 0, marginBottom: 12 }}>{s.hint}</p>}
            {s.options.length === 0 ? (
              <p className="a-muted">{s.empty}</p>
            ) : s.key === "service" || s.key === "doctor" ? (
              <ul className="a-choices">
                {s.options.map((o) => (
                  <li key={o.value}>
                    <button type="button" className="a-choice" aria-pressed={o.selected} onClick={() => choose(s.key, o.value)}>
                      <strong>{o.label}</strong>
                      {o.note && <small>{o.note}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : s.key === "date" ? (
              <ul className="a-days-row">
                {s.options.map((o) => (
                  <li key={o.value}>
                    <button type="button" className="a-chip" aria-pressed={o.selected} disabled={o.disabled} onClick={() => choose(s.key, o.value)}>
                      <span>{o.label}</span>
                      {o.note && <small>{o.note}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <ul className="a-slots">
                  {s.options.map((o) => (
                    <li key={o.value}>
                      <button type="button" className={`a-chip a-fullwidth ${o.taken ? "a-taken" : ""}`} aria-pressed={o.selected} disabled={o.disabled} onClick={() => choose(s.key, o.value)}>
                        {o.label}{o.taken && <span className="sr-only"> (taken)</span>}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="a-hint">Crossed-out times are taken.</p>
              </>
            )}
          </fieldset>
        ))}
        <div className="a-stickybar">
          <Status state={state} id="book-error-sm" />
          {submit}
        </div>
      </div>

      <aside className="a-summary" aria-labelledby="visit">
        <h2 id="visit">Your appointment</h2>
        <dl>
          {([["Service", summary.service], ["Doctor", summary.doctor], ["Date", summary.when], ["Time (IST)", summary.time]] as const).map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v ?? "Not chosen yet"}</dd></div>
          ))}
          {summary.was && <div><dt>Current time</dt><dd>{summary.was}</dd></div>}
        </dl>
        <div className="a-total"><span>Fee</span><strong>{summary.fee ?? "–"}</strong></div>
        <p className="a-pay">Pay at the clinic.</p>
        {!loggedIn && <p className="a-pay">You will be asked to log in before the booking is made.</p>}
        <div className="a-hide-sm" style={{ marginTop: 16 }}>
          <Status state={state} id="book-error" />
          {submit}
        </div>
      </aside>
    </form>
  );
}
