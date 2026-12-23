import "server-only";

/**
 * "accounts": Supabase is set up, so login and limits apply.
 * "local": nothing is set up and this is `npm run dev`, so the generator runs without accounts.
 * "missing": anything else. The app refuses to generate rather than run without limits.
 */
export function appMode(): "accounts" | "local" | "missing" {
  const values = [
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
  ];
  if (values.every(Boolean)) return "accounts";
  return process.env.NODE_ENV === "development" && !values.some(Boolean) ? "local" : "missing";
}

/** A missing or invalid budget means $0, not unlimited. */
export function monthlyBudgetUsd() {
  const n = Number(process.env.MONTHLY_API_BUDGET_USD || 25);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export const siteUrl = (request: Request) => process.env.SITE_URL?.replace(/\/$/, "") || new URL(request.url).origin;
