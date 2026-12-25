import type { Metadata } from "next";
import { DOCTORS, SCHEDULE } from "../../_shared/data";
import { StatusShape } from "../_components/Art";

export const metadata: Metadata = { title: { absolute: "Front desk schedule · Tulsi Court Clinic" }, description: "Today's schedule for the front desk at Tulsi Court Clinic." };

const lane = ["t-sage", "t-apricot", "t-ink", "t-terra"];
const times = [...new Set(SCHEDULE.map((s) => s.time))];

export default function AdminPage() {
  return (
    <div className="c-wrap c-pagehead">
      <p className="c-eyebrow c-muted">Front desk</p>
      <h1 className="c-h1" style={{ fontSize: "clamp(2.8rem, 8vw, 5.5rem)", marginTop: "0.6rem" }}>Mon, 28 Dec</h1>
      <p className="c-key" aria-label="Status key">
        <span className="c-status"><StatusShape status="Booked" />Booked</span>
        <span className="c-status"><StatusShape status="Arrived" />Arrived</span>
        <span className="c-status"><StatusShape status="Free" />Free</span>
        <span className="c-status"><StatusShape status="Cancelled" />Cancelled</span>
      </p>
      <div className="c-agenda" role="list" aria-label="Day schedule">
        <div className="c-lanes-head" aria-hidden="true">
          <div />
          {DOCTORS.map((d, i) => <div key={d.id}><span className={`c-sw ${lane[i]}`} />{d.initials}</div>)}
        </div>
        <p className="c-lanes-legend" aria-hidden="true">
          {DOCTORS.map((d, i) => <span key={d.id}><span className={`c-sw ${lane[i]}`} />{d.name}</span>)}
        </p>
        {times.map((t) => (
          <div className="c-slotrow" role="listitem" key={t}>
            <span className="c-time">{t}</span>
            {SCHEDULE.filter((s) => s.time === t).map((s) => {
              const i = DOCTORS.findIndex((d) => d.name === s.doctor);
              const free = s.status === "Free";
              return (
                <div key={s.doctor + t} className={`c-ev ${free ? "c-ev-free" : lane[i]}`} style={{ gridColumn: i + 2 }}>
                  <b className={s.status === "Cancelled" ? "c-ev-drop" : undefined}>{free ? "Open slot" : s.patient}</b>
                  {!free && <span>{s.service}</span>}
                  <span className="c-status" style={{ fontSize: "0.9rem" }}><StatusShape status={s.status} />{s.status}<span className="c-sr">, {s.doctor}</span></span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
