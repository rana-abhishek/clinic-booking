"use client";

import { days, rupees, services } from "@/data/clinic";
import { Radio } from "@/lib/Radio";
import { usePicker } from "@/lib/usePicker";

const row = "border-b border-neutral-200 py-3 pl-4 pr-3 border-l-4 border-l-transparent peer-checked:border-l-acc-a peer-checked:bg-[#eef6f6] peer-checked:font-semibold peer-disabled:text-neutral-500";
const chip = "border-2 border-neutral-300 px-3 py-2 text-center tabular-nums peer-checked:border-acc-a peer-checked:bg-acc-a peer-checked:text-white peer-disabled:border-dashed peer-disabled:bg-neutral-100 peer-disabled:text-neutral-500 peer-disabled:line-through";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-10 min-w-0">
      <legend className="font-a-head text-[1.56rem] font-semibold">
        <span className="mr-2 text-acc-a">{n}.</span>{title}
      </legend>
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

export function SlotPicker() {
  const p = usePicker();
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (p.ready) p.confirm(); }}>
      <Step n={1} title="What do you need?">
        <div role="radiogroup" className="border-t border-neutral-200">
          {services.map((s) => (
            <Radio key={s.id} name="service" value={s.id} checked={p.service?.id === s.id} onChange={p.pickService} box={row}>
              <span className="flex justify-between gap-4"><span>{s.name}</span><span className="tabular-nums">{rupees(s.fee)}</span></span>
            </Radio>
          ))}
        </div>
      </Step>

      <Step n={2} title="Which doctor?">
        {p.service ? (
          <div role="radiogroup" className="border-t border-neutral-200">
            {p.offering.map((d) => (
              <Radio key={d.id} name="doctor" value={d.id} checked={p.doctor?.id === d.id} onChange={(v) => p.pickDoctor(v as typeof d.id)} box={row}>
                {d.name}<span className="block text-[15px] font-normal text-neutral-600">{d.role}. Works {d.days}.</span>
              </Radio>
            ))}
          </div>
        ) : <p className="text-neutral-600">Choose a service first.</p>}
      </Step>

      <Step n={3} title="Which day?">
        {p.doctor ? (
          <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {days.map((d) => {
              const st = p.dayStateFor(d.id);
              return (
                <Radio key={d.id} name="day" value={d.id} checked={p.dayId === d.id} disabled={st !== "open"} onChange={p.pickDay} box={chip}>
                  {d.short} {d.day} {d.month}
                  <span className="block text-[14px]">{st === "full" ? "Full" : st === "off" ? "Doctor not in" : "Open"}</span>
                </Radio>
              );
            })}
          </div>
        ) : <p className="text-neutral-600">Choose a doctor first.</p>}
      </Step>

      <Step n={4} title="Which time?">
        {p.dayId ? (
          <div className="space-y-5">
            {(["Morning", "Afternoon"] as const).map((sess) => {
              const list = p.slots.filter((s) => s.session === sess);
              if (!list.length) return null;
              return (
                <div key={sess}>
                  <p className="mb-2 font-semibold">{sess}</p>
                  <div role="radiogroup" aria-label={`${sess} times`} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {list.map((s) => (
                      <Radio key={s.time} name="time" value={s.time} checked={p.time === s.time} disabled={s.taken} onChange={p.pickTime} box={chip}>
                        {s.time}{s.taken && <span className="sr-only"> (taken)</span>}
                      </Radio>
                    ))}
                  </div>
                </div>
              );
            })}
            <p className="text-[15px] text-neutral-600">Crossed-out times are taken.</p>
          </div>
        ) : <p className="text-neutral-600">Choose a day first.</p>}
      </Step>

      <div className="sticky bottom-0 mt-10 border-t-2 border-acc-a bg-white py-4" aria-live="polite">
        {p.confirmed ? (
          <p className="text-[1.15rem] font-semibold text-acc-a">
            Slot held (demo). {p.service?.name} with {p.doctor?.name}, {p.time}. Pay {p.service && rupees(p.service.fee)} at the clinic.
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-[16px]">
              {p.ready ? `${p.service?.name}, ${p.doctor?.name}, ${p.dayId}, ${p.time}` : "Pick all four steps to continue."}
            </p>
            <button type="submit" disabled={!p.ready} className="bg-acc-a px-6 py-3 font-semibold text-white disabled:bg-neutral-300 disabled:text-neutral-700">
              Hold this slot
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
