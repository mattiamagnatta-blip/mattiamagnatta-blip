import "server-only";
import pg from "pg";

// Keep DATE columns as "YYYY-MM-DD" strings; JS Dates would shift them across time zones.
pg.types.setTypeParser(1082, (v) => v);

const globalForPg = globalThis as unknown as { pool?: pg.Pool };

function pool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  globalForPg.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  return globalForPg.pool;
}

export async function query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(sql, params)).rows;
}
