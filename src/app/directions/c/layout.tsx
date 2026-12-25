import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import { BANNER_TEXT } from "../_shared/data";
import { SiteHeader, SiteFooter } from "./_components/Chrome";
import "./c.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-bricolage", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dmsans", display: "swap" });

export const metadata: Metadata = {
  title: { absolute: "Tulsi Court Clinic" },
  description: "Tulsi Court Clinic in Pune. Book a visit with a general physician, dentist, skin doctor or physiotherapist and pay at the clinic.",
};

export default function DirectionCLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dir-c ${bricolage.variable} ${dmSans.variable}`}>
      <a href="#content" className="c-skip">Skip to content</a>
      <p className="c-banner" role="note">{BANNER_TEXT}</p>
      <SiteHeader />
      <div id="content" tabIndex={-1} style={{ flex: 1, display: "flex", flexDirection: "column" }}>{children}</div>
      <SiteFooter />
    </div>
  );
}
