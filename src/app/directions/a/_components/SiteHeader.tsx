"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CLINIC } from "../../_shared/data";
import { LeafMark } from "./Art";

const LINKS = [
  { href: "/directions/a/appointments", label: "My appointments" },
  { href: "/directions/a/login", label: "Log in" },
  { href: "/directions/a/admin", label: "Admin" },
];

export function SiteHeader() {
  const path = usePathname();
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);
  return (
    <header className="a-header">
      <div className="a-wrap">
        <Link href="/directions/a" className="a-brand" aria-label={`${CLINIC.name}, home`}>
          <LeafMark />
          {CLINIC.name}
        </Link>
        <nav className="a-nav" aria-label="Main">
          <ul>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={current(l.href)}>{l.label}</Link>
              </li>
            ))}
            <li>
              <Link href="/directions/a/book" className="a-nav-cta" aria-current={current("/directions/a/book")}>Book</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
