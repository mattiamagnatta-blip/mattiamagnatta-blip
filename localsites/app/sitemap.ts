import type { MetadataRoute } from 'next';
import { SITE, getAgency, getSite } from '@/lib/site';

export const dynamic = 'force-static';

/** Demos and drafts are never listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = SITE === 'agency' ? (getAgency().draft ? undefined : getAgency().url) : getSite(SITE).demo ? undefined : getSite(SITE).url;
  return url ? [{ url: url.replace(/\/?$/, '/'), lastModified: new Date() }] : [];
}
