import type { Metadata } from "next";
import Link from "next/link";
import { Sponsored } from "@/components/bits";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { STATUSES, type Opportunity } from "@/lib/options";
import { reverifyAction, signOutAction } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const VIEWS = {
  queue: { label: "Approval queue", where: "status = 'pending'", empty: "No submissions are waiting." },
  verify: { label: "Needs re-verifying", where: "status = 'approved' AND stale AND NOT expired", empty: "Everything live was checked in the last 60 days." },
  live: { label: "Live", where: "status = 'approved' AND NOT expired", empty: "Nothing is live yet." },
  expired: { label: "Expired", where: "status = 'approved' AND expired", empty: "No live listing has passed its deadline." },
  off: { label: "Rejected and taken down", where: "status IN ('rejected','archived')", empty: "Nothing here." },
} as const;
type View = keyof typeof VIEWS;

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const sp = await searchParams;
  const view: View = typeof sp.view === "string" && Object.hasOwn(VIEWS, sp.view) ? (sp.view as View) : "queue";
  const [rows, [counts]] = await Promise.all([
    query<Opportunity>(`SELECT * FROM opportunity_state WHERE ${VIEWS[view].where} ORDER BY ${view === "verify" ? "last_verified_at" : "deadline NULLS LAST"}, name`),
    query<Record<string, number>>(
      `SELECT ${Object.entries(VIEWS).map(([k, v]) => `count(*) FILTER (WHERE ${v.where})::int AS ${k}`).join(", ")},
         (SELECT count(*)::int FROM subscribers WHERE confirmed_at IS NOT NULL) AS subscribers FROM opportunity_state`),
  ]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Listings</h1>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/new" className="btn">Add a listing</Link>
          <form action={signOutAction}><button className="btn-quiet">Sign out</button></form>
        </div>
      </div>
      <p className="mt-2 text-muted">{counts.subscribers} confirmed email subscriber{counts.subscribers === 1 ? "" : "s"}</p>
      {sp.saved && <p role="status" className="mt-4 rounded-md bg-wash p-3 font-semibold text-good">Saved.</p>}
      <nav aria-label="Listing groups" className="mt-6 flex flex-wrap gap-2">
        {Object.entries(VIEWS).map(([k, v]) => (
          <Link key={k} href={`/admin?view=${k}`} aria-current={k === view ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-md border px-4 ${k === view ? "border-ink bg-ink text-white" : "border-line hover:bg-wash"}`}>
            {v.label} ({counts[k]})
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? <p className="mt-8 text-lg">{VIEWS[view].empty}</p> : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-2xl text-left">
            <thead><tr className="border-b border-ink">{["Listing", "Deadline", "Last verified", "Actions"].map((h) => <th key={h} scope="col" className="py-2 pr-4">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-b border-line align-top">
                  <td className="py-3 pr-4">
                    <Link href={`/admin/${o.id}`} className="link font-semibold">{o.name}</Link> {o.sponsored_until && <Sponsored />}
                    <p className="text-sm text-muted">{o.organization}{view === "off" && `. ${STATUSES[o.status]}`}</p>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">{o.deadline ? formatDate(o.deadline) : <span className="italic text-muted">Not stated</span>}</td>
                  <td className={`py-3 pr-4 whitespace-nowrap ${o.stale ? "font-semibold text-bad" : ""}`}>{o.last_verified_at ? formatDate(o.last_verified_at) : "Never"}</td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <a href={o.official_url} target="_blank" rel="noopener noreferrer" className="link py-2">Official page</a>
                      {o.status === "approved" && !o.expired && (
                        <form action={reverifyAction}>
                          <input type="hidden" name="id" value={o.id} /><input type="hidden" name="view" value={view} />
                          <button className="btn-quiet" aria-label={`Mark ${o.name} as checked today, nothing changed`}>Checked, no changes</button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
