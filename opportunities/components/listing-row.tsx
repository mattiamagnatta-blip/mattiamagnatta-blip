import Link from "next/link";
import { daysLeftLabel, formatCost, formatDate, formatGrades, formatPlace } from "@/lib/format";
import { TYPES, type Opportunity } from "@/lib/options";
import { Sponsored, Stale, Value } from "./bits";

export function DateBlock({ o }: { o: Opportunity }) {
  if (!o.deadline || o.days_left === null)
    return <p className="text-sm italic text-muted sm:pt-1">Deadline: check official site</p>;
  return (
    <p className="flex items-baseline gap-3 sm:block">
      <span className="sr-only">Deadline: </span>
      <time dateTime={o.deadline} className={`inline-block text-2xl font-bold tabular-nums leading-tight ${o.days_left <= 14 ? "bg-marker px-1.5 -ml-1.5" : ""}`}>
        {formatDate(o.deadline, { month: "short", day: "numeric" })}
      </time>
      <span className="block text-sm text-muted">{daysLeftLabel(o.days_left)}</span>
    </p>
  );
}

export function ListingRow({ o }: { o: Opportunity }) {
  return (
    <li className={`relative grid gap-x-6 gap-y-2 border-t border-line py-5 sm:grid-cols-[7.5rem_1fr] ${o.sponsored_until ? "bg-wash px-4 -mx-4" : ""}`}>
      <DateBlock o={o} />
      <div className="min-w-0">
        {o.sponsored_until && <p className="mb-1.5"><Sponsored /></p>}
        <h2 className="text-xl font-bold leading-snug">
          <Link href={`/opportunities/${o.slug}`} className="after:absolute after:inset-0 hover:text-link hover:underline">{o.name}</Link>
        </h2>
        <p className="text-muted">{o.organization}</p>
        <p className="mt-2 line-clamp-2 max-w-prose">{o.description}</p>
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {[
            ["Type", TYPES[o.type]],
            ["Grade", formatGrades(o.grades).replace(/^Grades? /, "")],
            ["Where", formatPlace(o)],
            ["Cost", formatCost(o)],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-1.5"><dt className="text-muted">{k}:</dt><dd><Value>{v}</Value></dd></div>
          ))}
        </dl>
        {o.deadline_note && <p className="mt-2 max-w-prose text-sm"><span className="text-muted">Deadline note: </span>{o.deadline_note}</p>}
        {o.stale && <p className="mt-2"><Stale /></p>}
      </div>
    </li>
  );
}
