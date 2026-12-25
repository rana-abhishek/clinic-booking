import postgres from "postgres";
import { resetDemoData } from "../src/server/demo-data";

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("Set MIGRATION_DATABASE_URL (or DATABASE_URL).");
  process.exit(1);
}
const sql = postgres(url, { prepare: false, max: 1 });
try {
  await resetDemoData(sql);
  console.log("Demo data reset: Tulsi Court Clinic, 4 doctors, sample patients, 1 sample admin.");
} finally {
  await sql.end();
}
