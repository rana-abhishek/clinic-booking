import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { userId: null as string | null, rows: [] as unknown[] };
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
vi.mock("../src/server/session", () => ({ currentUserId: async () => state.userId }));
vi.mock("../src/server/db", () => ({ getSql: () => async () => state.rows }));

import { ForbiddenError, adminTitle, requireAdmin, requireUser } from "../src/server/auth";

describe("authorization helpers", () => {
  beforeEach(() => {
    state.userId = "u1";
    state.rows = [];
  });

  it("sends anonymous visitors to login", async () => {
    state.userId = null;
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
  });

  it("rejects a non-admin session from requireAdmin", async () => {
    state.rows = [{ id: "u1", display_name: "Asha", is_admin: false }];
    await expect(requireAdmin()).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("admits an admin, using the database value", async () => {
    state.rows = [{ id: "u1", display_name: "Desk", is_admin: true }];
    await expect(requireAdmin()).resolves.toMatchObject({ isAdmin: true });
  });

  it("treats a deleted user as logged out", async () => {
    state.rows = [];
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
  });

  it("titles admin pages for admins and with the 404 title for everyone else", async () => {
    state.rows = [{ id: "u1", display_name: "Desk", is_admin: true }];
    await expect(adminTitle("Today")).resolves.toEqual({ title: "Today" });
    state.rows = [{ id: "u1", display_name: "Asha", is_admin: false }];
    await expect(adminTitle("Today")).resolves.toEqual({ title: "Page not found" });
    state.userId = null;
    await expect(adminTitle("Today")).resolves.toEqual({ title: "Page not found" });
  });
});
