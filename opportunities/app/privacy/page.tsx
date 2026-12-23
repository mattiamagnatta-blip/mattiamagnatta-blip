import type { Metadata } from "next";
import { Page } from "@/components/bits";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <Page title="Privacy">
      <div className="max-w-prose space-y-6 text-lg [&_h2]:mb-1 [&_h2]:text-xl [&_h2]:font-bold">
        <section><h2>Students</h2><p>You can use the whole site without giving us anything. If you sign up for the weekly email, we keep your email address, the dates you signed up and confirmed, and which weeks we emailed you. We don’t ask for your name, age, school or grade. The email is for people 13 and older.</p></section>
        <section><h2>Unsubscribing</h2><p>Every email has an unsubscribe link. Using it deletes your address. Addresses that are never confirmed are deleted within about two weeks.</p></section>
        <section><h2>Programs</h2><p>If you submit a program, we keep the email you give us so we can ask about the listing. We don’t publish it. If you sponsor a listing, Stripe handles the payment and we never see your card number.</p></section>
        <section><h2>Tracking</h2><p>We don’t use ads, analytics or tracking cookies. We don’t sell or share your email address. We use service providers to host the site and database and to send the emails.</p></section>
      </div>
    </Page>
  );
}
