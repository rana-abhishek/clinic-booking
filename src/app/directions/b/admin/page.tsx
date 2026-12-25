import { groupToday, statusLabel, todayLabel, totalsToday, type ApptStatus } from "@/data/clinic";

const order: ApptStatus[] = ["booked", "completed", "cancelled", "no-show"];
const dot: Record<ApptStatus, string> = {
  booked: "bg-acc-b",
  completed: "bg-neutral-900",
  cancelled: "border-2 border-neutral-500 bg-white",
  "no-show": "bg-neutral-400",
};

export default function Admin() {
  const t = totalsToday();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-b-head text-[2.6rem] font-extrabold leading-none md:text-[3.6rem]">Today</h1>
          <p className="mt-1 text-[1.2rem]">{todayLabel}</p>
        </div>
        <dl className="grid grid-cols-4 divide-x-2 divide-neutral-900 border-2 border-neutral-900 text-center">
          {order.map((s) => (
            <div key={s} className="px-4 py-2 sm:px-6">
              <dd className="font-b-head text-[2rem] font-extrabold leading-none tabular-nums">{t[s]}</dd>
              <dt className="text-[14px] font-semibold">{statusLabel[s]}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-8 flex snap-x gap-5 overflow-x-auto pb-4 xl:grid xl:grid-cols-4 xl:overflow-visible">
        {groupToday().map(({ doctor, list, counts, off }) => (
          <section key={doctor.id} aria-labelledby={`d-${doctor.id}`} className="w-[17rem] shrink-0 snap-start border-t-4 border-acc-b xl:w-auto">
            <h2 id={`d-${doctor.id}`} className="pt-2 font-b-head text-[1.3rem] font-bold leading-tight">{doctor.name}</h2>
            <p className="text-[14px] text-neutral-700">{doctor.role}</p>
            <p className="mt-2 flex flex-wrap gap-x-3 text-[14px] font-semibold tabular-nums">
              {order.map((s) => <span key={s}>{counts[s]} {statusLabel[s].toLowerCase()}</span>)}
            </p>
            {off ? (
              <p className="mt-4 text-neutral-700">Not in today.</p>
            ) : (
              <ul className="mt-3 divide-y divide-neutral-300 border-y border-neutral-300">
                {list.map((a) => (
                  <li key={a.time} className="py-2 text-[15px]">
                    <p className="flex justify-between gap-2"><span className="font-bold tabular-nums">{a.time}</span>
                      <span className="flex items-center gap-1.5"><span aria-hidden className={`inline-block h-3 w-3 rounded-full ${dot[a.status]}`} />{statusLabel[a.status]}</span></p>
                    <p>{a.patient}<span className="block text-neutral-600">{a.service}</span></p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
