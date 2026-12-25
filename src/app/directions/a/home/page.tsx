import Link from "next/link";
import { clinic, doctors, rupees, services } from "@/data/clinic";

export default function Home() {
  return (
    <div className="grid gap-12 lg:grid-cols-[17rem_1fr] lg:gap-16">
      <div className="lg:col-start-2">
        <h1 className="font-a-head text-[2.44rem] font-semibold leading-[1.15] text-balance">
          See a doctor at Tulsi Court Clinic
        </h1>
        <p className="mt-4 max-w-[34rem] text-[1.25rem] leading-relaxed">
          A general physician, a dentist, a skin doctor and a physiotherapist. Choose a time online and pay when you arrive.
        </p>
        <Link
          href="/directions/a/slots"
          className="mt-6 inline-block bg-acc-a px-6 py-3 text-[1.1rem] font-semibold text-white underline-offset-4 hover:underline"
        >
          Book a slot
        </Link>
      </div>

      <aside className="lg:col-start-1 lg:row-span-4 lg:row-start-1" aria-label="Visit details">
        <div className="lg:sticky lg:top-6 space-y-8 border-l-4 border-acc-a pl-5 text-[16px]">
          <section>
            <h2 className="font-a-head text-[1.25rem] font-semibold">Where we are</h2>
            <p className="mt-1">{clinic.address.map((l) => <span key={l} className="block">{l}</span>)}</p>
          </section>
          <section>
            <h2 className="font-a-head text-[1.25rem] font-semibold">Opening hours</h2>
            <dl className="mt-1 space-y-2">
              {clinic.timings.map((t) => (
                <div key={t.days}>
                  <dt className="font-semibold">{t.days}</dt>
                  <dd>{t.hours}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-neutral-700">{clinic.lunch}</p>
          </section>
          <section>
            <h2 className="font-a-head text-[1.25rem] font-semibold">Payment</h2>
            <p className="mt-1">{clinic.payNote}</p>
          </section>
        </div>
      </aside>

      <section className="lg:col-start-2" aria-labelledby="doctors">
        <h2 id="doctors" className="font-a-head text-[1.95rem] font-semibold">Our doctors</h2>
        <ul className="mt-4 divide-y divide-neutral-200 border-y border-neutral-200">
          {doctors.map((d) => (
            <li key={d.id} className="flex gap-4 py-5">
              <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-acc-a font-a-head text-lg font-semibold text-acc-a">
                {d.initials}
              </span>
              <div className="min-w-0">
                <h3 className="text-[1.25rem] font-semibold">{d.name}</h3>
                <p>{d.role}. {d.degree}.</p>
                <p className="text-[16px] text-neutral-700">{d.years} years in practice. Sees patients {d.days}.</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="lg:col-start-2" aria-labelledby="fees">
        <h2 id="fees" className="font-a-head text-[1.95rem] font-semibold">Fees</h2>
        <table className="mt-4 w-full text-left">
          <caption className="sr-only">Fee for each service</caption>
          <thead>
            <tr className="border-b-2 border-neutral-800 text-[16px]">
              <th scope="col" className="py-2 font-semibold">Service</th>
              <th scope="col" className="py-2 text-right font-semibold">Fee</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id} className="border-b border-neutral-200">
                <th scope="row" className="py-3 pr-4 font-normal">{s.name}<span className="block text-[15px] text-neutral-600">{s.minutes} minutes</span></th>
                <td className="py-3 text-right font-semibold tabular-nums">{rupees(s.fee)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="lg:col-start-2" aria-labelledby="bring">
        <h2 id="bring" className="font-a-head text-[1.95rem] font-semibold">What to bring</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          {clinic.bring.map((b) => <li key={b}>{b}</li>)}
        </ul>
        <p className="mt-6">
          Ready? <Link href="/directions/a/slots" className="font-semibold text-acc-a underline underline-offset-4">Choose a time</Link>.
        </p>
      </section>
    </div>
  );
}
