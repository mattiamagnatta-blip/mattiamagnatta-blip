// npm run test:mobile -- [folder in dist/ ...]   (default: agency)
// Opens every page of finished sites at phone, tablet and desktop sizes and fails on real problems.
// Add --shots <folder> to save full-page screenshots.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { launch, serve } from '../scripts/browser.mjs';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { shots: { type: 'string' } } });
const SIZES = [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900]];
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
/** @type {string[]} */
const failures = [];
const browser = await launch();
let checks = 0;

/** @param {string} label @param {string} url @param {number} width @param {number} height */
async function visit(label, url, width, height) {
  const phone = width < 768;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' });
  const fail = (/** @type {string} */ m) => failures.push(`${label} at ${width}px: ${m}`);
  page.on('pageerror', (/** @type {Error} */ e) => fail(`script error: ${e.message}`));
  page.on('console', (/** @type {any} */ m) => m.type() === 'error' && fail(`console: ${m.text()}`));
  page.on('response', (/** @type {any} */ r) => r.status() >= 400 && fail(`${r.status()} for ${r.url()}`));
  await page.goto(url, { waitUntil: 'load' });
  // Bring lazy images in.
  await page.evaluate(async () => {
    for (const i of document.images) i.loading = 'eager';
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    await document.fonts.ready;
  });
  const found = await page.evaluate((/** @type {boolean} */ isPhone) => {
    const out = [];
    const w = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > w) {
      const wide = [...document.body.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > w + 1 && !e.closest('.overflow-x-auto'));
      out.push(`page scrolls sideways (${wide.slice(0, 3).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`).join(' | ')})`);
    }
    for (const i of document.images) if (!i.naturalWidth) out.push(`image did not load: ${i.src}`);
    if (document.querySelectorAll('h1').length !== 1) out.push('needs exactly one h1');
    const header = document.querySelector('header')?.getBoundingClientRect();
    const h1 = document.querySelector('h1')?.getBoundingClientRect();
    if (header && h1 && h1.top < header.bottom - 1 && h1.left < header.right - 1) out.push('headline overlaps the header');
    if (isPhone) {
      for (const e of document.querySelectorAll('a, button, input:not([type=hidden]):not([type=checkbox]), textarea, summary')) {
        const r = e.getBoundingClientRect();
        const inSentence = e.parentElement?.tagName === 'SPAN' || (e.parentElement?.tagName === 'P' && e.parentElement.textContent !== e.textContent);
        if (r.width && r.height < 44 && !inSentence && !e.closest('figcaption')) out.push(`small tap target (${Math.round(r.height)}px): ${e.textContent?.trim().slice(0, 30) || e.tagName}`);
      }
      for (const e of document.querySelectorAll('.field')) if (parseFloat(getComputedStyle(e).fontSize) < 16) out.push('form text under 16px makes iPhones zoom');
    }
    return out;
  }, phone);
  found.forEach(fail);
  const bar = page.locator('[data-callbar] a');
  if (await bar.count()) {
    if ((await bar.isVisible()) !== phone) fail('call bar should show on phones only');
    if (phone) {
      if (!/^tel:\+?\d{10,}$/.test((await bar.getAttribute('href')) ?? '')) fail('call bar is not a phone link');
      // At the very bottom, the bar must not cover the footer.
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const [a, b] = await Promise.all([page.locator('footer > div').first().boundingBox(), bar.boundingBox()]);
      if (a && b && a.y + a.height > b.y) fail('call bar covers the footer');
      await page.evaluate(() => scrollTo(0, 0));
    }
  }
  if (width === 390 || width === 1440) {
    await page.evaluate(axe);
    const { violations } = await page.evaluate(() => /** @type {any} */ (window).axe.run());
    for (const v of violations) fail(`accessibility: ${v.id} (${v.nodes.length}x) ${v.nodes[0].html.slice(0, 110)} ${v.nodes[0].any[0]?.message ?? ''}`);
  }
  if (values.shots) {
    fs.mkdirSync(values.shots, { recursive: true });
    await page.screenshot({ path: path.join(values.shots, `${label.replace(/\W+/g, '-')}-${width}.png`), fullPage: true });
  }
  checks++;
  await page.close();
}

for (const folder of positionals.length ? positionals : ['agency']) {
  const dir = path.join(process.cwd(), 'dist', folder);
  const site = await serve(dir);
  const pages = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('index.html') && !/404|_not-found/.test(f)).map((f) => path.dirname(f).replace(/^\.$/, ''));
  const jobs = pages.flatMap((p) => SIZES.map(([w, h]) => () => visit(`${folder}/${p}`, `${site.url}/${p}${p && '/'}`, w, h)));
  await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift()); ) await j(); }));
  site.close();
}
await browser.close();
const unique = [...new Set(failures)];
console.log(unique.length ? `${unique.length} problems:\n${unique.map((f) => `  - ${f}`).join('\n')}` : `All good: ${checks} page and screen-size combinations checked.`);
process.exitCode = unique.length ? 1 : 0;
