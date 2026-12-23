/** Prices and limits. Change them here; the app, Stripe Checkout and landing page all follow. */
export const SINGLE = { name: "Single listing", cents: 900 };
export const PLAN = { name: "Monthly plan", cents: 2900, listings: 20 };

export const GENERATIONS_PER_LISTING = 3;
export const GENERATIONS_PER_HOUR = 5;

/**
 * Held against the monthly budget while a request runs. Above the most one request
 * can cost: about $0.35, from 16,000 output tokens plus the longest possible input.
 */
export const RESERVE_USD = 0.5;

export const dollars = (cents: number) => `$${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;
