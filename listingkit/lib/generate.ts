import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { modelOutputSchema, type ModelOutput } from "./kit";
import { type Facts, factsForPrompt } from "./listing";
import { SYSTEM_PROMPT } from "./prompt";

const DEFAULT_MODEL = "claude-opus-5-6";

/** Dollars per million tokens, from Anthropic's price list (checked December 2026). */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-6": { input: 4, output: 20 },
  "claude-sonnet-5-6": { input: 2, output: 10 },
};

export class GenerateError extends Error {
  /** costUsd is what the failed attempt cost, or null if that is unknown. */
  constructor(message: string, readonly status: number, readonly costUsd: number | null = 0) {
    super(message);
  }
}

export type GenerateResult = {
  output: ModelOutput;
  usage: { model: string; inputTokens: number; outputTokens: number; costUsd: number | null };
};

// Parsed here, not with the SDK's parse(), which throws before usage can be logged.
// Failed responses are billed too, so their cost has to be recorded.
function parseOutput(content: Anthropic.Beta.BetaContentBlock[]): ModelOutput | null {
  const text = content.filter((b) => b.type === "text").at(-1)?.text ?? "";
  try {
    return modelOutputSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

export async function generate(facts: Facts): Promise<GenerateResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new GenerateError("No Claude API key is set. Add ANTHROPIC_API_KEY to .env.local and restart the server.", 503);
  }
  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  // No automatic retries: a retried timeout could be billed twice but counted once.
  const client = new Anthropic({ apiKey, timeout: 100_000, maxRetries: 0 });

  try {
    const res = await client.beta.messages.create({
      model,
      max_tokens: 16_000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: JSON.stringify(factsForPrompt(facts), null, 2) }],
      output_config: { effort: "medium", format: betaZodOutputFormat(modelOutputSchema) },
      // If a safety classifier wrongly declines, the API retries on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    // If a fallback model also ran, one model's rate isn't the full cost, so leave it unknown.
    const usedFallback = res.content.some((b) => b.type === "fallback") || (res.usage.iterations ?? []).some((i) => i.type === "fallback_message");
    const price = usedFallback ? undefined : PRICES[res.model];
    const usage = {
      model: res.model,
      inputTokens: res.usage.input_tokens,
      outputTokens: res.usage.output_tokens,
      costUsd: price
        ? (res.usage.input_tokens * price.input + res.usage.output_tokens * price.output) / 1_000_000
        : null,
    };
    console.info("[generate]", JSON.stringify({ ...usage, stop: res.stop_reason }));

    if (res.stop_reason === "refusal") {
      throw new GenerateError("Claude declined to write this listing. Check the features for unusual wording and try again.", 422, usage.costUsd);
    }
    const output = res.stop_reason === "end_turn" ? parseOutput(res.content) : null;
    if (!output) throw new GenerateError("The response came back incomplete. Please try again.", 502, usage.costUsd);
    return { output, usage };
  } catch (err) {
    if (err instanceof GenerateError) throw err;
    console.error("[generate] failed:", err instanceof Error ? `${err.name}: ${err.message}` : err);
    if (err instanceof Anthropic.AuthenticationError) {
      throw new GenerateError("The Claude API key was rejected. Check ANTHROPIC_API_KEY.", 503);
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new GenerateError("Claude is receiving too many requests. Wait a minute and try again.", 503);
    }
    if (err instanceof Anthropic.APIConnectionError) {
      throw new GenerateError("Couldn't reach Claude in time. Please try again.", 504, null);
    }
    if (err instanceof Anthropic.BadRequestError || err instanceof Anthropic.PermissionDeniedError) {
      throw new GenerateError("Claude rejected the request. This is usually account credit or model access. The server log has details.", 502);
    }
    throw new GenerateError("Something went wrong while writing the listing. Please try again.", 502, err instanceof Anthropic.APIError ? 0 : null);
  }
}
