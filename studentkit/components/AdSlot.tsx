'use client';
import { useEffect } from 'react';
import { ADSENSE_CLIENT } from '@/lib/site';

/**
 * ===== GOOGLE ADSENSE PLACEHOLDER =====
 * Once AdSense approves your site:
 *  1. Set NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-XXXX) in Vercel.
 *  2. Create ad units in AdSense and pass each unit's slot ID via the `slot` prop
 *     (or edit the SLOT_IDS map below).
 * Until then, a dashed placeholder box is shown.
 */
const SLOT_IDS: Record<string, string> = {
  top: '', // TODO: AdSense ad unit ID for top slot
  middle: '', // TODO: AdSense ad unit ID for middle slot
  bottom: '', // TODO: AdSense ad unit ID for bottom slot
};

declare global {
  interface Window { adsbygoogle?: unknown[] }
}

export default function AdSlot({ position }: { position: 'top' | 'middle' | 'bottom' }) {
  const slot = SLOT_IDS[position];
  const live = Boolean(ADSENSE_CLIENT && slot);

  useEffect(() => {
    if (!live) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {}
  }, [live]);

  // Not set up yet: show nothing on the live site, and a dashed placeholder only in local development.
  if (!live && process.env.NODE_ENV === 'production') return null;
  if (!live) {
    return (
      <div className="ad-slot" data-ad-position={position} aria-hidden="true">
        {/* AD SLOT: {position} — AdSense placeholder */}
        Advertisement · {position} slot
      </div>
    );
  }
  return (
    <div className="ad-wrap" data-ad-position={position}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
