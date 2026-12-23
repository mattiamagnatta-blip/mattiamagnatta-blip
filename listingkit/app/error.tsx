"use client";

export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted">This page couldn&apos;t load. Your saved listings are safe.</p>
      <button type="button" className="btn btn-primary mt-4" onClick={() => window.location.reload()}>Try again</button>
    </main>
  );
}
