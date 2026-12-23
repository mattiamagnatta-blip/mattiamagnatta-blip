"use server";

import { redirect } from "next/navigation";
import type { ListingFormState } from "@/app/actions";
import { requireAdmin, signIn, signOut } from "@/lib/auth";
import { query } from "@/lib/db";
import { slugify } from "@/lib/format";
import { parseListing } from "@/lib/parse-listing";

export async function signInAction(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  if (!(await signIn(String(form.get("password") ?? "")))) {
    await new Promise((r) => setTimeout(r, 1000));
    return { error: "That password isn’t right." };
  }
  redirect("/admin");
}

export async function signOutAction() {
  await signOut();
  redirect("/admin/login");
}

const STATUS_FOR: Record<string, string> = { approve: "approved", reject: "rejected", archive: "archived" };

/** Creates (no id) or updates a listing. The button pressed decides whether its status changes. */
export async function saveListingAction(prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "save");
  const verified = form.get("verified") === "on";
  const { values, errors, data } = parseListing(form);

  const [current] = id ? await query<{ status: string; last_verified_at: string | null }>("SELECT status, last_verified_at FROM opportunities WHERE id = $1", [id]) : [];
  if (id && !current) redirect("/admin");
  const status = STATUS_FOR[intent] ?? current?.status ?? "pending";
  if (intent === "approve" && !verified) errors.verified = "Tick this after checking the official page. Listings can’t be approved unverified.";
  if (!data || Object.keys(errors).length) return { errors, values, n: prev.n + 1 };

  const cols = Object.keys(data);
  const params: unknown[] = [...Object.values(data), status, verified];
  if (id) {
    await query(
      `UPDATE opportunities SET ${cols.map((c, i) => `${c} = $${i + 1}`).join(", ")}, status = $${cols.length + 1},
         last_verified_at = CASE WHEN $${cols.length + 2} THEN site_today() ELSE last_verified_at END, updated_at = now()
       WHERE id = $${cols.length + 3}`, [...params, id]);
  } else {
    const [{ taken }] = await query<{ taken: boolean }>("SELECT EXISTS (SELECT 1 FROM opportunities WHERE slug = $1) AS taken", [slugify(data.name)]);
    const slug = slugify(data.name) + (taken ? `-${Date.now().toString(36)}` : "");
    await query(
      `INSERT INTO opportunities (${cols.join(", ")}, status, last_verified_at, slug)
       VALUES (${cols.map((_, i) => `$${i + 1}`).join(", ")}, $${cols.length + 1}, CASE WHEN $${cols.length + 2} THEN site_today() END, $${cols.length + 3})`,
      [...params, slug]);
  }
  redirect("/admin?saved=1");
}

/** "I looked at the official page and nothing changed." */
export async function reverifyAction(form: FormData) {
  await requireAdmin();
  await query("UPDATE opportunities SET last_verified_at = site_today(), updated_at = now() WHERE id = $1 AND status = 'approved'", [String(form.get("id"))]);
  redirect(`/admin?view=${encodeURIComponent(String(form.get("view") ?? ""))}&saved=1`);
}

export async function endSponsorshipAction(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  await query("UPDATE sponsorships SET ends_at = now() WHERE opportunity_id = $1 AND ends_at > now()", [id]);
  redirect(`/admin/${id}`);
}
