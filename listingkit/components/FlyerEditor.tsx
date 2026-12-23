"use client";

import { useEffect, useState } from "react";
import type { Flag } from "@/lib/checks";
import { downloadBlob } from "@/lib/download";
import type { Flyer } from "@/lib/kit";
import { CopyButton } from "./OutputCard";
import { Flags } from "./Flags";

const FIELDS: { key: keyof Flyer; label: string; rows?: number; max: number; hint?: string }[] = [
  { key: "headline", label: "Headline", max: 80 },
  { key: "openHouse", label: "Open house", max: 80, hint: "Leave blank to remove the banner." },
  { key: "address", label: "Address", max: 120 },
  { key: "price", label: "Price", max: 30 },
  { key: "stats", label: "Beds, baths and size", max: 60 },
  { key: "blurb", label: "Description", rows: 3, max: 350 },
  { key: "bullets", label: "Highlights", rows: 6, max: 500, hint: "One per line." },
  { key: "contact", label: "Contact details", rows: 4, max: 300, hint: "The first line prints in bold." },
  { key: "footer", label: "Small print", rows: 2, max: 300 },
];

/** The PDF's built-in font covers Western European text only, so emoji and some letters can't print. */
const unprintable = (text: string) => [...new Set(text.match(/[^\n\x20-\x7e\xa0-\xff–—‘’“”•…€™]/gu) ?? [])];

type Props = { flyer: Flyer; onChange: (f: Flyer) => void; photos: string[]; flags: Flag[]; filename: string };

export function FlyerEditor({ flyer, onChange, photos, flags, filename }: Props) {
  const [preview, setPreview] = useState<{ blob: Blob; url: string; pages: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    let url = "";
    const timer = setTimeout(async () => {
      try {
        const { renderFlyer } = await import("./FlyerPdf");
        const { blob, pages } = await renderFlyer(flyer, photos);
        if (!current) return;
        url = URL.createObjectURL(blob);
        setPreview({ blob, url, pages });
        setFailed(false);
      } catch (err) {
        console.error(err);
        if (current) setFailed(true);
      }
    }, 500);
    return () => {
      current = false;
      clearTimeout(timer);
      setPreview(null); // the old PDF no longer matches the text
      if (url) URL.revokeObjectURL(url);
    };
  }, [flyer, photos]);

  const bad = unprintable(Object.values(flyer).join("\n"));
  const text = FIELDS.map((f) => flyer[f.key]).filter(Boolean).join("\n\n");

  return (
    <section className="rounded-lg border border-line bg-panel p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div>
          <h3 className="font-display text-lg font-bold">Open house flyer</h3>
          <p className="text-sm text-muted">US Letter, one page. Uses your first four photos.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={text} label="Copy text" />
          <button type="button" className="btn btn-primary" disabled={!preview} onClick={() => preview && downloadBlob(preview.blob, filename)}>
            {preview || failed ? "Download PDF" : "Building PDF…"}
          </button>
        </div>
      </div>
      {failed && <p role="alert" className="mb-3 rounded-md bg-stop-soft px-3 py-2 text-sm text-stop">The PDF couldn&apos;t be built. Try removing the last photo you added.</p>}
      {preview && preview.pages > 1 && <p role="alert" className="mb-3 rounded-md bg-care-soft px-3 py-2 text-sm text-care">This flyer runs onto {preview.pages} pages. Shorten the description or highlights to fit one page.</p>}
      {photos.length === 0 && <p className="mb-3 rounded-md bg-brand-soft px-3 py-2 text-sm">No photos yet. Add some in the form and they&apos;ll appear here without generating again.</p>}
      {!flyer.openHouse.trim() && <p className="mb-3 rounded-md bg-care-soft px-3 py-2 text-sm text-care">No open house time was entered, so the flyer has no date on it.</p>}
      {bad.length > 0 && <p className="mb-3 rounded-md bg-care-soft px-3 py-2 text-sm text-care">These characters can&apos;t print on the flyer: {bad.join(" ")}</p>}

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-3">
          {FIELDS.map((f) => {
            const props = {
              id: `flyer-${f.key}`, className: "field", value: flyer[f.key], maxLength: f.max,
              onChange: (e: { target: { value: string } }) => onChange({ ...flyer, [f.key]: e.target.value }),
            };
            return (
              <div key={f.key}>
                <label htmlFor={props.id} className="mb-1 block text-sm font-semibold">
                  {f.label} {f.hint && <span className="font-normal text-muted">{f.hint}</span>}
                </label>
                {f.rows ? <textarea rows={f.rows} {...props} /> : <input {...props} />}
              </div>
            );
          })}
          <Flags flags={flags} />
        </div>
        <div className="hidden aspect-[8.5/11] w-full max-w-lg self-start overflow-hidden rounded-md border border-line bg-page md:block">
          {preview && <iframe title="Flyer preview" src={`${preview.url}#toolbar=0&view=Fit`} className="size-full" />}
        </div>
      </div>
    </section>
  );
}
