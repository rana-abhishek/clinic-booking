import { CLINIC } from "@/server/demo-data";

export default function Home() {
  return (
    <section>
      <h1 className="font-heading text-4xl">{CLINIC.name}</h1>
      <address className="mt-3 not-italic text-secondary">{CLINIC.address.join(", ")}</address>
      <h2 className="mt-8 font-heading text-2xl">Opening hours</h2>
      <dl className="mt-3 space-y-2">
        {CLINIC.hours.map((h) => (
          <div key={h.days}>
            <dt className="font-medium">{h.days}</dt>
            <dd className="text-secondary">{h.hours}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-secondary">Lunch break 1:00 pm to 2:00 pm. Online booking arrives in the next stage.</p>
    </section>
  );
}
