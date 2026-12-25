import Link from "next/link";

const directions = [
  { id: "a", name: "A: Letterhead", fonts: "Literata + Public Sans", accent: "#0b6b73", idea: "Calm reading page. One column of plain text with a sticky info rail." },
  { id: "b", name: "B: Front Desk Board", fonts: "Bricolage Grotesque + Nunito Sans", accent: "#1a7f37", idea: "Big type, two-pane booking with a live summary, doctors as columns." },
  { id: "c", name: "C: Timetable", fonts: "Schibsted Grotesk + Atkinson Hyperlegible Next", accent: "#0f766e", idea: "Grid first. The weekly timetable is the page; the admin is a time grid." },
] as const;

export default function Index() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 font-sans text-lg leading-relaxed">
      <h1 className="text-3xl font-semibold">Design directions for Tulsi Court Clinic</h1>
      <p className="mt-3 max-w-prose text-neutral-700">
        Three ways the same clinic demo could look. Every page uses made-up data. Pick one and the other two get deleted.
      </p>
      <ul className="mt-8 divide-y divide-neutral-200 border-y border-neutral-200">
        {directions.map((d) => (
          <li key={d.id} className="py-6">
            <h2 className="text-xl font-semibold">{d.name}</h2>
            <p className="mt-1 text-neutral-700">{d.idea}</p>
            <p className="mt-1 text-base text-neutral-600">
              {d.fonts}. Accent {d.accent}.
            </p>
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {(["home", "slots", "admin"] as const).map((p) => (
                <Link key={p} href={`/directions/${d.id}/${p}`} className="font-medium text-teal-800 underline underline-offset-4">
                  {p === "home" ? "Home page" : p === "slots" ? "Slot picker" : "Admin: Today"}
                </Link>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
