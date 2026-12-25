import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import postgres from "postgres";
import { resetDemoData } from "../src/server/demo-data";
import { migrate } from "../src/server/migrate";

// Throwaway local Postgres (no Docker). Migrates and seeds it, then stays up until Ctrl+C.
const port = Number(process.env.LOCAL_DB_PORT ?? 54329);
const pg = new EmbeddedPostgres({
  databaseDir: mkdtempSync(join(tmpdir(), "clinic-local-pg-")),
  user: "postgres", password: "postgres", port, persistent: false,
});
await pg.initialise();
await pg.start();
await pg.createDatabase("clinic");
const url = `postgres://postgres:postgres@localhost:${port}/clinic`;
const sql = postgres(url, { prepare: false, max: 1 });
await migrate(sql);
await resetDemoData(sql);
await sql.end();
console.log(`\nLocal database ready. Put these in .env.local:\nDATABASE_URL=${url}\nMIGRATION_DATABASE_URL=${url}\nSESSION_SECRET=any-throwaway-string-of-32-or-more-chars\n\nCtrl+C to stop (data is discarded).`);
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
