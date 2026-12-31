import { describe, expect, it } from "vitest";
import { newPkce, packPkce, profileFromUser, unpackPkce } from "../src/server/google-auth";
import { createHash } from "node:crypto";

describe("google profile", () => {
  it("rejects an unverified email", () => {
    expect(profileFromUser({ email: "a@b.com", email_confirmed_at: null, user_metadata: {} })).toBeNull();
    expect(profileFromUser({ email: "a@b.com", email_confirmed_at: "2026-01-01", user_metadata: { email_verified: false } })).toBeNull();
    expect(profileFromUser(null)).toBeNull();
  });
  it("lowercases a verified email and picks a name", () => {
    expect(profileFromUser({ email: " A@B.com ", email_confirmed_at: "2026-01-01", user_metadata: { full_name: "Ann Lee" } })).toEqual({ email: "a@b.com", name: "Ann Lee" });
    expect(profileFromUser({ email: "x@b.com", email_confirmed_at: "2026-01-01" })?.name).toBe("x");
  });
});

describe("pkce", () => {
  it("challenge is the S256 of the verifier", () => {
    const { verifier, challenge } = newPkce();
    expect(challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));
  });
  it("cookie round trips and rejects missing or malformed values", () => {
    expect(unpackPkce(packPkce("abc", "/book?x=1"))).toEqual({ verifier: "abc", next: "/book?x=1" });
    expect(unpackPkce(undefined)).toBeNull();
    expect(unpackPkce("nodot")).toBeNull();
    expect(unpackPkce(".abc")).toBeNull();
  });
});
