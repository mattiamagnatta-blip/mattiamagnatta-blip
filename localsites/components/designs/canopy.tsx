import { CallLink, Footer, Form, Hours, Location, NavLinks, Photo, Reviews, cx } from '@/components/shared';
import type { Site } from '@/lib/site';

const H2 = 'font-bricolage text-4xl font-bold leading-tight tracking-tight text-brand-text md:text-5xl';
const WRAP = 'mx-auto max-w-6xl px-5 md:px-8';

/** Photo-led: full-width picture with an overlapping panel, soft corners, swipeable gallery. */
export function Canopy({ site }: { site: Site }) {
  return (
    <div className="font-figtree text-lg [--field-radius:0.75rem]">
      <header className="flex items-center justify-between gap-6 px-5 py-4 md:px-8">
        <p className="font-bricolage text-xl font-bold text-brand-text md:text-2xl">{site.name}</p>
        <nav aria-label="Main" className="hidden gap-7 text-base font-medium lg:flex"><NavLinks site={site} /></nav>
        <div className="hidden md:block"><CallLink site={site} short className="rounded-full bg-brand px-6 font-semibold text-on-brand" /></div>
      </header>

      <main>
        <section className="px-2 md:px-4">
          {site.hero.photo ? (
            <Photo site={site} photo={site.hero.photo} eager sizes="100vw" className="h-[46svh] w-full rounded-[1.75rem] object-cover md:h-[74svh] md:rounded-[2.5rem]" />
          ) : (
            <div className="h-24 rounded-[1.75rem] bg-brand md:h-40 md:rounded-[2.5rem]" />
          )}
          <div className={cx('relative mx-3 rounded-[1.75rem] bg-bg p-6 md:mx-10 md:max-w-xl md:rounded-[2.5rem] md:p-10', site.hero.photo ? '-mt-16 md:-mt-56' : '-mt-10 md:-mt-16')}>
            <h1 className="font-bricolage text-4xl font-extrabold leading-[1.05] tracking-tight text-brand-text md:text-6xl">{site.hero.headline}</h1>
            {site.hero.text && <p className="mt-4 text-xl leading-relaxed text-muted">{site.hero.text}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <CallLink site={site} className="rounded-full bg-accent px-7 text-lg font-bold text-on-accent max-md:hidden" />
              <a href="#contact" className="inline-flex min-h-12 items-center rounded-full border-2 border-brand px-7 text-lg font-bold text-brand-text">Send a message</a>
            </div>
          </div>
        </section>

        <section id="services" className={cx(WRAP, 'grid gap-10 py-20 md:py-28 lg:grid-cols-[1fr_2fr] lg:gap-16')}>
          <div className="lg:sticky lg:top-20 lg:self-start">
            <h2 className={H2}>{site.servicesLabel}</h2>
            {site.serviceArea.length > 0 && <p className="mt-4 text-muted">Serving {new Intl.ListFormat('en').format(site.serviceArea)}</p>}
          </div>
          <ul className="space-y-10">
            {site.services.map((s) => (
              <li key={s.name} className={cx(s.photo ? 'grid items-center gap-5 sm:grid-cols-2 sm:gap-8' : 'border-t border-line pt-8')}>
                {s.photo && <Photo site={site} photo={s.photo} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" className="aspect-[4/3] w-full rounded-3xl object-cover" />}
                <div>
                  <h3 className="font-bricolage text-2xl font-bold">{s.name}</h3>
                  {s.description && <p className="mt-2 leading-relaxed text-muted">{s.description}</p>}
                  {s.price && <p className="mt-3 font-bold text-brand-text">{s.price}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {site.gallery.length > 0 && (
          <section id="gallery" className="pb-20 md:pb-28">
            <h2 className={cx(WRAP, H2)}>{site.galleryLabel}</h2>
            <div tabIndex={0} role="group" aria-label={`${site.galleryLabel}, scroll sideways for more`} className="mt-8 flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5 pb-4 md:gap-5 md:px-[max(2rem,calc((100vw-72rem)/2+2rem))]">
              {site.gallery.map((p) => (
                <Photo key={p.file} site={site} photo={p} sizes="(min-width: 768px) 700px, 90vw" className="h-72 w-auto max-w-[85vw] shrink-0 snap-center rounded-3xl object-cover md:h-[28rem]" />
              ))}
            </div>
          </section>
        )}

        {site.about && (
          <section id="about" className="mx-2 rounded-[1.75rem] bg-brand text-on-brand md:mx-4 md:rounded-[2.5rem]">
            <div className={cx(WRAP, 'grid items-center gap-10 py-16 md:py-24', site.about.photo && 'md:grid-cols-2 md:gap-16')}>
              <div>
                <h2 className={cx(H2, 'text-on-brand!')}>{site.about.heading}</h2>
                <div className="mt-6 max-w-2xl space-y-4 text-xl leading-relaxed">{site.about.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
              </div>
              {site.about.photo && <Photo site={site} photo={site.about.photo} sizes="(min-width: 768px) 45vw, 90vw" className="aspect-[4/5] w-full rounded-3xl object-cover" />}
            </div>
          </section>
        )}

        <Reviews site={site} className={cx(WRAP, 'pt-20 md:pt-28')} heading={H2} card="rounded-3xl bg-soft p-7" />

        <div className={cx(WRAP, 'grid gap-14 py-20 md:py-28 lg:grid-cols-2 lg:gap-20')}>
          <section id="contact" className="lg:order-2">
            <h2 className={H2}>Tell us what you need</h2>
            <p className="mt-3 mb-7 text-muted">Or call <a className="font-bold text-brand-text underline underline-offset-4" href={site.tel}>{site.phone}</a>.</p>
            <Form site={site} buttonClass="rounded-full bg-brand px-7 text-lg font-bold text-on-brand" />
          </section>
          <section id="visit">
            <h2 className={H2}>{site.address.street ? 'Hours and location' : 'Hours and area'}</h2>
            <Hours site={site} className="mt-7 text-xl" rowClass="border-b border-line py-3.5" />
            <div className="mt-7 text-xl"><Location site={site} linkClass="rounded-full border-2 border-brand px-7 text-lg font-bold text-brand-text" /></div>
          </section>
        </div>
      </main>
      <Footer site={site} className={cx(WRAP, 'border-t border-line pt-8 text-base')} />
    </div>
  );
}
