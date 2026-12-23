import type Stripe from "stripe";
import { FEATURED_DAYS } from "@/lib/config";
import { query } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("STRIPE_WEBHOOK_SECRET is not set", { status: 500 });
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (event.livemode) return new Response("Live events are not accepted", { status: 400 });

  // The second event covers bank payments that clear later.
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    if (s.payment_status === "paid" && /^\d+$/.test(s.metadata?.opportunity_id ?? "")) {
      // Paying again while a spot is running adds time to the end. Repeat deliveries do nothing.
      await query(
        `INSERT INTO sponsorships (opportunity_id, stripe_session_id, payment_intent, amount_cents, starts_at, ends_at)
         SELECT o.id, $2, $3, $4, now(),
           GREATEST(now(), (SELECT max(ends_at) FROM sponsorships WHERE opportunity_id = o.id)) + make_interval(days => $5)
         FROM opportunities o WHERE o.id = $1
         ON CONFLICT (stripe_session_id) DO NOTHING`,
        [s.metadata!.opportunity_id, s.id, typeof s.payment_intent === "string" ? s.payment_intent : null, s.amount_total ?? 0, FEATURED_DAYS]);
    }
  } else if (event.type === "charge.refunded") {
    const c = event.data.object;
    if (c.refunded && typeof c.payment_intent === "string")
      await query("UPDATE sponsorships SET ends_at = LEAST(ends_at, now()) WHERE payment_intent = $1", [c.payment_intent]);
  }
  return new Response("ok");
}
