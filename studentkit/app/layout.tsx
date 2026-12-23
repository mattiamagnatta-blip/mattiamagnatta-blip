import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import './globals.css';
import { SITE_NAME, SITE_URL, ADSENSE_CLIENT, TOOLS } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} – Free Tools for Students`, template: `%s | ${SITE_NAME}` },
  description:
    'Free, fast tools for high school and college students: GPA calculator, ACT/SAT converter, Pomodoro timer, citation generator, final grade calculator and more.',
  openGraph: { siteName: SITE_NAME, type: 'website' },
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#4f46e5',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container nav">
            <Link href="/" className="logo">
              <span className="logo-mark">S</span> {SITE_NAME}
            </Link>
            <nav className="nav-links">
              <Link href="/#tools">Tools</Link>
              <Link href="/about/">About</Link>
              <Link href="/contact/">Contact</Link>
            </nav>
          </div>
        </header>
        {ADSENSE_CLIENT ? (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container footer-grid">
            <div>
              <div className="logo">
                <span className="logo-mark">S</span> {SITE_NAME}
              </div>
              <p className="muted">Free tools for students. No login, no tracking of your inputs — everything runs in your browser.</p>
            </div>
            <div>
              <h4>Tools</h4>
              <ul>
                {TOOLS.map((t) => (
                  <li key={t.slug}><Link href={`/${t.slug}/`}>{t.name}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Site</h4>
              <ul>
                <li><Link href="/about/">About</Link></li>
                <li><Link href="/privacy/">Privacy Policy</Link></li>
                <li><Link href="/contact/">Contact</Link></li>
              </ul>
            </div>
          </div>
          <div className="container muted copyright">© {new Date().getFullYear()} {SITE_NAME}. Results are estimates — always confirm with your school.</div>
        </footer>
      </body>
    </html>
  );
}
