import { site } from "@/content";

/** Absolute site URL: content.ts → Vercel production URL → localhost. */
export function siteUrl(): string {
  if (site.url) return site.url.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
