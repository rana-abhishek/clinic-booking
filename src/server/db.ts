import "server-only";
import postgres from "postgres";

declare global {
  var __sql: ReturnType<typeof postgres> | undefined;
  var __sqlLastUsed: number | undefined;
}

/** A pool unused for longer than this is replaced before use (see below). */
const STALE_AFTER_MS = 5_000;

/** How long a replaced pool may finish queries already running on it before its connections are cut (seconds). */
export const OLD_POOL_GRACE_S = 60;

/**
 * Server-only Postgres client. `prepare: false` is required by the Supabase transaction pooler.
 *
 * Why the pool is recycled: on Vercel an idle instance is frozen with its sockets open. While it sleeps the pooler
 * drops them, and on thaw the driver writes to a dead socket and waits for TCP to give up (40-60s+), so pages that
 * query the database hang while pages that do not stay fast. `idle_timeout` cannot help because timers are frozen too.
 * So a pool not used for STALE_AFTER_MS is discarded (its sockets are abandoned) and a fresh one is opened.
 * `end({ timeout })` lets queries already running on the old pool finish (up to OLD_POOL_GRACE_S) instead of cutting
 * them off; an idle old pool closes at once. `connect_timeout` bounds new connections. (No `statement_timeout`: the Supabase pooler rejects startup parameters.)
 */
export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const now = Date.now();
  const stale = globalThis.__sql && now - (globalThis.__sqlLastUsed ?? 0) > STALE_AFTER_MS;
  if (stale) {
    const old = globalThis.__sql!;
    globalThis.__sql = undefined;
    void old.end({ timeout: OLD_POOL_GRACE_S }).catch(() => {});
  }
  globalThis.__sql ??= postgres(url, {
    prepare: false,
    max: 3,
    // Supabase's pooler (Supavisor < 2.10) never answers pipelined queries, so send one per connection at a time.
    max_pipeline: 1,
    // Backstop (seconds) for a pooler that stops answering: the query rejects and the pool reconnects.
    query_timeout: 5,
    connect_timeout: 10,
    idle_timeout: 10,
    max_lifetime: 300,
  });
  globalThis.__sqlLastUsed = now;
  return globalThis.__sql;
}
