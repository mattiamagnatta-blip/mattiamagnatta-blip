import type { MetadataRoute } from 'next';
import { SITE, getAgency, getSite } from '@/lib/site';

export const dynamic = 'force-static';

/** Crawling stays allowed even for demos: Google has to open a page to see its noindex tag. */
export default function robots(): MetadataRoute.Robots {
  const { url, hidden } = SITE === 'agency' ? { url: getAgency().url, hidden: getAgency().draft } : { url: getSite(SITE).url, hidden: getSite(SITE).demo };
  return { rules: { userAgent: '*', allow: '/' }, sitemap: url && !hidden ? `${url.replace(/\/$/, '')}/sitemap.xml` : undefined };
}
