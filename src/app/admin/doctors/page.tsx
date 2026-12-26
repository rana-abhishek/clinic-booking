import { slugify } from "@/lib/format";
import { istDate } from "@/lib/time";
import { loadClinicAdmin } from "@/server/admin";
import { adminTitle, requireAdmin } from "@/server/auth";
import { getSql } from "@/server/db";
import { DoctorPanel, type DoctorData } from "./DoctorPanel";

export const generateMetadata = () => adminTitle("Doctors and hours");
export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await requireAdmin();
  const { doctors } = await loadClinicAdmin(getSql(), user);
  const today = istDate(new Date());
  const data: DoctorData[] = doctors.map((d) => ({
    id: d.id,
    name: d.name,
    speciality: d.speciality,
    active: d.active,
    hours: d.hours,
    // Editing a service updates it for every doctor who offers it, so each row carries the full list.
    services: d.services.map((s) => ({
      ...s,
      offeredBy: doctors.filter((o) => o.services.some((x) => slugify(x.name) === slugify(s.name))).map((o) => o.id),
    })),
    daysOff: d.daysOff.filter((o) => o.date >= today),
  }));
  return (
    <section>
      <div className="a-pagehead">
        <h1>Doctors and hours</h1>
        <p className="a-lede">Services and fees, weekly hours and days off. Changes reach the patient booking page straight away.</p>
      </div>
      {data.map((d) => <DoctorPanel key={d.id} doctor={d} today={today} />)}
    </section>
  );
}
