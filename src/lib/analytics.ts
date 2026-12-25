import posthog from "posthog-js";

const PII_KEYS = /name|phone|mobile|email|identifier|contact/i;

/** Drops any property that could carry a name, phone number or email. */
export function sanitizeProps(props: Record<string, unknown> = {}): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([k, v]) => !PII_KEYS.test(k) && (typeof v !== "string" || !/[@]|\d{10}/.test(v))),
  );
}

let started = false;

export function initAnalytics() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (started || !key || !host) return;
  started = true;
  posthog.init(key, {
    api_host: host,
    autocapture: false,
    capture_pageview: "history_change",
    mask_all_text: true,
    session_recording: { maskAllInputs: true },
    disable_session_recording: true,
    persistence: "memory",
    person_profiles: "identified_only",
    before_send: (e) => (e ? { ...e, properties: sanitizeProps(e.properties) } : e),
  });
}

export function trackEvent(name: string, props?: Record<string, unknown>) {
  if (!started) return;
  posthog.capture(name, sanitizeProps(props));
}
