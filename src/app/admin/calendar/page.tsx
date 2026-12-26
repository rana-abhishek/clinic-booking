import Link from "next/link";
import type { Status } from "@/lib/admin-rules";
import { gridBounds, parseDateParam, parseViewParam, placeSpans, STATUS_LABEL, weekDays, weekStart, type Span } from "@/lib/admin-view";
import { formatDay, formatTime12 } from "@/lib/format";
import { istDate, istTime, minutesOf } from "@/lib/time";
import { listDoctors, getCalendar } from "@/server/admin";
import { adminTitle, requireAdmin } from "@/server/auth";
import { getSql } from "@/server/db";
import { DateBar } from "../DateBar";

export const generateMetadata = () => adminTitle("Calendar");
export const dynamic = "force-dynamic";

const PX_PER_MIN = 2.5;
type Params = Record<string, string | string[] | undefined>;

type Block = { id: string; time: string; label: string; service: string; status: Status; span: Span };
type Col = { key: string; title: string; sub?: string; dayOff?: string | null; blocks: Block[] };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const sql = getSql();
  const today = istDate(new Date());
  const view = parseViewParam(sp.view);
  const doctors = (await listDoctors(sql, user)).filter((d) => d.active);
  const asked = typeof sp.doctor === "string" ? sp.doctor : undefined;
  const picked = doctors.find((d) => d.id === asked)?.id;
  // Week view shows one doctor's week, so it needs a doctor.
  const doctorId = view === "week" ? (picked ?? doctors[0]?.id) : picked;
  const date = parseDateParam(sp.date, today);
  const from = view === "week" ? weekStart(date) : date;

  const res = await getCalendar(sql, user, { date: from, view, doctorId: doctorId ?? null });
  if (!res.ok) throw new Error(res.message);

  const toBlock = (a: (typeof res.appointments)[number]): Block => {
    const startMin = minutesOf(istTime(a.start));
    const endMin = Math.min(1440, startMin + Math.round((a.end.getTime() - a.start.getTime()) / 60_000));
    return { id: a.id, time: formatTime12(istTime(a.start)), label: a.patientName, service: a.serviceName, status: a.status, span: { id: a.id, startMin, endMin } };
  };
  const cols: Col[] =
    view === "day"
      ? doctors.filter((d) => !doctorId || d.id === doctorId).map((d) => ({
          key: d.id, title: d.name, sub: d.speciality,
          dayOff: res.daysOff.find((o) => o.doctorId === d.id)?.note ?? (res.daysOff.some((o) => o.doctorId === d.id) ? "Day off" : null),
          blocks: res.appointments.filter((a) => a.doctorId === d.id).map(toBlock),
        }))
      : weekDays(date).map((day) => {
          const off = res.daysOff.find((o) => o.date === day);
          return {
            key: day, title: formatDay(day), sub: day === today ? "Today" : undefined, dayOff: off ? (off.note ?? "Day off") : null,
            blocks: res.appointments.filter((a) => istDate(a.start) === day).map(toBlock),
          };
        });

  const { startMin, endMin } = gridBounds(cols.flatMap((c) => c.blocks.map((b) => b.span)));
  const height = (endMin - startMin) * PX_PER_MIN;
  const hours = Array.from({ length: (endMin - startMin) / 60 + 1 }, (_, i) => startMin + i * 60);

  const url = (o: Record<string, string | undefined>) => {
    const q = new URLSearchParams({ date, view, ...(doctorId ? { doctor: doctorId } : {}) });
    for (const [k, v] of Object.entries(o)) {
      if (v === undefined) q.delete(k);
      else q.set(k, v);
    }
    return `/admin/calendar?${q}`;
  };
  const keep: Record<string, string> = { view, ...(doctorId ? { doctor: doctorId } : {}) };
  const fmtHour = (m: number) => formatTime12(`${Math.floor(m / 60)}:00`);
  const heading = view === "day" ? formatDay(date, true) : `${formatDay(weekStart(date))} to ${formatDay(res.to, true)}`;

  return (
    <section>
      <div className="a-pagehead">
        <h1>Calendar</h1>
        <p className="a-lede">{heading}</p>
      </div>
      <div className="a-adm-filters">
        <nav aria-label="Calendar view">
          <ul className="a-adm-chips">
            {(["day", "week"] as const).map((v) => (
              <li key={v}><Link href={url({ view: v, ...(v === "week" && !doctorId && doctors[0] ? { doctor: doctors[0].id } : {}) })} prefetch={false} className="a-chip" aria-current={view === v ? "page" : undefined}>{v === "day" ? "Day" : "Week"}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Doctor filter">
          <ul className="a-adm-chips">
            {view === "day" && (
              <li><Link href={url({ doctor: undefined })} prefetch={false} className="a-chip" aria-current={!doctorId ? "page" : undefined}>All doctors</Link></li>
            )}
            {doctors.map((d) => (
              <li key={d.id}><Link href={url({ doctor: d.id })} prefetch={false} className="a-chip" aria-current={doctorId === d.id ? "page" : undefined}>{d.name}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <DateBar path="/admin/calendar" date={date} step={view === "day" ? 1 : 7} unit={view} keep={keep} />
      <div className="a-cal" role="region" aria-label={view === "day" ? "Day calendar" : "Week calendar"} tabIndex={0}>
        <div className="a-cal-grid" style={{ gridTemplateColumns: `76px repeat(${Math.max(cols.length, 1)}, minmax(${view === "day" ? 190 : 140}px, 1fr))` }}>
          <div className="a-cal-corner" />
          {cols.map((c) => (
            <div key={c.key} className="a-cal-head">
              <strong>{c.title}</strong>
              {(c.sub || c.dayOff) && <small>{c.dayOff ? `Day off${c.dayOff !== "Day off" ? `: ${c.dayOff}` : ""}` : c.sub}</small>}
            </div>
          ))}
          <div className="a-cal-axis" style={{ height }} aria-hidden="true">
            {hours.slice(0, -1).map((m) => (
              <span key={m} style={{ top: (m - startMin) * PX_PER_MIN }}>{fmtHour(m)}</span>
            ))}
          </div>
          {cols.map((c) => {
            const placed = new Map(placeSpans(c.blocks.map((b) => b.span), startMin, PX_PER_MIN).map((p) => [p.id, p]));
            return (
              <ol key={c.key} className="a-cal-col" style={{ height }} aria-label={`${c.title}${c.sub ? `, ${c.sub}` : ""}`} data-off={c.dayOff ? "true" : undefined}>
                {hours.slice(0, -1).map((m) => <li key={m} aria-hidden="true" className="a-cal-line" style={{ top: (m - startMin) * PX_PER_MIN }} />)}
                {c.blocks.length === 0 && <li className="sr-only">No appointments.</li>}
                {c.blocks.map((b) => {
                  const p = placed.get(b.id)!;
                  return (
                    <li
                      key={b.id}
                      className="a-cal-block"
                      data-status={b.status}
                      title={`${b.time} · ${STATUS_LABEL[b.status]} · ${b.label} · ${b.service}`}
                      style={{ top: p.top, height: p.height, left: `${(p.lane / p.lanes) * 100}%`, width: `${100 / p.lanes}%` }}
                    >
                      <span className="a-cal-t"><time>{b.time}</time> <span className="a-cal-s">{STATUS_LABEL[b.status]}</span></span>
                      <span className="a-cal-n">{b.label}</span>
                      <span className="a-cal-v">{b.service}</span>
                    </li>
                  );
                })}
              </ol>
            );
          })}
        </div>
      </div>
      <ul className="a-adm-legend" aria-label="Status key">
        {(["booked", "completed", "cancelled", "no_show"] as const).map((s) => (
          <li key={s}><span className={`a-sdot a-sdot-${s}`} aria-hidden="true" />{STATUS_LABEL[s]}</li>
        ))}
      </ul>
    </section>
  );
}
