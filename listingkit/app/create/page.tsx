import type { Metadata } from "next";
import { Generator } from "@/components/Generator";
import { Header } from "@/components/Header";
import { appMode } from "@/lib/config";
import { requireUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New listing" };
export const dynamic = "force-dynamic";

export default async function CreatePage() {
  const local = appMode() === "local";
  const user = local ? null : await requireUser("/create");
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {local && (
          <p className="mb-6 rounded-lg bg-brand-soft p-4 text-sm">
            <strong>Local test mode.</strong> Accounts aren&apos;t set up, so nothing is saved and no limits apply. This mode only works on your own computer.
          </p>
        )}
        <h1 className="font-display text-2xl font-bold sm:text-3xl">New listing</h1>
        <p className="mt-1 mb-6 max-w-prose text-muted">Enter what you know to be true. The copy uses only these facts.</p>
        <Generator userId={user?.id ?? null} />
      </main>
    </>
  );
}
