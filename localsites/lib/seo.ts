import type { Metadata } from 'next';
import { DAYS } from './schema.mjs';
import { parseDay } from './hours.mjs';
import type { Site } from './site';

/** Keep whole words, at most `max` characters. */
function fit(s: string, max: number) {
  return s.length <= max ? s : `${s.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, '')}…`;
}

export const siteTitle = (s: Site) => s.seo.title ?? fit(`${s.name} | ${s.trade} in ${s.address.city}, ${s.address.region}`, 70);

/** Built only from facts in the client file. */
export function siteDescription(s: Site) {
  if (s.seo.description) return s.seo.description;
  const call = ` Call ${s.phone}.`;
  const services = s.services.slice(0, 4).map((x) => x.name).join(', ');
  return fit(`${s.trade} in ${s.address.city}, ${s.address.region}. ${services}.`, 160 - call.length) + call;
}

export function siteMetadata(s: Site, base: string, pathname: string): Metadata {
  const title = siteTitle(s);
  const description = siteDescription(s);
  const image = s.hero.photo && { url: `/photos/${s.slug}/share.jpg`, width: 1200, height: 630, alt: s.hero.photo.alt };
  return {
    metadataBase: new URL(base),
    title,
    description,
    // A demo must never be mistaken for, or outrank, a real business.
    robots: s.demo ? { index: false, follow: false } : undefined,
    alternates: s.demo ? undefined : { canonical: pathname },
    openGraph: { type: 'website', title: s.demo ? `Sample design: ${title}` : title, description, siteName: s.name, url: pathname, images: image ? [image] : undefined },
    twitter: { card: image ? 'summary_large_image' : 'summary' },
    formatDetection: { telephone: false },
    icons: { icon: icon(s.name[0], (s.style as Record<string, string>)['--brand'], (s.style as Record<string, string>)['--on-brand']) },
  };
}

/** A simple initial-on-color browser tab icon. */
export function icon(letter: string, bg: string, fg: string) {
  const safe = letter.replace(/[^\p{L}\p{N}]/u, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${bg}"/><text x="32" y="45" font-family="Arial,sans-serif" font-size="38" font-weight="700" text-anchor="middle" fill="${fg}">${safe}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** schema.org data for Google. Reviews are left out on purpose: Google does not allow a business to mark up its own. */
export function localBusinessSchema(s: Site) {
  const url = s.url!.replace(/\/?$/, '/');
  const { street, city, region, postalCode, country } = s.address;
  const openings = new Map<string, { dayOfWeek: string[]; opens: string; closes: string }>();
  for (const day of DAYS) {
    const h = parseDay(s.hours[day]);
    if (h?.kind !== 'open') continue;
    for (const [opens, closes] of h.ranges) {
      const key = `${opens}-${closes}`;
      const spec = openings.get(key) ?? { dayOfWeek: [], opens, closes };
      spec.dayOfWeek.push(day[0].toUpperCase() + day.slice(1));
      openings.set(key, spec);
    }
  }
  const sameAs = Object.values(s.social).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': s.businessType,
    '@id': `${url}#business`,
    name: s.name,
    description: siteDescription(s),
    url,
    telephone: s.phone,
    email: s.email,
    image: s.hero.photo ? `${url}photos/${s.slug}/share.jpg` : undefined,
    address: { '@type': 'PostalAddress', streetAddress: street, addressLocality: city, addressRegion: region, postalCode, addressCountry: country },
    hasMap: s.mapLink,
    areaServed: s.serviceArea.length ? s.serviceArea : undefined,
    openingHoursSpecification: [...openings.values()].map((o) => ({ '@type': 'OpeningHoursSpecification', ...o })),
    sameAs: sameAs.length ? sameAs : undefined,
    makesOffer: s.services.map((x) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x.name, description: x.description } })),
  };
}
