// Turns the originals in photos/<name>/ into small web-ready files in public/photos/<name>/.
// Also strips hidden data such as the GPS location phones store in photos.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { allPhotos } from '../lib/schema.mjs';
import { PHOTOS_DIR, ROOT, loadClient } from './load.mjs';

const WIDTHS = [480, 960, 1600];

/** @param {string[]} names */
export async function preparePhotos(names) {
  const out = path.join(ROOT, 'public/photos');
  /** @type {Record<string, { width: number, height: number, sizes: number[] }>} */
  const manifest = {};
  for (const name of names) {
    const c = loadClient(name);
    fs.mkdirSync(path.join(out, name), { recursive: true });
    const files = [...new Set(allPhotos(c).map((p) => p.file))];
    await Promise.all(
      files.map(async (file) => {
        const src = path.join(PHOTOS_DIR, name, file);
        // rotate() applies the phone's "which way is up" flag before the metadata is dropped.
        const { data, info } = await sharp(src).rotate().toBuffer({ resolveWithObject: true });
        const sizes = [...new Set(WIDTHS.map((w) => Math.min(w, info.width)))];
        await Promise.all(
          sizes.map((w) => sharp(data).resize(w).webp({ quality: 76 }).toFile(path.join(out, name, `${file.replace('.', '-')}-${w}.webp`))),
        );
        manifest[`${name}/${file}`] = { width: info.width, height: info.height, sizes };
      }),
    );
    // Picture shown when the link is shared in a text message or on social media.
    if (c.hero.photo) {
      await sharp(path.join(PHOTOS_DIR, name, c.hero.photo.file)).rotate().resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(path.join(out, name, 'share.jpg'));
    }
  }
  fs.mkdirSync(path.join(ROOT, '.generated'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '.generated/photos.json'), JSON.stringify(manifest));
}
