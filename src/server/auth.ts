import "server-only";
import { redirect } from "next/navigation";
import { getSql } from "./db";
import { currentUserId } from "./session";

export type User = { id: string; displayName: string; isAdmin: boolean };

export class ForbiddenError extends Error {
  constructor() {
    super("Admin access required");
  }
}

export async function getUser(): Promise<User | null> {
  const id = await currentUserId();
  if (!id) return null;
  const [row] = await getSql()<{ id: string; display_name: string; is_admin: boolean }[]>`
    select id, display_name, is_admin from users where id = ${id}`;
  return row ? { id: row.id, displayName: row.display_name, isAdmin: row.is_admin } : null;
}

export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** Re-reads is_admin from the database on every call. Call it in every admin page and server action. */
export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!user.isAdmin) throw new ForbiddenError();
  return user;
}
