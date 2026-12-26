export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <span className="a-skel" style={{ height: 44, width: "40%", marginBottom: 24 }} />
      <span className="a-skel" style={{ height: 48, width: "70%", marginBottom: 24 }} />
      <div className="a-skel-cols">
        {[0, 1, 2].map((i) => (
          <span key={i} className="a-skel" style={{ height: 320 }} />
        ))}
      </div>
    </div>
  );
}
