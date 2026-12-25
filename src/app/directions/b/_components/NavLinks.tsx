"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BASE } from "./lib";

const LINKS = [
  { href: `${BASE}/book`, label: "Book" },
  { href: `${BASE}/appointments`, label: "My appointments" },
  { href: `${BASE}/login`, label: "Log in" },
  { href: `${BASE}/admin`, label: "Admin" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path === l.href || path.startsWith(`${l.href}/`) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
