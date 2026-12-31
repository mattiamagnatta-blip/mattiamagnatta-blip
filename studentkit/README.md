# StudentKit

Free, fast, mobile-friendly tools for students. Next.js (App Router) with static export (`out/`).

## Develop
```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # writes static site to out/
```

## Things to edit before launch
| What | Where |
|---|---|
| Site name, contact email | `lib/site.ts` |
| Production URL (used in sitemap, robots, canonical tags) | `NEXT_PUBLIC_SITE_URL` env var in Vercel |
| AdSense publisher ID | `NEXT_PUBLIC_ADSENSE_CLIENT` env var in Vercel |
| AdSense ad unit IDs (top/middle/bottom) | `SLOT_IDS` in `components/AdSlot.tsx` |
| Affiliate offers | `OFFERS` in `components/AffiliateBox.tsx` (add per-tool entries keyed by slug) |
| Page titles & meta descriptions | `TOOLS` in `lib/site.ts` |
| Guides & FAQs (FAQ schema is generated from these) | `app/<tool>/page.tsx` |

Until they're configured, ad slots and the affiliate box render nothing on the live site (ad slots show a dashed placeholder in `npm run dev` only). They appear automatically once you set the AdSense IDs or replace the affiliate `href: '#'`.

## Structure
- `app/<tool-slug>/page.tsx` – one page per tool: metadata, guide, FAQs
- `components/tools/*` – the interactive tools (client components, all logic in-browser)
- `components/ToolPage.tsx` – shared layout: ad slots, FAQ/WebApplication/Breadcrumb JSON-LD, affiliate box
- `app/sitemap.ts`, `app/robots.ts` – generate `sitemap.xml` and `robots.txt` at build time
