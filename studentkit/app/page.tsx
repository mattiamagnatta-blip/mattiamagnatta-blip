import Link from 'next/link';
import { TOOLS, SITE_NAME, SITE_URL } from '@/lib/site';
import AdSlot from '@/components/AdSlot';

export const metadata = {
  title: { absolute: `${SITE_NAME} – Free GPA, SAT/ACT, Citation & Study Tools` },
  description:
    'Free tools for high school and college students: GPA calculator, ACT/SAT converter, Pomodoro timer, citation generator, final grade calculator, word counter and deadline countdown.',
  alternates: { canonical: '/' },
};

export default function Home() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: `${SITE_URL}/`,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="hero-band">
      <section className="hero container">
        <h1>Free tools that make school easier</h1>
        <p className="muted">
          Calculate your GPA, convert test scores, cite sources, and stay on top of deadlines — fast, free, and with no
          account required.
        </p>
        <div className="badges">
          <span className="badge">100% free</span>
          <span className="badge">No login</span>
          <span className="badge">Works on mobile</span>
          <span className="badge">Private — runs in your browser</span>
        </div>
      </section>
      </div>

      <div className="container">
      <section id="tools" aria-label="All tools">
        <div className="grid">
          {TOOLS.map((t) => (
            <Link key={t.slug} href={`/${t.slug}/`} className="tile big tinted" style={{ '--primary': t.color } as React.CSSProperties}>
              <span className="tile-icon" aria-hidden="true">{t.icon}</span>
              <strong>{t.name}</strong>
              <span className="muted">{t.short}</span>
            </Link>
          ))}
        </div>
      </section>

      <AdSlot position="middle" />

      <section className="guide">
        <h2>Why {SITE_NAME}?</h2>
        <p>
          Most student tools online are buried under pop-ups or ask you to create an account before you can see a
          result. {SITE_NAME} keeps it simple: every tool loads instantly, works on your phone, and does all of its math
          right in your browser, so the grades, essays and deadlines you type in never leave your device.
        </p>
        <p>
          Whether you are a high school sophomore planning your course load, a senior juggling Early Decision deadlines,
          or a college student figuring out what you need on a final, there is a tool here to save you time.
        </p>
      </section>
      </div>
    </>
  );
}
