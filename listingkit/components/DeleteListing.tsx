"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteListing({ id, address }: { id: string; address: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function remove() {
    if (!window.confirm(`Delete ${address}, with its copy and photos? This can't be undone, and it doesn't give back a listing.`)) return;
    setState("busy");
    const res = await fetch(`/api/listings/${id}`, { method: "DELETE" }).catch(() => null);
    setState(res?.ok ? "idle" : "failed");
    if (res?.ok) router.refresh();
  }
  return (
    <div className="flex items-center gap-3">
      {state === "failed" && <span role="alert" className="text-sm text-stop">Couldn&apos;t delete. Try again.</span>}
      <button type="button" className="btn btn-quiet" disabled={state === "busy"} onClick={remove} aria-label={`Delete ${address}`}>
        {state === "busy" ? "Deleting…" : "Delete"}
      </button>
    </div>
  );
}
