/**
 * Post-login redirect target. Only same-site relative paths are allowed:
 * one leading "/", no "//" or "/\", no backslashes or control characters, no scheme.
 * Anything else falls back to "/".
 */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return "/";
  try {
    if (new URL(raw, "http://localhost").origin !== "http://localhost") return "/";
  } catch {
    return "/";
  }
  return raw;
}
