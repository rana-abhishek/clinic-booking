import type { Metadata } from "next";
import Link from "next/link";
import { APPOINTMENTS } from "../../../_shared/data";
import { DetailPanel } from "../../_components/DetailPanel";
import { BASE } from "../../_components/lib";

export const metadata: Metadata = { title: { absolute: "Appointment details · Tulsi Court Clinic" } };

export default async function DetailPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const a = APPOINTMENTS.find((x) => x.id === id) ?? APPOINTMENTS[0]!;
  return (
    <div className="wrap page">
      <p className="crumbs"><Link href={`${BASE}/appointments`}>My appointments</Link> / Appointment details</p>
      <div className="page-head"><h1>Appointment details</h1></div>
      <DetailPanel key={a.id} a={a} />
    </div>
  );
}
