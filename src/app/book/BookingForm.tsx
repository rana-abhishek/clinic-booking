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

function Status({ state }: { state: BookState }) {
  return (
    <p aria-live="polite" className="min-h-6 font-medium text-danger">{state.error ?? ""}</p>
  );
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
    <button type="submit" className="btn-primary w-full" disabled={!complete || pending}>
      {pending ? "Confirming…" : reschedule ? "Confirm new time" : "Confirm booking"}
    </button>
  );

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <input type="hidden" name="service" value={current.service ?? ""} />
      <input type="hidden" name="doctor" value={current.doctor ?? ""} />
      <input type="hidden" name="date" value={current.date ?? ""} />
      <input type="hidden" name="time" value={current.time ?? ""} />
      {reschedule && <input type="hidden" name="reschedule" value={reschedule} />}

      <ol className="space-y-8">
        {steps.map((s, i) => (
          <li key={s.key}>
            <h2 className="font-heading text-xl"><span className="mr-2 text-accent">{i + 1}.</span>{s.title}</h2>
            {s.hint && <p className="mt-1 text-secondary">{s.hint}</p>}
            {s.options.length === 0 ? (
              <p className="mt-3 text-secondary">{s.empty}</p>
            ) : (
              <ul className={`mt-3 grid gap-2 ${s.key === "time" ? "grid-cols-2 sm:grid-cols-3" : s.key === "date" ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4" : "grid-cols-1 sm:grid-cols-2"}`}>
                {s.options.map((o) => (
                  <li key={o.value}>
                    <button type="button" className={`choice ${o.taken ? "choice-taken" : ""}`} aria-pressed={o.selected}
                      disabled={o.disabled} onClick={() => choose(s.key, o.value)}>
                      <span className="choice-label font-medium">{o.label}</span>
                      {(o.note || s.key === "time") && <span className="choice-note">{o.note ?? "\u00a0"}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {s.key === "time" && s.options.length > 0 && <p className="mt-3 text-secondary">Crossed-out times are taken.</p>}
          </li>
        ))}
      </ol>

      <aside aria-labelledby="visit" className="self-start bg-tint p-5 lg:sticky lg:top-4">
        <h2 id="visit" className="font-heading text-xl">Your visit</h2>
        <dl className="mt-3 space-y-2">
          {([["Service", summary.service], ["Doctor", summary.doctor], ["Date", summary.when], ["Time (IST)", summary.time]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-secondary">{k}</dt><dd className="font-medium">{v ?? "Not chosen yet"}</dd></div>
          ))}
          <div><dt className="text-secondary">Fee</dt><dd className="font-medium">{summary.fee ? `${summary.fee}, pay at clinic` : "Not chosen yet"}</dd></div>
          {summary.was && <div><dt className="text-secondary">Current time</dt><dd className="font-medium">{summary.was}</dd></div>}
        </dl>
        {!loggedIn && <p className="mt-3 text-secondary">You will be asked to log in before the booking is made.</p>}
        <div className="mt-4 hidden lg:block">
          <Status state={state} />
          {submit}
        </div>
      </aside>

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-white px-4 py-3 lg:hidden">
        <Status state={state} />
        {submit}
      </div>
    </form>
  );
}
