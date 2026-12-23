import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AgencyPage } from '@/components/agency';
import { Canopy } from '@/components/designs/canopy';
import { Corner } from '@/components/designs/corner';
import { Marquee } from '@/components/designs/marquee';
import { Sitework } from '@/components/designs/sitework';
import { CallBar, DemoBanner } from '@/components/shared';
import { icon, localBusinessSchema, siteMetadata } from '@/lib/seo';
import { SITE, getAgency, getSite } from '@/lib/site';

// One codebase, two kinds of build:
//   SITE=agency   →  /  is the sales page, /demos/<name>/ are the examples
//   SITE=<name>   →  /  is that client's site and nothing else is included
const DESIGNS = { marquee: Marquee, canopy: Canopy, corner: Corner, sitework: Sitework };
type Props = { params: Promise<{ path?: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  const demos = SITE === 'agency' ? getAgency().examples.map((e) => ({ path: ['demos', e.client] })) : [];
  return [{ path: [] as string[] }, ...demos];
}

function resolve(path: string[] = []) {
  if (!path.length) return SITE === 'agency' ? null : getSite(SITE);
  if (SITE === 'agency' && path.length === 2 && path[0] === 'demos') return getSite(path[1]);
  return notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { path } = await params;
  const site = resolve(path);
  if (site) return siteMetadata(site, SITE === 'agency' ? getAgency().url : (site.url ?? 'http://localhost:3000'), path?.length ? `/${path.join('/')}/` : '/');
  const a = getAgency();
  const title = `${a.name} | Websites for local businesses${a.area ? ` in ${a.area}` : ''}`;
  const description = 'Simple, fast websites for barbers, landscapers, cafes and contractors. See sample designs, what is included and what it costs.';
  return {
    metadataBase: new URL(a.url),
    title,
    description,
    robots: a.draft ? { index: false, follow: false } : undefined,
    alternates: { canonical: '/' },
    openGraph: { type: 'website', title, description, url: '/' },
    icons: { icon: icon(a.name[0], '#1c2150', '#ffd43b') },
  };
}

export default async function Page({ params }: Props) {
  const site = resolve((await params).path);
  if (!site) return <AgencyPage />;
  const Design = DESIGNS[site.design];
  return (
    <div style={site.style} className="bg-bg text-ink">
      {site.demo ? (
        <DemoBanner />
      ) : (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema(site)).replace(/</g, '\\u003c') }} />
      )}
      <Design site={site} />
      <CallBar site={site} />
    </div>
  );
}
