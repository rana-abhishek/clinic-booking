import Link from "next/link";
import { addDays } from "@/lib/time";

/** Previous / next / date input for an admin screen. `keep` holds the other search params to preserve. */
export function DateBar({ path, date, step, keep = {}, unit }: {
  path: string; date: string; step: number; keep?: Record<string, string>; unit: "day" | "week";
}) {
  const href = (d: string) => `${path}?${new URLSearchParams({ ...keep, date: d })}`;
  return (
    <div className="a-adm-datebar">
      <Link href={href(addDays(date, -step))} prefetch={false} className="a-btn a-btn-ghost a-btn-sm">Previous {unit}</Link>
      <Link href={href(addDays(date, step))} prefetch={false} className="a-btn a-btn-ghost a-btn-sm">Next {unit}</Link>
      <form method="get" action={path} className="a-adm-dateform">
        {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <label htmlFor="adm-date" className="a-label">Date</label>
        <input id="adm-date" name="date" type="date" defaultValue={date} required className="a-input" />
        <button className="a-btn a-btn-sm">Go</button>
      </form>
    </div>
  );
}
