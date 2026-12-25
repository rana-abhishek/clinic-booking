import "server-only";
import postgres from "postgres";

declare global {
  var __sql: ReturnType<typeof postgres> | undefined;
}

/** Server-only Postgres client. `prepare: false` is required by the Supabase transaction pooler. */
export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  globalThis.__sql ??= postgres(url, { prepare: false, max: 5 });
  return globalThis.__sql;
}
