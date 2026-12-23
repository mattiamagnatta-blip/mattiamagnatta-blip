import { COSTS, FORMATS, STATES, UNKNOWN, type Opportunity } from "./options.ts";

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatGrades(grades: number[] | null) {
  if (!grades?.length) return UNKNOWN;
  const g = [...grades].sort((a, b) => a - b);
  if (g.length === 1) return `Grade ${g[0]}`;
  const consecutive = g.every((n, i) => i === 0 || n === g[i - 1] + 1);
  return consecutive ? `Grades ${g[0]}–${g[g.length - 1]}` : `Grades ${g.join(", ")}`;
}

export function formatPlace(o: Pick<Opportunity, "format" | "location" | "states">) {
  if (o.location) return o.location;
  if (o.states.length) return o.states.map((s) => STATES[s] ?? s).join(", ");
  return o.format === "online" ? FORMATS.online : UNKNOWN;
}

export const formatCost = (o: Pick<Opportunity, "cost_type">) => (o.cost_type ? COSTS[o.cost_type] : UNKNOWN);

export function daysLeftLabel(days: number) {
  if (days < 0) return "Closed";
  if (days === 0) return "Due today";
  return days === 1 ? "1 day left" : `${days} days left`;
}

export function slugify(s: string) {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "") || "listing";
}
