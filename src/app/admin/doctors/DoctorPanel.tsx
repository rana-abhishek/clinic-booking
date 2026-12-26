"use client";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { trackEvent } from "@/lib/analytics";
import { formatDay, formatTime12, WEEKDAYS } from "@/lib/format";
import type { WeeklyHours } from "@/lib/slots";
import { istTime } from "@/lib/time";
import { adminAddDayOff, adminRemoveDayOff, adminSaveService, adminSaveWeeklyHours } from "../actions";

export type ServiceData = { id: string; name: string; durationMinutes: number; feeRupees: number; offeredBy: string[] };
export type DoctorData = {
  id: string; name: string; speciality: string; active: boolean; hours: WeeklyHours[];
  services: ServiceData[]; daysOff: { date: string; note: string | null }[];
};

export function DoctorPanel({ doctor, today }: { doctor: DoctorData; today: string }) {
  return (
    <section aria-labelledby={`d-${doctor.id}`} className="a-adm-doctor">
      <h2 id={`d-${doctor.id}`}>{doctor.name} <small className="a-muted">{doctor.speciality}{doctor.active ? "" : " · inactive"}</small></h2>
      <div className="a-adm-split">
        <div>
          <h3>Services and fees</h3>
          <ul className="a-adm-rows">
            {doctor.services.map((s) => <li key={s.id} className="a-adm-row"><ServiceForm doctorId={doctor.id} doctorName={doctor.name} service={s} /></li>)}
            <li className="a-adm-row"><ServiceForm doctorId={doctor.id} doctorName={doctor.name} /></li>
          </ul>
        </div>
        <div>
          <h3>Weekly hours</h3>
          <HoursForm doctor={doctor} />
        </div>
      </div>
      <h3>Days off</h3>
      <DaysOff doctor={doctor} today={today} />
    </section>
  );
}

/** Status line shared by the forms: success as role=status, failure as role=alert linked to the form by aria-describedby. */
function Msg({ id, ok, error }: { id: string; ok: string; error: string }) {
  return error
    ? <p id={id} role="alert" className="a-errtext">{error}</p>
    : <p id={id} role="status" className="a-muted">{ok}</p>;
}

function ServiceForm({ doctorId, doctorName, service }: { doctorId: string; doctorName?: string; service?: ServiceData }) {
  const uid = useId();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [key, setKey] = useState(0);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const duration = Number(f.get("duration"));
    const fee = Number(f.get("fee"));
    setError(""); setOk("");
    start(async () => {
      const res = await adminSaveService({
        originalName: service?.name, name: String(f.get("name") ?? ""), durationMinutes: duration, feeRupees: fee,
        doctorIds: service ? service.offeredBy : [doctorId],
      });
      if (res.ok) {
        trackEvent("admin_service_saved", { is_new: !service });
        setOk(service ? "Saved." : "Service added.");
        if (!service) setKey((k) => k + 1);
      } else setError(res.message);
    });
  }

  const shared = service && service.offeredBy.length > 1;
  return (
    <form key={key} onSubmit={submit} aria-label={service ? `Edit ${service.name} (${doctorName ?? doctorId})` : `Add a service for ${doctorName ?? doctorId}`} className="a-adm-svc">
      <div className="a-field">
        <label htmlFor={`${uid}-n`}>{service ? "Service" : "New service"}</label>
        <input id={`${uid}-n`} name="name" className="a-input" required maxLength={80} defaultValue={service?.name} aria-describedby={`${uid}-m`} />
      </div>
      <div className="a-field">
        <label htmlFor={`${uid}-d`}>Slot length (minutes)</label>
        <input id={`${uid}-d`} name="duration" type="number" inputMode="numeric" min={5} max={120} step={1} required className="a-input a-num" defaultValue={service?.durationMinutes ?? 20} aria-describedby={`${uid}-m`} />
      </div>
      <div className="a-field">
        <label htmlFor={`${uid}-f`}>Fee (₹)</label>
        <input id={`${uid}-f`} name="fee" type="number" inputMode="numeric" min={0} max={100000} step={1} required className="a-input a-num" defaultValue={service?.feeRupees ?? 500} aria-describedby={`${uid}-m`} />
      </div>
      <div className="a-adm-actions">
        <button className="a-btn a-btn-sm" disabled={pending}>{service ? "Save" : "Add service"}</button>
      </div>
      {shared && <p className="a-hint">Also offered by other doctors: changes apply to all of them.</p>}
      <Msg id={`${uid}-m`} ok={ok} error={error} />
    </form>
  );
}

const DAYS = [1, 2, 3, 4, 5, 6, 0] as const; // Monday first

