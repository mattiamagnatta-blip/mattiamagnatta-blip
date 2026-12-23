import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Sponsored, Stale, Value } from "@/components/bits";
import { daysLeftLabel, formatCost, formatDate, formatGrades, formatPlace } from "@/lib/format";
import { getVisibleListing } from "@/lib/listings";
import { FORMATS, TYPES } from "@/lib/options";

export async function generateMetadata({ params }: PageProps<"/opportunities/[slug]">): Promise<Metadata> {
  const o = await getVisibleListing((await params).slug);
  if (!o) return { title: "Listing not available" };
  return { title: o.name, description: o.description.slice(0, 160), alternates: { canonical: `/opportunities/${o.slug}` } };
}

export default async function Listing({ params }: PageProps<"/opportunities/[slug]">) {
  const o = await getVisibleListing((await params).slug);
  if (!o) notFound();
  const place = formatPlace(o);
  const facts: [string, string | null, string | null][] = [
    ["Deadline", o.deadline && `${formatDate(o.deadline)} (${daysLeftLabel(o.days_left!)})`, o.deadline_note],
    ["Grade when applying", formatGrades(o.grades), o.eligibility_note],
    ["Location", place, o.format && place !== FORMATS[o.format] ? FORMATS[o.format] : null],
    ["Program dates", o.program_dates, null],
    ["Cost", formatCost(o), o.cost_note],
    ["Financial aid", o.financial_aid === null ? null : o.financial_aid ? "Offered" : "Not offered", o.aid_note],
  ];
  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/" className="link inline-block py-2">All opportunities</Link>
      {o.sponsored_until && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted"><Sponsored /> The program paid for placement. We wrote and checked this page the same way as the rest.</p>
      )}
      <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{o.name}</h1>
      <p className="mt-2 text-lg text-muted">{TYPES[o.type]} run by {o.organization}</p>
      <p className="mt-6 max-w-prose whitespace-pre-line text-lg leading-relaxed">{o.description}</p>
      <p className="mt-3 text-muted">Subjects: {o.subjects.join(", ")}</p>
      <p className="mt-6"><a href={o.official_url} rel={o.sponsored_until ? "sponsored noopener" : "noopener"} className="btn">Go to the official site</a></p>
      <dl className="mt-8 border-b border-line">
        {facts.map(([k, v, note]) => (
          <div key={k} className="grid gap-x-6 gap-y-1 border-t border-line py-4 sm:grid-cols-[11rem_1fr]">
            <dt className="font-semibold">{k}</dt>
            <dd><Value>{v}</Value>{note && <p className="mt-1 max-w-prose text-muted">{note}</p>}</dd>
          </div>
        ))}
      </dl>
      <section className="mt-8 rounded-lg bg-wash p-5">
        <h2 className="text-lg font-bold">Where this came from</h2>
        <p className="mt-1">Last verified {formatDate(o.last_verified_at!)}. {o.stale && <Stale />}</p>
        <ul className="mt-2 space-y-1">
          {o.source_urls.map((u) => <li key={u}><a href={u} rel="noopener" className="link break-all">{u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></li>)}
        </ul>
        <p className="mt-3 text-sm text-muted">Programs change details without notice. The official site always wins.</p>
      </section>
    </article>
  );
}
