import type { Metadata } from "next";
import Link from "next/link";
import { confirmAction } from "@/app/actions";
import { Page } from "@/components/bits";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false }, referrer: "no-referrer" };

// A button rather than an automatic confirm, because mail scanners open links.
export default async function Confirm({ searchParams }: PageProps<"/confirm">) {
  const { token, done } = await searchParams;
  if (done) return <Page title="You’re signed up" intro={<p>The next weekly email will come to your inbox.</p>}><Link href="/" className="btn">See open opportunities</Link></Page>;
  if (typeof token !== "string")
    return <Page title="This link no longer works" intro={<p>Unconfirmed signups are deleted after a while. Sign up again to get a new link.</p>}><Link href="/#weekly-email" className="btn">Sign up again</Link></Page>;
  return (
    <Page title="Confirm your email" intro={<p>One email a week with upcoming deadlines. Unsubscribe any time.</p>}>
      <form action={confirmAction}><input type="hidden" name="token" value={token} /><button className="btn">Confirm my email</button></form>
    </Page>
  );
}
