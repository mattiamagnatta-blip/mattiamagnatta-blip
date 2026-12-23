import { readFile } from "node:fs/promises";
import pg from "pg";

if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL first (see .env.example).");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
  await client.query("COMMIT");
  console.log("Database schema is up to date.");
} finally {
  await client.end();
}
