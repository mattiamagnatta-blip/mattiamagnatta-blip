import Image from "next/image";
import Link from "next/link";
import { Flags } from "@/components/Flags";
import { Header } from "@/components/Header";
import { SampleKit } from "@/components/SampleKit";
import { APP_NAME } from "@/lib/brand";
import { checkOutput } from "@/lib/checks";
import { formatOpenHouse, formatPrice } from "@/lib/listing";
import { GENERATIONS_PER_LISTING, PLAN, SINGLE, dollars } from "@/lib/plans";
import { SAMPLE_FACTS as home } from "@/lib/sample";

const RISKY = "Perfect for a growing family! 3 bedrooms, a sparkling pool and top-rated schools.";

const FACTS = [
  ["Address", home.address], ["Price", formatPrice(home.price)], ["Bedrooms", home.beds], ["Bathrooms", home.baths],
  ["Square feet", home.sqft.toLocaleString("en-US")], ["Open house", formatOpenHouse(home.openHouse)],
];

const PRICES = [
  { name: "First listing", price: "Free", detail: "One complete kit. No card needed.", primary: true },
  { name: SINGLE.name, price: dollars(SINGLE.cents), detail: "One home, paid once. It doesn't expire." },
  { name: PLAN.name, price: `${dollars(PLAN.cents)} a month`, detail: `Up to ${PLAN.listings} listings each month. Cancel anytime.` },
];

export default function LandingPage() {
  return (
    <>
      <Header />
      <main>
        <section className="overflow-hidden bg-brand-dark text-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="pb-12 sm:pb-20">
            <h1 className="max-w-3xl font-display text-4xl leading-tight font-bold text-balance sm:text-5xl">Enter the facts once. Get all your listing copy.</h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">
              {APP_NAME} writes your MLS descriptions, Instagram captions, email, flyer and video script using only what you tell it about the home.
            </p>
            <Link href="/create" className="btn mt-6 bg-white px-6 text-base text-brand-dark hover:bg-brand-soft">Create your first listing free</Link>
          </div>
          <Image src="/sample-flyer.png" alt="" width={1020} height={1320} preload className="-mb-32 hidden w-full self-start lg:block" />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="sample">
          <h2 id="sample" className="font-display text-2xl font-bold sm:text-3xl">From one set of facts</h2>
          <p className="mt-2 mb-6 max-w-prose text-muted">418 Larkmoor Lane is a made-up home. This sample shows what you enter and the kind of copy you get.</p>
          <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <div className="rounded-lg border border-line bg-panel p-5">
              <h3 className="font-display text-lg font-bold">What the agent entered</h3>
              <dl className="mt-3 divide-y divide-line text-sm">
                {FACTS.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
              </dl>
              <p className="mt-3 text-sm text-muted">Features</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{home.features.split("\n").map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
            <SampleKit />
          </div>
        </section>

        <section className="bg-panel" aria-labelledby="checks">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2">
            <div>
              <h2 id="checks" className="font-display text-2xl font-bold sm:text-3xl">It points out wording to check</h2>
              <p className="mt-3 max-w-prose text-muted">
                {APP_NAME} is told never to add a feature you didn&apos;t enter. It then compares the copy with your facts, and looks for wording that may break Fair Housing rules. It checks again whenever you edit.
              </p>
              <p className="mt-3 max-w-prose text-muted">
                These checks catch common problems, not every problem. You review everything before it goes out, and they aren&apos;t legal advice.
              </p>
            </div>
            <div>
              <p className="rounded-md border border-line p-4">{RISKY}</p>
              <Flags flags={checkOutput(RISKY, home)} />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="pricing">
          <h2 id="pricing" className="font-display text-2xl font-bold sm:text-3xl">Pricing</h2>
          <p className="mt-2 mb-6 max-w-prose text-muted">Every listing includes all five outputs, unlimited editing by hand and {GENERATIONS_PER_LISTING - 1} rewrites.</p>
          <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
            {PRICES.map((p) => (
              <li key={p.name} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5">
                <div className="min-w-0 flex-1 basis-60">
                  <h3 className="font-display text-lg font-bold">{p.name}</h3>
                  <p className="text-muted">{p.detail}</p>
                </div>
                <p className="font-display text-xl font-bold">{p.price}</p>
                <Link href={p.primary ? "/create" : "/account"} className={`btn w-full sm:w-36 ${p.primary ? "btn-primary" : "btn-quiet"}`} aria-label={`${p.primary ? "Start free" : "Choose"}: ${p.name}`}>
                  {p.primary ? "Start free" : "Choose"}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-6 text-sm text-muted sm:px-6">{APP_NAME}. Agents are responsible for reviewing all copy for accuracy and Fair Housing compliance.</p>
      </footer>
    </>
  );
}
