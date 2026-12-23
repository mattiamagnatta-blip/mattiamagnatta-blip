export const SITE = {
  name: "Early Openings",
  tagline: "Summer programs, internships, competitions and fellowships for high school students.",
};

export function siteUrl() {
  const url = process.env.SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
    || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

export const FEATURED_DAYS = 30;
/** Spots sold at one time, so a sponsored spot stays worth something and the list stays useful. */
export const FEATURED_SLOTS = 3;
export function featuredPriceCents() {
  const n = Number(process.env.FEATURED_PRICE_CENTS || 4900);
  if (!Number.isInteger(n) || n < 50) throw new Error("FEATURED_PRICE_CENTS must be a whole number of cents, 50 or more.");
  return n;
}
export const formatUsd = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
