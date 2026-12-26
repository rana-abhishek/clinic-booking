import type { Status } from "./admin-rules";
import { isRealDate } from "./admin-rules";
import { addDays, weekdayOf } from "./time";

export const STATUS_LABEL: Record<Status, string> = {
  booked: "Booked",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export type CalendarView = "day" | "week";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** A valid IST date from a search param, or `fallback`. */
export function parseDateParam(v: string | string[] | undefined, fallback: string): string {
  const s = first(v);
  return isRealDate(s) ? s : fallback;
}

export function parseViewParam(v: string | string[] | undefined): CalendarView {
  return first(v) === "week" ? "week" : "day";
}

/** The Monday of the week that contains `date`. */
export function weekStart(date: string): string {
  return addDays(date, -((weekdayOf(date) + 6) % 7));
}

/** The seven dates, Monday to Sunday, of the week containing `date`. */
export function weekDays(date: string): string[] {
  const mon = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

export type Span = { id: string; startMin: number; endMin: number };
export type Placed = { id: string; top: number; height: number; lane: number; lanes: number };

const DEFAULT_START = 9 * 60;
const DEFAULT_END = 18 * 60;

/** Whole-hour bounds (minutes from midnight) that cover the default clinic day and every span. */
export function gridBounds(spans: Span[]): { startMin: number; endMin: number } {
  const lo = Math.min(DEFAULT_START, ...spans.map((s) => s.startMin));
  const hi = Math.max(DEFAULT_END, ...spans.map((s) => s.endMin));
  return { startMin: Math.floor(lo / 60) * 60, endMin: Math.min(1440, Math.ceil(hi / 60) * 60) };
}

/**
 * Vertical position of each span in a column. Spans that overlap in time share a cluster and are put side by side
 * in lanes (e.g. a cancelled booking and a new booking in the same slot).
 */
export function placeSpans(spans: Span[], originMin: number, pxPerMin: number, minHeightMin = 15): Placed[] {
  const sorted = [...spans].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
  const out: Placed[] = [];
  let cluster: { span: Span; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const c of cluster) {
      out.push({
        id: c.span.id,
        top: (c.span.startMin - originMin) * pxPerMin,
        height: Math.max(c.span.endMin - c.span.startMin, minHeightMin) * pxPerMin,
        lane: c.lane,
        lanes: laneEnds.length,
      });
    }
    cluster = [];
    laneEnds = [];
  };
  for (const span of sorted) {
    if (cluster.length && span.startMin >= clusterEnd) flush();
    const end = Math.max(span.endMin, span.startMin + minHeightMin);
    let lane = laneEnds.findIndex((e) => e <= span.startMin);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = end;
    clusterEnd = cluster.length ? Math.max(clusterEnd, end) : end;
    cluster.push({ span, lane });
  }
  flush();
  return out;
}
