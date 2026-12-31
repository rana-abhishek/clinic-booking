import { describe, expect, it } from "vitest";
import { parseContact } from "../src/server/login";

describe("parseContact", () => {
  it("accepts emails and Indian mobiles, rejects junk", () => {
    expect(parseContact(" A@B.com ")).toEqual({ email: "a@b.com" });
    expect(parseContact("+91 90000-00001")).toEqual({ phone: "9000000001" });
    expect(parseContact("09000000001")).toEqual({ phone: "9000000001" });
    expect(parseContact("12345")).toBeNull();
    expect(parseContact("")).toBeNull();
  });
});
