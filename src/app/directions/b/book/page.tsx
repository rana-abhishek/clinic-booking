import type { Metadata } from "next";
import { BookWizard } from "../_components/BookWizard";

export const metadata: Metadata = { title: { absolute: "Book an appointment · Tulsi Court Clinic" } };

type Params = { service?: string; doctor?: string; day?: string; slot?: string };

export default async function BookPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const one = (v: unknown) => (typeof v === "string" ? v : undefined);
  return (
    <div className="wrap page">
      <div className="page-head"><h1>Book an appointment</h1></div>
      <BookWizard initial={{ service: one(p.service), doctor: one(p.doctor), day: one(p.day), slot: one(p.slot) }} />
    </div>
  );
}
