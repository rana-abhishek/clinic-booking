const STATUS: Record<string, { label: string; color: string }> = {
  booked: { label: "Booked", color: "#0b6b73" },
  completed: { label: "Completed", color: "#2d6a2d" },
  cancelled: { label: "Cancelled", color: "#6b7777" },
  no_show: { label: "Missed", color: "#a1260f" },
};

export function StatusLabel({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, color: "#6b7777" };
  return <span className="inline-flex items-center font-medium"><span className="dot" style={{ background: s.color }} aria-hidden="true" />{s.label}</span>;
}
