// npm run previews: takes the demo screenshots used on the sales page. Run after changing a demo or a design.
import path from 'node:path';
import sharp from 'sharp';
import { launch, serve } from './browser.mjs';
import { ROOT, loadAgency } from './load.mjs';

const site = await serve(path.join(ROOT, 'dist/agency'));
const browser = await launch();
for (const { client } of loadAgency().examples)
  for (const [kind, width, height, scale] of /** @type {const} */ ([['phone', 390, 780, 2], ['desktop', 1440, 900, 1.25]])) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.goto(`${site.url}/demos/${client}/`, { waitUntil: 'networkidle' });
    const png = await page.screenshot();
    await sharp(png).resize(kind === 'phone' ? 780 : 1600).webp({ quality: 80 }).toFile(path.join(ROOT, `assets/previews/${client}-${kind}.webp`));
    await page.close();
  }
await browser.close();
site.close();
