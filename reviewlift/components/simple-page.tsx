import Link from "next/link";
import { APP_NAME } from "@/lib/site";

/** Narrow page for sign-in, setup and unsubscribe. */
export function SimplePage({ children, brand = true }: { children: React.ReactNode; brand?: boolean }) {
  return (
    <>
      <div className="awning" aria-hidden />
      <main className="mx-auto max-w-lg px-5 py-12">
        {brand && <Link href="/" className="font-display text-lg font-bold text-brand">{APP_NAME}</Link>}
        <div className="panel mt-6">{children}</div>
      </main>
    </>
  );
}
