// Checks data/listings.json for missing sources, bad values and duplicates.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const NULLABLE = ["grades", "eligibility_note", "format", "location", "program_dates", "cost_type",
  "cost_note", "financial_aid", "aid_note", "deadline", "deadline_note"];
const REQUIRED = ["slug", "name", "organization", "type", "description", "subjects", "states",
  "official_url", "source_urls", "last_verified_at"];
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function checkListings(listings) {
  const problems = [];
  const seen = new Set();
  for (const l of listings) {
    const bad = (msg) => problems.push(`${l.slug ?? l.name ?? "(unnamed)"}: ${msg}`);
    for (const k of REQUIRED) if (l[k] == null || l[k] === "") bad(`missing ${k}`);
    // An unknown must be written as null on purpose, never just left out.
    for (const k of NULLABLE) if (!(k in l)) bad(`${k} must be present (use null if not stated)`);
    if (seen.has(l.slug)) bad("duplicate slug");
    seen.add(l.slug);
    if (!l.source_urls?.length) bad("needs at least one source link");
    const site = (u) => new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join(".");
    for (const u of l.source_urls ?? [])
      if (site(u) !== site(l.official_url)) bad(`source is not on the official site: ${u}`);
    if (l.deadline && !isDate(l.deadline)) bad("deadline must be YYYY-MM-DD");
    if (l.last_verified_at && !isDate(l.last_verified_at)) bad("last_verified_at must be YYYY-MM-DD");
    if (/acceptance rate/i.test(JSON.stringify(l))) bad("do not publish acceptance rates");
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const listings = JSON.parse(await readFile(new URL("../data/listings.json", import.meta.url), "utf8"));
  const problems = checkListings(listings);
  console.log(problems.length ? problems.join("\n") : `${listings.length} listings OK.`);
  process.exitCode = problems.length ? 1 : 0;
}
