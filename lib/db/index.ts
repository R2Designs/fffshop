import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { singleton } from "../cache";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;

/** True when a Postgres connection string is configured. Without one, goshopp runs anonymous-only. */
export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Shared Drizzle client (one pg pool per server instance). Throws when
 * DATABASE_URL is unset, so call isDbConfigured() first on optional paths.
 */
export function getDb(): DB {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return singleton("db", () => {
    const pool = new Pool({ connectionString: url, max: 5 });
    return drizzle(pool, { schema });
  });
}

export { schema };
