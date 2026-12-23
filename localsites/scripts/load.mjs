// Reads and validates client files. Shared by the scripts and by the website code.
import fs from 'node:fs';
import path from 'node:path';
import { agencySchema, allPhotos, clientSchema, parse } from '../lib/schema.mjs';

export const ROOT = process.cwd();
// Tests point these at a temporary folder.
export const CLIENTS_DIR = process.env.LOCALSITES_CLIENTS_DIR || path.join(ROOT, 'clients');
export const PHOTOS_DIR = process.env.LOCALSITES_PHOTOS_DIR || path.join(ROOT, 'photos');

/** @param {string} file */
function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    const why = e instanceof SyntaxError ? `is not valid JSON (often a missing or extra comma): ${e.message}` : 'could not be read';
    throw new Error(`${path.relative(ROOT, file)} ${why}`);
  }
}

export const clientNames = () =>
  fs.readdirSync(CLIENTS_DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();

/** @param {string} name @returns {import('../lib/schema.mjs').Client} */
export function loadClient(name) {
  const file = path.join(CLIENTS_DIR, `${name}.json`);
  if (!/^[a-z0-9-]+$/.test(name) || !fs.existsSync(file))
    throw new Error(`There is no clients/${name}.json. Available: ${clientNames().join(', ')}`);
  /** @type {import('../lib/schema.mjs').Client} */
  const c = parse(clientSchema, readJson(file), `clients/${name}.json`);
  const missing = allPhotos(c).filter((p) => !fs.existsSync(path.join(PHOTOS_DIR, name, p.file)));
  if (missing.length) throw new Error(`Missing photos: ${missing.map((p) => `photos/${name}/${p.file}`).join(', ')}`);
  return c;
}

/** @returns {import('../lib/schema.mjs').Agency} */
export const loadAgency = () => parse(agencySchema, readJson(path.join(ROOT, 'agency.json')), 'agency.json');
