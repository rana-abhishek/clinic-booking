import postgres from "postgres";
import { deleteNonSamplePatients } from "../src/server/cleanup";

// One-off, destructive. Run only after Google sign-in is verified and the owner says so.
const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url || process.argv[2] !== "--yes-delete") {
  console.error("Usage: DATABASE_URL=... npm run cleanup:shared-code -- --yes-delete");
  console.error("Permanently deletes all non-sample patients and their appointments.");
  process.exit(1);
}
const sql = postgres(url, { prepare: false, max: 1 });
try {
  const r = await deleteNonSamplePatients(sql);
  console.log(`Deleted ${r.patients} patients and ${r.appointments} appointments.`);
} finally {
  await sql.end();
}
