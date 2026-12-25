"use client";
import { usePathname } from "next/navigation";

const inDirections = (path: string) => path.startsWith("/directions");

/** Exploration only: the redesign directions bring their own banner, header and footer. */
export function HideOnDirections({ children }: { children: React.ReactNode }) {
  return inDirections(usePathname()) ? null : children;
}

export function MainShell({ children }: { children: React.ReactNode }) {
  const bare = inDirections(usePathname());
  return <main className={bare ? "flex-1" : "mx-auto w-full max-w-5xl flex-1 px-4 py-8"}>{children}</main>;
}
