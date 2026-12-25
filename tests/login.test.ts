import { describe, expect, it } from "vitest";
import { sanitizeProps } from "../src/lib/analytics";
import { parseIdentifier } from "../src/server/login";

describe("parseIdentifier", () => {
  it("accepts emails and Indian mobiles, rejects junk", () => {
    expect(parseIdentifier(" A@B.com ")).toEqual({ email: "a@b.com" });
    expect(parseIdentifier("+91 90000-00001")).toEqual({ phone: "9000000001" });
    expect(parseIdentifier("12345")).toBeNull();
    expect(parseIdentifier("")).toBeNull();
  });
});

describe("analytics sanitising", () => {
  it("removes anything that could be a name, number or email", () => {
    expect(sanitizeProps({ doctor: "gp", patient_name: "x", phone: "1", note: "a@b.com", n: 3, tel: "9000000001" })).toEqual({ doctor: "gp", n: 3 });
  });
});
