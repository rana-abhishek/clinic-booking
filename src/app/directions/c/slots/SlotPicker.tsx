"use client";

import { days, rupees, services } from "@/data/clinic";
import { Radio } from "@/lib/Radio";
import { usePicker } from "@/lib/usePicker";

const item = "border border-neutral-400 px-3 py-2 peer-checked:border-acc-c peer-checked:bg-acc-c peer-checked:text-white peer-disabled:bg-[repeating-linear-gradient(135deg,#f3f3f3,#f3f3f3_6px,#e4e4e4_6px,#e4e4e4_7px)] peer-disabled:text-neutral-600";
const cell = `${item} text-center tabular-nums`;

export function SlotPicker() {
  const p = usePicker();
  const day = days.find((d) => d.id === p.dayId);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (p.ready) p.confirm(); }} className="mt-4 grid gap-6 lg:grid-cols-[17rem_1fr]">
      <div className="space-y-5">
        <fieldset>
          <legend className="font-c-head text-[1.2rem] font-bold">Service</legend>
          <div role="radiogroup" className="mt-2 space-y-1">
            {services.map((s) => (
              <Radio key={s.id} name="service" value={s.id} checked={p.service?.id === s.id} onChange={p.pickService} box={item}>
                <span className="flex justify-between gap-2 text-[15px]"><span>{s.name}</span><span className="font-bold tabular-nums">{rupees(s.fee)}</span></span>
              </Radio>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-c-head text-[1.2rem] font-bold">Doctor</legend>
          {p.service ? (
            <div role="radiogroup" className="mt-2 space-y-1">
              {p.offering.map((d) => (
                <Radio key={d.id} name="doctor" value={d.id} checked={p.doctor?.id === d.id} onChange={(v) => p.pickDoctor(v as typeof d.id)} box={item}>
                  <span className="block text-[15px] font-bold">{d.name}</span><span className="block text-[14px]">{d.role}</span>
                </Radio>
              ))}
            </div>
          ) : <p className="mt-2 text-neutral-600">Pick a service first.</p>}
        </fieldset>
      </div>

      <div className="min-w-0 space-y-5">
        <fieldset>
          <legend className="font-c-head text-[1.2rem] font-bold">Day</legend>
          {p.doctor ? (
            <div role="radiogroup" className="mt-2 grid grid-cols-3 gap-1 sm:grid-cols-6">
              {days.map((d) => {
                const st = p.dayStateFor(d.id);
                return (
                  <Radio key={d.id} name="day" value={d.id} checked={p.dayId === d.id} disabled={st !== "open"} onChange={p.pickDay} box={cell}>
                    <span className="block text-[14px]">{d.short}</span><span className="block font-c-head text-[1.2rem] font-bold leading-none">{d.day} {d.month}</span>
                    <span className="block text-[13px]">{st === "full" ? "Full" : st === "off" ? "Not in" : "Free slots"}</span>
                  </Radio>
                );
              })}
            </div>
          ) : <p className="mt-2 text-neutral-600">Pick a doctor first.</p>}
        </fieldset>

        <fieldset>
          <legend className="font-c-head text-[1.2rem] font-bold">Time</legend>
          {p.dayId ? (
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              {(["Morning", "Afternoon"] as const).map((sess) => {
                const list = p.slots.filter((s) => s.session === sess);
                return (
                  <div key={sess}>
                    <p className="mb-1 border-b border-[#14282a] text-[14px] font-semibold">{sess}</p>
                    {list.length ? (
                      <div role="radiogroup" aria-label={`${sess} times`} className="grid grid-cols-2 gap-1">
                        {list.map((s) => (
                          <Radio key={s.time} name="time" value={s.time} checked={p.time === s.time} disabled={s.taken} onChange={p.pickTime} box={`${cell} !py-1.5`}>
                            {s.time}{s.taken && <span className="sr-only"> (taken)</span>}
                          </Radio>
                        ))}
                      </div>
                    ) : <p className="text-[14px] text-neutral-600">No afternoon slots on Saturday.</p>}
                  </div>
                );
              })}
            </div>
          ) : <p className="mt-2 text-neutral-600">Pick a day first.</p>}
          <p className="mt-2 text-[13px] text-neutral-700">Hatched times are taken.</p>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#14282a] bg-[#e8f3f1] p-3" aria-live="polite">
          <p className="min-w-0 text-[15px]">
            {p.confirmed
              ? <strong>Slot held (demo). Nothing was sent. Pay {p.service && rupees(p.service.fee)} at the clinic.</strong>
              : p.ready ? <><strong>{p.service?.name}</strong> with {p.doctor?.name}, {day?.long}, {p.time}. {p.service && rupees(p.service.fee)}, pay at clinic.</> : "Choose service, doctor, day and time."}
          </p>
          {!p.confirmed && <button type="submit" disabled={!p.ready} className="bg-acc-c px-5 py-2 font-semibold text-white disabled:bg-neutral-300 disabled:text-neutral-700">Hold this slot</button>}
        </div>
      </div>
    </form>
  );
}
