import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import { SITE, siteUrl } from "@/lib/config";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${SITE.name}: ${SITE.tagline}`, template: `%s | ${SITE.name}` },
    description: SITE.tagline,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={schibsted.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:bg-marker focus:p-3">Skip to content</a>
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-6">
            <Link href="/" className="py-2 text-xl font-bold tracking-tight">{SITE.name}</Link>
            <nav aria-label="Main" className="flex flex-wrap gap-x-5">
              <Link href="/#weekly-email" className="py-2.5 hover:underline">Weekly email</Link>
              <Link href="/submit" className="py-2.5 hover:underline">Submit a program</Link>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="mt-16 border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-3 px-4 py-6 text-sm text-muted sm:px-6">
            <p className="max-w-prose">{SITE.name} is independent and not affiliated with the programs listed. Always confirm details on the official site.</p>
            <nav aria-label="Footer" className="flex gap-5">
              <Link href="/feature" className="link">Sponsor a listing</Link>
              <Link href="/privacy" className="link">Privacy</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
