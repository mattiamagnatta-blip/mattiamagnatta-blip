import type { Metadata } from "next";
import Link from "next/link";
import { VerifyForm } from "@/components/forms";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = { title: "Finish signing in", robots: { index: false }, referrer: "no-referrer" };

// A button rather than signing in on load: mail scanners open links and would use up the token.
export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return (
    <SimplePage>
      <h1 className="mb-5">Finish signing in</h1>
      <VerifyForm token={typeof token === "string" ? token : ""} />
      <p className="mt-5 text-soft">Link not working? <Link className="link" href="/login">Get a new one</Link></p>
    </SimplePage>
  );
}
