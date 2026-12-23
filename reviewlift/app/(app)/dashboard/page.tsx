import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/form-bits";
import { SendForm } from "@/components/forms";
import { requireBusiness } from "@/lib/auth";
import { reviewEmail } from "@/lib/email-template";
import { dashboardStats, sendCounts } from "@/lib/review-requests";
import { appUrl, BATCH_SIZE, REMINDER_AFTER_DAYS } from "@/lib/site";

export const metadata: Metadata = { title: "Dashboard" };
export const maxDuration = 60;

const people = (n: number) => `${n} ${n === 1 ? "customer" : "customers"}`;

export default async function Dashboard() {
  const { business } = await requireBusiness();
  const [stats, counts] = await Promise.all([dashboardStats(business.id), sendCounts(business.id)]);
  const shortLink = `${appUrl()}/r/${business.slug}`;
  const tiles = [
    { label: "Requests sent", value: stats.requests, detail: `plus ${stats.reminders} ${stats.reminders === 1 ? "reminder" : "reminders"}` },
    { label: "Links clicked", value: stats.email + stats.link, detail: `${stats.email} in emails, ${stats.link} on your short link` },
    { label: "QR scans", value: stats.qr, detail: "from your printed sign" },
  ];
  const preview = (kind: "request" | "reminder") => reviewEmail({
    kind, businessName: business.name, mailingAddress: business.mailing_address, customerName: "Dana Lee", token: "example",
  });

  return (
    <div className="space-y-10">
      <h1>Dashboard</h1>
      <dl className="grid gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="flex flex-col bg-white p-5">
            <dt className="font-semibold">{t.label}</dt>
            <dd className="mt-1 font-display text-5xl font-bold text-brand">{t.value.toLocaleString("en-US")}</dd>
            <dd className="mt-2 text-sm text-soft">{t.detail}</dd>
          </div>
        ))}
      </dl>
      {stats.unconfirmed > 0 && (
        <p className="text-soft">The email service never confirmed {stats.unconfirmed} {stats.unconfirmed === 1 ? "email" : "emails"}. They aren&apos;t counted above and won&apos;t be sent again.</p>
      )}

      <section className="space-y-4">
        <h2>Ask by email</h2>
        <p className="max-w-[65ch] text-soft">Each email goes to everyone on your list who is due one, with the same wording. Google doesn&apos;t allow asking only the customers you expect to be happy.</p>
        <div className="grid gap-4 md:grid-cols-2">
          {([
            ["request", "First request", counts.request, counts.request ? `${people(counts.request)} not asked yet.` : "Everyone on your list has been asked."],
            ["reminder", "One reminder", counts.reminder,
              counts.reminder ? `${people(counts.reminder)} ready for a reminder.`
                : counts.later ? `${people(counts.later)} can be reminded ${REMINDER_AFTER_DAYS} days after their request.` : "Nobody is due a reminder."],
          ] as const).map(([kind, title, count, detail]) => (
            <div key={kind} className="panel">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 mb-4 text-soft">{detail}</p>
              <SendForm kind={kind} count={count}
                label={count > BATCH_SIZE ? `Email the first ${BATCH_SIZE}` : count ? `Email ${people(count)}` : "Nobody to email"} />
              <details className="mt-4 text-sm">
                <summary className="link">See the email</summary>
                <p className="mt-3 font-semibold">{preview(kind).subject}</p>
                <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-soft">{preview(kind).text}</p>
              </details>
            </div>
          ))}
        </div>
        <p><Link className="link" href="/customers">Add customers</Link></p>
      </section>

      <section>
        <h2>Your short link</h2>
        <p className="mt-1 mb-3 text-soft">Opens your Google review page. Use it on receipts, invoices or your website.</p>
        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-md border border-rule bg-white px-3 py-2.5 wrap-anywhere">{shortLink}</code>
          <CopyButton text={shortLink}>Copy link</CopyButton>
          <Link className="link" href="/sign">Print the QR sign</Link>
        </div>
      </section>
    </div>
  );
}
