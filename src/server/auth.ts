import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSql } from "./db";
import { retryRead } from "./retry";
import { currentUserId } from "./session";

export const loginPath = (next?: string) => (next ? `/login?next=${encodeURIComponent(next)}` : "/login");

export type User = { id: string; displayName: string; isAdmin: boolean };

export class ForbiddenError extends Error {
  constructor() {
    super("Admin access required");
  }
}

/** Cached per request: layout, metadata and page all call it, and concurrent identical queries are wasted pool use. */
export const getUser = cache(async (): Promise<User | null> => {
  const id = await currentUserId();
  if (!id) return null;
  const [row] = await retryRead(() => getSql()<{ id: string; display_name: string; is_admin: boolean }[]>`
    select id, display_name, is_admin from users where id = ${id}`);
  return row ? { id: row.id, displayName: row.display_name, isAdmin: row.is_admin } : null;
});

/** Redirects to login. `next` (a same-site path) brings the visitor back afterwards. */
export async function requireUser(next?: string): Promise<User> {
  const user = await getUser();
  if (!user) redirect(loginPath(next));
  return user;
}

/** Re-reads is_admin from the database on every call. Call it in every admin page and server action. */
export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!user.isAdmin) throw new ForbiddenError();
  return user;
}

/** Page title for an admin page: the real title for admins, the generic 404 title for everyone else (the layout 404s them). */
export async function adminTitle(title: string): Promise<{ title: string }> {
  const user = await getUser();
  return { title: user?.isAdmin ? title : "Page not found" };
}
