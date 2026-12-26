export default function Loading() {
  return (
    <div className="a-wrap a-page" role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <span className="a-skel" style={{ height: 44, width: "50%", marginBottom: 32 }} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="a-skel-row">
          <span className="a-skel" style={{ height: 48, width: 48, borderRadius: 999 }} />
          <span className="a-skel" style={{ height: 20 }} />
          <span className="a-skel" style={{ height: 28 }} />
        </div>
      ))}
    </div>
  );
}
