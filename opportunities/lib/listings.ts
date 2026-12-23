import "server-only";
import { cache } from "react";
import { query } from "./db";
import { COSTS, DEADLINES, GRADES, STATES, SUBJECTS, TYPES, type Opportunity } from "./options";

export type Filters = {
  q: string; type: string; subject: string; grade: string; location: string; cost: string; deadline: string; aid: string;
};

export function readFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const get = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; };
  const pick = (k: string, allowed: readonly string[]) => (allowed.includes(get(k)) ? get(k) : "");
  return {
    q: get("q").slice(0, 100),
    type: pick("type", Object.keys(TYPES)),
    subject: pick("subject", SUBJECTS),
    grade: pick("grade", GRADES.map(String)),
    location: pick("location", ["online", ...Object.keys(STATES)]),
    cost: pick("cost", Object.keys(COSTS)),
    deadline: pick("deadline", Object.keys(DEADLINES)),
    aid: pick("aid", ["yes"]),
  };
}

export async function searchListings(f: Filters) {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => { params.push(value); where.push(sql.replaceAll("?", `$${params.length}`)); };

  for (const word of f.q.split(/\s+/).filter(Boolean).slice(0, 8))
    add(`concat_ws(' ', name, organization, description, location, array_to_string(subjects, ' ')) ILIKE ?`,
      `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  if (f.type) add("type = ?", f.type);
  if (f.subject) add("? = ANY(subjects)", f.subject);
  if (f.grade) add("?::int = ANY(grades)", Number(f.grade));
  if (f.location === "online") where.push("format IN ('online','hybrid')");
  else if (f.location) add("? = ANY(states)", f.location);
  if (f.cost) add("cost_type = ?", f.cost);
  if (f.deadline === "unlisted") where.push("deadline IS NULL");
  else if (f.deadline) add("deadline <= site_today() + ?::int", Number(f.deadline));
  if (f.aid) where.push("financial_aid");

  return query<Opportunity>(
    `SELECT * FROM visible_opportunities ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY (sponsored_until IS NOT NULL) DESC, deadline ASC NULLS LAST, name`, params);
}

export async function visibleStates() {
  const rows = await query<{ s: string }>("SELECT DISTINCT unnest(states) AS s FROM visible_opportunities");
  return rows.map((r) => r.s).filter((s) => STATES[s]).sort((a, b) => STATES[a].localeCompare(STATES[b]));
}

export const getVisibleListing = cache(async (slug: string) =>
  (await query<Opportunity>("SELECT * FROM visible_opportunities WHERE slug = $1", [slug]))[0] ?? null);
