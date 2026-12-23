import { siteUrl } from "@/lib/config";
import { getOrCreateCustomer, getStripe } from "@/lib/stripe";
import { getUser } from "@/lib/supabase/server";

/** Opens Stripe's own page for cancelling, cards and receipts. */
export async function POST(request: Request) {
  const site = siteUrl(request);
  const user = await getUser();
  if (!user) return Response.redirect(`${site}/login?next=/account`, 303);
  const stripe = getStripe();
  if (!stripe) return Response.redirect(`${site}/account?notice=payments-off`, 303);
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: await getOrCreateCustomer(stripe, user.id, user.email),
      return_url: `${site}/account`,
    });
    return Response.redirect(session.url, 303);
  } catch (err) {
    console.error("[billing]", err);
    return Response.redirect(`${site}/account?notice=billing-failed`, 303);
  }
}
