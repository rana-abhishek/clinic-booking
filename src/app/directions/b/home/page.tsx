import Link from "next/link";
import { clinic, doctors, rupees, services } from "@/data/clinic";

export default function Home() {
  return (
    <div className="max-w-6xl">
      <div className="grid gap-8 xl:grid-cols-[1fr_21rem] xl:items-end">
        <div>
          <h1 className="font-b-head text-[2.6rem] font-extrabold leading-[1.02] tracking-tight text-balance md:text-[4.2rem]">
            Book a visit at Tulsi&nbsp;Court Clinic
          </h1>
          <p className="mt-5 max-w-[30rem] text-[1.3rem] leading-snug">
            General physician, dentist, skin doctor and physiotherapist. Pick a time. Pay at the clinic.
          </p>
          <Link href="/directions/b/slots" className="mt-7 inline-block bg-acc-b px-8 py-4 text-[1.2rem] font-bold text-white hover:bg-[#13692d]">
            Book a slot
          </Link>
        </div>
        <section aria-labelledby="hours" className="border-2 border-acc-b p-5">
          <h2 id="hours" className="font-b-head text-[1.5rem] font-bold">Opening hours</h2>
          <dl className="mt-2 space-y-2">
            {clinic.timings.map((t) => (
              <div key={t.days}><dt className="font-bold">{t.days}</dt><dd>{t.hours}</dd></div>
            ))}
          </dl>
          <p className="mt-3 border-t border-neutral-300 pt-3 text-[15px]">{clinic.lunch}</p>
        </section>
      </div>

      <section aria-labelledby="doctors" className="mt-16">
        <h2 id="doctors" className="font-b-head text-[2.2rem] font-bold">Doctors and fees</h2>
        <div className="mt-5 grid gap-x-10 gap-y-10 md:grid-cols-2">
          {doctors.map((d) => {
            const own = services.filter((s) => s.doctorIds.length === 1 && s.doctorIds[0] === d.id);
            return (
              <article key={d.id} className="grid grid-cols-[4.5rem_1fr] gap-4 border-t-4 border-acc-b pt-4">
                <span aria-hidden className="grid h-[4.5rem] w-[4.5rem] place-items-center bg-acc-b font-b-head text-[1.7rem] font-extrabold text-white">{d.initials}</span>
                <div className="min-w-0">
                  <h3 className="font-b-head text-[1.5rem] font-bold leading-tight">{d.name}</h3>
                  <p className="font-semibold">{d.role}</p>
                  <p className="text-[15px] text-neutral-700">{d.degree}. In clinic {d.days}.</p>
                  <ul className="mt-3 space-y-1">
                    {own.map((s) => (
                      <li key={s.id} className="flex justify-between gap-3 border-b border-dotted border-neutral-400 pb-1">
                        <span>{s.name}</span><span className="font-bold tabular-nums">{rupees(s.fee)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-6 text-[1.05rem]">Follow-up visit within 7 days with any doctor: <strong className="tabular-nums">{rupees(300)}</strong>.</p>
      </section>

      <div className="mt-16 grid gap-10 border-t-2 border-neutral-900 pt-8 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="bring">
          <h2 id="bring" className="font-b-head text-[2rem] font-bold">What to bring</h2>
          <ul className="mt-3 space-y-2 text-[1.1rem]">
            {clinic.bring.map((b) => <li key={b} className="border-l-4 border-acc-b pl-3">{b}</li>)}
          </ul>
        </section>
        <section aria-labelledby="find">
          <h2 id="find" className="font-b-head text-[2rem] font-bold">Find us</h2>
          <p className="mt-3 text-[1.1rem]">{clinic.address.map((l) => <span key={l} className="block">{l}</span>)}</p>
          <p className="mt-3 font-bold">{clinic.payNote}</p>
        </section>
      </div>
    </div>
  );
}
