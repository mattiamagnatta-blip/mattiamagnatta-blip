// Shared by the mobile test and the preview screenshots: a tiny file server and a browser.
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };

/** Serves a finished site from dist/. @param {string} dir @returns {Promise<{ url: string, close: () => void }>} */
export function serve(dir) {
  if (!fs.existsSync(dir)) throw new Error(`${dir} does not exist. Build it first.`);
  const server = http.createServer((req, res) => {
    let file = path.join(dir, path.normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)));
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const found = fs.existsSync(file);
    res.writeHead(found ? 200 : 404, { 'Content-Type': TYPES[/** @type {keyof typeof TYPES} */ (path.extname(file))] ?? 'application/octet-stream' });
    res.end(found ? fs.readFileSync(file) : 'not found');
  });
  return new Promise((ok) =>
    server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${/** @type {import('node:net').AddressInfo} */ (server.address()).port}`, close: () => server.close() })),
  );
}

export async function launch() {
  try {
    return await createRequire(import.meta.url)('playwright').chromium.launch();
  } catch (e) {
    throw new Error(`This needs a test browser. Run once: npm i --no-save playwright && npx playwright install chromium\n(${/** @type {Error} */ (e).message.split('\n')[0]})`);
  }
}
