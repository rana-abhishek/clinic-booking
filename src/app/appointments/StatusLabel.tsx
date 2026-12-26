const STATUS: Record<string, { label: string; key: string }> = {
  booked: { label: "Booked", key: "Booked" },
  completed: { label: "Completed", key: "Completed" },
  cancelled: { label: "Cancelled", key: "Cancelled" },
  no_show: { label: "Missed", key: "Cancelled" },
};

export function StatusLabel({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, key: "Free" };
  return <span className={`a-status a-status-${s.key}`}>{s.label}</span>;
}
