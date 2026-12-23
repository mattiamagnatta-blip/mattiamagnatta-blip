import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { LoginForm } from "@/components/LoginForm";
import { appMode } from "@/lib/config";
import { safePath } from "@/lib/safe-path";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = safePath(typeof params.next === "string" ? params.next : null);
  if (await getUser()) redirect(next);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Sign in or create an account</h1>
        <p className="mt-2 mb-6 text-muted">We&apos;ll email you a link. There&apos;s no password, and your first listing is free.</p>
        {params.error === "link" && (
          <p role="alert" className="mb-4 rounded-md bg-care-soft px-3 py-2 text-sm text-care">
            That link didn&apos;t work. Links expire and work once, and must be opened in the browser you asked from. Send yourself a new one.
          </p>
        )}
        {appMode() === "accounts" ? <LoginForm next={next} /> : <p className="rounded-md bg-care-soft px-3 py-2 text-care">Accounts aren&apos;t set up yet.</p>}
      </main>
    </>
  );
}
