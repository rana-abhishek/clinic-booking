import { Atkinson_Hyperlegible_Next, Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";

const head = Schibsted_Grotesk({ subsets: ["latin"], variable: "--nf-c-head", display: "swap" });
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--nf-c-body", display: "swap" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${head.variable} ${body.variable} min-h-screen font-c-body text-[16px] leading-[1.5] text-[#14282a]`}
      style={{ "--focus": "#0f766e" } as React.CSSProperties}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:bg-white focus:p-3">Skip to content</a>
      <header className="border-b-2 border-[#14282a]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-stretch justify-between gap-x-6 px-4">
          <Link href="/directions/c/home" className="py-3 font-c-head text-[1.2rem] font-bold">
            <span className="text-acc-c">Tulsi Court</span> Clinic
          </Link>
          <nav aria-label="Main" className="flex text-[15px] font-medium">
            {[["Timetable", "home"], ["Book", "slots"], ["Front desk", "admin"]].map(([label, p]) => (
              <Link key={p} href={`/directions/c/${p}`} className="flex items-center border-l border-neutral-300 px-4 hover:bg-[#e8f3f1]">{label}</Link>
            ))}
          </nav>
        </div>
        <p className="border-t border-neutral-300 bg-[#fff7d6] px-4 py-1.5 text-[14px]">
          <span className="mx-auto block max-w-6xl">Demo: please don&rsquo;t enter real details.</span>
        </p>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-6xl border-t border-neutral-300 px-4 py-4 text-[14px]">
        <a href="https://abhishekrana.dev/#contact" className="underline underline-offset-4">Demo built by Abhishek Rana, want one for your clinic?</a>
      </footer>
    </div>
  );
}
