import "server-only";
import Stripe from "stripe";
import { adminClient } from "./supabase/server";

/** Returns null unless a test key is set. Taking real money is a deliberate later step: see SETUP.md. */
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!/^(sk|rk)_test_/.test(key)) {
    console.error("[stripe] STRIPE_SECRET_KEY is not a test key, so payments are off.");
    return null;
  }
  return new Stripe(key);
}

const idOf = (x: string | { id: string } | null) => (typeof x === "string" ? x : (x?.id ?? null));

async function must<T extends { error: unknown }>(query: PromiseLike<T>) {
  const res = await query;
  if (res.error) throw res.error;
  return res;
}

/**
 * Grants what a finished checkout paid for. Both the webhook and the return page call
 * this, in either order and possibly twice, so running it again must change nothing.
 */
export async function fulfillCheckout(stripe: Stripe, sessionId: string) {
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const userId = session.metadata?.user_id;
  if (!userId || session.status !== "complete" || session.payment_status === "unpaid") return null;
  if (session.mode === "payment") {
    await must(
      adminClient().from("purchases").upsert(
        { user_id: userId, stripe_session_id: session.id, stripe_payment_intent_id: idOf(session.payment_intent) },
        { onConflict: "stripe_session_id", ignoreDuplicates: true },
      ),
    );
  } else if (session.subscription) {
    await syncSubscription(stripe, idOf(session.subscription)!);
  }
  return userId;
}

/** Copies the plan's current state from Stripe, so events arriving out of order don't matter. */
export async function syncSubscription(stripe: Stripe, subscriptionId: string) {
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const userId = sub.metadata.user_id;
  const item = sub.items.data[0];
  if (!userId || !item) return;

  const db = adminClient();
  const live = sub.status === "active" || sub.status === "trialing";
  const { data: current } = await must(
    db.from("subscriptions").select("stripe_subscription_id").eq("user_id", userId).maybeSingle(),
  );
  // News about an old, ended plan must not overwrite the plan that replaced it.
  if (current && current.stripe_subscription_id !== sub.id && !live) return;

  const date = (s: number) => new Date(s * 1000).toISOString();
  const cancelsAt = sub.cancel_at ?? (sub.cancel_at_period_end ? item.current_period_end : null);
  await must(
    db.from("subscriptions").upsert({
      user_id: userId,
      stripe_subscription_id: sub.id,
      status: sub.status,
      cancels_at: cancelsAt ? date(cancelsAt) : null,
      period_start: date(item.current_period_start),
      period_end: date(item.current_period_end),
    }),
  );
}

/** A full refund cancels the credit if it hasn't been used. */
export async function refundPurchase(charge: Stripe.Charge) {
  const paymentIntent = idOf(charge.payment_intent);
  if (!charge.refunded || !paymentIntent) return;
  await must(adminClient().from("purchases").update({ refunded: true }).eq("stripe_payment_intent_id", paymentIntent));
}

export async function getOrCreateCustomer(stripe: Stripe, userId: string, email: string | undefined) {
  const db = adminClient();
  const find = async () =>
    (await must(db.from("customers").select("stripe_customer_id").eq("user_id", userId).maybeSingle())).data
      ?.stripe_customer_id as string | undefined;
  const existing = await find();
  if (existing) return existing;
  const customer = await stripe.customers.create(
    { email, metadata: { user_id: userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  await must(db.from("customers").upsert({ user_id: userId, stripe_customer_id: customer.id }, { onConflict: "user_id", ignoreDuplicates: true }));
  return (await find()) ?? customer.id;
}
