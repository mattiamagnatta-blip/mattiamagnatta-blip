// Adds listings from data/listings.json. Existing slugs are left alone, so admin edits survive.
import { readFile } from "node:fs/promises";
import pg from "pg";
import { checkListings } from "./check-data.mjs";

const COLUMNS = [
  "slug", "name", "organization", "type", "description", "subjects", "grades", "eligibility_note",
  "format", "location", "states", "program_dates", "cost_type", "cost_note", "financial_aid",
  "aid_note", "deadline", "deadline_note", "official_url", "source_urls", "last_verified_at",
];

if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL first (see .env.example).");
const listings = JSON.parse(await readFile(new URL("../data/listings.json", import.meta.url), "utf8"));
const problems = checkListings(listings);
if (problems.length) throw new Error("Fix data/listings.json first:\n" + problems.join("\n"));

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  let added = 0;
  for (const l of listings) {
    const { rowCount } = await client.query(
      `INSERT INTO opportunities (${COLUMNS.join(",")}, status)
       VALUES (${COLUMNS.map((_, i) => `$${i + 1}`).join(",")}, 'approved')
       ON CONFLICT (slug) DO NOTHING`,
      COLUMNS.map((c) => l[c]),
    );
    added += rowCount;
  }
  console.log(`Added ${added} listings; ${listings.length - added} already existed.`);
} finally {
  await client.end();
}
