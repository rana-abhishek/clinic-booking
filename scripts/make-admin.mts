import postgres from "postgres";

const id = process.argv[2]?.trim();
const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!id || !url) {
  console.error("Usage: DATABASE_URL=... npm run make-admin -- <email-or-phone>");
  process.exit(1);
}
const sql = postgres(url, { prepare: false, max: 1 });
try {
  const rows = await sql`update users set is_admin = true where email = ${id.toLowerCase()} or phone = ${id} returning display_name`;
  if (rows.length === 0) {
    console.error("No such user. Log in once as a patient with that email or phone first.");
    process.exitCode = 1;
  } else {
    console.log(`${rows[0]?.display_name} is now an admin.`);
  }
} finally {
  await sql.end();
}
