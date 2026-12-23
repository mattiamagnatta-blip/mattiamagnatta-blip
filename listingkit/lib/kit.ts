import { z } from "zod";
import { type Agent, type Facts, formatOpenHouse, formatPrice, formatStats } from "./listing";

const scene = z.object({
  shot: z.string().describe("What to film"),
  voiceover: z.string().describe("10 to 13 spoken words"),
  on_screen_text: z.string().describe("At most 6 words"),
});

/**
 * What Claude returns. Fixed counts are separate keys, not arrays, because the
 * schema can guarantee keys but not array lengths.
 */
export const modelOutputSchema = z.object({
  mls: z.object({
    short: z.string().describe("About 250 characters"),
    medium: z.string().describe("About 500 characters"),
    long: z.string().describe("About 900 characters, never over 1,000"),
  }),
  instagram: z.object({
    caption_1: z.string(), caption_2: z.string(), caption_3: z.string(),
    caption_4: z.string(), caption_5: z.string(),
  }),
  email: z.object({ subject: z.string().describe("Under 60 characters"), body: z.string() }),
  flyer: z.object({
    headline: z.string().describe("At most 60 characters"),
    blurb: z.string().describe("1 to 2 sentences, at most 220 characters"),
    bullets: z.array(z.string()).describe("3 to 6 bullets, each at most 60 characters"),
  }),
  video: z.object({
    scene_1: scene, scene_2: scene, scene_3: scene,
    scene_4: scene, scene_5: scene, scene_6: scene,
  }),
  left_out: z
    .array(z.object({ phrase: z.string(), reason: z.string() }))
    .describe("Wording from the agent's features that was deliberately not used, and why. Empty if none."),
});
export type ModelOutput = z.infer<typeof modelOutputSchema>;

export type Flyer = {
  headline: string; address: string; price: string; stats: string; blurb: string;
  bullets: string; openHouse: string; contact: string; footer: string;
};

/** The editable kit. Every value is plain text the agent can change. */
export type Kit = {
  mls: { short: string; medium: string; long: string };
  captions: string[];
  email: { subject: string; body: string };
  flyer: Flyer;
  video: string;
  leftOut: { phrase: string; reason: string }[];
};

const SCENE_SECONDS = 5; // 6 scenes x 5 seconds = 30 seconds
const stamp = (s: number) => `0:${String(s).padStart(2, "0")}`;

export const contactLines = (a: Agent) => [a.name, a.brokerage, a.phone, a.email].filter(Boolean).join("\n");

/** Price, address, stats and contact details are filled in here, not by the model. */
export function buildKit(out: ModelOutput, facts: Facts, agent: Agent): Kit {
  const contact = contactLines(agent);
  return {
    mls: out.mls,
    captions: Object.values(out.instagram),
    email: { subject: out.email.subject, body: contact ? `${out.email.body.trim()}\n\n${contact}` : out.email.body },
    flyer: {
      headline: out.flyer.headline,
      address: facts.address,
      price: formatPrice(facts.price),
      stats: formatStats(facts),
      blurb: out.flyer.blurb,
      bullets: out.flyer.bullets.slice(0, 6).join("\n"),
      openHouse: formatOpenHouse(facts.openHouse),
      contact,
      footer: "Equal Housing Opportunity. Buyers should verify all information.",
    },
    video: Object.values(out.video)
      .map((s, i) =>
        [
          `[${stamp(i * SCENE_SECONDS)}-${stamp((i + 1) * SCENE_SECONDS)}]`,
          `Shot: ${s.shot}`,
          `Voiceover: ${s.voiceover}`,
          `On screen: ${s.on_screen_text}`,
        ].join("\n"),
      )
      .join("\n\n"),
    leftOut: out.left_out,
  };
}
