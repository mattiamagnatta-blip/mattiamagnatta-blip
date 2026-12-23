import fs from 'node:fs';
import path from 'node:path';
import type { CSSProperties } from 'react';
import { mix, readable, textOn } from './color.mjs';
import { DESIGNS } from './designs.mjs';
import { groupedHours } from './hours.mjs';
import type { Client, PhotoRef } from './schema.mjs';
import { loadAgency, loadClient } from '../scripts/load.mjs';

export type { Client, PhotoRef };
export type DesignName = keyof typeof DESIGNS;
type PhotoInfo = { width: number; height: number; sizes: number[] };

/** Which site is being built: "agency" or the name of a file in clients/. Set by scripts/site.mjs. */
export const SITE = process.env.SITE || 'agency';

/** Everything a design needs, worked out from one client file. */
export function getSite(slug: string) {
  const c = loadClient(slug);
  const design = (process.env.DESIGN || c.design) as DesignName;
  const photos: Record<string, PhotoInfo> = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.generated/photos.json'), 'utf8'));
  const { street, city, region, postalCode } = c.address;
  return {
    ...c,
    slug,
    design,
    photoInfo: (p: PhotoRef) => photos[`${slug}/${p.file}`],
    tel: `tel:${c.phone.trim().startsWith('+') ? '+' : ''}${c.phone.replace(/\D/g, '')}`,
    addressLines: [street, `${city}, ${region}${postalCode ? ` ${postalCode}` : ''}`].filter((l): l is string => Boolean(l)),
    hoursRows: groupedHours(c.hours),
    servicesLabel: c.labels.services ?? 'Services',
    galleryLabel: c.labels.gallery ?? 'Gallery',
    style: cssVars(design, c.colors),
  };
}
export type Site = ReturnType<typeof getSite>;

/** CSS variables for the design. Text colors are adjusted so they always read on their background. */
function cssVars(design: DesignName, picked: Client['colors']): CSSProperties {
  const { brand, accent, background, ink } = { ...DESIGNS[design].colors, ...picked };
  const soft = mix(background, brand, 0.07);
  return {
    '--brand': brand,
    '--on-brand': textOn(brand),
    '--brand-text': readable(brand, soft),
    '--accent': accent,
    '--on-accent': textOn(accent),
    '--accent-on-brand': readable(accent, brand),
    '--bg': background,
    '--soft': soft,
    '--line': mix(background, brand, 0.2),
    '--ink': readable(ink, soft, 7),
    '--muted': readable(mix(ink, background, 0.35), soft),
  } as CSSProperties;
}

export const getAgency = loadAgency;
