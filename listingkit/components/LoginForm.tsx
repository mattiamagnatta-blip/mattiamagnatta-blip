"use client";

import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError("");
    const { error } = await browserClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      console.error(error);
      setError(error.status === 429 ? "Too many sign-in emails were requested. Wait a few minutes and try again." : "We couldn't send the email. Check the address and try again.");
      setState("idle");
    } else setState("sent");
  }

  if (state === "sent") {
    return (
      <div role="status" className="rounded-lg border border-line bg-panel p-5">
        <p className="font-bold">Check your email</p>
        <p className="mt-1 text-muted">We sent a sign-in link to {email}. Open it in this browser.</p>
        <button type="button" className="btn btn-quiet mt-4" onClick={() => setState("idle")}>Use a different address</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-lg border border-line bg-panel p-5">
      <label htmlFor="login-email" className="mb-1 block text-sm font-semibold">Email</label>
      <input id="login-email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
      {error && <p role="alert" className="mt-2 text-sm text-stop">{error}</p>}
      <button type="submit" className="btn btn-primary mt-4 w-full" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Email me a link"}</button>
    </form>
  );
}
