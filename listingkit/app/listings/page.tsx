import type { Metadata } from "next";
import Link from "next/link";
import { DeleteListing } from "@/components/DeleteListing";
import { Header } from "@/components/Header";
import { type Facts, formatPrice, formatStats } from "@/lib/listing";
import { requireUser, userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My listings" };

export default async function ListingsPage() {
  await requireUser("/listings");
  const { data, error } = await (await userClient())
    .from("listings").select("id, facts, updated_at").not("kit", "is", null).order("updated_at", { ascending: false }).limit(200);
  if (error) throw error;
  const listings = data as { id: string; facts: Facts; updated_at: string }[];
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="mb-6 font-display text-2xl font-bold sm:text-3xl">My listings</h1>
        {listings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-muted/50 p-6 sm:p-10">
            <p className="text-muted">Listings you create are saved here.</p>
            <Link href="/create" className="btn btn-primary mt-4">Create a listing</Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {listings.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-panel p-4">
                <div className="min-w-0">
                  <Link href={`/listings/${l.id}`} className="font-display text-lg font-bold text-brand underline">{l.facts.address}</Link>
                  <p className="text-sm text-muted">
                    {formatPrice(l.facts.price)} | {formatStats(l.facts)} | Edited {new Date(l.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                </div>
                <DeleteListing id={l.id} address={l.facts.address} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
