import Link from "next/link";
import { formatRupees, formatTime12, WEEKDAYS } from "@/lib/format";
import { getSql } from "@/server/db";
import { loadCatalog, type Doctor } from "@/server/clinic";
import { CLINIC } from "@/server/demo-data";

export const dynamic = "force-dynamic";

const TIMETABLE_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;
const BRING = [
  "Any earlier prescriptions or reports",
  "A list of the medicines you take now",
  "Your phone, so we can find your booking",
  "Cash, UPI or card to pay at the clinic",
];

function hoursLabel(d: Doctor, weekday: number) {
  const h = d.hours.find((x) => x.weekday === weekday);
  return h ? `${formatTime12(h.start)} to ${formatTime12(h.end)}` : null;
}

export default async function Home() {
  const doctors = await loadCatalog(getSql());
  const fees = doctors.flatMap((d) => d.services.map((s) => ({ doctor: d, service: s })));
  return (
    <div className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Clinic information" className="self-start bg-tint p-5 lg:sticky lg:top-4">
        <h1 className="font-heading text-2xl">{CLINIC.name}</h1>
        <address className="mt-3 not-italic">
          {CLINIC.address.map((l) => <span key={l} className="block">{l}</span>)}
        </address>
        <h2 className="mt-5 font-heading text-lg">Opening hours</h2>
        <dl className="mt-1">
          {CLINIC.hours.map((h) => (
            <div key={h.days} className="mt-2">
              <dt className="font-medium">{h.days}</dt>
              <dd className="text-secondary">{h.hours}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4"><strong>Lunch break:</strong> 1:00 pm to 2:00 pm</p>
        <p className="mt-2"><strong>Pay at clinic.</strong> Nothing to pay online.</p>
      </aside>

      <div className="min-w-0 space-y-12">
        <section aria-labelledby="intro">
          <h2 id="intro" className="font-heading text-3xl">See a doctor without the phone queue</h2>
          <p className="mt-3 text-secondary">Choose a service, a doctor and a time. It takes about a minute.</p>
          <Link href="/book" className="btn-primary mt-5 no-underline">Book an appointment</Link>
        </section>

        <section aria-labelledby="doctors">
          <h2 id="doctors" className="font-heading text-2xl">Our doctors</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {doctors.map((d) => (
              <li key={d.id} className="flex items-center gap-4 py-3">
                <span className="ring" aria-hidden="true">{d.initials}</span>
                <span><span className="block font-medium">{d.name}</span><span className="text-secondary">{d.speciality}</span></span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="fees">
          <h2 id="fees" className="font-heading text-2xl">Fees</h2>
          <div className="mt-4 overflow-x-auto" role="region" aria-label="Fees, scrollable" tabIndex={0}>
            <table className="w-full min-w-[28rem] text-left">
              <caption className="sr-only">Fee for each service, in rupees</caption>
              <thead><tr className="border-b-2 border-ink"><th scope="col" className="py-2 pr-3">Service</th><th scope="col" className="py-2 pr-3">Doctor</th><th scope="col" className="py-2 pr-3">Time</th><th scope="col" className="py-2 text-right">Fee</th></tr></thead>
              <tbody>
                {fees.map(({ doctor, service }) => (
                  <tr key={service.id} className="border-b border-line">
                    <th scope="row" className="py-2 pr-3 font-medium">{service.name}</th>
                    <td className="py-2 pr-3">{doctor.name}</td>
                    <td className="py-2 pr-3">{service.durationMinutes} min</td>
                    <td className="py-2 text-right">{formatRupees(service.feePaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-secondary">Pay at clinic by cash, UPI or card.</p>
        </section>

        <section aria-labelledby="bring">
          <h2 id="bring" className="font-heading text-2xl">What to bring</h2>
          <ul className="mt-4 list-disc space-y-1 pl-6">{BRING.map((b) => <li key={b}>{b}</li>)}</ul>
        </section>

        <section aria-labelledby="timetable">
          <h2 id="timetable" className="font-heading text-2xl">Weekly timetable</h2>
          <p className="mt-2 text-secondary">Who is in on which day. Special days off are shown when you book.</p>
          <div className="mt-4 overflow-x-auto" role="region" aria-label="Weekly timetable, scrollable" tabIndex={0}>
            <table className="w-full min-w-[34rem] text-left">
              <thead>
                <tr className="border-b-2 border-ink">
                  <th scope="col" className="py-2 pr-3">Day</th>
                  {doctors.map((d) => <th key={d.id} scope="col" className="py-2 pr-3">{d.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {TIMETABLE_DAYS.map((wd) => (
                  <tr key={wd} className="border-b border-line align-top">
                    <th scope="row" className="py-2 pr-3 font-medium">{WEEKDAYS[wd]}</th>
                    {doctors.map((d) => {
                      const label = hoursLabel(d, wd);
                      return <td key={d.id} className={`py-2 pr-3 ${label ? "" : "text-secondary"}`}>{label ?? "Not in"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
