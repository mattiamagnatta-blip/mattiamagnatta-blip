import Link from 'next/link';
import AdSlot from './AdSlot';
import AffiliateBox from './AffiliateBox';
import { SITE_URL, SITE_NAME, TOOLS, getTool } from '@/lib/site';

export type Faq = { q: string; a: string };

export default function ToolPage({
  slug,
  children,
  guide,
  faqs,
}: {
  slug: string;
  children: React.ReactNode;
  guide: React.ReactNode;
  faqs: Faq[];
}) {
  const tool = getTool(slug);
  const url = `${SITE_URL}/${slug}/`;
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: tool.name,
      url,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: tool.name, item: url },
      ],
    },
  ];
  const others = TOOLS.filter((t) => t.slug !== slug);

  return (
    <div className="container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <span>{tool.name}</span>
      </nav>
      <header className="tool-head">
        <h1>
          <span aria-hidden="true">{tool.icon}</span> {tool.name}
        </h1>
        <p className="lead">{tool.short}</p>
      </header>

      <AdSlot position="top" />

      <section className="card tool">{children}</section>

      <AdSlot position="middle" />

      <article className="guide">
        {guide}
        <h2>Frequently asked questions</h2>
        <div className="faq">
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </article>

      <AffiliateBox tool={slug} />

      <section className="more">
        <h2>More free student tools</h2>
        <div className="grid small">
          {others.map((t) => (
            <Link key={t.slug} href={`/${t.slug}/`} className="tile">
              <span className="tile-icon" aria-hidden="true">{t.icon}</span>
              <span>{t.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <AdSlot position="bottom" />
    </div>
  );
}

export function toolMetadata(slug: string) {
  const t = getTool(slug);
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${slug}/` },
    openGraph: { title: t.title, description: t.description, url: `/${slug}/`, type: 'website' as const },
  };
}
