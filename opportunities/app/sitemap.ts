import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await query<{ slug: string; updated_at: Date }>("SELECT slug, updated_at FROM visible_opportunities ORDER BY slug");
  return [
    ...["", "/submit", "/feature", "/privacy"].map((p) => ({ url: `${siteUrl()}${p}` })),
    ...rows.map((r) => ({ url: `${siteUrl()}/opportunities/${r.slug}`, lastModified: r.updated_at })),
  ];
}
