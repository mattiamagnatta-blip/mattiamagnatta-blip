import type { PhotoRef, Site } from '@/lib/site';
import { ContactForm } from './contact-form';

/** Pieces every design uses. Looks come from the design, through className. */

export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export function Photo({ site, photo, className, sizes, eager }: { site: Site; photo: PhotoRef; className?: string; sizes: string; eager?: boolean }) {
  const { width, height, sizes: widths } = site.photoInfo(photo);
  const src = (w: number) => `/photos/${site.slug}/${photo.file.replace('.', '-')}-${w}.webp`;
  return (
    <img
      src={src(widths[Math.min(1, widths.length - 1)])}
      srcSet={widths.map((w) => `${src(w)} ${w}w`).join(', ')}
      sizes={sizes}
      width={width}
      height={height}
      alt={photo.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={className}
    />
  );
}

export function DemoBanner() {
  return (
    <aside aria-label="Notice" className="sticky top-0 z-50 bg-[#ffe45c] px-4 py-2 text-center font-hanken text-sm font-semibold text-[#1a1a1a]">
      Sample design, not an official site
    </aside>
  );
}

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" className="shrink-0">
    <path d="M6.6 2.6 9.3 2c.5-.1 1 .2 1.2.6l1.4 3.6c.2.4 0 .9-.3 1.2L9.8 9a13 13 0 0 0 5.3 5.3l1.6-1.8c.3-.3.8-.5 1.2-.3l3.6 1.4c.4.2.7.7.6 1.2l-.6 2.7c-.3 1.5-1.6 2.5-3.1 2.5C10.5 20 4 13.5 4 5.7c0-1.5 1.1-2.8 2.6-3.1Z" />
  </svg>
);

export function CallLink({ site, className, short }: { site: Site; className?: string; short?: boolean }) {
  return (
    <a href={site.tel} className={cx('inline-flex min-h-12 items-center justify-center gap-2.5 whitespace-nowrap', className)}>
      <PhoneIcon />
      <span>
        {short ? '' : 'Call '}
        {site.phone}
      </span>
    </a>
  );
}

/** Always-visible call button on phones. */
export function CallBar({ site }: { site: Site }) {
  return (
    <nav aria-label="Call" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden" data-callbar>
      <CallLink site={site} className="w-full rounded-lg bg-accent text-lg font-bold text-on-accent" />
    </nav>
  );
}

export function sections(site: Site) {
  return [
    { id: 'services', label: site.servicesLabel },
    site.gallery.length > 0 && { id: 'gallery', label: site.galleryLabel },
    site.about && { id: 'about', label: 'About' },
    site.reviews.length > 0 && { id: 'reviews', label: 'Reviews' },
    { id: 'visit', label: site.address.street ? 'Hours & location' : 'Hours & area' },
    { id: 'contact', label: 'Contact' },
  ].filter((s) => s !== false && s !== undefined);
}

export function NavLinks({ site, className }: { site: Site; className?: string }) {
  return sections(site).map((s) => (
    <a key={s.id} href={`#${s.id}`} className={cx('inline-flex min-h-11 items-center underline-offset-8 hover:underline', className)}>
      {s.label}
    </a>
  ));
}

export function Hours({ site, className, rowClass }: { site: Site; className?: string; rowClass?: string }) {
  return (
    <div className={className}>
      <dl>
        {site.hoursRows.map((r) => (
          <div key={r.days} className={cx('flex flex-wrap justify-between gap-x-6', rowClass)}>
            <dt>{r.days}</dt>
            <dd className="tabular-nums">{r.label}</dd>
          </div>
        ))}
      </dl>
      {site.hoursNote && <p className="mt-3 text-base">{site.hoursNote}</p>}
    </div>
  );
}

export function Location({ site, linkClass }: { site: Site; linkClass: string }) {
  return (
    <div>
      <address className="not-italic">
        {site.addressLines.map((l) => (
          <span key={l} className="block">{l}</span>
        ))}
        {site.email && <a className="mt-2 inline-flex min-h-11 items-center text-[0.9em] [overflow-wrap:anywhere] underline underline-offset-4" href={`mailto:${site.email}`}>{site.email}</a>}
      </address>
      {site.serviceArea.length > 0 && <p className="mt-2">Serving {new Intl.ListFormat('en').format(site.serviceArea)}</p>}
      {site.mapLink && (
        <a href={site.mapLink} target="_blank" rel="noopener" className={cx('mt-4 inline-flex min-h-12 items-center', linkClass)}>
          {site.address.street ? 'Get directions' : 'Find us on the map'}
        </a>
      )}
    </div>
  );
}

export function Form({ site, buttonClass }: { site: Site; buttonClass: string }) {
  return <ContactForm accessKey={site.form.accessKey} demo={site.demo} recipient={site.name} phone={site.phone} buttonClass={buttonClass} />;
}

/** Shown only when the client file has real reviews in it. */
export function Reviews({ site, className, heading, card }: { site: Site; className?: string; heading: string; card: string }) {
  if (!site.reviews.length) return null;
  return (
    <section id="reviews" className={className}>
      <h2 className={heading}>Reviews</h2>
      <div className={cx('mt-8 grid gap-6', site.reviews.length > 1 && 'md:grid-cols-2')}>
        {site.reviews.map((r) => (
          <figure key={r.name + r.quote} className={card}>
            <blockquote className="text-lg leading-relaxed">“{r.quote}”</blockquote>
            <figcaption className="mt-4 text-base">
              {r.name}, {r.url ? <a href={r.url} target="_blank" rel="noopener" className="underline underline-offset-4">from {r.source}</a> : <>from {r.source}</>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Footer({ site, className }: { site: Site; className?: string }) {
  const used = [site.hero.photo, site.about?.photo, ...site.services.map((s) => s.photo), ...site.gallery];
  const credits = [...new Map(used.flatMap((p) => (p?.credit ? [[p.credit.url, p.credit] as const] : []))).values()];
  const social = Object.entries(site.social).filter(([, url]) => url);
  return (
    <footer className={cx('pb-28 md:pb-10', className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <p>© {new Date().getFullYear()} {site.name}</p>
        {social.length > 0 && (
          <ul className="flex flex-wrap gap-x-6">
            {social.map(([name, url]) => (
              <li key={name}><a className="inline-flex min-h-11 items-center capitalize underline underline-offset-4" href={url} target="_blank" rel="noopener">{name}</a></li>
            ))}
          </ul>
        )}
      </div>
      {credits.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4">Photo credits</summary>
          <p className="mt-1 leading-7">
            Photos are resized and cropped to fit.{' '}
            {credits.map((c) => (
              <span key={c.url}>
                <a className="underline" href={c.url} target="_blank" rel="noopener">Photo by {c.name}</a> (<a className="underline" href={c.licenseUrl} target="_blank" rel="noopener">{c.license}</a>).{' '}
              </span>
            ))}
          </p>
        </details>
      )}
    </footer>
  );
}
