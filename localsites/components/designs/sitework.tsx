import { CallLink, Footer, Form, Hours, Location, NavLinks, Photo, Reviews, cx } from '@/components/shared';
import type { Site } from '@/lib/site';

const H2 = 'text-3xl font-extrabold leading-tight tracking-tight [font-stretch:115%] md:text-4xl';
const PAD = 'px-5 md:px-10 xl:px-16';

/** Fixed side panel with the facts people need, square grid and a spec-sheet service list. */
export function Sitework({ site }: { site: Site }) {
  const top = site.demo ? 'lg:top-9 lg:h-[calc(100dvh-2.25rem)]' : 'lg:top-0 lg:h-dvh';
  const open = site.hoursRows.find((r) => r.label !== 'Closed');
  return (
    <div className="font-archivo text-lg lg:grid lg:grid-cols-[20rem_1fr]">
      <header className={cx('flex flex-col gap-8 bg-brand p-5 text-on-brand lg:sticky lg:overflow-y-auto lg:p-8', top)}>
        <p className="text-2xl font-extrabold leading-tight [font-stretch:120%] lg:text-3xl">{site.name}</p>
        <nav aria-label="Main" className="hidden flex-col text-lg font-medium lg:flex"><NavLinks site={site} className="border-t border-current/25" /></nav>
        <div className="mt-auto hidden space-y-4 lg:block">
          {open && <p className="text-base">{open.days}<br />{open.label}</p>}
          <CallLink site={site} short className="w-full bg-accent font-bold text-on-accent" />
        </div>
      </header>

      <div className="min-w-0">
        <main>
          <section className="grid border-b border-line">
            <div className={cx(PAD, 'py-12 md:py-20')}>
              <h1 className="max-w-4xl text-[clamp(2.5rem,6.2vw,5.5rem)] font-black leading-[0.98] tracking-[-0.03em] [font-stretch:112%]">{site.hero.headline}</h1>
              <div className="mt-8 flex flex-col gap-7 xl:flex-row xl:items-end xl:justify-between">
                {site.hero.text && <p className="max-w-xl text-xl leading-relaxed text-muted">{site.hero.text}</p>}
                <div className="flex shrink-0 flex-wrap gap-3">
                  <CallLink site={site} className="bg-accent px-6 text-lg font-bold text-on-accent max-md:hidden" />
                  <a href="#contact" className="inline-flex min-h-12 items-center border-2 border-ink px-6 text-lg font-bold">Send a message</a>
                </div>
              </div>
            </div>
            {site.hero.photo && <Photo site={site} photo={site.hero.photo} eager sizes="(min-width: 1024px) 75vw, 100vw" className="aspect-[4/3] w-full object-cover md:aspect-[21/9]" />}
          </section>

          <section id="services" className={cx(PAD, 'py-16 md:py-24')}>
            <h2 className={H2}>{site.servicesLabel}</h2>
            <ul className="mt-8 border-b-2 border-ink">
              {site.services.map((s) => (
                <li key={s.name} className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-t-2 border-ink py-5 md:grid-cols-[2fr_3fr_auto] md:gap-x-10">
                  <h3 className="text-xl font-bold">{s.name}</h3>
                  <p className="text-muted max-md:order-last max-md:col-span-2">{s.description}</p>
                  <p className="font-bold tabular-nums md:min-w-24 md:text-right">{s.price}</p>
                </li>
              ))}
            </ul>
          </section>

          {site.gallery.length > 0 && (
            <section id="gallery" className="bg-soft py-16 md:py-24">
              <h2 className={cx(PAD, H2)}>{site.galleryLabel}</h2>
              <div className={cx(PAD, 'mt-8 grid gap-3 sm:grid-cols-6')}>
                {site.gallery.map((p, i) => (
                  <figure key={p.file} className={i % 5 < 2 ? 'sm:col-span-3' : 'sm:col-span-2'}>
                    <Photo site={site} photo={p} sizes="(min-width: 640px) 45vw, 95vw" className="aspect-[4/3] w-full object-cover" />
                    <figcaption className="mt-2 mb-3 text-base text-muted">{p.alt}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          {site.about && (
            <section id="about" className={cx('grid', site.about.photo && 'xl:grid-cols-2')}>
              <div className={cx(PAD, 'py-16 md:py-24')}>
                <h2 className={H2}>{site.about.heading}</h2>
                <div className="mt-6 max-w-2xl space-y-4 text-xl leading-relaxed text-muted">{site.about.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
              </div>
              {site.about.photo && <Photo site={site} photo={site.about.photo} sizes="(min-width: 1280px) 40vw, 100vw" className="h-full max-h-[70svh] w-full object-cover xl:max-h-none" />}
            </section>
          )}

          <Reviews site={site} className={cx(PAD, 'border-t border-line py-16 md:py-24')} heading={H2} card="border-l-4 border-accent pl-6" />

          <div className="grid border-t border-line xl:grid-cols-2">
            <section id="visit" className={cx(PAD, 'py-16 md:py-24')}>
              <h2 className={H2}>{site.address.street ? 'Hours and location' : 'Hours and service area'}</h2>
              <Hours site={site} className="mt-7" rowClass="border-t border-line py-3" />
              <div className="mt-7"><Location site={site} linkClass="border-2 border-ink px-6 font-bold" /></div>
            </section>
            <section id="contact" className={cx(PAD, 'bg-soft py-16 md:py-24')}>
              <h2 className={H2}>Send a message</h2>
              <p className="mt-3 mb-7">Or call <a className="font-bold underline underline-offset-4" href={site.tel}>{site.phone}</a>.</p>
              <Form site={site} buttonClass="bg-brand px-6 text-lg font-bold text-on-brand" />
            </section>
          </div>
        </main>
        <Footer site={site} className={cx(PAD, 'border-t border-line pt-8 text-base')} />
      </div>
    </div>
  );
}
