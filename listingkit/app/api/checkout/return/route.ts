import { siteUrl } from "@/lib/config";
import { fulfillCheckout, getStripe } from "@/lib/stripe";

/** Where Stripe sends people after paying. Grants the purchase now, without waiting for the webhook. */
export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session_id") ?? "";
  const stripe = getStripe();
  let notice = "payment-pending";
  if (stripe && /^cs_test_\w+$/.test(sessionId)) {
    try {
      if (await fulfillCheckout(stripe, sessionId)) notice = "paid";
    } catch (err) {
      console.error("[checkout return]", err); // the webhook will still grant it
    }
  }
  return Response.redirect(`${siteUrl(request)}/account?notice=${notice}`, 303);
}
