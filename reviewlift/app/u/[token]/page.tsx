import type { Metadata } from "next";
import { UnsubscribeForm } from "@/components/forms";
import { SimplePage } from "@/components/simple-page";
import { businessNameForToken } from "@/lib/review-requests";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function Unsubscribe({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const business = await businessNameForToken(token);
  return (
    <SimplePage brand={false}>
      <h1>Unsubscribe</h1>
      {!business && <p className="mt-4">This unsubscribe link isn&apos;t valid. Try the link in the most recent email.</p>}
      {business?.done && <p className="mt-4">You&apos;re unsubscribed. {business.name} won&apos;t email you through us again.</p>}
      {business && !business.done && <UnsubscribeForm token={token} business={business.name} />}
    </SimplePage>
  );
}