function HoursForm({ doctor }: { doctor: DoctorData }) {
  const uid = useId();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const hours: WeeklyHours[] = [];
    for (const wd of DAYS) {
      if (f.get(`open-${wd}`) !== "on") continue;
      const lunchStart = String(f.get(`ls-${wd}`) ?? "");
      const lunchEnd = String(f.get(`le-${wd}`) ?? "");
      hours.push({ weekday: wd, start: String(f.get(`s-${wd}`)), end: String(f.get(`e-${wd}`)), lunchStart: lunchStart || null, lunchEnd: lunchEnd || null });
    }
    setError(""); setOk("");
    start(async () => {
      const res = await adminSaveWeeklyHours(doctor.id, hours);
      if (res.ok) { trackEvent("admin_hours_saved"); setOk("Hours saved."); } else setError(res.message);
    });
  }

  return (
    <form onSubmit={submit} aria-label={`Weekly hours for ${doctor.name}`}>
      <ul className="a-adm-hours">
        {DAYS.map((wd) => {
          const h = doctor.hours.find((x) => x.weekday === wd);
          const id = `${uid}-${wd}`;
          return (
            <li key={wd} className="a-adm-hday">
              <label className="a-adm-open" htmlFor={`${id}-open`}>
                <input id={`${id}-open`} type="checkbox" name={`open-${wd}`} defaultChecked={!!h} aria-describedby={`${uid}-m`} />
                <span>{WEEKDAYS[wd]}</span>
              </label>
              <div className="a-adm-times">
                <TimeField id={`${id}-s`} name={`s-${wd}`} label="Opens" value={h?.start ?? "09:00"} desc={`${uid}-m`} />
                <TimeField id={`${id}-e`} name={`e-${wd}`} label="Closes" value={h?.end ?? "17:00"} desc={`${uid}-m`} />
                <TimeField id={`${id}-ls`} name={`ls-${wd}`} label="Lunch from" value={h?.lunchStart ?? ""} optional desc={`${uid}-m`} />
                <TimeField id={`${id}-le`} name={`le-${wd}`} label="Lunch to" value={h?.lunchEnd ?? ""} optional desc={`${uid}-m`} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="a-hint">Untick a day to close it. Leave lunch empty for no break. Existing appointments are not moved.</p>
      <div className="a-adm-actions"><button className="a-btn a-btn-sm" disabled={pending}>Save hours</button></div>
      <Msg id={`${uid}-m`} ok={ok} error={error} />
    </form>
  );
}

function TimeField({ id, name, label, value, optional, desc }: { id: string; name: string; label: string; value: string; optional?: boolean; desc: string }) {
  return (
    <div className="a-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={name} type="time" className="a-input a-num" defaultValue={value} required={!optional} aria-describedby={desc} />
    </div>
  );
}

type Affected = { id: string; start: Date; patientName: string; serviceName: string }[];

function DaysOff({ doctor, today }: { doctor: DoctorData; today: string }) {
  const uid = useId();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [affected, setAffected] = useState<{ date: string; list: Affected } | null>(null);

  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const date = String(f.get("date") ?? "");
    setError(""); setOk(""); setAffected(null);
    start(async () => {
      const res = await adminAddDayOff({ doctorId: doctor.id, date, note: String(f.get("note") ?? "") });
      if (res.ok) {
        trackEvent("admin_day_off_added", { affected_count: res.affected.length });
        setOk(`${formatDay(date, true)} blocked. Patients can no longer book it.`);
        if (res.affected.length) setAffected({ date, list: res.affected });
        form.reset();
      } else setError(res.message);
    });
  }

  function remove(date: string) {
    setError(""); setOk(""); setAffected(null);
    start(async () => {
      const res = await adminRemoveDayOff({ doctorId: doctor.id, date });
      if (res.ok) { trackEvent("admin_day_off_removed"); setOk(`${formatDay(date, true)} is open again.`); } else setError(res.message);
    });
  }

  return (
    <div>
      {doctor.daysOff.length === 0 ? <p className="a-muted">No upcoming days off.</p> : (
        <ul className="a-adm-rows">
          {doctor.daysOff.map((o) => (
            <li key={o.date} className="a-adm-row a-adm-offrow">
              <span><strong className="a-num">{formatDay(o.date, true)}</strong>{o.note && <span className="a-muted"> · {o.note}</span>}</span>
              <button className="a-btn a-btn-ghost a-btn-sm" disabled={pending} onClick={() => remove(o.date)} aria-label={`Remove day off ${formatDay(o.date, true)}`}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} aria-label={`Add a day off for ${doctor.name}`} className="a-adm-offform">
        <div className="a-field">
          <label htmlFor={`${uid}-date`}>Date</label>
          <input id={`${uid}-date`} name="date" type="date" min={today} required className="a-input a-num" aria-describedby={`${uid}-m`} />
        </div>
        <div className="a-field">
          <label htmlFor={`${uid}-note`}>Note (optional)</label>
          <input id={`${uid}-note`} name="note" className="a-input" maxLength={200} aria-describedby={`${uid}-m`} />
        </div>
        <div className="a-adm-actions"><button className="a-btn a-btn-sm" disabled={pending}>Add day off</button></div>
      </form>
      <Msg id={`${uid}-m`} ok={ok} error={error} />
      {affected && (
        <div className="a-alert" role="alert">
          <strong>{affected.list.length} booked appointment{affected.list.length === 1 ? "" : "s"} on {formatDay(affected.date, true)} {affected.list.length === 1 ? "is still booked" : "are still booked"}.</strong>
          <p>They were not cancelled. Call these patients to move or cancel them.</p>
          <ul>
            {affected.list.map((a) => (
              <li key={a.id}><span className="a-num">{formatTime12(istTime(new Date(a.start)))}</span> · {a.patientName} · {a.serviceName}</li>
            ))}
          </ul>
          <Link className="a-link" prefetch={false} href={`/admin/appointments?doctor=${doctor.id}&status=booked&from=${affected.date}&to=${affected.date}`}>Open these in Appointments</Link>
        </div>
      )}
    </div>
  );
}
