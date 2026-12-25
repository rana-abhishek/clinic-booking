import type { Metadata } from "next";
import Link from "next/link";
import { AdminTable } from "../_components/AdminTable";
import { BASE } from "../_components/lib";

export const metadata: Metadata = { title: { absolute: "Front desk schedule · Tulsi Court Clinic" } };

export default function AdminPage() {
  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1>Front desk schedule</h1>
          <p className="muted">Monday 28 December 2026</p>
        </div>
        <Link href={`${BASE}/book`} className="btn">Book for a patient</Link>
      </div>
      <AdminTable />
    </div>
  );
}
