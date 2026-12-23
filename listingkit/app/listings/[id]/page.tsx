import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Generator } from "@/components/Generator";
import { Header } from "@/components/Header";
import { kitSchema, savedPhotosSchema } from "@/lib/kit";
import { agentSchema, factsSchema } from "@/lib/listing";
import { GENERATIONS_PER_LISTING } from "@/lib/plans";
import { requireUser, userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit listing" };

const rowSchema = z.object({
  id: z.uuid(), facts: factsSchema, agent: agentSchema, kit: kitSchema, photos: savedPhotosSchema,
  generations: z.array(z.object({ status: z.string() })),
});

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const user = await requireUser(`/listings/${id}`);
  const { data, error } = await (await userClient())
    .from("listings").select("id, facts, agent, kit, photos, generations(status)").eq("id", id).not("kit", "is", null).maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  const { generations, ...listing } = rowSchema.parse(data);
  const used = generations.filter((g) => g.status !== "failed").length;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="mb-6 font-display text-2xl font-bold sm:text-3xl">{listing.facts.address}</h1>
        <Generator key={id} userId={user.id} saved={{ ...listing, rewritesLeft: Math.max(0, GENERATIONS_PER_LISTING - used) }} />
      </main>
    </>
  );
}
