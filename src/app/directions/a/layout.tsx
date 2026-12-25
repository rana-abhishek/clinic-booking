import { Literata, Public_Sans } from "next/font/google";
import Link from "next/link";

const head = Literata({ subsets: ["latin"], variable: "--nf-a-head", display: "swap" });
const body = Public_Sans({ subsets: ["latin"], variable: "--nf-a-body", display: "swap" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${head.variable} ${body.variable} min-h-screen font-a-body text-[18px] leading-[1.65] text-[#1d2a2b]`}
      style={{ "--focus": "#0b6b73" } as React.CSSProperties}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-white focus:p-3">
        Skip to content
      </a>
      <p className="border-b border-acc-a/30 bg-[#eef6f6] px-5 py-2 text-[15px] text-[#1d2a2b]">
        Demo: please don&rsquo;t enter real details. Everything here is made up.
      </p>
      <header className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-5 pb-2 pt-6">
        <Link href="/directions/a/home" className="font-a-head text-2xl font-semibold text-acc-a">
          Tulsi Court Clinic
        </Link>
        <nav aria-label="Main" className="flex gap-6 text-[16px] font-medium">
          <Link href="/directions/a/home" className="underline-offset-4 hover:underline">Clinic</Link>
          <Link href="/directions/a/slots" className="underline-offset-4 hover:underline">Book a slot</Link>
          <Link href="/directions/a/admin" className="underline-offset-4 hover:underline">Front desk</Link>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-5 pb-16 pt-6">{children}</main>
      <footer className="border-t border-neutral-200 px-5 py-6 text-[15px] text-neutral-700">
        <div className="mx-auto max-w-5xl">
          <a href="https://abhishekrana.dev/#contact" className="underline underline-offset-4">
            Demo built by Abhishek Rana, want one for your clinic?
          </a>
        </div>
      </footer>
    </div>
  );
}
