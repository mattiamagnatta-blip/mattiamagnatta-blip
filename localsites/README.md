# LocalSites

Websites for local businesses. One file per client, four designs, plain static files as output.

```bash
npm install
npm run new-client                  # asks questions, writes clients/<name>.json
npm run dev -- <name>               # preview at http://localhost:3000 (refresh after editing the file)
npm run check -- <name>             # what is left before it can go live
npm run build -- <name>             # finished site in dist/<name>/
```

Leave `<name>` out to work on your own sales page (`agency.json`), which also contains the three demos.

| Doc | For |
|---|---|
| [docs/DEPLOY.md](docs/DEPLOY.md) | Putting a site online, and which hosts allow paid work |
| [docs/PITCH.md](docs/PITCH.md) | What to say when you walk in |
| [docs/AGREEMENT.md](docs/AGREEMENT.md) | One-page client agreement (draft) |
| [docs/LAUNCH-CHECKLIST.md](docs/LAUNCH-CHECKLIST.md) | Before and after a site goes live |

> **This repository is public.** Before your first real client, move this folder to a private repository.
> Never commit signed agreements.

## Designs

Set `"design"` in the client file. Try one without changing the file: `npm run dev -- <name> --design corner`

| Design | Look | Suits |
|---|---|---|
| `marquee` | Poster-size type, price board, diagonal stripe | Barbers, shops |
| `canopy` | Big photo, soft corners, swipeable gallery | Landscapers, visual work |
| `corner` | Awning, serif type, printed menu | Cafes, bakeries |
| `sitework` | Fixed side panel, square grid, spec-sheet services | Contractors, trades |

Any design works for any business, with or without photos.

## The client file

`clients/sample-and-sons.json` is a full example. A typo or a wrong value stops the build and tells you which line to fix.

| Field | Notes |
|---|---|
| `demo` | `true` shows the "Sample design, not an official site" banner and hides the site from Google. `false` is a real site, and must pass `npm run check` to build. |
| `design`, `colors` | `brand` and `accent` as `#rrggbb`. `background` and `ink` are optional. Text colors adjust so they stay readable. |
| `url` | The real address, `https://...`. Used for Google and link previews. |
| `trade`, `businessType` | `trade` is shown in titles ("Barbershop"). `businessType` is the [schema.org](https://schema.org/LocalBusiness) type; the allowed ones are in `lib/schema.mjs`. |
| `hours` | `"9:00-17:00"`, `"8:00-12:00, 13:00-17:00"`, `"closed"` or `"appointment"` |
| `address`, `serviceArea` | Leave out `street` for businesses that travel to customers. |
| `mapLink` | From their Google Maps listing: Share, then Copy link. |
| `services` | `name`, and optionally `price`, `description`, `photo`, and `group` (menu headings in `corner`) |
| `hero.photo`, `about.photo`, `gallery` | `{ "file": "front.jpg", "alt": "The shop front at night" }`, with the file in `photos/<name>/`. No spaces in file names. |
| `labels` | Rename sections: `{ "services": "Menu", "gallery": "Our work" }` |
| `reviews` | Empty means no reviews section at all. See below. |
| `form.accessKey` | The client's Web3Forms key. See DEPLOY. |
| `seo` | Optional `title` and `description`. Otherwise written from the facts in the file. |

### Photos

Put originals in `photos/<name>/`. The build makes small versions and removes hidden data such as GPS location.
iPhone `.HEIC` files need exporting as JPEG first. Only use photos the client took or has the rights to.

### Reviews

Add only real ones, word for word, with permission or a link to the public source:

```json
"reviews": [{ "quote": "...", "name": "...", "source": "Google", "url": "https://..." }]
```

A demo with reviews will not build. Reviews are not marked up for Google stars, because Google does not allow that for reviews a business puts on its own site.

## Safety rules built in

- A site with `"demo": false` will not build without a real address, phone, contact form key, map link and about text, or with `TODO`, `___` or `[brackets]` left in.
- After every build, each page is checked: banner and noindex on demos, neither on real sites.
- A client's build contains only that client's files.

## Tests

```bash
npm test                 # files, hours, colors, new-client
npm run test:live        # builds a pretend real client: SEO, reviews, contact form
npm run build && npm run test:mobile     # every page at 7 screen sizes, plus accessibility
npm run previews         # retake the sales page screenshots, then build again
```

The last three need a test browser once: `npm i --no-save playwright && npx playwright install chromium`

## Photo credits

Demo photos are from Flickr under CC BY 2.0. Credits are in each demo's file and shown in its footer; keep them there.
Previews of those demos on the sales page link to the demos, where the credits are.
