import type { Metadata } from "next";
import Link from "next/link";
import { Literata, Public_Sans } from "next/font/google";
import { CLINIC } from "@/server/demo-data";
import { getUser } from "@/server/auth";
import { logout } from "./login/actions";
import { Analytics } from "./Analytics";
import { HideOnDirections, MainShell } from "./HideOnDirections";
import "./globals.css";

const literata = Literata({ subsets: ["latin"], weight: "600", variable: "--font-literata", display: "swap" });
const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${CLINIC.name} (demo)`, template: `%s · ${CLINIC.name} (demo)` },
  description: "A clinic appointment booking demo. Everything here is made up.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser().catch(() => null);
  return (
    <html lang="en" className={`${literata.variable} ${publicSans.variable}`}>
      <body className="min-h-screen flex flex-col">
        <HideOnDirections>
        <header className="border-b border-line">
          <p className="bg-ink px-4 py-2 text-center text-white">
            Demo: please don&apos;t enter real details. Everything here is made up.
          </p>
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="font-heading text-xl text-ink no-underline inline-flex min-h-11 items-center">{CLINIC.name}</Link>
            <nav aria-label="Account" className="flex items-center gap-4">
              {user ? (
                <>
                  {user.isAdmin && <Link href="/admin" className="inline-flex min-h-11 items-center">Admin</Link>}
                  <form action={logout}><button className="btn-secondary">Log out</button></form>
                </>
              ) : (
                <Link href="/login" className="inline-flex min-h-11 items-center">Log in</Link>
              )}
            </nav>
          </div>
        </header>
        </HideOnDirections>
        <MainShell>{children}</MainShell>
        <HideOnDirections>
        <footer className="border-t border-line bg-tint py-3 text-secondary">
          <div className="mx-auto max-w-5xl px-4">
            <a href="https://abhishekrana.dev/#contact" className="inline-flex min-h-11 items-center">Demo built by Abhishek Rana, want one for your clinic?</a>
          </div>
        </footer>
        </HideOnDirections>
        <Analytics />
      </body>
    </html>
  );
}
