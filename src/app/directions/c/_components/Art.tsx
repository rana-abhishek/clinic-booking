const C = { cream: "#F6F1E7", ink: "#12261F", terra: "#B8431F", sage: "#DCE6D6", apricot: "#E8A87C" };

export function Mark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M0 40V20a20 20 0 0 1 40 0v20z" fill={C.ink} />
      <circle cx="20" cy="26" r="7" fill={C.apricot} />
    </svg>
  );
}

/** Hero composition: arches, circles and quarter-rounds in flat palette colours. */
export function HeroArt() {
  return (
    <svg className="c-art" viewBox="0 0 480 520" aria-hidden="true" focusable="false">
      <rect width="480" height="520" rx="20" fill={C.sage} />
      <path d="M40 520V230a100 100 0 0 1 200 0v290z" fill={C.ink} />
      <circle cx="140" cy="250" r="46" fill={C.apricot} />
      <path d="M240 520V360a120 120 0 0 1 120-120h120v280z" fill={C.terra} />
      <circle cx="400" cy="110" r="70" fill={C.cream} />
      <path d="M330 110a70 70 0 0 1 70-70v70z" fill={C.ink} />
      <rect x="260" y="400" width="80" height="120" fill={C.cream} />
      <path d="M0 0h110a110 110 0 0 1-110 110z" fill={C.terra} />
    </svg>
  );
}

export function LoginArt() {
  return (
    <svg className="c-art" viewBox="0 0 400 360" aria-hidden="true" focusable="false" style={{ maxWidth: 420 }}>
      <path d="M0 360V160a100 100 0 0 1 200 0v200z" fill={C.terra} />
      <circle cx="100" cy="170" r="38" fill={C.cream} />
      <path d="M200 360V260a100 100 0 0 1 100-100h100v200z" fill={C.sage} />
      <circle cx="320" cy="80" r="56" fill={C.apricot} />
    </svg>
  );
}

export function EmptyArt() {
  return (
    <svg className="c-art" viewBox="0 0 360 300" aria-hidden="true" focusable="false" style={{ maxWidth: 380 }}>
      <rect width="360" height="300" rx="20" fill={C.sage} />
      <path d="M50 300V150a80 80 0 0 1 160 0v150z" fill={C.ink} />
      <circle cx="270" cy="90" r="46" fill={C.terra} />
      <path d="M210 300v-60a60 60 0 0 1 60-60h90v120z" fill={C.apricot} />
    </svg>
  );
}

export type Shape = "Booked" | "Arrived" | "Free" | "Cancelled" | "Completed";
/** Status shape: always shown with a text label next to it. */
export function StatusShape({ status }: { status: Shape }) {
  const p = { width: 18, height: 18, viewBox: "0 0 18 18", "aria-hidden": true, focusable: false } as const;
  if (status === "Booked") return <svg {...p}><circle cx="9" cy="9" r="6.5" fill="none" stroke="currentColor" strokeWidth="3" /></svg>;
  if (status === "Arrived" || status === "Completed") return <svg {...p}><circle cx="9" cy="9" r="8" fill="currentColor" /></svg>;
  if (status === "Free") return <svg {...p}><rect x="2" y="2" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="4 3" /></svg>;
  return <svg {...p}><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="3" strokeLinecap="square" /></svg>;
}
