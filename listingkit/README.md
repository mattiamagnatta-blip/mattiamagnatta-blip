# ListingKit

Turns one property's facts into three MLS descriptions, five Instagram captions, an email, an open house flyer (PDF) and a 30-second video script. "ListingKit" is a placeholder: change it in `lib/brand.ts`.

**Status: phase 1, the generator.** There is no login, payment, saved listing, rate limit or spending cap yet. **Don't put it on a public URL until those exist.** Anyone who found it could spend your API credit.

## Run it

Needs Node.js 20.9 or newer.

```bash
cd listingkit
npm install
cp .env.example .env.local   # then paste your key after ANTHROPIC_API_KEY=
npm run dev                  # http://localhost:3000
```

"See a finished sample" works without a key.

### Get a Claude API key

1. Sign up at https://platform.claude.com. It's separate from a claude.ai subscription.
2. Under Billing, add a small amount of credit, such as $5, and leave auto-reload off while testing.
3. Under Limits, set a monthly spend limit.
4. Under API keys, create a key and paste it into `.env.local`. Git ignores that file.

## Cost per listing (estimate)

Claude Opus 5.6 costs $4 per million input tokens and $20 per million output tokens. A listing should use roughly 2,000 to 3,000 input tokens and 3,000 to 5,000 output tokens (including the model's thinking), so expect **about $0.07 to $0.11**. Output is capped at 16,000 tokens, so one response can't cost more than about $0.35.

This hasn't been measured with a live key. The app shows the actual cost under each kit, and the server logs it.

`ANTHROPIC_MODEL=claude-sonnet-5-6` halves the price. Compare the writing before switching.

## How the rules are enforced

| Rule | Where |
|---|---|
| Only entered facts | `lib/prompt.ts` instructs the model. `lib/checks.ts` then flags numbers and common claims that the agent didn't enter, and rechecks on every edit. |
| Price, address, stats, contact details | Filled in on the flyer by code (`lib/kit.ts`), not by the model. |
| Fair Housing | The prompt avoids it, the model lists what it left out, and `lib/checks.ts` flags known wording in the features and every output. |
| API key stays on the server | `lib/generate.ts` is marked `server-only`. |

The checks are word lists. They can't catch a true number in the wrong place ("three-car garage" for a three-bedroom home), an unlisted claim, or subtle steering, so the review notice always shows. Have a broker or attorney look over the Fair Housing list before launch.

Photos stay in the browser and are used only on the flyer. Claude receives the labels, not the images.

## Checks

```bash
npm test && npm run typecheck && npm run lint && npm run build
```
