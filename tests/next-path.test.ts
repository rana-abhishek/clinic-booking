import { describe, expect, it } from "vitest";
import { safeNextPath } from "../src/lib/next-path";

describe("safeNextPath (open-redirect guard)", () => {
  it("keeps same-site relative paths, including query strings", () => {
    expect(safeNextPath("/book?service=a&date=2031-01-01")).toBe("/book?service=a&date=2031-01-01");
    expect(safeNextPath("/appointments")).toBe("/appointments");
  });

  it.each([
    ["absolute URL", "https://evil.example/x"],
    ["protocol-relative", "//evil.example"],
    ["slash-backslash", "/\\evil.example"],
    ["backslash later", "/a\\b"],
    ["javascript scheme", "javascript:alert(1)"],
    ["no leading slash", "book"],
    ["empty", ""],
    ["tab inside", "/\t/evil.example"],
    ["newline inside", "/\n/evil.example"],
    ["encoded scheme-like", "https:evil.example"],
  ])("falls back to / for %s", (_n, v) => {
    expect(safeNextPath(v)).toBe("/");
  });

  it.each(["/%2F%2Fevil.example", "/%5Cevil.example", "%2F%2Fevil.example"])("stays same-origin for encoded %s", (v) => {
    const r = safeNextPath(v);
    expect(r === "/" || new URL(r, "http://x").origin === "http://x").toBe(true);
  });

  it("falls back to / for non-strings", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath(["/ok"])).toBe("/");
  });
});
