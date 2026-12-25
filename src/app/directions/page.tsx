import Link from "next/link";

export const metadata = { title: { absolute: "Redesign directions · Tulsi Court Clinic" } };

const DIRECTIONS = [
  { href: "/directions/a", name: "A: Calm editorial", note: "Warm paper, serif headings, airy layout, line illustration." },
  { href: "/directions/b", name: "B: Clear utility", note: "Dense, task-first, grey and blue, tables and mono times." },
  { href: "/directions/c", name: "C: Bold colour-block", note: "Flat colour sections, oversized type, one decision per screen." },
];

export default function DirectionsIndex() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "48px 20px", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Redesign directions</h1>
      <p style={{ color: "#444", marginBottom: 24 }}>Exploration only. Pick one; each is clickable at desktop and phone width.</p>
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
        {DIRECTIONS.map((d) => (
          <li key={d.href}>
            <Link href={d.href} style={{ display: "block", padding: 16, border: "1px solid #bbb", borderRadius: 8, color: "#111", textDecoration: "none", minHeight: 44 }}>
              <strong>{d.name}</strong>
              <span style={{ display: "block", color: "#444" }}>{d.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
