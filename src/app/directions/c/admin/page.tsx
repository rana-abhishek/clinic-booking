import { doctors, groupToday, statusLabel, todayLabel, todaysAppointments, totalsToday, type ApptStatus } from "@/data/clinic";

const order: ApptStatus[] = ["booked", "completed", "cancelled", "no-show"];
const toMin = (t: string) => {
  const [hm = "", ap] = t.split(" ");
  const [h = 0, m = 0] = hm.split(":").map(Number);
  return ((h % 12) + (ap === "pm" ? 12 : 0)) * 60 + m;
};
const style: Record<ApptStatus, string> = {
  booked: "border-l-4 border-l-acc-c bg-white",
  completed: "border-l-4 border-l-neutral-800 bg-neutral-100 text-neutral-700",
  cancelled: "border-l-4 border-l-neutral-400 bg-white text-neutral-500 line-through",
  "no-show": "border-l-4 border-l-neutral-800 bg-[#fff7d6]",
};

export default function Admin() {
  const t = totalsToday();
  const times = [...new Set(todaysAppointments.map((a) => a.time))].sort((x, y) => toMin(x) - toMin(y));
  const groups = groupToday();
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-c-head text-[1.73rem] font-bold md:text-[2.07rem]">Today, {todayLabel}</h1>
        <p className="text-[15px] font-semibold tabular-nums">
          {order.map((s) => `${t[s]} ${statusLabel[s].toLowerCase()}`).join("  |  ")}
        </p>
      </div>
      <div className="relative mt-4 overflow-x-auto border-2 border-[#14282a]">
        <table className="w-full min-w-[44rem] border-collapse text-left text-[14px]">
          <caption className="sr-only">Today&rsquo;s appointments by time and doctor</caption>
          <thead>
            <tr className="border-b-2 border-[#14282a] bg-[#e8f3f1] align-bottom">
              <th scope="col" className="sticky left-0 w-20 bg-[#e8f3f1] px-2 py-2 font-semibold">Time</th>
              {groups.map(({ doctor, counts, off }) => (
                <th key={doctor.id} scope="col" className="border-l border-neutral-400 px-2 py-2 font-normal">
                  <span className="block font-c-head text-[16px] font-bold">{doctor.name}</span>
                  <span className="block">{off ? "Not in today" : order.map((s) => `${counts[s]} ${statusLabel[s].toLowerCase()}`).join(", ")}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {times.map((time) => (
              <tr key={time} className="border-b border-neutral-300">
                <th scope="row" className="sticky left-0 bg-white px-2 py-1.5 font-semibold tabular-nums">{time}</th>
                {doctors.map((d) => {
                  const a = todaysAppointments.find((x) => x.doctorId === d.id && x.time === time);
                  return (
                    <td key={d.id} className="border-l border-neutral-300 p-1 align-top">
                      {a && (
                        <p className={`px-2 py-1 ${style[a.status]}`}>
                          <span className="font-semibold">{a.patient}</span> <span className="whitespace-nowrap">({statusLabel[a.status]})</span>
                          <span className="block">{a.service}</span>
                        </p>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
