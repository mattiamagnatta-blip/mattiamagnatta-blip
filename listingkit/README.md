# ListingKit

Turns one property's facts into three MLS descriptions, five Instagram captions, an email, an open house flyer (PDF) and a 30-second video script. "ListingKit" is a placeholder: change it in `lib/brand.ts`.

**To set it up, follow [SETUP.md](SETUP.md).** It covers every account, testing, costs and what's left before real customers.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev     # http://localhost:3000
```

With only `ANTHROPIC_API_KEY` set, `npm run dev` runs the generator in local test mode: no login, no limits, nothing saved. A deployed site without Supabase refuses to generate.

## Limits

Set in `lib/plans.ts` and enforced inside the database by `start_generation` in `supabase/schema.sql`, one request at a time, so parallel requests can't slip past.

| Limit | Value |
|---|---|
| Free | 1 listing per account. Deleting it doesn't give another. |
| Paid | $9 for one listing, or $29 a month for 20 |
| Per listing | 3 kits (the first plus 2 rewrites), always for the same address |
| Per person | 5 kits an hour |
| Whole app | `MONTHLY_API_BUDGET_USD`, $25 by default |

A failed generation gives the listing back. If Claude billed for it, the cost still counts toward the monthly cap.

## How the rules are enforced

| Rule | Where |
|---|---|
| Only entered facts | `lib/prompt.ts` instructs the model. `lib/checks.ts` then flags numbers and common claims that the agent didn't enter, and rechecks on every edit. |
| Price, address, stats, contact details | Filled in on the flyer by code (`lib/kit.ts`), not by the model. |
| Fair Housing | The prompt avoids it, the model lists what it left out, and `lib/checks.ts` flags known wording in the features and every output. |
| API key stays on the server | `lib/generate.ts` is marked `server-only`. |

The checks are word lists. They can't catch a true number in the wrong place ("three-car garage" for a three-bedroom home), an unlisted claim, or subtle steering, so the review notice always shows. Have a broker or attorney look over the Fair Housing list before launch.

Photos are used only on the flyer. They're stored privately per account, and Claude receives the labels, not the images.

## Checks

```bash
npm test && npm run typecheck && npm run lint && npm run build
npm run test:db   # limits and access rules, on a throwaway local PostgreSQL 15+
```
