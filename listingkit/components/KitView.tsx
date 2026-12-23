"use client";

import { useState } from "react";
import { type Flag, checkOutput } from "@/lib/checks";
import { downloadText, slugify } from "@/lib/download";
import type { GenerateResult } from "@/lib/generate";
import type { Kit } from "@/lib/kit";
import type { Facts } from "@/lib/listing";
import { FlyerEditor } from "./FlyerEditor";
import { OutputCard } from "./OutputCard";

const TABS = ["MLS", "Instagram", "Email", "Flyer", "Video"] as const;
type Tab = (typeof TABS)[number];

type Props = {
  kit: Kit;
  onChange: (kit: Kit) => void;
  facts: Facts;
  /** Agent contact details, so a phone number isn't flagged as an unknown number. */
  known: string;
  photos: string[];
  usage: GenerateResult["usage"] | null;
};

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const spokenWords = (script: string) => words((script.match(/^Voiceover:.*$/gm) ?? []).map((l) => l.slice(10)).join(" "));

function allText(kit: Kit) {
  const f = kit.flyer;
  return [
    ["MLS, SHORT", kit.mls.short], ["MLS, MEDIUM", kit.mls.medium], ["MLS, LONG", kit.mls.long],
    ...kit.captions.map((c, i) => [`INSTAGRAM ${i + 1}`, c]),
    ["EMAIL", `Subject: ${kit.email.subject}\n\n${kit.email.body}`],
    ["FLYER", [f.headline, f.address, f.price, f.stats, f.openHouse, f.blurb, f.bullets, f.contact, f.footer].filter(Boolean).join("\n")],
    ["VIDEO SCRIPT", kit.video],
  ].map(([title, body]) => `=== ${title} ===\n${body}`).join("\n\n");
}

export function KitView({ kit, onChange, facts, known, photos, usage }: Props) {
  const [tab, setTab] = useState<Tab>("MLS");
  const slug = slugify(facts.address);
  const check = (text: string) => checkOutput(text, facts, known);

  const email = `Subject: ${kit.email.subject}\n\n${kit.email.body}`;
  const flags = {
    short: check(kit.mls.short), medium: check(kit.mls.medium), long: check(kit.mls.long),
    captions: kit.captions.map(check),
    email: check(email), flyer: check(Object.values(kit.flyer).join("\n")), video: check(kit.video),
  };
  const counts: Record<Tab, number> = {
    MLS: flags.short.length + flags.medium.length + flags.long.length,
    Instagram: flags.captions.flat().length,
    Email: flags.email.length, Flyer: flags.flyer.length, Video: flags.video.length,
  };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const mlsCard = (key: keyof Kit["mls"], title: string, rows: number, cardFlags: Flag[]) => (
    <OutputCard
      title={title} rows={rows} value={kit.mls[key]} flags={cardFlags} filename={`${slug}-mls-${key}.txt`}
      note={`${kit.mls[key].length.toLocaleString("en-US")} characters. Check your MLS limit.`}
      onChange={(text) => onChange({ ...kit, mls: { ...kit.mls, [key]: text } })}
    />
  );

  return (
    <>
      <div className="rounded-lg border-l-4 border-care bg-care-soft p-4 text-care">
        <p className="font-bold">Review everything before you publish.</p>
        <p className="mt-1 max-w-prose text-sm">
          You&apos;re responsible for accuracy and Fair Housing compliance. The automatic checks look for known words and numbers and will miss things. They aren&apos;t legal advice.
        </p>
        <p className="mt-2 text-sm font-semibold">
          {total === 0 ? "The automatic checks found nothing in this draft." : `The automatic checks found ${total} ${total === 1 ? "item" : "items"} to look at.`}
        </p>
      </div>

      {kit.leftOut.length > 0 && (
        <div className="rounded-lg border border-line bg-panel p-4">
          <h2 className="font-bold">Left out of the copy</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {kit.leftOut.map((l, i) => <li key={i}><strong>&ldquo;{l.phrase}&rdquo;</strong> {l.reason}</li>)}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Choose an output">
          {TABS.map((t) => (
            <button
              key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}
              className={`btn px-3 ${tab === t ? "bg-ink text-white" : "text-ink hover:bg-white"}`}
            >
              {t}
              {counts[t] > 0 && (
                <span className="ml-2 rounded-full bg-care-soft px-2 py-0.5 text-xs text-care" aria-label={`${counts[t]} to review`}>{counts[t]}</span>
              )}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-quiet" onClick={() => downloadText(allText(kit), `${slug}-listing-kit.txt`)}>Download all text</button>
      </div>

      {tab === "MLS" && (<>
        {mlsCard("short", "Short", 4, flags.short)}
        {mlsCard("medium", "Medium", 6, flags.medium)}
        {mlsCard("long", "Long", 9, flags.long)}
      </>)}

      {tab === "Instagram" && kit.captions.map((c, i) => (
        <OutputCard
          key={i} title={`Caption ${i + 1}`} value={c} flags={flags.captions[i]} filename={`${slug}-instagram-${i + 1}.txt`}
          onChange={(text) => onChange({ ...kit, captions: kit.captions.map((old, j) => (j === i ? text : old)) })}
        />
      ))}

      {tab === "Email" && (<>
        <div className="rounded-lg border border-line bg-panel p-4 sm:p-5">
          <label htmlFor="email-subject" className="mb-2 block font-display text-lg font-bold">Subject line</label>
          <input id="email-subject" className="field" value={kit.email.subject} onChange={(e) => onChange({ ...kit, email: { ...kit.email, subject: e.target.value } })} />
        </div>
        <OutputCard
          title="Email announcement" rows={14} value={kit.email.body} flags={flags.email} filename={`${slug}-email.txt`}
          onChange={(body) => onChange({ ...kit, email: { ...kit.email, body } })}
        />
      </>)}

      {tab === "Flyer" && (
        <FlyerEditor flyer={kit.flyer} photos={photos} flags={flags.flyer} filename={`${slug}-flyer.pdf`} onChange={(flyer) => onChange({ ...kit, flyer })} />
      )}

      {tab === "Video" && (
        <OutputCard
          title="30-second video script" rows={24} value={kit.video} flags={flags.video} filename={`${slug}-video-script.txt`}
          note={`${spokenWords(kit.video)} spoken words, about ${Math.round(spokenWords(kit.video) / 2.5)} seconds at a normal pace.`}
          onChange={(video) => onChange({ ...kit, video })}
        />
      )}

      <p className="text-sm text-muted">
        {usage
          ? `Test info: ${usage.costUsd === null ? "cost unknown" : `$${usage.costUsd.toFixed(3)}`}, ${usage.inputTokens.toLocaleString("en-US")} tokens in, ${usage.outputTokens.toLocaleString("en-US")} out, ${usage.model}.`
          : "Sample for a fictional home, written in advance. No API call was made."}
      </p>
    </>
  );
}
