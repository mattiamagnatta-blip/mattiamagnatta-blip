import { CallLink, Footer, Form, Hours, Location, NavLinks, Photo, Reviews, cx } from '@/components/shared';
import type { Site } from '@/lib/site';

const H2 = 'font-young text-4xl leading-tight text-brand-text md:text-5xl';
const WRAP = 'mx-auto max-w-5xl px-5 md:px-8';

/** Shop awning on top, centered serif type, services laid out like a printed menu. */
export function Corner({ site }: { site: Site }) {
  const groups = [...new Set(site.services.map((s) => s.group))];
  const heroPhotos = [site.gallery[0], site.hero.photo, site.gallery[1]].filter((p) => p !== undefined);
  return (
    <div className="font-karla text-lg [--field-radius:0.5rem]">
      <div className="awning" aria-hidden="true" />
      <header className={cx(WRAP, 'pt-8 text-center')}>
        <p className="font-young text-2xl text-brand-text md:text-3xl">{site.name}</p>
        <nav aria-label="Main" className="mt-3 hidden justify-center gap-8 text-base font-semibold md:flex"><NavLinks site={site} /></nav>
      </header>

      <main className="text-center">
        <section className="pt-8 md:pt-10">
          <div className={WRAP}>
            <h1 className="mx-auto max-w-3xl font-young text-5xl leading-[1.05] text-brand-text md:text-7xl">{site.hero.headline}</h1>
            {site.hero.text && <p className="mx-auto mt-5 max-w-xl text-xl leading-relaxed text-muted">{site.hero.text}</p>}
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <CallLink site={site} className="rounded-lg bg-brand px-6 text-lg font-bold text-on-brand max-md:hidden" />
              <a href="#services" className="inline-flex min-h-12 items-center rounded-lg bg-accent px-6 text-lg font-bold text-on-accent">See the {site.servicesLabel.toLowerCase()}</a>
            </div>
          </div>
          {heroPhotos.length > 0 && (
            <div className={cx('mx-auto mt-12 grid max-w-7xl items-end gap-3 px-3 md:gap-5 md:px-8', heroPhotos.length === 3 && 'grid-cols-2 md:grid-cols-[1fr_2fr_1fr]')}>
              {heroPhotos.map((p) => {
                const main = p === site.hero.photo;
                return (
                  <Photo key={p.file} site={site} photo={p} eager={main} sizes={main ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                    className={cx('w-full rounded-lg object-cover', main ? 'aspect-[4/3] max-md:order-first max-md:col-span-full' : 'aspect-square md:aspect-[4/5]', heroPhotos.length < 3 && 'max-h-[60svh]')} />
                );
              })}
            </div>
          )}
        </section>

        <section id="services" className={cx(WRAP, 'py-20 md:py-28')}>
          <div className="rounded-lg border-2 border-brand p-1.5">
            <div className="rounded border border-brand px-5 py-12 md:px-14 md:py-16">
              <h2 className={H2}>{site.servicesLabel}</h2>
              <div className={cx('mt-10 grid gap-x-16 gap-y-12 text-left', groups.length > 1 && 'md:grid-cols-2')}>
                {groups.map((g) => (
                  <div key={g ?? 'all'}>
                    {g && <h3 className="mb-5 font-young text-2xl text-brand-text">{g}</h3>}
                    <ul className={cx('gap-x-16 space-y-5', groups.length === 1 && 'md:columns-2')}>
                      {site.services.filter((s) => s.group === g).map((s) => (
                        <li key={s.name} className="break-inside-avoid">
                          <div className="flex items-baseline gap-2 text-xl font-bold">
                            <span>{s.name}</span>
                            {s.price && <><span aria-hidden="true" className="min-w-6 flex-1 border-b-2 border-dotted border-muted/60" /><span className="tabular-nums">{s.price}</span></>}
                          </div>
                          {s.description && <p className="mt-0.5 text-muted">{s.description}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {site.about && (
          <section id="about" className="bg-accent text-on-accent">
            <div className={cx(WRAP, 'py-20 md:py-24')}>
              <h2 className={cx(H2, 'text-on-accent!')}>{site.about.heading}</h2>
              <div className="mx-auto mt-6 max-w-2xl space-y-4 text-xl leading-relaxed">{site.about.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
              {site.about.photo && <Photo site={site} photo={site.about.photo} sizes="(min-width: 768px) 900px, 95vw" className="mt-10 aspect-[16/9] w-full rounded-lg object-cover" />}
            </div>
          </section>
        )}

        {site.gallery.length > 0 && (
          <section id="gallery" className={cx(WRAP, 'pt-20 md:pt-28')}>
            <h2 className={H2}>{site.galleryLabel}</h2>
            <div className="mt-8 columns-2 gap-3 md:columns-3 md:gap-5">
              {site.gallery.map((p) => (
                <Photo key={p.file} site={site} photo={p} sizes="(min-width: 768px) 320px, 50vw" className="mb-3 w-full break-inside-avoid rounded-lg md:mb-5" />
              ))}
            </div>
          </section>
        )}

        <Reviews site={site} className={cx(WRAP, 'pt-20 md:pt-28')} heading={H2} card="rounded-lg border border-brand p-7" />

        <section id="visit" className="px-5 py-20 md:py-28">
          <div className="mx-auto max-w-xl rounded-2xl bg-brand p-2 text-on-brand">
            <div className="rounded-xl border-2 border-current px-5 py-10 md:px-12">
              <h2 className="font-young text-4xl md:text-5xl">{site.address.street ? 'Come on in' : 'Hours and area'}</h2>
              <Hours site={site} className="mt-7 text-xl" rowClass="py-1.5" />
              <div className="mt-7 border-t-2 border-dotted border-current/60 pt-7 text-xl"><Location site={site} linkClass="rounded-lg bg-accent px-6 text-lg font-bold text-on-accent" /></div>
            </div>
          </div>
        </section>

        <section id="contact" className="bg-soft px-5 py-20 md:py-24">
          <div className="mx-auto max-w-xl">
            <h2 className={H2}>Write to us</h2>
            <p className="mt-3 mb-7">Or call <a className="font-bold underline underline-offset-4" href={site.tel}>{site.phone}</a>.</p>
            <Form site={site} buttonClass="rounded-lg bg-brand px-6 text-lg font-bold text-on-brand" />
          </div>
        </section>
      </main>
      <Footer site={site} className={cx(WRAP, 'pt-8 text-base')} />
    </div>
  );
}
