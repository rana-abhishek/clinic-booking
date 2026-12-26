import { STATUS_LABEL, parseDateParam } from "@/lib/admin-view";
import type { Status } from "@/lib/admin-rules";
import { formatDay, formatTime12 } from "@/lib/format";
import { istDate, istTime } from "@/lib/time";
import { getToday } from "@/server/admin";
import { adminTitle, requireAdmin } from "@/server/auth";
import { getSql } from "@/server/db";
import { DateBar } from "./DateBar";
import { TodayBoard } from "./TodayBoard";

export const generateMetadata = () => adminTitle("Today");
export const dynamic = "force-dynamic";

const ORDER: Status[] = ["booked", "completed", "cancelled", "no_show"];

export default async function AdminTodayPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireAdmin();
  const today = istDate(new Date());
  const date = parseDateParam((await searchParams).date, today);
  const res = await getToday(getSql(), user, date);
  if (!res.ok) throw new Error(res.message);

  const totals: Record<Status, number> = { booked: 0, completed: 0, cancelled: 0, no_show: 0 };
  for (const g of res.groups) for (const s of ORDER) totals[s] += g.counts[s];
  const columns = res.groups.map((g) => ({
    doctorId: g.doctorId,
    doctorName: g.doctorName,
    rows: g.appointments.map((a) => ({
      id: a.id, time: formatTime12(istTime(a.start)), patientName: a.patientName, serviceName: a.serviceName, status: a.status,
    })),
  }));

  return (
    <section>
      <div className="a-pagehead">
        <h1>{date === today ? "Today" : formatDay(date)}</h1>
        <p className="a-lede">{formatDay(date, true)}, front desk view by doctor.</p>
      </div>
      <DateBar path="/admin" date={date} step={1} unit="day" />
      <dl className="a-adm-counts" aria-label="Appointments on this day">
        {ORDER.map((s) => (
          <div key={s}>
            <dt>{STATUS_LABEL[s]}</dt>
            <dd>{totals[s]}</dd>
          </div>
        ))}
      </dl>
      <TodayBoard columns={columns} />
    </section>
  );
}
