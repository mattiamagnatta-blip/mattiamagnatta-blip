import Link from 'next/link';

export const metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="container prose" style={{ textAlign: 'center', paddingTop: 60 }}>
      <h1>Page not found</h1>
      <p className="muted">That page doesn’t exist — but our free tools do.</p>
      <Link className="btn" href="/">Browse all tools</Link>
    </div>
  );
}
