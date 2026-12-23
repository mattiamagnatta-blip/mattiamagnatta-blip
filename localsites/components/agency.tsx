import { getAgency, getSite } from '@/lib/site';
import { ContactForm } from './contact-form';

const WRAP = 'mx-auto max-w-6xl px-5 md:px-8';
const H2 = 'text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl';

const INCLUDED = [
  ['Tap to call', 'On a phone, the call button is always on screen.'],
  ['Your prices and services', 'Written with you, in plain words.'],
  ['Hours and directions', 'One tap opens the map.'],
  ['Your own photos', 'Resized so pages open quickly on a weak signal.'],
  ['Messages to your email', 'A contact form, with a spam filter behind it.'],
  ['Ready for Google', 'Titles, descriptions, business details and a sitemap, all filled in.'],
];

const STEPS = [
  ['We talk', 'I come by, ask about the business and take notes. About half an hour.'],
  ['I build it', 'You get a private link and tell me what to change.'],
  ['It goes live', 'Your site opens on your own domain name, and we test the call button and the form together.'],
];

const Shot = ({ client, kind, alt, eager }: { client: string; kind: 'phone' | 'desktop'; alt: string; eager?: boolean }) => (
  <img
    src={`/previews/${client}-${kind}.webp`}
    alt={alt}
    width={kind === 'phone' ? 780 : 1600}
    height={kind === 'phone' ? 1560 : 1000}
    loading={eager ? 'eager' : 'lazy'}
    className={kind === 'phone' ? 'aspect-[1/2] w-full rounded-[1.4rem] border-[6px] border-[#1c2150] bg-[#1c2150] object-cover md:rounded-[1.8rem]' : 'aspect-[16/10] w-full rounded-xl border border-[#1c2150]/20 object-cover'}
  />
);

