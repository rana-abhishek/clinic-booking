"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "../login/actions";
import { LeafMark } from "./Art";

export function SiteHeader({ name, loggedIn }: { name: string; loggedIn: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);

  useEffect(() => {
    if (!open) return;
    nav.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="a-header">
      <div className="a-wrap">
        <Link href="/" className="a-brand" aria-label={`${name}, home`}>
          <LeafMark />
          {name}
        </Link>
        <div className="a-head-end">
          <nav ref={nav} id="site-nav" className="a-nav" aria-label="Main" data-open={open} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
            <ul>
              <li><Link href="/appointments" aria-current={current("/appointments")}>My appointments</Link></li>
              <li>
                {loggedIn ? (
                  <form action={logout}><button type="submit">Log out</button></form>
                ) : (
                  <Link href="/login" aria-current={current("/login")}>Log in</Link>
                )}
              </li>
            </ul>
          </nav>
          <Link href="/book" className="a-btn a-btn-sm">Book</Link>
          <button ref={button} type="button" className="a-menu-btn" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
            Menu
          </button>
        </div>
      </div>
    </header>
  );
}
