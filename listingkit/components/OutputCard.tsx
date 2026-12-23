"use client";

import { useId, useState } from "react";
import type { Flag } from "@/lib/checks";
import { downloadText } from "@/lib/download";
import { Flags } from "./Flags";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }
  return (
    <button type="button" className="btn btn-quiet" onClick={copy}>
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Couldn't copy" : label}</span>
    </button>
  );
}

type Props = {
  title: string;
  value: string;
  onChange: (value: string) => void;
  flags: Flag[];
  filename: string;
  rows?: number;
  note?: string;
};

export function OutputCard({ title, value, onChange, flags, filename, rows = 6, note }: Props) {
  const id = useId();
  return (
    <section className="rounded-lg border border-line bg-panel p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div>
          <label htmlFor={id} className="font-display text-lg font-bold">{title}</label>
          {note && <p className="text-sm text-muted">{note}</p>}
        </div>
        <div className="flex gap-2">
          <CopyButton text={value} />
          <button type="button" className="btn btn-quiet" onClick={() => downloadText(value, filename)}>Download</button>
        </div>
      </div>
      <textarea
        id={id}
        className="field field-sizing-content leading-relaxed"
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={flags.length ? `${id}-flags` : undefined}
      />
      <Flags id={`${id}-flags`} flags={flags} />
    </section>
  );
}
