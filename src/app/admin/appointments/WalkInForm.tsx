"use client";
import { useId, useRef, useState, useTransition } from "react";
import { trackEvent } from "@/lib/analytics";
import { formatDay, formatTime12 } from "@/lib/format";
import { adminAddWalkIn } from "../actions";
import { SlotPicker, type Slot } from "../SlotPicker";

export type WalkInDoctor = { id: string; name: string; services: { id: string; name: string; label: string }[] };

type Errors = { name?: string; phone?: string; doctor?: string; service?: string; slot?: string; form?: string };

export function WalkInForm({ doctors }: { doctors: WalkInDoctor[] }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState<"walk_in" | "phone">("walk_in");
  const [doctorId, setDoctorId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [refresh, setRefresh] = useState(0);
  const [done, setDone] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const doctor = doctors.find((d) => d.id === doctorId);
  const err = (k: keyof Errors) => `${uid}-${k}`;
  const desc = (k: keyof Errors) => (errors[k] ? err(k) : undefined);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = "Enter the patient's name.";
    if (!phone.trim()) next.phone = "Enter a mobile number.";
    if (!doctorId) next.doctor = "Choose a doctor.";
    if (doctorId && !serviceId) next.service = "Choose a service.";
    if (doctorId && serviceId && !slot?.time) next.slot = "Choose a date and a time.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setDone("");
    start(async () => {
      const res = await adminAddWalkIn({ name, patient: phone, source, doctorId, serviceId, date: slot!.date, time: slot!.time });
      if (res.ok) {
        trackEvent("admin_walkin_added", { source });
        setDone(`Booked ${formatDay(slot!.date, true)}, ${formatTime12(slot!.time)}.`);
        setName(""); setPhone(""); setSlot(null); setServiceId(""); setDoctorId(""); setErrors({});
        nameRef.current?.focus();
        return;
      }
      if (res.reason === "slot_taken") {
        setErrors({ slot: "That time was just taken. Choose another." });
        setSlot(null);
        setRefresh((n) => n + 1);
      } else if (/mobile|email/i.test(res.message)) setErrors({ phone: res.message });
      else if (/doctor|service/i.test(res.message) && !/time/i.test(res.message)) setErrors({ form: res.message });
      else if (res.reason === "invalid") { setErrors({ slot: res.message }); setSlot(null); setRefresh((n) => n + 1); }
      else setErrors({ form: res.message });
    });
  }

  if (!open) {
    return (
      <div className="a-adm-add">
        {done && <p role="status" className="a-notice">{done}</p>}
        <button ref={toggle} className="a-btn" aria-expanded="false" aria-controls={`${uid}-form`} onClick={() => setOpen(true)}>Add walk-in or phone booking</button>
      </div>
    );
  }

  return (
    <form
      id={`${uid}-form`}
      className="a-adm-panel a-adm-walkin"
      onSubmit={submit}
      noValidate
      aria-labelledby={`${uid}-title`}
      onKeyDown={(e) => { if (e.key === "Escape") { setOpen(false); requestAnimationFrame(() => toggle.current?.focus()); } }}
    >
      <h2 id={`${uid}-title`}>Add walk-in or phone booking</h2>
      {done && <p role="status" className="a-notice">{done}</p>}
      <div className="a-adm-grid">
        <div className="a-field">
          <label htmlFor={`${uid}-name`}>Patient name</label>
          <input ref={nameRef} id={`${uid}-name`} className="a-input" autoComplete="off" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name || undefined} aria-describedby={desc("name")} />
          {errors.name && <p id={err("name")} role="alert" className="a-errtext">{errors.name}</p>}
        </div>
        <div className="a-field">
          <label htmlFor={`${uid}-phone`}>Mobile number</label>
          <input id={`${uid}-phone`} className="a-input a-num" type="tel" inputMode="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors.phone || undefined} aria-describedby={desc("phone")} />
          {errors.phone && <p id={err("phone")} role="alert" className="a-errtext">{errors.phone}</p>}
        </div>
      </div>
      <fieldset className="a-fieldset">
        <legend className="a-label">How was it booked?</legend>
        <ul className="a-adm-chips">
          {([["walk_in", "Walk-in"], ["phone", "Phone"]] as const).map(([v, l]) => (
            <li key={v}><button type="button" className="a-chip" aria-pressed={source === v} onClick={() => setSource(v)}>{l}</button></li>
          ))}
        </ul>
      </fieldset>
      <div className="a-adm-grid">
        <div className="a-field">
          <label htmlFor={`${uid}-doctor`}>Doctor</label>
          <select id={`${uid}-doctor`} className="a-input" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setServiceId(""); setSlot(null); }} aria-invalid={!!errors.doctor || undefined} aria-describedby={desc("doctor")}>
            <option value="">Choose a doctor</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          {errors.doctor && <p id={err("doctor")} role="alert" className="a-errtext">{errors.doctor}</p>}
        </div>
        <div className="a-field">
          <label htmlFor={`${uid}-service`}>Service</label>
          <select id={`${uid}-service`} className="a-input" value={serviceId} disabled={!doctor} onChange={(e) => { setServiceId(e.target.value); setSlot(null); }} aria-invalid={!!errors.service || undefined} aria-describedby={desc("service")}>
            <option value="">Choose a service</option>
            {doctor?.services.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          {errors.service && <p id={err("service")} role="alert" className="a-errtext">{errors.service}</p>}
        </div>
      </div>
      <SlotPicker query={doctorId && serviceId ? { doctorId, serviceId } : null} value={slot} onChange={(s) => { setSlot(s); setErrors((x) => ({ ...x, slot: undefined })); }} refreshKey={refresh} describedBy={desc("slot")} invalid={!!errors.slot} />
      {errors.slot && <p id={err("slot")} role="alert" className="a-errtext">{errors.slot}</p>}
      <div className="a-adm-actions">
        <button className="a-btn" disabled={pending}>{pending ? "Booking…" : "Book appointment"}</button>
        <button type="button" className="a-btn a-btn-ghost" onClick={() => { setOpen(false); requestAnimationFrame(() => toggle.current?.focus()); }}>Close</button>
      </div>
    </form>
  );
}
