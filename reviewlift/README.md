# ReviewLift

Helps local businesses ask every customer for an honest Google review: a short link, a printable
QR sign, one email request with one reminder, and AI-drafted replies the owner approves.

"ReviewLift" is a placeholder. Change `APP_NAME` in `lib/site.ts`.

Read [docs/google-review-policy.md](docs/google-review-policy.md) before changing how or whom the app asks.

## Run it locally

You need Node 22+ and a Postgres database.

```bash
npm install
cp .env.example .env.local     # set DATABASE_URL
npm run db:migrate
npm run dev                    # http://localhost:3000
```

Without a Resend key, `npm run dev` prints emails, including your sign-in link, in the terminal.

## Put it online (Vercel)

1. Import this repository and set **Root Directory** to `reviewlift`.
2. Create a hosted Postgres database (for example Neon, from Vercel's Storage tab) and set `DATABASE_URL`.
3. Add your domain, then set `APP_URL` to it. **Do this before anyone prints a sign**: the address is inside the QR code.
4. In Resend, verify your sending domain. Set `RESEND_API_KEY` and `EMAIL_FROM`.
   Leave Resend's own click tracking off, since the app counts clicks itself.
5. Set `ANTHROPIC_API_KEY` for AI reply drafts.

Each deploy applies new database migrations first. Give preview deployments a separate database.

## Tests

```bash
TEST_DATABASE_URL=postgres://localhost/reviewlift_test npm test   # wipes that database
```

They cover the rules that must not break: one request and one reminder ever, no double sends,
permanent unsubscribes, identical wording, and links that only go to Google.

## Good to know

- One business per account.
- Limits per business per day: 300 emails and 40 AI drafts (`lib/site.ts`).
- Anyone can sign up, and all businesses send from your domain. Watch Resend for complaints, or restrict sign-ups.
- Click and scan counts leave out known bots, but some email security scanners look like people.
- Approved replies are copied into Google by the owner. The app has no access to Google accounts.
- AI drafts use Claude Opus 5.6, which requires 30-day data retention on your Anthropic account.
