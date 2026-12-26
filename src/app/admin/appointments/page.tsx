import Link from "next/link";
import { redirect } from "next/navigation";
import { STATUSES, isRealDate, type Status } from "@/lib/admin-rules";
import { STATUS_LABEL } from "@/lib/admin-view";
import { formatDay, formatRupees, formatTime12 } from "@/lib/format";
import { istDate, istTime } from "@/lib/time";
import { loadClinicAdmin, searchAppointments } from "@/server/admin";
import { adminTitle, requireAdmin } from "@/server/auth";
import { getSql } from "@/server/db";
import { ApptList, type ApptRowData } from "./ApptList";
import { WalkInForm } from "./WalkInForm";

export const generateMetadata = () => adminTitle("Appointments");
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const sql = getSql();
  const { doctors } = await loadClinicAdmin(sql, user);

  const q = one(sp.q).trim().slice(0, 100);
  const doctorId = doctors.find((d) => d.id === one(sp.doctor))?.id ?? "";
  const status = STATUSES.find((s) => s === one(sp.status)) ?? "";
  const from = isRealDate(one(sp.from)) ? one(sp.from) : "";
  const to = isRealDate(one(sp.to)) ? one(sp.to) : "";
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);

  const res = await searchAppointments(sql, user, {
    q, doctorId: doctorId || null, status: status || null, from: from || null, to: to || null, page, pageSize: PAGE_SIZE,
  });
  if (!res.ok) throw new Error(res.message);
  const pages = Math.max(1, Math.ceil(res.total / PAGE_SIZE));
  const filtering = !!(q || doctorId || status || from || to);

  const href = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, doctor: doctorId, status, from, to })) if (v) u.set(k, v);
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return `/admin/appointments${s ? `?${s}` : ""}`;
  };
  if (page > pages) redirect(href(pages));

  const rows: ApptRowData[] = res.appointments.map((a) => ({
    id: a.id,
    when: `${formatDay(istDate(a.start), true)}, ${formatTime12(istTime(a.start))}`,
    status: a.status,
    patientName: a.patientName,
    patientPhone: a.patientPhone,
    doctorName: a.doctorName,
    serviceName: a.serviceName,
    fee: formatRupees(a.feePaise),
    source: a.source,
  }));
  const active = doctors.filter((d) => d.active);

  return (
    <section>
      <div className="a-pagehead">
        <h1>Appointments</h1>
        <p className="a-lede">Find, change or add bookings.</p>
      </div>

      <WalkInForm
        doctors={active.map((d) => ({
          id: d.id, name: d.name,
          services: d.services.map((s) => ({ id: s.id, name: s.name, label: `${s.name} · ${s.durationMinutes} min · ${formatRupees(s.feeRupees * 100)}` })),
        }))}
      />

      <form method="get" action="/admin/appointments" className="a-adm-filterform" aria-label="Filter appointments">
        <div className="a-field">
          <label htmlFor="f-q">Patient name or phone</label>
          <input id="f-q" name="q" type="search" className="a-input" defaultValue={q} maxLength={100} autoComplete="off" />
        </div>
        <div className="a-field">
          <label htmlFor="f-doctor">Doctor</label>
          <select id="f-doctor" name="doctor" className="a-input" defaultValue={doctorId}>
            <option value="">All doctors</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="a-field">
          <label htmlFor="f-status">Status</label>
          <select id="f-status" name="status" className="a-input" defaultValue={status}>
            <option value="">Any status</option>
            {STATUSES.map((s: Status) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div className="a-field">
          <label htmlFor="f-from">From date</label>
          <input id="f-from" name="from" type="date" className="a-input a-num" defaultValue={from} />
        </div>
        <div className="a-field">
          <label htmlFor="f-to">To date</label>
          <input id="f-to" name="to" type="date" className="a-input a-num" defaultValue={to} />
        </div>
        <div className="a-adm-actions a-adm-filteractions">
          <button className="a-btn">Search</button>
          {filtering && <Link href="/admin/appointments" prefetch={false} className="a-btn a-btn-ghost">Clear filters</Link>}
        </div>
      </form>

      <p className="a-muted" role="status">
        {res.total === 0 ? "No appointments found." : `${res.total} appointment${res.total === 1 ? "" : "s"}, page ${page} of ${pages}.`}
      </p>
      {rows.length === 0 ? (
        <p className="a-adm-empty">{filtering ? "Nothing matches these filters. Try fewer filters." : "No appointments yet."}</p>
      ) : (
        <ApptList rows={rows} />
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="a-adm-pager">
          {page > 1 ? <Link href={href(page - 1)} prefetch={false} className="a-btn a-btn-ghost a-btn-sm" rel="prev">Previous page</Link> : <span />}
          {page < pages && <Link href={href(page + 1)} prefetch={false} className="a-btn a-btn-ghost a-btn-sm" rel="next">Next page</Link>}
        </nav>
      )}
    </section>
  );
}
