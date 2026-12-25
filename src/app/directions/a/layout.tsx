import type { Metadata } from "next";
import { Fraunces, Figtree } from "next/font/google";
import { BANNER_TEXT } from "../_shared/data";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";
import "./a.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], variable: "--font-fraunces", display: "swap" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "Tulsi Court Clinic" },
  description: "Tulsi Court Clinic in Pune. General medicine, dental, skin and physiotherapy. Book an appointment online and pay at the clinic.",
};

export default function DirectionALayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-a ${fraunces.variable} ${figtree.variable}`}>
      <a className="a-skip" href="#content">Skip to content</a>
      <div className="a-banner">
        <div className="a-wrap"><p>{BANNER_TEXT}</p></div>
      </div>
      <SiteHeader />
      <div id="content" tabIndex={-1} style={{ flex: 1 }}>{children}</div>
      <SiteFooter />
    </div>
  );
}
