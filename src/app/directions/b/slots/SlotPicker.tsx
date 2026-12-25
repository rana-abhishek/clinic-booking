"use client";

import { days, rupees, services } from "@/data/clinic";
import { Radio } from "@/lib/Radio";
import { usePicker } from "@/lib/usePicker";

const tile = "border-2 border-neutral-800 p-4 hover:bg-[#f1f8f3] peer-checked:border-acc-b peer-checked:bg-acc-b peer-checked:text-white peer-disabled:border-dashed peer-disabled:border-neutral-400 peer-disabled:bg-neutral-100 peer-disabled:text-neutral-500 peer-disabled:hover:bg-neutral-100";
const time = "border-2 border-neutral-800 px-2 py-3 text-center text-[1.1rem] font-bold tabular-nums peer-checked:border-acc-b peer-checked:bg-acc-b peer-checked:text-white peer-disabled:border-dashed peer-disabled:border-neutral-400 peer-disabled:bg-neutral-100 peer-disabled:font-normal peer-disabled:text-neutral-500 peer-disabled:line-through";

function Sec({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-9 min-w-0">
      <legend className="font-b-head text-[1.7rem] font-bold">{title}</legend>
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

export function SlotPicker() {
  const p = usePicker();
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (p.ready) p.confirm(); }} className="grid gap-10 lg:grid-cols-[1fr_21rem]">
      <div>
        <Sec title="Service">
          <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
            {services.map((s) => (
              <Radio key={s.id} name="service" value={s.id} checked={p.service?.id === s.id} onChange={p.pickService} box={tile}>
                <span className="block text-[1.1rem] font-bold leading-tight">{s.name}</span>
                <span className="mt-1 block tabular-nums">{rupees(s.fee)}, {s.minutes} min</span>
              </Radio>
            ))}
          </div>
        </Sec>
        <Sec title="Doctor">
          {p.service ? (
            <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
              {p.offering.map((d) => (
                <Radio key={d.id} name="doctor" value={d.id} checked={p.doctor?.id === d.id} onChange={(v) => p.pickDoctor(v as typeof d.id)} box={tile}>
                  <span className="block text-[1.1rem] font-bold leading-tight">{d.name}</span>
                  <span className="block text-[15px]">{d.role}</span>
                </Radio>
              ))}
            </div>
          ) : <p className="text-neutral-600">Pick a service to see doctors.</p>}
        </Sec>
        <Sec title="Day">
          {p.doctor ? (
            <div role="radiogroup" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {days.map((d) => {
                const st = p.dayStateFor(d.id);
                return (
                  <Radio key={d.id} name="day" value={d.id} checked={p.dayId === d.id} disabled={st !== "open"} onChange={p.pickDay} box={`${tile} text-center !p-2`}>
                    <span className="block text-[15px]">{d.short}</span>
                    <span className="block font-b-head text-[1.8rem] font-bold leading-none">{d.day}</span>
                    <span className="block text-[14px]">{st === "full" ? "Full" : st === "off" ? "Not in" : d.month}</span>
                  </Radio>
                );
              })}
            </div>
          ) : <p className="text-neutral-600">Pick a doctor to see days.</p>}
        </Sec>
        <Sec title="Time">
          {p.dayId ? (
            <>
              <div role="radiogroup" aria-label="Times" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {p.slots.map((s) => (
                  <Radio key={s.time} name="time" value={s.time} checked={p.time === s.time} disabled={s.taken} onChange={p.pickTime} box={time}>
                    {s.time}{s.taken && <span className="sr-only"> (taken)</span>}
                  </Radio>
                ))}
              </div>
              <p className="mt-3 text-[15px]">Greyed, crossed-out times are taken.</p>
            </>
          ) : <p className="text-neutral-600">Pick a day to see times.</p>}
        </Sec>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start" aria-live="polite" aria-label="Your visit">
        <div className="border-t-4 border-acc-b bg-[#f1f8f3] p-5">
          <h2 className="font-b-head text-[1.6rem] font-bold">Your visit</h2>
          <dl className="mt-3 space-y-2">
            {[["Service", p.service?.name], ["Doctor", p.doctor?.name], ["Day", days.find((d) => d.id === p.dayId)?.long], ["Time", p.time]].map(([k, v]) => (
              <div key={k}><dt className="text-[14px] text-neutral-700">{k}</dt><dd className="font-bold">{v ?? "Not chosen yet"}</dd></div>
            ))}
          </dl>
          <p className="mt-4 border-t border-neutral-400 pt-3 text-[1.2rem] font-bold tabular-nums">
            {p.service ? rupees(p.service.fee) : "₹0"} <span className="text-[15px] font-normal">pay at clinic</span>
          </p>
          {p.confirmed ? (
            <p className="mt-4 font-bold text-acc-b">Slot held (demo). Nothing was sent.</p>
          ) : (
            <button type="submit" disabled={!p.ready} className="mt-4 w-full bg-acc-b px-4 py-4 text-[1.1rem] font-bold text-white disabled:bg-neutral-300 disabled:text-neutral-700">
              Hold this slot
            </button>
          )}
        </div>
      </aside>
    </form>
  );
}
