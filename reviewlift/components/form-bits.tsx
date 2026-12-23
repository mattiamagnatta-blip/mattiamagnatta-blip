"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/actions";

export function SubmitButton({ children, pending: label, className = "btn", confirm, ...rest }: {
  children: React.ReactNode; pending?: string; className?: string; confirm?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button {...rest} type="submit" className={className} disabled={pending || rest.disabled}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {pending && label ? label : children}
    </button>
  );
}

export function Result({ state }: { state: FormState }) {
  return (
    <div aria-live="polite">
      {state.ok && <p className="mt-3 rounded-md bg-mint px-3 py-2">{state.ok}</p>}
      {state.error && <p className="mt-3 rounded-md border border-bad/40 bg-white px-3 py-2 text-bad">{state.error}</p>}
    </div>
  );
}

export function CopyButton({ text, children, className = "btn-plain" }: { text: string; children: string; className?: string }) {
  const [label, setLabel] = useState(children);
  return (
    <button type="button" className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(text); setLabel("Copied"); }
      catch { setLabel("Couldn't copy. Select the text instead."); }
      setTimeout(() => setLabel(children), 2000);
    }}>{label}</button>
  );
}

export function PrintButton() {
  return <button type="button" className="btn" onClick={() => window.print()}>Print sign</button>;
}
