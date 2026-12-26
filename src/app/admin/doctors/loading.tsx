export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <span className="a-skel" style={{ height: 44, width: "45%", marginBottom: 32 }} />
      {[0, 1].map((i) => (
        <div key={i} style={{ marginBottom: 40 }}>
          <span className="a-skel" style={{ height: 32, width: "30%", marginBottom: 16 }} />
          <span className="a-skel" style={{ height: 120, marginBottom: 12 }} />
          <span className="a-skel" style={{ height: 120 }} />
        </div>
      ))}
    </div>
  );
}
