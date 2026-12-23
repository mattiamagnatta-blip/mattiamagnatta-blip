# Setup

Do these in order. After each part you can test before moving on. Everything here is free except the Claude credit (about $5).

Keys go in a file called `.env.local` on your computer, and later in Vercel. Never paste them into a chat, an email or GitHub. Dashboards get rearranged, so a menu name may differ slightly.

## 1. Claude: writes the copy

1. Sign up at https://platform.claude.com. It's separate from a claude.ai subscription.
2. Billing: add $5 of credit and leave auto-reload off.
3. Limits: set a monthly spend limit of $25. This backs up the app's own cap.
4. API keys: create a key and copy it.
5. On your computer:

   ```bash
   cd listingkit
   npm install
   cp .env.example .env.local
   ```

   Open `.env.local`, paste the key after `ANTHROPIC_API_KEY=`, and save.
6. Run `npm run dev` and open http://localhost:3000/create.

**Test:** create a listing. The page says "Local test mode" and shows the real cost under the kit.

## 2. Supabase: login and saved listings

1. Sign up at https://supabase.com **with the email you'll test with**, then create a project. Any name and region will do. Save the database password somewhere safe.
2. SQL Editor: paste all of `supabase/schema.sql` and click Run once. It should say it succeeded.
3. Settings > API Keys: copy the publishable key (`sb_publishable_...`) and a secret key (`sb_secret_...`). The project URL (`https://....supabase.co`) is in the Connect window.
4. Fill in the three Supabase lines in `.env.local`. The secret key goes on the `SUPABASE_SECRET_KEY` line only.
5. Authentication > URL Configuration: set Site URL to `http://localhost:3000`, and add `http://localhost:3000/**` under Redirect URLs.
6. Stop and restart `npm run dev`.

**Test:** go to http://localhost:3000, click Create your first listing free, and sign in from the email. Create a listing, edit it, refresh, and check the edit is still there.

Supabase's built-in email sends **2 messages an hour, and only to people on your Supabase team**. That's enough for you to test, but not for customers. See part 5.

## 3. Stripe: test payments

1. Sign up at https://stripe.com. Don't activate live payments. Stay in test mode, also called a sandbox.
2. Developers > API keys: copy the **secret key**, which must start with `sk_test_`. Put it after `STRIPE_SECRET_KEY=`. The app refuses live keys.
3. Settings > Billing > Customer portal: allow cancelling, and click Save. "Manage billing" needs this.
4. Restart `npm run dev`.

You don't need to create products. Prices come from `lib/plans.ts`.

**Test:** on the Account page, buy one listing with card `4242 4242 4242 4242`, any future date and any CVC. You should see 1 available. No real money moves.

On your computer, purchases work right away. Renewals, cancellations and refunds reach the app through a webhook, which you set up in part 4.

## 4. Vercel: put it online

1. Merge this branch into `main` on GitHub.
2. Sign up at https://vercel.com with GitHub, then Add New > Project and choose this repository.
3. Set **Root Directory to `listingkit`**. If your portfolio already uses this repository, this is a second, separate project.
4. Environment Variables: add everything from `.env.local` except `SITE_URL` and `STRIPE_WEBHOOK_SECRET`. Then deploy.
5. Copy your address, such as `https://listingkit-abc.vercel.app`, and add it as `SITE_URL`.
6. Supabase > URL Configuration: set Site URL to that address, and add `https://YOUR-ADDRESS/**` under Redirect URLs. Keep the localhost one.
7. Stripe, still in test mode > Developers > Webhooks: add an endpoint at `https://YOUR-ADDRESS/api/stripe/webhook` with these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `charge.refunded`
8. Copy its signing secret (`whsec_...`) into Vercel as `STRIPE_WEBHOOK_SECRET`.
9. Redeploy. New settings only apply after a redeploy.

**Test:** sign in on the live address, start the plan with the test card, then cancel it under Manage billing. The Account page should change to "Ends" with a date within a minute.

## 5. Before real customers

- **Email:** create an account with an email service such as https://resend.com, verify a domain you own, and enter its SMTP details in Supabase under Authentication > Email. Then raise the hourly limit under Rate Limits. Without this, customers can't sign in.
- **Hosting:** Vercel's free plan is meant for personal, non-commercial projects. Check its current terms and expect to need the Pro plan.
- **Fair Housing:** have a broker or attorney review the word list in `lib/checks.ts` and the instructions in `lib/prompt.ts`.
- **Privacy policy and terms:** the app has neither. It stores emails, addresses and photos, and sends listing facts to Claude.
- **Account deletion:** people can delete listings, but not their account. For now, delete the user in Supabase when someone asks.
- **Real payments:** activate Stripe, which asks for identity and bank details. If you're under 18, ask Stripe what they need from a parent or guardian. The app only accepts test keys, checked in `lib/stripe.ts` and `app/api/checkout/return/route.ts`. Change those deliberately, and look into sales tax first.

## Costs

Claude Opus 5.6 costs $4 per million tokens in and $20 per million out.

| | Estimate |
|---|---|
| One kit | $0.07 to $0.11 |
| One listing with both rewrites used | $0.21 to $0.33 |
| Plan customer using all 20 listings, one kit each | $1.40 to $2.20 a month |
| Same customer, using every rewrite | $4.20 to $6.60 a month |
| Most the app will spend | $25 a month (`MONTHLY_API_BUDGET_USD`), about 225 to 350 kits |

These are estimates, not measurements. Part 1 shows you the real cost.

When the $25 is reached, **everyone** stops generating until the next month (UTC), including paying customers. Raise it as you gain customers. Set your Claude limit at least as high.
