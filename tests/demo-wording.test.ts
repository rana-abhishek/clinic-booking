import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({ Fraunces: () => ({ variable: "f" }), Figtree: () => ({ variable: "g" }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/server/auth", () => ({ getUser: async () => null }));
vi.mock("@/app/login/actions", () => ({ login: async () => ({}), quickLogin: async () => {}, logout: async () => {} }));
vi.mock("@/app/Analytics", () => ({ Analytics: () => null }));

const FORBIDDEN = /demo|made up|sample|fictional/i;
const text = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("demo wording", () => {
  it("shows exactly one banner and no other demo wording on the layout and login pages", async () => {
    const { default: RootLayout, BANNER_TEXT, metadata } = await import("@/app/layout");
    const { default: LoginPage, metadata: loginMeta } = await import("@/app/login/page");
    const page = await LoginPage({ searchParams: Promise.resolve({ error: "nosample" }) });
    const html = renderToStaticMarkup(await RootLayout({ children: page }));
    const visible = text(html);

    expect(visible.split(BANNER_TEXT).length - 1).toBe(1);
    expect(html.match(/class="a-banner"/g)).toHaveLength(1);
    expect(visible.replace(BANNER_TEXT, "")).not.toMatch(FORBIDDEN);

    const title = metadata.title as { default: string; template: string };
    expect(`${title.default} ${title.template} ${metadata.description} ${(loginMeta as { title: string }).title}`).not.toMatch(FORBIDDEN);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
