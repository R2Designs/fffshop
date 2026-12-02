// Applies drizzle/ migrations before `next build`. Skipped when DATABASE_URL
// is unset, so builds without a database (local, anonymous-only) still work.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL not set, skipping (accounts stay off)");
  process.exit(0);
}
const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  console.log("[migrate] database is up to date");
} finally {
  await pool.end();
}
