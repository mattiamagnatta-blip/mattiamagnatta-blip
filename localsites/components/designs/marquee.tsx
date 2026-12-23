import { CallLink, Footer, Form, Hours, Location, NavLinks, Photo, Reviews, cx } from '@/components/shared';
import type { Site } from '@/lib/site';

const H2 = 'font-shoulders text-6xl font-black uppercase leading-[0.9] md:text-8xl';
const WRAP = 'mx-auto max-w-7xl px-5 md:px-10';

/** Poster-size type, a diagonal stripe, and services set like a price board. */
export function Marquee({ site }: { site: Site }) {
  return (
    <div className="font-archivo text-lg">
      <header className="bg-brand text-on-brand">
        <div className={cx(WRAP, 'flex items-center justify-between gap-6 py-4')}>
          <p className="font-shoulders text-2xl font-extrabold uppercase leading-none md:text-3xl">{site.name}</p>
          <nav aria-label="Main" className="hidden gap-7 text-base font-medium lg:flex"><NavLinks site={site} /></nav>
        </div>
      </header>

      <main>
        <section className="relative bg-brand text-on-brand">
          <div className={cx(WRAP, 'pt-6 md:pt-8')}>
            <h1 className="font-shoulders text-[clamp(4rem,15.5vw,12.5rem)] font-black uppercase leading-[0.9] md:leading-[0.85] tracking-[-0.01em]">{site.hero.headline}</h1>
            <div className={cx('grid gap-8 pt-8 md:pt-10', site.hero.photo ? 'md:grid-cols-[2fr_3fr] md:gap-12' : 'pb-14')}>
              <div className="flex flex-col items-start gap-6 md:pb-14">
                {site.hero.text && <p className="max-w-md text-xl leading-relaxed">{site.hero.text}</p>}
                <div className="flex flex-wrap gap-3">
                  <CallLink site={site} className="bg-accent px-6 text-lg font-bold text-on-accent max-md:hidden" />
                  <a href="#contact" className="inline-flex min-h-12 items-center border-2 border-current px-6 text-lg font-bold">Send a message</a>
                </div>
              </div>
              {site.hero.photo && (
                <div className="-mr-5 flex md:-mr-10 md:-mb-16">
                  <div className="stripe w-5 shrink-0 md:w-8" aria-hidden="true" />
                  <Photo site={site} photo={site.hero.photo} eager sizes="(min-width: 768px) 60vw, 100vw" className="aspect-[4/3] w-full min-w-0 object-cover md:aspect-[16/10]" />
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="services" className={cx(WRAP, 'pt-20 pb-20 md:pt-36 md:pb-28')}>
          <h2 className={cx(H2, 'text-brand-text')}>{site.servicesLabel}</h2>
          <ul className="mt-10 gap-x-16 md:columns-2">
            {site.services.map((s) => (
              <li key={s.name} className="break-inside-avoid border-t-2 border-ink py-5">
                <div className="flex items-baseline justify-between gap-4 font-shoulders text-3xl font-extrabold uppercase leading-none md:text-4xl">
                  <h3>{s.name}</h3>
                  {s.price && <span className="shrink-0 text-brand-text">{s.price}</span>}
                </div>
                {s.description && <p className="mt-2 max-w-md text-muted">{s.description}</p>}
              </li>
            ))}
          </ul>
        </section>

        {site.gallery.length > 0 && (
          <section id="gallery" aria-label={site.galleryLabel} className="grid auto-rows-[42vw] grid-cols-2 gap-1 md:auto-rows-[24vw] md:grid-cols-4">
            {site.gallery.map((p, i) => (
              <Photo key={p.file} site={site} photo={p} sizes="(min-width: 768px) 50vw, 100vw" className={cx('size-full object-cover', i % 5 === 0 && 'col-span-2 row-span-2')} />
            ))}
          </section>
        )}

        {site.about && (
          <section id="about" className="bg-accent text-on-accent">
            <div className={cx(WRAP, 'grid gap-10 py-20 md:grid-cols-2 md:gap-16 md:py-28')}>
              <h2 className={H2}>{site.about.heading}</h2>
              <div className="space-y-5 text-xl leading-relaxed">
                {site.about.paragraphs.map((p) => <p key={p}>{p}</p>)}
                {site.about.photo && <Photo site={site} photo={site.about.photo} sizes="(min-width: 768px) 50vw, 100vw" className="mt-8 aspect-[3/2] w-full object-cover" />}
              </div>
            </div>
          </section>
        )}

        <Reviews site={site} className={cx(WRAP, 'py-20 md:py-28')} heading={cx(H2, 'text-brand-text')} card="border-t-2 border-ink pt-5" />

        <div className="bg-brand text-on-brand">
          <div className="stripe h-4" aria-hidden="true" style={{ '--stripe-3': 'var(--ink)' } as React.CSSProperties} />
          <div className={cx(WRAP, 'grid gap-16 py-20 md:py-28 lg:grid-cols-2')}>
            <section id="visit">
              <h2 className={H2}>Hours</h2>
              <Hours site={site} className="mt-8" rowClass="border-t border-current/40 py-3 font-shoulders text-2xl font-bold uppercase md:text-3xl" />
              <div className="mt-8 text-xl"><Location site={site} linkClass="border-2 border-current px-6 font-bold" /></div>
            </section>
            <section id="contact" className="self-start bg-bg p-6 text-ink md:p-10">
              <h2 className="font-shoulders text-5xl font-black uppercase leading-none">Send a message</h2>
              <p className="mt-3 mb-6">Faster by phone? <a className="font-bold underline underline-offset-4" href={site.tel}>{site.phone}</a></p>
              <Form site={site} buttonClass="bg-brand px-6 text-lg font-bold text-on-brand" />
            </section>
          </div>
        </div>
      </main>
      <Footer site={site} className={cx(WRAP, 'pt-8 text-base')} />
    </div>
  );
}
