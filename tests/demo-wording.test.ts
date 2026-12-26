import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({ Fraunces: () => ({ variable: "f" }), Figtree: () => ({ variable: "g" }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {}, replace() {} }), redirect() {}, notFound() {} }));
vi.mock("@/app/book/actions", () => ({ submitBooking: async () => ({}) }));
vi.mock("@/app/login/actions", () => ({ login: async () => ({}), quickLogin: async () => {}, logout: async () => {} }));
vi.mock("@/app/Analytics", () => ({ Analytics: () => null }));
vi.mock("@/lib/analytics", () => ({ initAnalytics: async () => {}, trackEvent: () => {} }));
vi.mock("@/server/db", () => ({ getSql: () => ({}) }));
vi.mock("@/server/auth", () => ({
  getUser: async () => null,
  requireUser: async () => ({ id: "u", displayName: "Asha Patil", isAdmin: false }),
  requireAdmin: async () => ({ id: "a", displayName: "Front Desk", isAdmin: true }),
  loginPath: () => "/login",
}));
vi.mock("@/server/admin", () => ({
  getToday: async (_sql: unknown, _admin: unknown, date: string) => ({
    ok: true, date,
    groups: [{ doctorId: "d0", doctorName: "Dr. Example", counts: { booked: 0, completed: 0, cancelled: 0, no_show: 0 }, appointments: [] }],
  }),
}));
vi.mock("@/app/admin/actions", () => ({ adminMarkCompleted: async () => ({ ok: true }), adminMarkNoShow: async () => ({ ok: true }), adminCancelAppointment: async () => ({ ok: true }) }));
vi.mock("@/server/booking-service", async (orig) => ({ ...(await orig<object>()), listAppointments: async () => [] }));
vi.mock("@/server/clinic", async (orig) => {
  const real = await orig<typeof import("@/server/clinic")>();
  const { DOCTORS } = await import("@/server/demo-data");
  const catalog = DOCTORS.map((d, i) => ({
    id: `d${i}`, name: d.name, slug: d.name.toLowerCase().replace(/\W+/g, "-"), speciality: d.speciality, initials: d.initials,
    services: d.services.map(([name, minutes, rupees], j) => ({ id: `s${i}${j}`, doctorId: `d${i}`, name, slug: name.toLowerCase().replace(/\W+/g, "-"), durationMinutes: minutes, feePaise: rupees * 100 })),
    hours: [],
  }));
  return { ...real, loadCatalog: async () => catalog, loadSlotView: async () => ({ daysOff: new Set<string>(), rule: [], isFree: () => false }), loadNextAvailable: async () => new Map() };
});

const FORBIDDEN = /demo|made up|sample|fictional/i;
const text = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("demo wording", () => {
  it("shows exactly one banner and no other demo wording on the layout and login pages", async () => {
    const { default: RootLayout, BANNER_TEXT, metadata } = await import("@/app/layout");
    const { default: LoginPage, metadata: loginMeta } = await import("@/app/login/page");
    const page = await LoginPage({ searchParams: Promise.resolve({ error: "unavailable" }) });
    const html = renderToStaticMarkup(await RootLayout({ children: page }));
    const visible = text(html);

    expect(visible.split(BANNER_TEXT).length - 1).toBe(1);
    expect(html.match(/class="a-banner"/g)).toHaveLength(1);
    expect(visible.replace(BANNER_TEXT, "")).not.toMatch(FORBIDDEN);

    const title = metadata.title as { default: string; template: string };
    expect(`${title.default} ${title.template} ${metadata.description} ${(loginMeta as { title: string }).title}`).not.toMatch(FORBIDDEN);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("has no demo wording on any page's own copy or in the seed data", async () => {
    const { CLINIC, DOCTORS, PATIENTS, DEMO_PATIENT_EMAIL, DEMO_ADMIN_EMAIL } = await import("@/server/demo-data");
    const seed = JSON.stringify([CLINIC, DOCTORS, PATIENTS, DEMO_PATIENT_EMAIL, DEMO_ADMIN_EMAIL]);
    expect(seed).not.toMatch(FORBIDDEN);

    const { default: Home } = await import("@/app/page");
    const { default: Book, metadata: bookMeta } = await import("@/app/book/page");
    const { default: Appointments, metadata: apptMeta } = await import("@/app/appointments/page");
    const { default: Admin, metadata: adminMeta } = await import("@/app/admin/page");
    const { default: NotFound, metadata: nfMeta } = await import("@/app/not-found");
    const { default: ErrorPage } = await import("@/app/error");
    const Loading = [
      (await import("@/app/book/loading")).default,
      (await import("@/app/appointments/loading")).default,
      (await import("@/app/admin/loading")).default,
    ];

    const pages = {
      home: await Home(),
      book: await Book({ searchParams: Promise.resolve({}) }),
      bookWithService: await Book({ searchParams: Promise.resolve({ service: "general-consultation" }) }),
      appointments: await Appointments({ searchParams: Promise.resolve({ cancelled: "1", late: "1" }) }),
      admin: await Admin({ searchParams: Promise.resolve({}) }),
      notFound: NotFound(),
      error: ErrorPage({ error: new Error("x"), reset: () => {} }),
      ...Object.fromEntries(Loading.map((L, i) => [`loading${i}`, L()])),
    };
    for (const [name, el] of Object.entries(pages)) {
      const copy = text(renderToStaticMarkup(el));
      expect(copy.length, name).toBeGreaterThan(0);
      expect(copy, name).not.toMatch(FORBIDDEN);
      expect(copy, name).not.toMatch(/later stage|coming soon|placeholder/i);
    }
    expect(JSON.stringify([bookMeta, apptMeta, adminMeta, nfMeta])).not.toMatch(FORBIDDEN);
  });
});
