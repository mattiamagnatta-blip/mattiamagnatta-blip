import type { Metadata } from "next";
import Link from "next/link";
import { checkoutAction } from "@/app/actions";
import { Page, Sponsored } from "@/components/bits";
import { FEATURED_DAYS, FEATURED_SLOTS, featuredPriceCents, formatUsd } from "@/lib/config";
import { query } from "@/lib/db";

export const metadata: Metadata = { title: "Sponsor a listing", description: "Put a published program at the top of the list, labeled Sponsored." };

const ERRORS: Record<string, string> = {
  listing: "That listing isn’t open any more. Choose another one.",
  full: `All ${FEATURED_SLOTS} sponsored spots are taken right now. Please try again later.`,
  stripe: "We couldn’t open the payment page, and you haven’t been charged. Please try again later.",
};

export default async function Feature({ searchParams }: PageProps<"/feature">) {
  const { listing, error, paid } = await searchParams;
  if (paid)
    return <Page title="Thanks for sponsoring" intro={<p>Your spot goes live as soon as Stripe confirms the payment, usually within a minute.</p>}><Link href="/" className="btn">See the list</Link></Page>;
  const listings = await query<{ slug: string; name: string }>("SELECT slug, name FROM visible_opportunities ORDER BY name");
  return (
    <Page title="Sponsor a listing" intro={<p>Move a published listing to the top of the results for {FEATURED_DAYS} days, for {formatUsd(featuredPriceCents())}.</p>}>
      {typeof error === "string" && ERRORS[error] && <p role="alert" className="mb-6 rounded-md border border-bad p-4 font-semibold text-bad">{ERRORS[error]}</p>}
      <ul className="mb-8 list-disc space-y-2 pl-5">
        <li>It always carries this label: <Sponsored /></li>
        <li>It only appears in searches it actually matches.</li>
        <li>Paying doesn’t change the description, the facts or our review.</li>
        <li>The listing still disappears when its deadline passes, even if days remain.</li>
      </ul>
      <form action={checkoutAction} className="space-y-4">
        <div>
          <label htmlFor="listing" className="mb-1 block font-semibold">Listing</label>
          <select id="listing" name="listing" required defaultValue={typeof listing === "string" ? listing : ""} className="field">
            <option value="">Choose a listing</option>
            {listings.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
          </select>
        </div>
        <button className="btn">Continue to payment</button>
      </form>
      <p className="mt-8 text-muted">Not listed yet? <Link href="/submit" className="link">Submit your program</Link>. It’s free.</p>
    </Page>
  );
}
