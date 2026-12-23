import type Stripe from "stripe";
import { fulfillCheckout, getStripe, refundPurchase, syncSubscription } from "@/lib/stripe";

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Stripe is not set up", { status: 503 });

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await fulfillCheckout(stripe, event.data.object.id);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(stripe, event.data.object.id);
        break;
      case "charge.refunded":
        await refundPurchase(event.data.object);
        break;
    }
  } catch (err) {
    console.error("[webhook]", event.type, err);
    return new Response("Failed", { status: 500 }); // Stripe tries again later
  }
  return new Response("ok");
}
