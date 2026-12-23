import type { Metadata } from "next";
import { unsubscribeAction } from "@/app/actions";
import { Page } from "@/components/bits";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false }, referrer: "no-referrer" };

export default async function Unsubscribe({ searchParams }: PageProps<"/unsubscribe">) {
  const { token, done } = await searchParams;
  if (done) return <Page title="You’re unsubscribed" intro={<p>We’ve deleted your email address.</p>} />;
  if (typeof token !== "string") return <Page title="Unsubscribe" intro={<p>Use the unsubscribe link at the bottom of any email we sent you.</p>} />;
  return (
    <Page title="Unsubscribe" intro={<p>This stops the weekly email and deletes your address.</p>}>
      <form action={unsubscribeAction}><input type="hidden" name="token" value={token} /><button className="btn">Unsubscribe</button></form>
    </Page>
  );
}