/** The one-page site that sells the service. Its text settings are in agency.json. */
export function AgencyPage() {
  const a = getAgency();
  const demos = a.examples.map((e) => ({ ...e, site: getSite(e.client) }));
  const [left, middle, right] = demos;
  return (
    <div className="bg-white font-hanken text-lg text-[#1c2150] [--brand:#3340b5] [--field-radius:0.5rem] [--ink:#1c2150]">
      {a.draft && <aside aria-label="Notice" className="bg-[#1c2150] px-4 py-2 text-center text-sm font-semibold text-white">Draft of my sales page, hidden from Google</aside>}
      <header className="bg-[#ffd43b]">
        <div className={`${WRAP} flex items-center justify-between gap-4 py-5`}>
          <p className="text-lg font-extrabold leading-tight">{a.name}</p>
          <nav aria-label="Main" className="flex gap-6 font-semibold">
            <a className="hidden min-h-11 items-center underline-offset-8 hover:underline sm:inline-flex" href="#examples">Examples</a>
            <a className="inline-flex min-h-11 items-center underline-offset-8 hover:underline" href="#pricing">Pricing</a>
            <a className="hidden min-h-11 items-center underline-offset-8 hover:underline sm:inline-flex" href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      <main>
        <div className="bg-[#ffd43b]"><section className={`${WRAP} grid items-end gap-10 overflow-hidden pt-8 md:pt-14 lg:grid-cols-[1fr_1fr]`}>
          <div className="lg:pb-24">
            <h1 className="text-[clamp(2.9rem,7.5vw,5.75rem)] font-black leading-[0.95] tracking-[-0.035em]">A website for your shop, built face to face</h1>
            <p className="mt-6 max-w-lg text-xl leading-relaxed">
              I build small, fast websites for barbers, landscapers, cafes and contractors{a.area && ` in ${a.area}`}. You tell me about the business. I do the rest.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#contact" className="inline-flex min-h-12 items-center rounded-lg bg-[#1c2150] px-6 font-bold text-white">Ask about a site</a>
              <a href="#examples" className="inline-flex min-h-12 items-center rounded-lg border-2 border-[#1c2150] px-6 font-bold">See examples</a>
            </div>
          </div>
          <div className="-mb-10 grid grid-cols-3 items-end gap-2.5 md:gap-4">
            {[left, middle, right].map((d, i) => d && (
              <div key={d.client} className={i === 1 ? 'mb-10 md:mb-16' : ''}>
                <Shot client={d.client} kind="phone" eager alt={`Sample ${d.site.trade.toLowerCase()} site on a phone`} />
              </div>
            ))}
          </div>
        </section></div>

        <section id="examples" className={`${WRAP} py-20 md:py-28`}>
          <h2 className={H2}>Examples you can open</h2>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed">These businesses are made up, so you can poke around freely. Yours would have your name, colors, prices and photos.</p>
          <div className="mt-14 space-y-16 md:space-y-24">
            {demos.map((d, i) => (
              <article key={d.client} className={`grid items-center gap-6 md:gap-12 ${i % 2 ? 'md:grid-cols-[1fr_1.9fr]' : 'md:grid-cols-[1.9fr_1fr]'}`}>
                <a href={`/demos/${d.client}/`} tabIndex={-1} aria-hidden="true" className={i % 2 ? 'md:order-2' : ''}>
                  <Shot client={d.client} kind="desktop" alt="" />
                </a>
                <div>
                  <h3 className="text-3xl font-extrabold leading-tight tracking-tight">{d.site.name}</h3>
                  <p className="mt-3 leading-relaxed">{d.summary}</p>
                  <a href={`/demos/${d.client}/`} className="mt-3 inline-flex min-h-12 items-center font-bold text-[#3340b5] underline decoration-2 underline-offset-8">Open the sample site</a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-[#1c2150] text-white">
          <div className={`${WRAP} grid gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.6fr]`}>
            <h2 className={H2}>In every site</h2>
            <dl className="grid gap-x-12 gap-y-9 sm:grid-cols-2">
              {INCLUDED.map(([t, d]) => (
                <div key={t}>
                  <dt className="text-xl font-bold text-[#ffd43b]">{t}</dt>
                  <dd className="mt-1.5 leading-relaxed">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className={`${WRAP} py-20 md:py-28`}>
          <h2 className={H2}>How it works</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t-4 border-[#ffd43b] pt-5">
                <h3 className="text-2xl font-extrabold">{i + 1}. {t}</h3>
                <p className="mt-2 leading-relaxed">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="pricing" className="bg-[#eef0fb]">
          <div className={`${WRAP} py-20 md:py-28`}>
            <h2 className={H2}>Pricing</h2>
            <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-0 md:divide-x-2 md:divide-[#1c2150]/15">
              {a.pricing.map((p, i) => (
                <div key={p.name} className={i ? 'md:pl-12' : 'md:pr-12'}>
                  <h3 className="text-2xl font-extrabold">{p.name}</h3>
                  <p className="mt-2"><span className="text-6xl font-black tracking-tight">{p.price}</span> {p.unit}</p>
                  <p className="mt-4 leading-relaxed">{p.summary}</p>
                  <ul className="mt-5 list-disc space-y-2 pl-5 marker:text-[#3340b5]">{p.includes.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              ))}
            </div>
            {a.pricingNote && <p className="mt-12 max-w-2xl leading-relaxed">{a.pricingNote}</p>}
          </div>
        </section>

        {a.about && (
          <section className={`${WRAP} pt-20 md:pt-28`}>
            <h2 className={H2}>Who you’d work with</h2>
            <p className="mt-6 max-w-2xl text-xl leading-relaxed">{a.about}</p>
          </section>
        )}

        <section id="contact" className={`${WRAP} grid gap-10 py-20 md:py-28 lg:grid-cols-2 lg:gap-16`}>
          <div>
            <h2 className={H2}>Tell me about your business</h2>
            <p className="mt-5 max-w-md text-xl leading-relaxed">What you do, where you are, and what you’d want a site to get you. A sentence or two is plenty.</p>
            {(a.phone || a.email) && (
              <p className="mt-6 text-xl font-bold">
                {a.phone && <a className="flex min-h-11 items-center underline underline-offset-4" href={`tel:${a.phone.replace(/[^\d+]/g, '')}`}>{a.phone}</a>}
                {a.email && <a className="flex min-h-11 items-center break-all underline underline-offset-4" href={`mailto:${a.email}`}>{a.email}</a>}
              </p>
            )}
          </div>
          <ContactForm accessKey={a.form.accessKey} demo={!a.form.accessKey} recipient={a.name} phone={a.phone} buttonClass="rounded-lg bg-[#1c2150] px-6 font-bold text-white" extra={{ name: 'business', label: 'Business name' }} />
        </section>
      </main>
      <footer className={`${WRAP} border-t border-[#1c2150]/20 py-8 text-base`}>© {new Date().getFullYear()} {a.name}</footer>
    </div>
  );
}
