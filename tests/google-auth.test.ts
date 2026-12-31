import { describe, expect, it } from "vitest";
import { authorizeUrl, newPkce, verifiedGoogleProfile } from "../src/server/google-auth";

const user = (d: Record<string, unknown>, provider = "google") => ({ identities: [{ provider, identity_data: d }] });

describe("verifiedGoogleProfile", () => {
  it("accepts a verified Google email and lowercases it", () => {
    expect(verifiedGoogleProfile(user({ email: " A@B.com ", email_verified: true, full_name: "Asha" }))).toEqual({ email: "a@b.com", name: "Asha" });
  });
  it("rejects unverified, missing or non-Google identities", () => {
    expect(verifiedGoogleProfile(user({ email: "a@b.com", email_verified: false }))).toBeNull();
    expect(verifiedGoogleProfile(user({ email: "a@b.com" }))).toBeNull();
    expect(verifiedGoogleProfile(user({ email: "a@b.com", email_verified: true }, "email"))).toBeNull();
    expect(verifiedGoogleProfile(user({ email_verified: true }))).toBeNull();
    expect(verifiedGoogleProfile(null)).toBeNull();
  });
});

describe("PKCE", () => {
  it("builds an S256 authorize URL", () => {
    const { verifier, challenge } = newPkce();
    expect(verifier).not.toBe(challenge);
    const u = new URL(authorizeUrl({ url: "https://x.supabase.co" }, "https://app/auth/callback", challenge));
    expect(u.pathname).toBe("/auth/v1/authorize");
    expect(u.searchParams.get("provider")).toBe("google");
    expect(u.searchParams.get("code_challenge_method")).toBe("s256");
  });
});
