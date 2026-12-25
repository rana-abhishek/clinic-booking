export default function Loading() {
  return (
    <div className="a-wrap a-page" role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      <span className="a-skel" style={{ height: 40, width: "40%", marginBottom: 24 }} />
      <span className="a-skel" style={{ height: 18, width: "60%" }} />
    </div>
  );
}
