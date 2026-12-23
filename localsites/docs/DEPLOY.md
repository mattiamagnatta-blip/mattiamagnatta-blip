# Deploying

## Which host

Checked December 2026. Plans change, so look again before relying on one.

| Host | Paid client work on the free plan? | Notes |
|---|---|---|
| **Cloudflare Pages** (use this) | No ban found, but not confirmed from the contract itself | Static files are free and unlimited, 100 projects per account. Users who read the [agreement](https://www.cloudflare.com/terms/) report no commercial-use limit ([thread](https://community.cloudflare.com/t/free-plan-terms-in-2026-static-brochure-site-for-a-small-business-on-pages/973141)). |
| Netlify | Yes, [stated by Netlify](https://www.netlify.com/blog/introducing-netlify-free-plan) | 300 credits a month: 15 per deploy, 20 per GB. **If one site runs out, every site on the account goes offline** until next month. |
| Vercel Hobby (free) | **No** | [Terms, section 4](https://vercel.com/legal/terms): "personal or non-commercial use" only. You would need Pro. This covers your sales page too. |

Before your first paying client, read section 2.2.1 of the Cloudflare agreement and its age requirement yourself.
That page could not be opened while this was written. If anything there bothers you, the same `dist/` folder works on Netlify.

## Once

1. Install [Node.js](https://nodejs.org) 22 or newer.
2. In this folder: `npm install`
3. Create a free account at https://dash.cloudflare.com/sign-up

## Your sales page

1. Get a form key: enter your email at https://web3forms.com. The key arrives by email. It is safe to have in the page.
2. Fill in `agency.json`: `url`, `email` or `phone`, `area`, `about`, `form.accessKey`, and every `___`.
   No domain yet? Use `https://YOUR-PROJECT.pages.dev` as the `url`.
3. Set `"draft": false`.
4. Check, build and publish:

```bash
npm run check
npm run build
npx wrangler login
npx wrangler pages project create YOUR-PROJECT --production-branch main
npx wrangler pages deploy dist/agency --project-name YOUR-PROJECT --branch main
```

Project names are shared by everyone on Cloudflare. If yours is taken, the address gets extra letters: put the one Cloudflare prints in `agency.json`, then build and deploy again.

## A sample to show a prospect

With `"demo": true` in the client file:

```bash
npm run build -- joes-barbershop
npx wrangler pages project create joes-sample --production-branch main
npx wrangler pages deploy dist/joes-barbershop --project-name joes-sample --branch main
```

Anyone with the link can open it, so do not put their logo or photos online before they say yes.
Delete it in the dashboard if they pass.

## A real client

1. **Domain.** The client buys it with their own account and card.
2. **Cloudflare account.** Best made with the client's email, so the site is theirs if you part ways.
   Run `npx wrangler logout`, then `npx wrangler login` as them. `npx wrangler whoami` shows who you are.
3. **Form key.** Enter the client's email at https://web3forms.com and paste the key they receive into `form.accessKey`.
4. Set `url` to the real domain and `"demo": false`, then:

```bash
npm run check -- joes-barbershop
npm run build -- joes-barbershop
npx wrangler pages project create joes-barbershop --production-branch main
npx wrangler pages deploy dist/joes-barbershop --project-name joes-barbershop --branch main
```

5. **Connect the domain.** In the Cloudflare dashboard:
   1. Add the domain to the same account that has the Pages project. Cloudflare copies the existing DNS records.
      **Check that any email (MX) records came across**, or their email stops working.
   2. At the registrar, change the nameservers to the two Cloudflare gives you. This can take up to a day.
   3. Open the Pages project, then **Custom domains**, then **Set up a domain**. Add `joesbarbershop.com`, then `www.joesbarbershop.com`.
      Do it here and not by hand in DNS, or visitors get a 522 error.
6. Go through [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md).

## Changing a site later

Edit the client file, then:

```bash
npm run build -- joes-barbershop
npx wrangler pages deploy dist/joes-barbershop --project-name joes-barbershop --branch main
```

To undo, open the project's **Deployments** in the dashboard and roll back to an earlier one.

## Contact form limits

Web3Forms' [free plan](https://web3forms.com/pricing) takes 250 messages a month and stops until the next month after that.
Its pages say nothing either way about client sites, so ask them or read their terms before your first launch.
