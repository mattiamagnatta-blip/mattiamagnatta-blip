"use server";

import { redirect } from "next/navigation";
import { FEATURED_DAYS, FEATURED_SLOTS, featuredPriceCents, siteUrl } from "@/lib/config";
import { query } from "@/lib/db";
import { slugify } from "@/lib/format";
import { getVisibleListing } from "@/lib/listings";
import { isEmail, parseListing, type FormErrors, type FormValues } from "@/lib/parse-listing";
import { stripe } from "@/lib/stripe";
import { confirmSignup, startSignup, unsubscribe } from "@/lib/subscribers";
import { randomBytes } from "node:crypto";

export type SignupState = { ok?: boolean; error?: string; email?: string };

export async function signupAction(_: SignupState, form: FormData): Promise<SignupState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (form.get("website")) return { ok: true, email }; // hidden field: only bots fill it in
  if (!isEmail(email)) return { error: "Enter a full email address, like name@example.com.", email };
  try {
    await startSignup(email);
    return { ok: true, email };
  } catch (e) {
    console.error("Signup failed:", e);
    return { error: "We couldn’t send the confirmation email. Please try again later.", email };
  }
}

export async function confirmAction(form: FormData) {
  redirect((await confirmSignup(String(form.get("token") ?? ""))) ? "/confirm?done=1" : "/confirm?expired=1");
}

export async function unsubscribeAction(form: FormData) {
  await unsubscribe(String(form.get("token") ?? ""));
  redirect("/unsubscribe?done=1");
}

export type ListingFormState = { errors: FormErrors; values: FormValues; n: number };

export async function submitListingAction(prev: ListingFormState, form: FormData): Promise<ListingFormState> {
  if (form.get("website")) redirect("/submit?sent=1");
  const { values, errors, data } = parseListing(form);
  const email = String(form.get("submitter_email") ?? "").trim().toLowerCase();
  values.submitter_email = email;
  if (!isEmail(email)) errors.submitter_email = "Enter an email address we can reply to.";
  if (!data || Object.keys(errors).length) return { errors, values, n: prev.n + 1 };

  const [{ mine, total }] = await query<{ mine: number; total: number }>(
    `SELECT count(*) FILTER (WHERE submitter_email = $1)::int AS mine, count(*)::int AS total
     FROM opportunities WHERE submitter_email IS NOT NULL AND created_at > now() - interval '1 day'`, [email]);
  if (mine >= 5 || total >= 100)
    return { errors: { form: "We’ve reached today’s limit for submissions. Please try again tomorrow." }, values, n: prev.n + 1 };

  // Always pending and unverified, whatever the form sent.
  const row = { ...data, slug: `${slugify(data.name)}-${randomBytes(3).toString("hex")}`, submitter_email: email, status: "pending" };
  const cols = Object.keys(row);
  await query(`INSERT INTO opportunities (${cols.join(",")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")})`, Object.values(row));
  redirect("/submit?sent=1");
}

export async function checkoutAction(form: FormData) {
  const listing = await getVisibleListing(String(form.get("listing") ?? ""));
  if (!listing) redirect("/feature?error=listing");
  const [{ n }] = await query<{ n: number }>("SELECT count(*)::int AS n FROM visible_opportunities WHERE sponsored_until IS NOT NULL AND id <> $1", [listing.id]);
  if (n >= FEATURED_SLOTS) redirect("/feature?error=full");

  let url: string | null = null;
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: featuredPriceCents(),
          product_data: { name: `Sponsored listing, ${FEATURED_DAYS} days: ${listing.name}` },
        },
      }],
      metadata: { opportunity_id: listing.id },
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      success_url: `${siteUrl()}/feature?paid=1`,
      cancel_url: `${siteUrl()}/feature?listing=${listing.slug}`,
    });
    url = session.url;
  } catch (e) {
    console.error("Stripe checkout failed:", e);
  }
  redirect(url ?? "/feature?error=stripe");
}
