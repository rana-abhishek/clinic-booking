import type { PostHog } from "posthog-js";

const PII_KEYS = /name|phone|mobile|email|identifier|contact/i;

/** Drops any property that could carry a name, phone number or email. */
export function sanitizeProps(props: Record<string, unknown> = {}): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([k, v]) => !PII_KEYS.test(k) && (typeof v !== "string" || !/[@]|\d{10}/.test(v))),
  );
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const URL_KEY = /^\$.*(url|pathname|referrer)$/i;

function scrubUrl(v: string): string {
  return (v.split(/[?#]/)[0] ?? "").replace(UUID, ":id");
}

/** Rewrites URL-like properties: strips query and hash, replaces UUID path segments with :id. */
export function scrubUrlProps(props: Record<string, unknown> = {}): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).map(([k, v]) => [k, URL_KEY.test(k) && typeof v === "string" ? scrubUrl(v) : v]),
  );
}

let client: PostHog | null = null;
let ready: Promise<void> | undefined;

/** Idempotent. Every caller gets the same promise, so `await initAnalytics()` means the client is ready. */
export function initAnalytics(): Promise<void> {
  ready ??= start();
  return ready;
}

async function start() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!key || !host) return;
  const { default: posthog } = await import("posthog-js");
  posthog.init(key, {
    api_host: host,
    autocapture: false,
    capture_pageview: "history_change",
    mask_all_text: true,
    session_recording: { maskAllInputs: true },
    disable_session_recording: true,
    persistence: "memory",
    person_profiles: "identified_only",
    before_send: (e) => (e ? { ...e, properties: scrubUrlProps(sanitizeProps(e.properties)) } : e),
  });
  client = posthog;
}

export function trackEvent(name: string, props?: Record<string, unknown>) {
  if (!client) return;
  client.capture(name, sanitizeProps(props));
}
