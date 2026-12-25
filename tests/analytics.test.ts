import { describe, expect, it } from "vitest";
import { scrubUrlProps } from "../src/lib/analytics";

const ID = "3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b";

describe("scrubUrlProps", () => {
  it("removes appointment ids and query strings from URL-like properties", () => {
    const out = scrubUrlProps({
      $current_url: `https://clinic.example/appointments/${ID}?booked=1&s=x#top`,
      $pathname: `/appointments/${ID}`,
      $referrer: `https://clinic.example/appointments/${ID}?booked=1&s=x`,
      $initial_current_url: `https://clinic.example/appointments/${ID}?booked=1&s=x`,
      $initial_pathname: `/appointments/${ID}`,
      $initial_referrer: `https://clinic.example/appointments/${ID}?s=x`,
      $prev_pageview_pathname: `/appointments/${ID}`,
      service: "checkup",
    });
    const text = JSON.stringify(out);
    expect(text).not.toContain(ID);
    expect(text).not.toMatch(/[?#]|booked|s=x/);
    expect(out.$pathname).toBe("/appointments/:id");
    expect(out.service).toBe("checkup");
  });
});
