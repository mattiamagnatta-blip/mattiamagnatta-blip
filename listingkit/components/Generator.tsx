"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GenerateResult } from "@/lib/generate";
import { type Kit, type SavedPhoto, buildKit, contactLines } from "@/lib/kit";
import type { Agent, Facts } from "@/lib/listing";
import { loadPhotos, syncPhotos } from "@/lib/photo-store";
import type { Photo } from "@/lib/photos";
import { GENERATIONS_PER_LISTING } from "@/lib/plans";
import { SAMPLE_AGENT, SAMPLE_FACTS, SAMPLE_OUTPUT } from "@/lib/sample";
import { KitView } from "./KitView";
import { ListingForm } from "./ListingForm";
import { useAutosave } from "./useAutosave";

type Result = { version: number; kit: Kit; facts: Facts; known: string; note: string };
type Saved = { id: string; facts: Facts; agent: Agent; kit: Kit; photos: SavedPhoto[]; rewritesLeft: number };
type Failure = { message: string; code?: string };

async function patchListing(id: string, body: { kit?: Kit; photos?: SavedPhoto[] }) {
  const res = await fetch(`/api/listings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Save failed: ${res.status}`);
}

/** userId is null in local test mode, where nothing is saved. */
export function Generator({ userId, saved }: { userId: string | null; saved?: Saved }) {
  const [listingId, setListingId] = useState(saved?.id ?? null);
  const [rewritesLeft, setRewritesLeft] = useState(saved?.rewritesLeft ?? GENERATIONS_PER_LISTING);
  const [result, setResult] = useState<Result | null>(
    saved ? { version: 0, kit: saved.kit, facts: saved.facts, known: contactLines(saved.agent), note: "" } : null,
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  // Photos. Until saved ones have loaded they aren't synced, or they'd look deleted.
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoLoad, setPhotoLoad] = useState<"ready" | "loading" | "failed">(saved?.photos.length ? "loading" : "ready");
  const slots = useRef(new Map((saved?.photos ?? []).map((p) => [`slot-${p.slot}`, p.slot])));
  const photoSrcs = useMemo(() => photos.map((p) => p.src), [photos]);

  const kit = result?.kit ?? null;
  const kitSave = useAutosave(kit, listingId !== null && !busy, (k) => patchListing(listingId!, { kit: k! }));
  const photoSave = useAutosave(photos, listingId !== null && photoLoad === "ready", async (list) =>
    patchListing(listingId!, { photos: await syncPhotos(`${userId}/${listingId}`, list, slots.current) }),
  );

  const savedPhotos = saved?.photos;
  const folder = saved && userId ? `${userId}/${saved.id}` : null;
  const markPhotosSaved = photoSave.markSaved;
  useEffect(() => {
    if (!folder || !savedPhotos?.length) return;
    let current = true;
    loadPhotos(folder, savedPhotos).then(
      (list) => {
        if (!current) return;
        markPhotosSaved(list);
        setPhotos(list);
        setPhotoLoad("ready");
      },
      (err) => {
        console.error(err);
        if (current) setPhotoLoad("failed");
      },
    );
    return () => { current = false; };
  }, [folder, savedPhotos, markPhotosSaved]);

  const statuses: string[] = [kitSave.status, photoSave.status];
  const status = statuses.includes("failed") ? "failed" : statuses.includes("saving") ? "saving" : "saved";
  const unsaved = result !== null && (userId === null || (listingId !== null && status !== "saved"));
  useEffect(() => {
    if (!unsaved && !busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, busy]);

  const reveal = () => requestAnimationFrame(() => outputRef.current?.scrollIntoView({ block: "start" }));

  function show(next: Kit, facts: Facts, agent: Agent, note: string) {
    setResult((r) => ({ version: (r?.version ?? 0) + 1, kit: next, facts, known: contactLines(agent), note }));
    reveal();
  }

  async function submit(facts: Facts, agent: Agent) {
    if (listingId && !window.confirm("This replaces the current copy, including your edits. Continue?")) return;
    setBusy(true);
    setFailure(null);
    reveal();
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ facts, agent, listingId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setFailure({ message: data?.error ?? "Something went wrong. Please try again.", code: data?.code });
        return;
      }
      const usage = data.usage as GenerateResult["usage"] | undefined;
      kitSave.markSaved(data.kit); // the server already stored it
      show(data.kit, facts, agent, usage
        ? `Test info: ${usage.costUsd === null ? "cost unknown" : `$${usage.costUsd.toFixed(3)}`}, ${usage.inputTokens.toLocaleString("en-US")} tokens in, ${usage.outputTokens.toLocaleString("en-US")} out, ${usage.model}.`
        : "");
      if (data.listingId) {
        setRewritesLeft((n) => Math.max(0, n - 1));
        setListingId(data.listingId);
        // So a refresh reopens this listing.
        if (!listingId) window.history.replaceState(null, "", `/listings/${data.listingId}`);
      }
    } catch {
      setFailure({ message: "Couldn't reach the server. Check your connection. If this took a while, look in My listings before trying again." });
    } finally {
      setBusy(false);
    }
  }

  const retry = () => { kitSave.retry(); photoSave.retry(); };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
      <ListingForm
        initial={saved}
        photos={photos} onPhotos={setPhotos} photoLoad={photoLoad}
        busy={busy} onSubmit={submit}
        rewritesLeft={listingId ? rewritesLeft : null}
      />
      <div ref={outputRef} className="min-w-0 scroll-mt-4 space-y-4">
        <div role="status" className="empty:hidden">
          {busy && <p className="rounded-lg bg-brand-soft p-4 font-semibold">Writing your listing kit. This can take up to a minute.</p>}
        </div>
        {failure && (
          <div role="alert" className="rounded-lg bg-stop-soft p-4 text-stop">
            <p>{failure.message}</p>
            {failure.code === "payment_required" && <Link href="/account" className="btn btn-primary mt-3">See options</Link>}
            {failure.code === "signed_out" && <Link href="/login" className="btn btn-primary mt-3">Sign in</Link>}
          </div>
        )}
        {listingId && (
          <p className={`text-sm ${status === "failed" ? "text-stop" : "text-muted"}`} aria-live="polite">
            {status === "saved" && "Saved to My listings."}
            {status === "saving" && "Saving…"}
            {status === "failed" && <>Your latest changes aren&apos;t saved. <button type="button" className="cursor-pointer font-semibold underline" onClick={retry}>Try again</button></>}
          </p>
        )}
        {result ? (
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <KitView
              key={result.version}
              kit={result.kit}
              onChange={(next) => setResult((r) => r && { ...r, kit: next })}
              facts={result.facts}
              known={result.known}
              photos={photoSrcs}
              note={result.note}
            />
          </fieldset>
        ) : (
          !busy && (
            <div className="rounded-lg border border-dashed border-muted/50 p-6 sm:p-10">
              <h2 className="font-display text-xl font-bold">Your listing kit will appear here</h2>
              <p className="mt-2 max-w-prose text-muted">
                Three MLS descriptions, five Instagram captions, an email, a flyer and a 30-second video script. You can edit all of it.
              </p>
              <button
                type="button" className="btn btn-quiet mt-4"
                onClick={() => show(buildKit(SAMPLE_OUTPUT, SAMPLE_FACTS, SAMPLE_AGENT), SAMPLE_FACTS, SAMPLE_AGENT, "Sample for a fictional home, written in advance.")}
              >
                See a finished sample
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
