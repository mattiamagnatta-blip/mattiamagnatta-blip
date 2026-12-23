// npm run new-client: asks questions and writes clients/<name>.json.
// It only writes down what you type. It never fills in facts, reviews or awards for you.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { DESIGNS } from '../lib/designs.mjs';
import { normalizeDay } from '../lib/hours.mjs';
import { clientSchema, liveProblems, parse } from '../lib/schema.mjs';
import { CLIENTS_DIR, PHOTOS_DIR } from './load.mjs';

const TRADES = {
  barber: { trade: 'Barbershop', businessType: 'HairSalon', design: 'marquee' },
  landscaper: { trade: 'Landscaper', businessType: 'HomeAndConstructionBusiness', design: 'canopy' },
  cafe: { trade: 'Café', businessType: 'CafeOrCoffeeShop', design: 'corner' },
  contractor: { trade: 'General contractor', businessType: 'GeneralContractor', design: 'sitework' },
  other: { trade: '', businessType: 'LocalBusiness', design: 'sitework' },
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const lines = rl[Symbol.asyncIterator]();

/** @param {string} q */
async function raw(q) {
  process.stdout.write(q);
  const { value, done } = await lines.next();
  if (done) throw new Error('\nStopped before the last question. Nothing was saved.');
  return value.trim();
}

/**
 * Ask until the answer is usable. `check` returns the cleaned value, or null when it is not valid.
 * @param {string} q
 * @param {{ fallback?: string, optional?: boolean, check?: (v: string) => string | null, hint?: string }} [o]
 */
async function ask(q, { fallback, optional, check, hint = 'Please try again.' } = {}) {
  for (;;) {
    const v = (await raw(`${q}${fallback ? ` [${fallback}]` : optional ? ' (Enter to skip)' : ''}: `)) || fallback || '';
    if (!v && optional) return undefined;
    const ok = v && check ? check(v) : v;
    if (ok) return ok;
    console.log(`  ${v ? hint : 'This one is needed.'}`);
  }
}
/** @param {string} q @param {string[]} options @param {string} [fallback] */
const choose = async (q, options, fallback) =>
  /** @type {string} */ (await ask(`${q} (${options.join(', ')})`, { fallback, check: (v) => (options.includes(v.toLowerCase()) ? v.toLowerCase() : null), hint: `Type one of: ${options.join(', ')}` }));
const link = (/** @type {string} */ v) => {
  const u = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  return URL.canParse(u) && new URL(u).hostname.includes('.') ? u : null;
};
const LINK_HINT = 'That does not look like a web link.';

/** Copies a folder of photos in, asking for a description of each. @param {string} slug */
async function askPhotos(slug) {
  const from = await ask('Folder with their photos, e.g. /Users/you/Desktop/shop-photos', {
    optional: true,
    check: (v) => {
      const p = v.replace(/^['"]|['"]$/g, '').replace(/\\ /g, ' ').replace(/^~/, process.env.HOME ?? '~');
      return fs.existsSync(p) && fs.statSync(p).isDirectory() ? p : null;
    },
    hint: 'No folder there. On a Mac you can drag the folder into this window.',
  });
  if (!from) return [];
  const all = fs.readdirSync(from).sort();
  if (all.some((f) => /\.hei[cf]$/i.test(f))) console.log('  iPhone .HEIC photos are skipped. Export them as JPEG first (Mac Photos: File > Export).');
  console.log('  Describe each photo in a few words. Blind visitors and Google rely on it. Enter to skip a photo.');
  const used = [];
  for (const f of all.filter((x) => /\.(jpe?g|png|webp)$/i.test(x))) {
    const alt = await raw(`  ${f}: `);
    if (!alt) continue;
    const ext = path.extname(f).toLowerCase();
    let file = path.basename(f, path.extname(f)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'photo';
    while (used.some((u) => u.file === file + ext)) file += '-2';
    used.push({ file: file + ext, alt, from: path.join(from, f), slug });
  }
  return used;
}

async function main() {
  console.log('\nNew client. Type what the owner told you. Skip anything you do not know yet.\n');
  const demo = (await choose('Is this a sample to show them (demo), or the real site they agreed to (live)?', ['demo', 'live'], 'demo')) === 'demo';
  const name = /** @type {string} */ (await ask('Business name'));
  const suggested = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const slug = /** @type {string} */ (await ask('Short file name', {
    fallback: suggested || undefined,
    check: (v) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && v !== 'agency' && !fs.existsSync(path.join(CLIENTS_DIR, `${v}.json`)) ? v : null),
    hint: 'Use lowercase letters, numbers and dashes, and a name that is not taken.',
  }));

  const kind = /** @type {keyof typeof TRADES} */ (await choose('Kind of business', Object.keys(TRADES)));
  const preset = TRADES[kind];
  const trade = await ask('What they call it, e.g. Barbershop, Lawn care', { fallback: preset.trade || undefined });
  console.log('\nDesigns:');
  for (const [k, d] of Object.entries(DESIGNS)) console.log(`  ${k.padEnd(9)} ${d.summary}`);
  const design = await choose('Design', Object.keys(DESIGNS), preset.design);
  const hexHint = 'Use a hex color such as #1a5e3a.';
  const hexCheck = (/** @type {string} */ v) => (/^#?[0-9a-f]{6}$/i.test(v) ? `#${v.replace('#', '').toLowerCase()}` : null);
  const brand = await ask('Main brand color', { optional: true, check: hexCheck, hint: hexHint });
  const accent = await ask('Second color, for buttons', { optional: true, check: hexCheck, hint: hexHint });

  console.log('\nContact');
  const phone = await ask('Phone, with area code', { check: (v) => (v.replace(/\D/g, '').length >= 10 ? v : null), hint: 'Include the area code.' });
  const email = await ask('Email to show on the site', { optional: true, check: (v) => (/^\S+@\S+\.\S+$/.test(v) ? v : null), hint: 'That does not look like an email.' });
  const street = await ask('Street address (skip if they travel to customers)', { optional: true });
  const city = await ask('City');
  const region = await ask('State, e.g. CA');
  const postalCode = await ask('ZIP code', { optional: true });
  const areas = await ask('Towns they serve, separated by commas', { optional: true });
  const mapLink = await ask('Google Maps link (open their listing, tap Share, copy)', { optional: true, check: link, hint: LINK_HINT });

  console.log('\nHours. Examples: 9am-5pm   9:00-17:00   8am-12pm, 1pm-5pm   closed   appointment');
  const dayAsk = (/** @type {string} */ label) => ask(label, { check: normalizeDay, hint: 'Try something like 9am-5pm, closed or appointment.' });
  /** @type {Record<string, string | undefined>} */
  const hours = {};
  const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const same = await choose('Same hours Monday to Friday?', ['yes', 'no'], 'yes');
  if (same === 'yes') {
    const h = await dayAsk('Monday to Friday');
    for (const d of weekdays) hours[d] = h;
  } else for (const d of weekdays) hours[d] = await dayAsk(d[0].toUpperCase() + d.slice(1));
  hours.saturday = await dayAsk('Saturday');
  hours.sunday = await dayAsk('Sunday');
  const hoursNote = await ask('Note about hours, e.g. Walk-ins welcome', { optional: true });

  console.log('\nServices. One per line: name | price | short description. Price and description are optional.');
  const services = [];
  for (;;) {
    const line = await raw(`  Service ${services.length + 1}${services.length ? ' (Enter when done)' : ''}: `);
    if (!line) {
      if (services.length) break;
      console.log('  Add at least one.');
      continue;
    }
    const [n, price, description] = line.split('|').map((s) => s.trim() || undefined);
    if (n) services.push({ name: n, price, description });
  }

  console.log('\nWords. Use their own, not claims you cannot back up.');
  const headline = await ask('Headline', { fallback: `${trade} in ${city}` });
  const text = await ask('One sentence under the headline', { optional: true });
  const aboutText = await ask('About the business, in 2 or 3 sentences', { optional: true });
  const heading = aboutText && (await ask('Heading for that section', { fallback: `About ${name}` }));

  console.log('\nLinks');
  const instagram = await ask('Instagram link', { optional: true, check: link, hint: LINK_HINT });
  const facebook = await ask('Facebook link', { optional: true, check: link, hint: LINK_HINT });
  const url = await ask('Website address they will use, e.g. https://joesbarbershop.com', { optional: true, check: link, hint: LINK_HINT });
  const accessKey = await ask('Web3Forms access key for the contact form (see docs/DEPLOY.md)', { optional: true });

  console.log('\nPhotos');
  const photos = await askPhotos(slug);
  const refs = photos.map(({ file, alt }) => ({ file, alt }));

  const data = {
    demo: true,
    design, url, name, trade, businessType: preset.businessType, phone, email,
    address: { street, city, region, postalCode, country: 'US' },
    serviceArea: areas ? areas.split(',').map((s) => s.trim()).filter(Boolean) : [],
    mapLink, hours, hoursNote,
    colors: { brand, accent },
    hero: { headline, text, photo: refs[0] },
    services,
    about: aboutText ? { heading, paragraphs: [aboutText] } : undefined,
    gallery: refs.slice(1),
    reviews: [],
    social: { instagram, facebook },
    form: { accessKey: accessKey ?? '' },
  };
  /** @type {import('../lib/schema.mjs').Client} */
  const client = parse(clientSchema, JSON.parse(JSON.stringify(data)), 'Your answers');
  const problems = liveProblems(client);
  // A live site that is not ready yet is saved in demo mode, so it can be previewed but not published by accident.
  if (!demo && !problems.length) data.demo = false;

  if (photos.length) fs.mkdirSync(path.join(PHOTOS_DIR, slug), { recursive: true });
  for (const p of photos) fs.copyFileSync(p.from, path.join(PHOTOS_DIR, slug, p.file));
  fs.writeFileSync(path.join(CLIENTS_DIR, `${slug}.json`), `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx' });

  console.log(`\nSaved clients/${slug}.json${photos.length ? ` and ${photos.length} photos` : ''}.`);
  if (!demo && problems.length) console.log(`It is in demo mode until these are done, then change "demo" to false:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  if (!photos.length) console.log(`To add photos later: put them in photos/${slug}/ and list them under "gallery" (see README).`);
  console.log(`\nPreview it:  npm run dev -- ${slug}\n`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
