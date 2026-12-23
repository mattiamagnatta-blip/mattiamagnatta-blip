import { z } from "zod";
import { db } from "./db";
import { emailHash, normalizeEmail } from "./tokens";

export const CONSENT_METHODS = ["In person", "On a paper form", "On our website", "By phone", "By email or text"] as const;

export type NewCustomer = { name: string; email: string };

const emailSchema = z.email().max(254);
export const isEmail = (value: string) => emailSchema.safeParse(value).success;

/** Reads "Name, email" lines (also tab-separated, or just an email). */
export function parseCustomerLines(text: string) {
  const customers: NewCustomer[] = [];
  const invalid: string[] = [];
  for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const parts = line.split(/[,;\t]/).map((s) => s.trim().replace(/^"|"$/g, "")).filter(Boolean);
    const email = normalizeEmail(parts.find((s) => s.includes("@")) ?? "");
    const name = parts.filter((s) => !s.includes("@")).join(" ").slice(0, 80);
    if (isEmail(email)) customers.push({ name, email });
    else invalid.push(line);
  }
  return { customers, invalid };
}

export async function addCustomers(businessId: string, customers: NewCustomer[], consentMethod: string) {
  const unique = [...new Map(customers.map((c) => [normalizeEmail(c.email), c])).entries()];
  const emails = unique.map(([email]) => email);
  const hashes = emails.map((e) => emailHash(businessId, e));
  // Anyone who unsubscribed before is left out, even if they are added again.
  const { rowCount } = await db().query(
    `insert into customers (business_id, name, email, email_hash, consent_method)
     select $1, t.name, t.email, t.hash, $5
     from unnest($2::text[], $3::text[], $4::text[]) as t(name, email, hash)
     where not exists (select 1 from unsubscribes u where u.business_id = $1 and u.email_hash = t.hash)
     on conflict (business_id, email) do nothing`,
    [businessId, unique.map(([, c]) => c.name), emails, hashes, consentMethod],
  );
  return { added: rowCount ?? 0, skipped: customers.length - (rowCount ?? 0) };
}

export type CustomerRow = {
  id: string; name: string; email: string; consent_at: Date; consent_method: string;
  unsubscribed: boolean; request_status: string | null; request_at: Date | null;
  reminder_status: string | null; reminder_at: Date | null;
};

export async function listCustomers(businessId: string) {
  const { rows } = await db().query<CustomerRow>(
    `select c.id, c.name, c.email, c.consent_at, c.consent_method, u.email_hash is not null as unsubscribed,
            q.status as request_status, q.sent_at as request_at, r.status as reminder_status, r.sent_at as reminder_at
     from customers c
     left join unsubscribes u on u.business_id = c.business_id and u.email_hash = c.email_hash
     left join messages q on q.business_id = c.business_id and q.email_hash = c.email_hash and q.kind = 'request'
     left join messages r on r.business_id = c.business_id and r.email_hash = c.email_hash and r.kind = 'reminder'
     where c.business_id = $1 order by c.created_at desc, c.id limit 1000`,
    [businessId],
  );
  return rows;
}
