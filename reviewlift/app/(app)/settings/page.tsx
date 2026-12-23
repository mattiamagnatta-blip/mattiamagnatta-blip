import type { Metadata } from "next";
import { BusinessForm } from "@/components/forms";
import { requireBusiness } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  const { user, business } = await requireBusiness();
  return (
    <div className="max-w-xl space-y-6">
      <h1>Settings</h1>
      <div className="panel">
        <BusinessForm submit="Save" initial={{ name: business.name, address: business.mailing_address, reviewUrl: business.google_review_url }} />
      </div>
      <p><a className="link" href={business.google_review_url} target="_blank" rel="noreferrer">Check that your Google link opens the right business</a></p>
      <p className="text-soft">Customers who answer an email reach you at {user.email}. Your short link and printed sign keep working when you change these details.</p>
    </div>
  );
}
