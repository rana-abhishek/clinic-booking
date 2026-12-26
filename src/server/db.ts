import "server-only";
import postgres from "postgres";

declare global {
  var __sql: ReturnType<typeof postgres> | undefined;
}

/**
 * Server-only Postgres client. `prepare: false` is required by the Supabase transaction pooler.
 * The timeouts stop a dead or unreachable connection from holding a request for the platform's full time limit:
 * connect fails after 10s, idle connections are dropped after 10s (before a serverless instance is frozen with them open),
 * and no connection lives longer than 5 minutes.
 */
export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  globalThis.__sql ??= postgres(url, { prepare: false, max: 5, connect_timeout: 10, idle_timeout: 10, max_lifetime: 300 });
  return globalThis.__sql;
}
