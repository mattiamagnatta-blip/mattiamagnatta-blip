/**
 * ===== AFFILIATE LINK PLACEHOLDER =====
 * Replace the href/text for each tool with your affiliate offer
 * (e.g. a test-prep course, planner, note-taking app, textbook rental).
 * Keep rel="sponsored nofollow" on affiliate links — Google requires it.
 */
const OFFERS: Record<string, { heading: string; text: string; cta: string; href: string }> = {
  default: {
    heading: 'Recommended for students',
    text: 'Placeholder: your affiliate offer goes here — for example a study planner, test-prep course, or textbook rental service.',
    cta: 'Check it out',
    href: '#', // TODO: affiliate URL
  },
};

export default function AffiliateBox({ tool }: { tool: string }) {
  const o = OFFERS[tool] || OFFERS.default;
  // Hidden until a real affiliate link replaces the '#' placeholder.
  if (!o.href || o.href === '#') return null;
  return (
    <aside className="affiliate" data-affiliate-slot={tool}>
      <span className="affiliate-label">Sponsored · affiliate placeholder</span>
      <h3>{o.heading}</h3>
      <p>{o.text}</p>
      <a className="btn btn-secondary" href={o.href} rel="sponsored nofollow noopener" target="_blank">
        {o.cta} →
      </a>
    </aside>
  );
}
