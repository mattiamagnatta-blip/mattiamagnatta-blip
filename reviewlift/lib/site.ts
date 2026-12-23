/** Placeholder product name. Change it here and it changes everywhere. */
export const APP_NAME = "ReviewLift";

export const BATCH_SIZE = 100;
export const DAILY_EMAIL_LIMIT = 300;
export const DAILY_AI_LIMIT = 40;
export const REMINDER_AFTER_DAYS = 3;

export function appUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.APP_URL || (vercel ? `https://${vercel}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}

export function isLocalUrl() {
  return /^https?:\/\/(localhost|127\.|\[::1\])/.test(appUrl());
}
