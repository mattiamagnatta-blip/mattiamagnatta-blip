"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GenerateResult } from "@/lib/generate";
import { type Kit, buildKit, contactLines } from "@/lib/kit";
import type { Agent, Facts } from "@/lib/listing";
import type { Photo } from "@/lib/photos";
import { SAMPLE_AGENT, SAMPLE_FACTS, SAMPLE_OUTPUT } from "@/lib/sample";
import { KitView } from "./KitView";
import { ListingForm } from "./ListingForm";

type Result = { id: number; kit: Kit; facts: Facts; known: string; usage: GenerateResult["usage"] | null };

export function Generator() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const outputRef = useRef<HTMLDivElement>(null);
  const photoSrcs = useMemo(() => photos.map((p) => p.src), [photos]);

  // Nothing is saved yet, so warn before a refresh throws the work away.
  useEffect(() => {
    if (!result) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [result]);

  const reveal = () => requestAnimationFrame(() => outputRef.current?.scrollIntoView({ block: "start" }));

  function show(output: GenerateResult["output"], facts: Facts, agent: Agent, usage: Result["usage"]) {
    setResult({ id: Date.now(), kit: buildKit(output, facts, agent), facts, known: contactLines(agent), usage });
    reveal();
  }

  const okToReplace = () => !result || window.confirm("This replaces the current copy, including your edits. Continue?");

  async function submit(facts: Facts, agent: Agent) {
    if (!okToReplace()) return;
    setBusy(true);
    setError("");
    reveal();
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(facts),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) setError(data?.error ?? "Something went wrong. Please try again.");
      else show(data.output, facts, agent, data.usage);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
      <ListingForm photos={photos} onPhotos={setPhotos} busy={busy} onSubmit={submit} />
      <div ref={outputRef} className="min-w-0 scroll-mt-4 space-y-4">
        <div role="status" className="empty:hidden">
          {busy && (
            <p className="rounded-lg bg-brand-soft p-4 font-semibold">
              Writing your listing kit. This can take up to a minute.
            </p>
          )}
        </div>
        {error && <p role="alert" className="rounded-lg bg-stop-soft p-4 text-stop">{error}</p>}
        {result ? (
          <KitView
            key={result.id}
            kit={result.kit}
            onChange={(kit) => setResult((r) => r && { ...r, kit })}
            facts={result.facts}
            known={result.known}
            photos={photoSrcs}
            usage={result.usage}
          />
        ) : (
          !busy && (
            <div className="rounded-lg border border-dashed border-muted/50 p-6 sm:p-10">
              <h2 className="font-display text-xl font-bold">Your listing kit will appear here</h2>
              <p className="mt-2 max-w-prose text-muted">
                Three MLS descriptions, five Instagram captions, an email, a flyer and a 30-second video script. You can edit all of it.
              </p>
              <button type="button" className="btn btn-quiet mt-4" onClick={() => show(SAMPLE_OUTPUT, SAMPLE_FACTS, SAMPLE_AGENT, null)}>
                See a finished sample
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
