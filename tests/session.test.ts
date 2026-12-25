import { beforeAll, describe, expect, it, vi } from "vitest";
import { decodeJwt } from "jose";

vi.mock("next/headers", () => ({ cookies: async () => ({}) }));
import { readSessionUserId, signSession } from "../src/server/session";

beforeAll(() => {
  process.env.SESSION_SECRET = "x".repeat(40);
});

describe("session cookie token", () => {
  it("round-trips the user id and holds nothing else", async () => {
    const t = await signSession("user-1");
    expect(await readSessionUserId(t)).toBe("user-1");
    expect(Object.keys(decodeJwt(t)).sort()).toEqual(["exp", "iat", "sub"]);
  });
  it("rejects tampered tokens", async () => {
    const t = await signSession("user-1");
    expect(await readSessionUserId(t.slice(0, -2) + "xx")).toBeNull();
    expect(await readSessionUserId(undefined)).toBeNull();
  });
});
