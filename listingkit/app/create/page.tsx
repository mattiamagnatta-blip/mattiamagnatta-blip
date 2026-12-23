import { Generator } from "@/components/Generator";
import { APP_NAME } from "@/lib/brand";

export default function CreatePage() {
  return (
    <>
      <header className="bg-brand-dark text-white">
        <div className="mx-auto flex max-w-7xl items-baseline justify-between gap-4 px-4 py-4 sm:px-6">
          <span className="font-display text-xl font-bold">{APP_NAME}</span>
          <span className="text-sm text-white/80">Test version</span>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">New listing</h1>
        <p className="mt-1 mb-6 max-w-prose text-muted">
          Enter what you know to be true. The copy uses only these facts.
        </p>
        <Generator />
      </main>
    </>
  );
}
