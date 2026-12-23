import { COSTS, FORMATS, GRADES, STATES, SUBJECTS, TYPES } from "./options.ts";

export type FormValues = Record<string, string | string[]>;
export type FormErrors = Record<string, string>;
export type ListingData = {
  name: string; organization: string; type: string; description: string; subjects: string[];
  grades: number[] | null; eligibility_note: string | null; format: string | null; location: string | null;
  states: string[]; program_dates: string | null; cost_type: string | null; cost_note: string | null;
  financial_aid: boolean | null; aid_note: string | null; deadline: string | null; deadline_note: string | null;
  official_url: string; source_urls: string[];
};

export const isEmail = (s: string) => s.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(s);

export function isWebUrl(s: string) {
  try {
    const u = new URL(s);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") && !u.username;
  } catch {
    return false;
  }
}

export function isDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Shared by the public form and the admin editor. Blank optional fields become null ("Check official site"). */
export function parseListing(form: FormData): { values: FormValues; errors: FormErrors; data: ListingData | null } {
  const errors: FormErrors = {};
  const values: FormValues = {};
  const text = (k: string, max: number, required?: string) => {
    const v = String(form.get(k) ?? "").replace(/\r\n/g, "\n").trim();
    values[k] = v;
    if (!v && required) errors[k] = required;
    if (v.length > max) errors[k] = `Keep this under ${max} characters.`;
    return v;
  };
  const many = (k: string, allowed: readonly string[]) => {
    const v = form.getAll(k).map(String).filter((x) => allowed.includes(x));
    values[k] = v;
    return [...new Set(v)];
  };
  const oneOf = (k: string, allowed: object, required?: string) => {
    const v = text(k, 40, required);
    if (v && !Object.hasOwn(allowed, v)) errors[k] = "Choose one of the options.";
    return v || null;
  };

  const name = text("name", 140, "Enter the program's name.");
  const organization = text("organization", 140, "Enter who runs it.");
  const type = oneOf("type", TYPES, "Choose a type.");
  const description = text("description", 1200, "Describe the program in your own words.");
  const subjects = many("subjects", SUBJECTS);
  if (!subjects.length) errors.subjects = "Choose at least one subject.";
  const grades = many("grades", GRADES.map(String)).map(Number);
  const official_url = text("official_url", 500, "Enter the official page's address.");
  if (official_url && !isWebUrl(official_url)) errors.official_url = "Enter a full web address, starting with https://";
  const deadline = text("deadline", 10);
  if (deadline && !isDate(deadline)) errors.deadline = "Enter a valid date.";
  const sources = text("source_urls", 3000).split(/\s+/).filter(Boolean);
  if (!sources.every(isWebUrl)) errors.source_urls = "Put one full web address on each line.";
  const aid = oneOf("financial_aid", { yes: 1, no: 1 });

  const data: ListingData = {
    name, organization, type: type ?? "", description, subjects,
    grades: grades.length ? grades : null,
    eligibility_note: text("eligibility_note", 400) || null,
    format: oneOf("format", FORMATS),
    location: text("location", 160) || null,
    states: many("states", Object.keys(STATES)),
    program_dates: text("program_dates", 160) || null,
    cost_type: oneOf("cost_type", COSTS),
    cost_note: text("cost_note", 300) || null,
    financial_aid: aid === null ? null : aid === "yes",
    aid_note: text("aid_note", 300) || null,
    deadline: deadline || null,
    deadline_note: text("deadline_note", 300) || null,
    official_url,
    source_urls: sources.length ? sources : official_url ? [official_url] : [],
  };
  return { values, errors, data: Object.keys(errors).length ? null : data };
}
