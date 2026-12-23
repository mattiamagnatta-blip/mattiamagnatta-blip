import "server-only";
import Stripe from "stripe";

/** Test mode only, on purpose. Remove this check when you are ready to take real payments. */
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (!/^(sk|rk)_test_\w{8,}/.test(key)) throw new Error("STRIPE_SECRET_KEY must be a Stripe test-mode key (sk_test_...).");
  return new Stripe(key);
}
