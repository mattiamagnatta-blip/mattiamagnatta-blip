import { generate, GenerateError } from "@/lib/generate";
import { factsSchema } from "@/lib/listing";

export const maxDuration = 120;

const MAX_BODY = 20_000;

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return Response.json({ error: "That listing is too long." }, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const facts = factsSchema.safeParse(json);
  if (!facts.success) {
    return Response.json({ error: facts.error.issues[0]?.message ?? "Check the form and try again." }, { status: 400 });
  }

  try {
    return Response.json(await generate(facts.data));
  } catch (err) {
    if (err instanceof GenerateError) return Response.json({ error: err.message }, { status: err.status });
    throw err;
  }
}
