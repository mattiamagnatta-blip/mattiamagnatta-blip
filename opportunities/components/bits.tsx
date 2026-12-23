import { UNKNOWN } from "@/lib/options";

export const Sponsored = () => (
  <span className="inline-block rounded border border-ink px-1.5 py-0.5 text-xs font-bold leading-none">Sponsored</span>
);

export const Stale = () => (
  <span className="text-sm font-semibold text-bad">Not verified in the last 60 days</span>
);

/** A stated value, or a visibly different "Check official site". */
export const Value = ({ children }: { children: string | null }) =>
  !children || children === UNKNOWN ? <span className="italic text-muted">{UNKNOWN}</span> : <>{children}</>;

export function Page({ title, intro, children }: { title: string; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {intro && <div className="mt-3 space-y-3 text-lg text-muted">{intro}</div>}
      <div className="mt-8">{children}</div>
    </div>
  );
}
