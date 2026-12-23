import { z } from "zod";
import { appMode, monthlyBudgetUsd } from "@/lib/config";
import { generate, GenerateError } from "@/lib/generate";
import { buildKit } from "@/lib/kit";
import { agentSchema, factsSchema } from "@/lib/listing";
import { GENERATIONS_PER_HOUR, GENERATIONS_PER_LISTING, PLAN, RESERVE_USD } from "@/lib/plans";
import { adminClient, getUser } from "@/lib/supabase/server";

export const maxDuration = 120;

const MAX_BODY = 20_000;
const bodySchema = z.object({ facts: factsSchema, agent: agentSchema, listingId: z.uuid().nullable().default(null) });

/** Reasons start_generation in supabase/schema.sql can say no. */
const REFUSALS: Record<string, [status: number, message: string]> = {
  payment_required: [402, "You've used your free listing. Buy a single listing or start a plan to create more."],
  rate_limited: [429, `You can create ${GENERATIONS_PER_HOUR} kits an hour. Please try again a little later.`],
  listing_limit: [403, `This listing has been written ${GENERATIONS_PER_LISTING} times, which is the limit. You can still edit everything by hand.`],
  address_changed: [400, "A saved listing keeps its address. For another home, start a new listing."],
  in_progress: [409, "This listing is already being written. Give it a minute, then refresh."],
  budget: [503, "We've reached this month's writing limit for the whole site. Your saved listings still work. Please try again next month."],
  not_found: [404, "That listing no longer exists."],
};

const fail = (error: string, status: number, code?: string) => Response.json({ error, code }, { status });

export async function POST(request: Request) {
  const mode = appMode();
  if (mode === "missing") return fail("This site isn't fully set up yet.", 503);
  const user = mode === "accounts" ? await getUser() : null;
  if (mode === "accounts" && !user) return fail("Sign in to create a listing.", 401, "signed_out");

  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail("That listing is too long.", 413);
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {}
  const body = bodySchema.safeParse(json);
  if (!body.success) return fail("Check the form and try again.", 400);
  const { facts, agent, listingId } = body.data;

  if (!user) {
    try {
      const { output, usage } = await generate(facts);
      return Response.json({ kit: buildKit(output, facts, agent), listingId: null, usage });
    } catch (err) {
      if (err instanceof GenerateError) return fail(err.message, err.status);
      throw err;
    }
  }

  const db = adminClient();
  const start = await db.rpc("start_generation", {
    p_user: user.id, p_listing: listingId, p_facts: facts, p_agent: agent,
    p_cap_usd: monthlyBudgetUsd(), p_reserve_usd: RESERVE_USD,
    p_per_hour: GENERATIONS_PER_HOUR, p_per_listing: GENERATIONS_PER_LISTING, p_per_period: PLAN.listings,
  });
  if (start.error) {
    console.error("[generate] start:", start.error);
    return fail("Something went wrong. Please try again.", 500);
  }
  if (start.data.error) {
    if (start.data.error === "budget") console.error("[generate] monthly API budget reached");
    const [status, message] = REFUSALS[start.data.error] ?? [500, "Something went wrong. Please try again."];
    return fail(message, status, start.data.error);
  }

  const finish = (cost: number | null, kit: unknown) =>
    db.rpc("finish_generation", {
      p_generation: start.data.generation_id,
      p_cost_usd: cost ?? RESERVE_USD, // unknown cost: assume the most
      p_facts: facts, p_agent: agent, p_kit: kit,
    });

  try {
    const { output, usage } = await generate(facts);
    const kit = buildKit(output, facts, agent);
    const saved = await finish(usage.costUsd, kit);
    if (saved.error) console.error("[generate] save:", saved.error);
    if (saved.error || !saved.data) return fail("Your kit was written but couldn't be saved. Please try again in a few minutes.", 500);
    return Response.json({ kit, listingId: start.data.listing_id });
  } catch (err) {
    const known = err instanceof GenerateError;
    const done = await finish(known ? err.costUsd : null, null);
    if (done.error) console.error("[generate] release:", done.error);
    if (!known) console.error("[generate]", err);
    return known ? fail(err.message, err.status) : fail("Something went wrong. Please try again.", 500);
  }
}
