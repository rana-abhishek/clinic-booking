const TONE: Record<string, string> = { Completed: "green", Free: "green", Arrived: "amber", Cancelled: "red" };

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill ${TONE[status] ?? ""}`}>{status}</span>;
}
