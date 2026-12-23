// The shape of clients/<name>.json and agency.json, plus the checks a site
// must pass before it can be built as a real (non-demo) website.
import { z } from 'zod';
import { DESIGNS } from './designs.mjs';
import { parseDay } from './hours.mjs';

export const DAYS = /** @type {const} */ (['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

/** schema.org types that fit local businesses. LocalBusiness is always a safe choice. */
export const BUSINESS_TYPES = /** @type {const} */ ([
  'LocalBusiness', 'HairSalon', 'BeautySalon', 'NailSalon', 'HealthAndBeautyBusiness', 'CafeOrCoffeeShop', 'Bakery',
  'Restaurant', 'HomeAndConstructionBusiness', 'GeneralContractor', 'Electrician', 'Plumber', 'HousePainter',
  'RoofingContractor', 'HVACBusiness', 'Locksmith', 'MovingCompany', 'AutoRepair', 'Store', 'Florist',
]);

const text = z.string().trim().min(1);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, 'must be a 6-digit hex color like #1a5e3a');
const webUrl = z.url({ protocol: /^https?$/, message: 'must be a full link starting with https://' });
const photo = z.strictObject({
  file: text.regex(/^[\w.-]+\.(jpe?g|png|webp|avif)$/i, 'must be a .jpg, .png or .webp file name (no spaces) inside photos/<name>/'),
  alt: text,
  credit: z.strictObject({ name: text, url: webUrl, license: text, licenseUrl: webUrl }).optional(),
});
const day = text.refine((v) => parseDay(v) !== null, 'must look like "9:00-17:00", "9:00-12:00, 13:00-17:00", "closed" or "appointment"');

export const clientSchema = z
  .strictObject({
    demo: z.boolean(),
    design: z.enum(/** @type {[string, ...string[]]} */ (Object.keys(DESIGNS))),
    url: webUrl.optional(),
    name: text,
    trade: text,
    businessType: z.enum(BUSINESS_TYPES),
    phone: text.refine((v) => v.replace(/\D/g, '').length >= 10, 'must include the area code'),
    email: z.email().optional(),
    address: z.strictObject({
      street: text.optional(),
      city: text,
      region: text,
      postalCode: text.optional(),
      country: z.string().length(2).default('US'),
    }),
    serviceArea: z.array(text).default([]),
    mapLink: webUrl.optional(),
    hours: z.strictObject(/** @type {Record<typeof DAYS[number], typeof day>} */ (Object.fromEntries(DAYS.map((d) => [d, day])))),
    hoursNote: text.optional(),
    colors: z.strictObject({ brand: hex.optional(), accent: hex.optional(), background: hex.optional(), ink: hex.optional() }).default({}),
    hero: z.strictObject({ headline: text, text: text.optional(), photo: photo.optional() }),
    labels: z.strictObject({ services: text.optional(), gallery: text.optional() }).default({}),
    services: z
      .array(z.strictObject({ name: text, description: text.optional(), price: text.optional(), group: text.optional(), photo: photo.optional() }))
      .min(1),
    about: z.strictObject({ heading: text, paragraphs: z.array(text).min(1), photo: photo.optional() }).optional(),
    gallery: z.array(photo).default([]),
    // Real reviews only, copied word for word, with where they came from.
    reviews: z.array(z.strictObject({ quote: text, name: text, source: text, url: webUrl.optional() })).default([]),
    social: z.strictObject({ instagram: webUrl.optional(), facebook: webUrl.optional(), google: webUrl.optional(), yelp: webUrl.optional() }).default({}),
    form: z.strictObject({ accessKey: z.string().trim().default('') }).default({ accessKey: '' }),
    seo: z.strictObject({ title: text.max(70).optional(), description: text.max(170).optional() }).default({}),
  })
  .refine((c) => !(c.demo && c.reviews.length), {
    path: ['reviews'],
    message: 'a demo cannot show reviews. Reviews appear only on a real site, and only real ones',
  });

export const agencySchema = z.strictObject({
  draft: z.boolean(),
  name: text,
  url: webUrl,
  email: z.email().or(z.literal('')),
  phone: z.string(),
  area: z.string(),
  about: z.string(),
  form: z.strictObject({ accessKey: z.string().trim() }),
  pricing: z.array(z.strictObject({ name: text, price: text, unit: text, summary: text, includes: z.array(text).min(1) })).min(1),
  pricingNote: z.string(),
  examples: z.array(z.strictObject({ client: text, summary: text })).min(1),
});

/** @typedef {z.infer<typeof clientSchema>} Client */
/** @typedef {z.infer<typeof agencySchema>} Agency */
/** @typedef {z.infer<typeof photo>} PhotoRef */

/**
 * @template T
 * @param {{ safeParse: (d: unknown) => any }} schema
 * @param {unknown} data
 * @param {string} label
 * @returns {T}
 */
export function parse(schema, data, label) {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const lines = r.error.issues.map((/** @type {any} */ i) => `  - ${i.path.join('.') || '(file)'}: ${i.message}`);
  throw new Error(`${label} needs fixing:\n${lines.join('\n')}`);
}

/** @param {Client} c @returns {PhotoRef[]} */
export function allPhotos(c) {
  return [c.hero.photo, c.about?.photo, ...c.services.map((s) => s.photo), ...c.gallery].filter((p) => p !== undefined);
}

const PLACEHOLDER = /\b(todo|tbd|lorem|ipsum|xxx+)\b|___|\[[^\]]+\]/i;
const isExampleHost = (/** @type {string} */ u) => /(^|\.)(example(\.(com|org|net))?|localhost)$/.test(new URL(u).hostname);

/** Every piece of text in a file, however deep. @param {unknown} v @returns {string[]} */
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

/** @param {string} key */
const formKeyProblem = (key) =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key) ? null : 'form.accessKey is missing or is not a Web3Forms key, so messages would go nowhere';

/** Things that must be fixed before a real client site can be built. @param {Client} c */
export function liveProblems(c) {
  const out = [];
  if (!c.url) out.push('url is missing (the real https:// address of the site)');
  else if (!c.url.startsWith('https://') || isExampleHost(c.url)) out.push('url must be the real https:// address');
  if (/^1?(555|\d{3}55501)/.test(c.phone.replace(/\D/g, ''))) out.push('phone is a fictional 555 number');
  const key = formKeyProblem(c.form.accessKey);
  if (key) out.push(key);
  if (!c.mapLink) out.push('mapLink is missing');
  if (!c.about) out.push('about is missing');
  if (strings(c).some((v) => PLACEHOLDER.test(v))) out.push('placeholder text (TODO, ___, [brackets]) is still in the file');
  return out;
}

/** Things that must be fixed before the sales site can go public. @param {Agency} a */
export function agencyProblems(a) {
  const out = [];
  if (!a.url.startsWith('https://') || isExampleHost(a.url)) out.push('url must be your real https:// address');
  const key = formKeyProblem(a.form.accessKey);
  if (key) out.push(key);
  if (!a.email && !a.phone) out.push('add an email or a phone number');
  if (strings(a).some((v) => PLACEHOLDER.test(v))) out.push('___ placeholders are still in the file (pricing)');
  return out;
}
