import type { Metadata } from "next";
import Link from "next/link";
import { EditForm } from "@/components/admin-forms";
import { Page } from "@/components/bits";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Add a listing", robots: { index: false } };

export default async function New() {
  await requireAdmin();
  return <Page title="Add a listing" intro={<Link href="/admin" className="link text-base">Back to listings</Link>}><EditForm status="new" initial={{}} /></Page>;
}
