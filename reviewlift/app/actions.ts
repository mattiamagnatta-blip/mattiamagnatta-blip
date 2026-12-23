"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createLoginToken, getBusiness, logInWithToken, logOut, requireBusiness, requireUser } from "@/lib/auth";
import { addCustomers, CONSENT_METHODS, isEmail, parseCustomerLines } from "@/lib/customers";
import { db } from "@/lib/db";
import { draftReply } from "@/lib/draft-reply";
import type { MessageKind } from "@/lib/email-template";
import { normalizeReviewUrl } from "@/lib/google-url";
import { sendEmails } from "@/lib/mailer";
import { sendNextBatch, unsubscribe } from "@/lib/review-requests";
import { APP_NAME, appUrl, DAILY_AI_LIMIT } from "@/lib/site";
import { newSlug, newToken, normalizeEmail } from "@/lib/tokens";

export type FormState = { ok?: string; error?: string; values?: Record<string, string> };

function text(form: FormData, name: string, max: number) {
  const value = form.get(name);
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim().slice(0, max) : "";
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// --- Signing in -----------------------------------------------------------

export async function requestLogin(_: FormState, form: FormData): Promise<FormState> {
  const email = normalizeEmail(text(form, "email", 254));
  if (!isEmail(email)) return { error: "Enter a valid email address.", values: { email } };
  const token = await createLoginToken(email);
  if (!token) return { error: "Too many sign-in emails for this address. Try again in an hour.", values: { email } };
  const url = `${appUrl()}/login/verify?token=${token}`;
  const result = await sendEmails(
    [{
      to: email,
      fromName: APP_NAME,
      subject: `Sign in to ${APP_NAME}`,
      text: `Use this link to sign in. It works once and expires in 20 minutes.\n\n${url}\n\nIf you didn't ask for this, ignore this email.`,
      html: `<p>Use this link to sign in. It works once and expires in 20 minutes.</p><p><a href="${url}">Sign in to ${APP_NAME}</a></p><p>If you didn't ask for this, ignore this email.</p>`,
    }],
    newToken(),
  );
  if (result.outcome !== "accepted" || result.failedIndexes.length) {
    return { error: "We couldn't send the sign-in email. Try again in a few minutes.", values: { email } };
  }
  return { ok: `Check ${email} for a sign-in link.` };
}

export async function verifyLogin(_: FormState, form: FormData): Promise<FormState> {
  if (!(await logInWithToken(text(form, "token", 200)))) {
    return { error: "This link has expired or was already used." };
  }
  redirect("/dashboard");
}

export async function signOut() {
  await logOut();
  redirect("/");
}

// --- Business details -----------------------------------------------------

export async function saveBusiness(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = {
    name: text(form, "name", 80).replace(/\s+/g, " "),
    address: text(form, "address", 300),
    reviewUrl: text(form, "reviewUrl", 500),
  };
  const reviewUrl = normalizeReviewUrl(values.reviewUrl);
  if (!values.name) return { error: "Enter your business name.", values };
  if (values.address.length < 10) return { error: "Enter your full mailing address. It has to appear in every email.", values };
  if (!reviewUrl) {
    return { error: "That isn't a Google review link. It should start with g.page/r/ or search.google.com/local/writereview.", values };
  }
  const existing = await getBusiness(user.id);
  if (existing) {
    // The short link stays the same, so printed signs keep working.
    await db().query("update businesses set name = $2, mailing_address = $3, google_review_url = $4 where owner_id = $1",
      [user.id, values.name, values.address, reviewUrl]);
    revalidatePath("/", "layout");
    return { ok: "Saved.", values: { ...values, reviewUrl } };
  }
  await db().query(
    "insert into businesses (owner_id, slug, name, mailing_address, google_review_url) values ($1, $2, $3, $4, $5) on conflict (owner_id) do nothing",
    [user.id, newSlug(), values.name, values.address, reviewUrl]);
  redirect("/dashboard");
}

// --- Customers ------------------------------------------------------------

export async function saveCustomers(_: FormState, form: FormData): Promise<FormState> {
  const { business } = await requireBusiness();
  const values = { people: text(form, "people", 50_000), method: text(form, "method", 40) };
  const { customers, invalid } = parseCustomerLines(values.people);
  if (!customers.length && !invalid.length) return { error: "Add at least one customer.", values };
  if (customers.length > 500) return { error: "Add up to 500 customers at a time.", values };
  if (!(CONSENT_METHODS as readonly string[]).includes(values.method)) return { error: "Choose how they agreed.", values };
  if (form.get("consent") !== "on") return { error: "Only add people who agreed to be contacted. Tick the box to confirm.", values };

  const { added, skipped } = await addCustomers(business.id, customers, values.method);
  revalidatePath("/customers");
  const ok = `Added ${plural(added, "customer")}.${skipped ? ` Skipped ${skipped} already on your list or unsubscribed.` : ""}`;
  if (invalid.length) {
    return {
      ok: added || skipped ? ok : undefined,
      error: `${plural(invalid.length, "line")} had no valid email address. Fix and add again.`,
      values: { method: values.method, people: invalid.join("\n") },
    };
  }
  return { ok, values: { method: values.method, people: "" } };
}

export async function removeCustomer(form: FormData) {
  const { business } = await requireBusiness();
  await db().query("delete from customers where id::text = $1 and business_id = $2", [text(form, "id", 40), business.id]);
  revalidatePath("/customers");
}

export async function sendEmailsToAll(kind: MessageKind): Promise<FormState> {
  const { user, business } = await requireBusiness();
  if (kind !== "request" && kind !== "reminder") return { error: "Unknown email type." };
  const { sent, failed, error } = await sendNextBatch(business, user.email, kind);
  revalidatePath("/dashboard");
  if (error) return { error };
  return {
    ok: `Sent ${plural(sent, kind === "request" ? "request" : "reminder")}.`,
    error: failed ? `${plural(failed, "address", "addresses")} couldn't be emailed. See your customer list.` : undefined,
  };
}

export async function confirmUnsubscribe(token: string): Promise<FormState> {
  return (await unsubscribe(String(token))) ? { ok: "done" } : { error: "This link isn't valid." };
}

// --- Replies --------------------------------------------------------------

export async function createReply(_: FormState, form: FormData): Promise<FormState> {
  const { business } = await requireBusiness();
  const values = { reviewer: text(form, "reviewer", 80), stars: text(form, "stars", 1), review: text(form, "review", 5000) };
  const stars = /^[1-5]$/.test(values.stars) ? Number(values.stars) : null;
  if (!values.review && !stars) return { error: "Paste the review, or choose its star rating if it has no text.", values };

  // Count and record in one statement so parallel requests can't slip past the limit by much.
  const { rowCount } = await db().query(
    `insert into ai_calls (business_id) select $1
     where (select count(*) from ai_calls where business_id = $1 and created_at > now() - interval '1 day') < $2`,
    [business.id, DAILY_AI_LIMIT]);
  const result = rowCount
    ? await draftReply({ businessName: business.name, reviewerName: values.reviewer, stars, reviewText: values.review })
    : { error: `You've used today's ${DAILY_AI_LIMIT} AI drafts, so write this reply yourself.` };

  const draft = "draft" in result ? result.draft : null;
  await db().query(
    "insert into replies (business_id, reviewer_name, stars, review_text, ai_draft, reply_text) values ($1, $2, $3, $4, $5, $6)",
    [business.id, values.reviewer, stars, values.review, draft, draft ?? ""]);
  revalidatePath("/replies");
  return "error" in result ? { error: `Review saved below. ${result.error}` } : { ok: "Draft ready below. Read it before you approve it." };
}

export async function approveReply(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { business } = await requireBusiness();
  const reply = text(form, "reply", 4000);
  if (!reply) return { error: "Write a reply before approving it.", values: { reply } };
  await db().query(
    "update replies set reply_text = $3, approved_at = now() where id::text = $1 and business_id = $2 and approved_at is null",
    [String(id), business.id, reply]);
  revalidatePath("/replies");
  return {};
}

export async function reopenReply(form: FormData) {
  const { business } = await requireBusiness();
  await db().query("update replies set approved_at = null where id::text = $1 and business_id = $2", [text(form, "id", 40), business.id]);
  revalidatePath("/replies");
}

export async function deleteReply(form: FormData) {
  const { business } = await requireBusiness();
  await db().query("delete from replies where id::text = $1 and business_id = $2", [text(form, "id", 40), business.id]);
  revalidatePath("/replies");
}
