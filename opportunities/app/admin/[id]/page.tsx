import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditForm } from "@/components/admin-forms";
import { Page } from "@/components/bits";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { STATUSES, type Opportunity } from "@/lib/options";
import { endSponsorshipAction } from "../actions";

export const metadata: Metadata = { title: "Edit listing", robots: { index: false } };

export default async function Edit({ params }: PageProps<"/admin/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [o] = /^\d{1,18}$/.test(id) ? await query<Opportunity>("SELECT * FROM opportunity_state WHERE id = $1", [id]) : [];
  if (!o) notFound();
  const initial = {
    ...Object.fromEntries((["name", "organization", "type", "description", "official_url", "deadline", "deadline_note", "eligibility_note",
      "format", "location", "program_dates", "cost_type", "cost_note", "aid_note"] as const).map((k) => [k, o[k] ?? ""])),
    subjects: o.subjects, states: o.states, grades: (o.grades ?? []).map(String),
    financial_aid: o.financial_aid === null ? "" : o.financial_aid ? "yes" : "no",
    source_urls: o.source_urls.join("\n"),
  };
  return (
    <Page title={o.name} intro={
      <div className="space-y-1 text-base">
        <p><Link href="/admin" className="link">Back to listings</Link></p>
        <p>{STATUSES[o.status]}{o.expired && ", expired"}. Last verified: {o.last_verified_at ? formatDate(o.last_verified_at) : "never"}{o.stale && " (over 60 days ago or never)"}.</p>
        {o.submitter_email && <p>Submitted by {o.submitter_email}</p>}
        <p><a href={o.official_url} target="_blank" rel="noopener noreferrer" className="link">Open the official page</a></p>
      </div>
    }>
      {o.sponsored_until && (
        <form action={endSponsorshipAction} className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md bg-wash p-4">
          <input type="hidden" name="id" value={o.id} />
          <p>Sponsored until {formatDate(o.sponsored_until.toISOString().slice(0, 10))}. Ending it here doesn’t refund the payment.</p>
          <button className="btn-quiet">End sponsorship</button>
        </form>
      )}
      <EditForm id={o.id} status={o.status} initial={initial} />
    </Page>
  );
}
