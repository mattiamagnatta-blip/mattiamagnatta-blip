import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/bits";
import { SubmitForm } from "@/components/submit-form";

export const metadata: Metadata = { title: "Submit a program", description: "Suggest a program for high school students. Listings are free and reviewed by a person." };

export default async function Submit({ searchParams }: PageProps<"/submit">) {
  if ((await searchParams).sent)
    return (
      <Page title="Thanks, we got it" intro={<p>We’ll check the details against the official page before publishing anything.</p>}>
        <Link href="/submit" className="link">Submit another program</Link>
      </Page>
    );
  return (
    <Page title="Submit a program" intro={<p>Listings are free. A person checks each one against the official page before it’s published.</p>}>
      <SubmitForm />
    </Page>
  );
}
