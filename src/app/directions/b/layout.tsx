import { Bricolage_Grotesque, Nunito_Sans } from "next/font/google";
import Link from "next/link";

const head = Bricolage_Grotesque({ subsets: ["latin"], variable: "--nf-b-head", display: "swap" });
const body = Nunito_Sans({ subsets: ["latin"], variable: "--nf-b-body", display: "swap" });

const links = [
  { href: "/directions/b/home", label: "Clinic info" },
  { href: "/directions/b/slots", label: "Book a slot" },
  { href: "/directions/b/admin", label: "Front desk: Today" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${head.variable} ${body.variable} min-h-screen font-b-body text-[17px] leading-[1.55] text-[#16251b] md:grid md:grid-cols-[15rem_1fr]`}
      style={{ "--focus": "#1a7f37" } as React.CSSProperties}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:bg-white focus:p-3">Skip to content</a>
      <aside className="border-b-2 border-acc-b md:border-b-0 md:border-r-2">
        <div className="md:sticky md:top-0"><div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:block md:py-8">
          <Link href="/directions/b/home" className="font-b-head text-[1.6rem] font-extrabold leading-none text-acc-b">
            Tulsi Court<span className="block text-[#16251b]">Clinic</span>
          </Link>
          <nav aria-label="Main" className="flex gap-1 md:mt-10 md:flex-col">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="px-3 py-2 font-semibold hover:bg-[#e9f5ec] md:-mx-3">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="hidden px-5 text-[14px] leading-snug text-neutral-700 md:block">
          Demo: please don&rsquo;t enter real details.
        </p></div>
      </aside>
      <div className="min-w-0">
        <p className="bg-acc-b px-5 py-2 text-[15px] font-semibold text-white md:hidden">Demo: please don&rsquo;t enter real details.</p>
        <p className="hidden bg-acc-b px-8 py-2 text-[15px] font-semibold text-white md:block">
          Demo: please don&rsquo;t enter real details. All names and numbers are made up.
        </p>
        <main id="main" className="px-5 py-8 md:px-10 md:py-12">{children}</main>
        <footer className="px-5 pb-8 text-[15px] md:px-10">
          <a href="https://abhishekrana.dev/#contact" className="underline underline-offset-4">
            Demo built by Abhishek Rana, want one for your clinic?
          </a>
        </footer>
      </div>
    </div>
  );
}
