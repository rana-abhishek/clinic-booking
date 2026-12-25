import Link from "next/link";
import { clinic, doctors, rupees, services } from "@/data/clinic";

const weekdays = [["Mon", 1], ["Tue", 2], ["Wed", 3], ["Thu", 4], ["Fri", 5], ["Sat", 6]] as const;

export default function Home() {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-c-head text-[1.73rem] font-bold leading-tight md:text-[2.07rem]">Tulsi Court Clinic: who is in, and when</h1>
          <p className="mt-1 max-w-[40rem]">Find your doctor on the weekly timetable, then book a slot. Fees are paid at the clinic.</p>
        </div>
        <Link href="/directions/c/slots" className="bg-acc-c px-5 py-2.5 font-semibold text-white hover:bg-[#0b5d56]">Book a slot</Link>
      </div>

      <section aria-labelledby="week" className="mt-6">
        <h2 id="week" className="sr-only">Weekly timetable</h2>
        <div className="overflow-x-auto border-2 border-[#14282a]">
          <table className="w-full min-w-[40rem] border-collapse text-left text-[15px]">
            <caption className="border-b-2 border-[#14282a] bg-[#e8f3f1] px-3 py-2 text-left font-c-head font-bold">
              Week at a glance. Morning 9 am to 1 pm, afternoon 2 pm to 6 pm. Saturday mornings only.
            </caption>
            <thead>
              <tr className="border-b border-neutral-400">
                <th scope="col" className="px-3 py-2 font-semibold">Doctor</th>
                {weekdays.map(([d]) => <th key={d} scope="col" className="px-2 py-2 text-center font-semibold">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.id} className="border-b border-neutral-300">
                  <th scope="row" className="px-3 py-3 font-normal">
                    <span className="block font-c-head font-bold">{d.name}</span>
                    <span className="text-[14px] text-neutral-700">{d.role}</span>
                  </th>
                  {weekdays.map(([n, w]) => {
                    const works = d.works.includes(w);
                    const half = w === 6 && d.saturdayMorningOnly;
                    return (
                      <td key={n} className={`border-l border-neutral-300 px-2 py-3 text-center ${works ? "bg-[#e8f3f1] font-semibold text-acc-c" : "text-neutral-500"}`}>
                        {works ? (half ? "Morning" : "All day") : <span aria-label="Not in">&ndash;</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <th scope="row" className="px-3 py-2 font-normal text-neutral-700">Lunch</th>
                <td colSpan={6} className="border-l border-neutral-300 px-3 py-2 text-neutral-700">{clinic.lunch} Closed on Sundays.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-8 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="fees">
          <h2 id="fees" className="font-c-head text-[1.44rem] font-bold">Fees</h2>
          <table className="mt-2 w-full text-left text-[15px]">
            <caption className="sr-only">Fee for each service</caption>
            <thead><tr className="border-b-2 border-[#14282a]"><th scope="col" className="py-1.5 font-semibold">Service</th><th scope="col" className="py-1.5 font-semibold">With</th><th scope="col" className="py-1.5 text-right font-semibold">Fee</th></tr></thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} className="border-b border-neutral-300">
                  <th scope="row" className="py-1.5 pr-2 font-normal">{s.name}</th>
                  <td className="py-1.5 pr-2 text-neutral-700">{s.doctorIds.length > 1 ? "Any doctor" : doctors.find((d) => d.id === s.doctorIds[0])?.role}</td>
                  <td className="py-1.5 text-right font-bold tabular-nums">{rupees(s.fee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <div className="space-y-6">
          <section aria-labelledby="bring">
            <h2 id="bring" className="font-c-head text-[1.44rem] font-bold">What to bring</h2>
            <ul className="mt-2 list-disc space-y-0.5 pl-5">{clinic.bring.map((b) => <li key={b}>{b}</li>)}</ul>
          </section>
          <section aria-labelledby="find">
            <h2 id="find" className="font-c-head text-[1.44rem] font-bold">Address</h2>
            <p className="mt-2">{clinic.address.map((l) => <span key={l} className="block">{l}</span>)}</p>
            <p className="mt-2 font-semibold">{clinic.payNote}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
