import type { Metadata } from "next";
import { Fraunces, Figtree } from "next/font/google";
import { CLINIC } from "@/server/demo-data";
import { getUser } from "@/server/auth";
import { Analytics } from "./Analytics";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], variable: "--font-fraunces", display: "swap" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const BANNER_TEXT = "This site is for demonstration purposes only. Please do not enter real personal details.";

export const metadata: Metadata = {
  title: { default: CLINIC.name, template: `%s · ${CLINIC.name}` },
  description: "Tulsi Court Clinic in Pune. General medicine, dental, skin and physiotherapy. Book an appointment online and pay at the clinic.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser().catch(() => null);
  return (
    <html lang="en" className={`${fraunces.variable} ${figtree.variable}`}>
      <body>
        <a className="a-skip" href="#content">Skip to content</a>
        <div className="a-banner" role="region" aria-label="Demo notice"><div className="a-wrap"><p>{BANNER_TEXT}</p></div></div>
        <SiteHeader name={CLINIC.name} loggedIn={Boolean(user)} />
        <main id="content" tabIndex={-1} className="a-main">{children}</main>
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
