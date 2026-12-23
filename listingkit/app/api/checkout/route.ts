import { siteUrl } from "@/lib/config";
import { PLAN, SINGLE } from "@/lib/plans";
import { getOrCreateCustomer, getStripe } from "@/lib/stripe";
import { getUser, userClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const site = siteUrl(request);
  const to = (path: string) => Response.redirect(`${site}${path}`, 303);

  const user = await getUser();
  if (!user) return to("/login?next=/account");
  const stripe = getStripe();
  if (!stripe) return to("/account?notice=payments-off");
  const kind = (await request.formData()).get("kind");
  if (kind !== "single" && kind !== "plan") return to("/account");

  try {
    if (kind === "plan") {
      const { data } = await (await userClient()).from("subscriptions").select("status").maybeSingle();
      if (data && !["canceled", "incomplete_expired"].includes(data.status)) return to("/account?notice=has-plan");
    }
    const metadata = { user_id: user.id };
    const session = await stripe.checkout.sessions.create({
      mode: kind === "plan" ? "subscription" : "payment",
      customer: await getOrCreateCustomer(stripe, user.id, user.email),
      allowed_payment_method_types: ["card"],
      line_items: [
        {
          quantity: 1,
          price_data:
            kind === "plan"
              ? {
                  currency: "usd",
                  unit_amount: PLAN.cents,
                  recurring: { interval: "month" },
                  product_data: { name: `${PLAN.name}: ${PLAN.listings} listings a month` },
                }
              : { currency: "usd", unit_amount: SINGLE.cents, product_data: { name: SINGLE.name } },
        },
      ],
      metadata,
      ...(kind === "plan" && { subscription_data: { metadata } }),
      success_url: `${site}/api/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/account`,
    });
    return Response.redirect(session.url!, 303);
  } catch (err) {
    console.error("[checkout]", err);
    return to("/account?notice=checkout-failed");
  }
}
