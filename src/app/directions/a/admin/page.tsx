import { groupToday, statusLabel, todayLabel, totalsToday, type ApptStatus } from "@/data/clinic";

const order: ApptStatus[] = ["booked", "completed", "cancelled", "no-show"];
const mark: Record<ApptStatus, string> = {
  booked: "border-acc-a text-acc-a",
  completed: "border-neutral-800 bg-neutral-800 text-white",
  cancelled: "border-neutral-400 text-neutral-600 line-through",
  "no-show": "border-neutral-800 border-dashed text-neutral-900",
};

export default function Admin() {
  const t = totalsToday();
  return (
    <div>
      <h1 className="font-a-head text-[2.44rem] font-semibold leading-[1.15]">Today</h1>
      <p className="mt-1 text-[1.25rem]">{todayLabel}</p>
      <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-y border-neutral-300 py-3">
        {order.map((s) => (
          <div key={s} className="flex items-baseline gap-2">
            <dt className="text-[16px]">{statusLabel[s]}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{t[s]}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 space-y-10">
        {groupToday().map(({ doctor, list, counts, off }) => (
          <section key={doctor.id} aria-labelledby={`d-${doctor.id}`}>
            <h2 id={`d-${doctor.id}`} className="font-a-head text-[1.56rem] font-semibold">
              {doctor.name} <span className="text-[1rem] font-normal text-neutral-600">{doctor.role}</span>
            </h2>
            <p className="text-[15px] text-neutral-700">
              {off ? "Not in today." : order.map((s) => `${counts[s]} ${statusLabel[s].toLowerCase()}`).join(", ") + "."}
            </p>
            {!off && (
              <table className="mt-2 w-full text-left text-[16px]">
                <caption className="sr-only">Appointments for {doctor.name}</caption>
                <thead>
                  <tr className="border-b-2 border-neutral-800">
                    <th scope="col" className="py-1.5 pr-3 font-semibold">Time</th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">Patient</th>
                    <th scope="col" className="hidden py-1.5 pr-3 font-semibold sm:table-cell">Service</th>
                    <th scope="col" className="py-1.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => (
                    <tr key={a.time} className="border-b border-neutral-200">
                      <td className="whitespace-nowrap py-2 pr-3 tabular-nums">{a.time}</td>
                      <td className="py-2 pr-3">{a.patient}</td>
                      <td className="hidden py-2 pr-3 sm:table-cell">{a.service}</td>
                      <td className="py-2 text-right"><span className={`inline-block border-2 px-2 text-[14px] ${mark[a.status]}`}>{statusLabel[a.status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
