import Link from "next/link";
import { redirect } from "next/navigation";
import { isRealDate } from "@/lib/admin-rules";
import { CHANNELS, CHANNEL_LABEL, KIND_LABEL, REMINDER_KINDS, splitMessage } from "@/lib/reminders";
import { formatDay, formatTime12 } from "@/lib/format";
import { istDate, istTime } from "@/lib/time";
import { listReminders } from "@/server/admin";
import { adminTitle, requireAdmin } from "@/server/auth";
import { getSql } from "@/server/db";

export const generateMetadata = () => adminTitle("Reminder log");
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const when = (d: Date) => `${formatDay(istDate(d), true)}, ${formatTime12(istTime(d))}`;

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const kind = REMINDER_KINDS.find((k) => k === one(sp.kind)) ?? "";
  const channel = CHANNELS.find((c) => c === one(sp.channel)) ?? "";
  const from = isRealDate(one(sp.from)) ? one(sp.from) : "";
  const to = isRealDate(one(sp.to)) ? one(sp.to) : "";
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);

  const res = await listReminders(getSql(), user, { kind: kind || null, channel: channel || null, from: from || null, to: to || null, page, pageSize: PAGE_SIZE });
  if (!res.ok) throw new Error(res.message);
  const pages = Math.max(1, Math.ceil(res.total / PAGE_SIZE));
  const filtering = !!(kind || channel || from || to);
  const href = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ kind, channel, from, to })) if (v) u.set(k, v);
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return `/admin/reminders${s ? `?${s}` : ""}`;
  };
  if (page > pages) redirect(href(pages));

  return (
    <section>
      <div className="a-pagehead">
        <h1>Reminder log</h1>
        <p className="a-lede">Every message the clinic would send, and when.</p>
      </div>
      <p className="a-notice" role="note">Demo: nothing is sent. These messages are only saved here, to show what patients would receive.</p>

      <form method="get" action="/admin/reminders" className="a-adm-filterform" aria-label="Filter messages">
        <div className="a-field">
          <label htmlFor="f-kind">Kind</label>
          <select id="f-kind" name="kind" className="a-input" defaultValue={kind}>
            <option value="">All kinds</option>
            {REMINDER_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
        </div>
        <div className="a-field">
          <label htmlFor="f-channel">Channel</label>
          <select id="f-channel" name="channel" className="a-input" defaultValue={channel}>
            <option value="">All channels</option>
            {CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}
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
          <button className="a-btn">Filter</button>
          {filtering && <Link href="/admin/reminders" prefetch={false} className="a-btn a-btn-ghost">Clear filters</Link>}
        </div>
      </form>

      <p className="a-muted" role="status">
        {res.total === 0 ? "No messages found." : `${res.total} message${res.total === 1 ? "" : "s"}, page ${page} of ${pages}.`}
      </p>
      {res.reminders.length === 0 ? (
        <p className="a-adm-empty">{filtering ? "Nothing matches these filters. Try fewer filters." : "No messages yet. Book an appointment to see them here."}</p>
      ) : (
        <div className="a-adm-tablewrap" role="region" aria-label="Reminder messages" tabIndex={0}>
          <table className="a-adm-table">
            <thead>
              <tr>
                <th scope="col">Goes out</th><th scope="col">Appointment</th><th scope="col">Kind</th><th scope="col">Channel</th><th scope="col">Message</th>
              </tr>
            </thead>
            <tbody>
              {res.reminders.map((r) => {
                const m = splitMessage(r.channel, r.body);
                return (
                  <tr key={`${r.appointmentId}-${r.kind}-${r.channel}`}>
                    <td data-label="Goes out" className="a-num">{when(r.scheduledFor)}</td>
                    <td data-label="Appointment"><strong>{r.patientName}</strong><br />{when(r.appointmentStart)}<br /><span className="a-muted">{r.doctorName}</span></td>
                    <td data-label="Kind">{KIND_LABEL[r.kind as keyof typeof KIND_LABEL] ?? r.kind}</td>
                    <td data-label="Channel">{CHANNEL_LABEL[r.channel as keyof typeof CHANNEL_LABEL] ?? r.channel}</td>
                    <td data-label="Message" className="a-adm-msgcell">
                      {m.subject && <strong>{m.subject}<br /></strong>}
                      <span className="a-msg-body">{m.body}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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
