"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Today" },
  { href: "/admin/calendar", label: "Calendar" },
  { href: "/admin/appointments", label: "Appointments" },
  { href: "/admin/doctors", label: "Doctors and hours" },
  { href: "/admin/reminders", label: "Reminder log" },
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="a-adm-nav">
      <ul>
        {ITEMS.map((it) => {
          const active = it.href === "/admin" ? path === "/admin" : path === it.href || path.startsWith(`${it.href}/`);
          return (
            <li key={it.href}>
              <Link href={it.href} prefetch={false} aria-current={active ? "page" : undefined}>{it.label}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
