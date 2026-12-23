import Link from "next/link";
import { APP_NAME } from "@/lib/brand";
import { appMode } from "@/lib/config";
import { getUser } from "@/lib/supabase/server";

const item = "inline-flex min-h-11 items-center px-2 font-semibold hover:underline";

export async function Header() {
  const user = await getUser();
  return (
    <header className="bg-brand-dark text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 px-4 py-2 sm:px-6">
        <Link href="/" className="font-display text-xl font-bold">{APP_NAME}</Link>
        <nav className="-mr-2 flex flex-wrap items-center text-sm" aria-label="Main">
          {user ? (
            <>
              {/* A full page load, so a new listing never inherits the last one. */}
              <a href="/create" className={item}>New listing</a>
              <Link href="/listings" className={item}>My listings</Link>
              <Link href="/account" className={item}>Account</Link>
            </>
          ) : appMode() === "local" ? (
            <Link href="/create" className={item}>New listing</Link>
          ) : (
            <Link href="/login" className={item}>Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
