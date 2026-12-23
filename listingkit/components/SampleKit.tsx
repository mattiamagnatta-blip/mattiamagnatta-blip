"use client";

import Image from "next/image";
import { useState } from "react";
import { buildKit } from "@/lib/kit";
import { SAMPLE_AGENT, SAMPLE_FACTS, SAMPLE_OUTPUT } from "@/lib/sample";

const kit = buildKit(SAMPLE_OUTPUT, SAMPLE_FACTS, SAMPLE_AGENT);

const PARTS = [
  { name: "MLS", blocks: [["Short", kit.mls.short], ["Medium", kit.mls.medium], ["Long", kit.mls.long]] },
  { name: "Instagram", blocks: kit.captions.map((c, i) => [`Caption ${i + 1}`, c]) },
  { name: "Email", blocks: [["Subject", kit.email.subject], ["Message", kit.email.body]] },
  { name: "Flyer", blocks: [] },
  { name: "Video", blocks: [["30-second script", kit.video]] },
];

export function SampleKit() {
  const [open, setOpen] = useState(0);
  const part = PARTS[open];
  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Choose a sample output">
        {PARTS.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={`btn px-3 ${i === open ? "bg-ink text-white" : "text-ink hover:bg-white"}`}>
            {p.name}
          </button>
        ))}
      </div>
      <div className="max-h-[36rem] space-y-5 overflow-y-auto rounded-lg border border-line bg-panel p-5" tabIndex={0} role="region" aria-label={`Sample: ${part.name}`}>
        {part.name === "Flyer" ? (
          <Image src="/sample-flyer.png" alt="Sample flyer for 418 Larkmoor Lane with a drawing of the house, the open house time, price, features and agent contact details" width={1020} height={1320} className="mx-auto w-full max-w-md border border-line" />
        ) : (
          part.blocks.map(([title, text]) => (
            <div key={title}>
              <h3 className="mb-1 text-sm font-semibold text-muted">{title}</h3>
              <p className="max-w-prose whitespace-pre-line leading-relaxed">{text}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
