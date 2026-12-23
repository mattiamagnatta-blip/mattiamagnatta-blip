// npm run test:live: builds a pretend real client and checks the SEO, reviews and contact form.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { launch, serve } from '../scripts/browser.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'localsites-live-'));
const name = 'test-fixture';
const original = JSON.parse(fs.readFileSync('tests/live-client.json', 'utf8'));
const save = (/** @type {any} */ c) => fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(c));
const build = () => spawnSync(process.execPath, ['scripts/site.mjs', 'build', name], { encoding: 'utf8', env: { ...process.env, LOCALSITES_CLIENTS_DIR: dir, LOCALSITES_PHOTOS_DIR: dir } });

// An unfinished live site must refuse to build.
save({ ...original, form: { accessKey: '' } });
const refused = build();
assert.notEqual(refused.status, 0);
assert.match(refused.stderr, /accessKey/);

save(original);
const built = build();
assert.equal(built.status, 0, built.stdout + built.stderr);
const out = path.resolve('dist', name);
const read = (/** @type {string} */ f) => fs.readFileSync(path.join(out, f), 'utf8');
const html = read('index.html');
assert.match(html, /<title>Test Fixture Builders \| General contractor in Exampleville, CA<\/title>/);
assert.match(html, /<meta name="description" content="General contractor in Exampleville, CA\. Kitchens, Decks/);
assert.match(html, /<link rel="canonical" href="https:\/\/localsites-test\.invalid\/"/);
assert.doesNotMatch(html, /noindex|Sample design/);
assert.doesNotMatch(read('_headers'), /noindex/);
assert.match(read('sitemap.xml'), /<loc>https:\/\/localsites-test\.invalid\/<\/loc>/);
assert.match(read('robots.txt'), /Sitemap: https:\/\/localsites-test\.invalid\/sitemap\.xml/);
assert.ok(!fs.existsSync(path.join(out, 'demos')) && !fs.existsSync(path.join(out, 'previews')), 'no demo or sales files in a client site');

const site = await serve(out);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
/** @type {string[]} */
const posts = [];
let ok = true;
await page.route('https://api.web3forms.com/**', (/** @type {any} */ r) => {
  posts.push(r.request().postData());
  return r.fulfill({ status: ok ? 200 : 500, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ success: ok }) });
});
await page.goto(site.url, { waitUntil: 'networkidle' });

const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
assert.equal(ld['@type'], 'GeneralContractor');
assert.equal(ld.telephone, '(212) 736-5000');
assert.equal(ld.address.addressLocality, 'Exampleville');
assert.deepEqual(ld.openingHoursSpecification.filter((/** @type {any} */ o) => o.dayOfWeek.includes('Saturday')).map((/** @type {any} */ o) => [o.opens, o.closes]), [['08:00', '12:00'], ['13:00', '16:00']]);
assert.ok(!ld.review && !ld.aggregateRating, 'no self-made review markup');
assert.equal(await page.locator('#reviews figure').count(), 2);

const send = page.getByRole('button', { name: 'Send message' });
await send.click();
assert.equal(posts.length, 0, 'an empty form is not sent');
await page.getByLabel('Name').fill('Test');
await page.getByLabel('Email').fill('test@example.com');
await page.getByLabel('Message', { exact: true }).fill('Hello');
ok = false;
await send.click();
await page.getByText('Your message was not sent. Please call (212) 736-5000 instead.').waitFor();
assert.equal(await page.getByLabel('Message', { exact: true }).inputValue(), 'Hello', 'text is kept after a failure');
ok = true;
await send.click();
await page.getByText('Thanks, your message was sent to Test Fixture Builders.').waitFor();
assert.match(posts[1], /00000000-0000-4000-8000-000000000000/);
assert.match(posts[1], /name="message"\r\n\r\nHello/);

// The same file without reviews shows no reviews section or menu link.
await browser.close();
site.close();
fs.rmSync(dir, { recursive: true });
for (const f of ['dist/sample-and-sons/index.html', 'dist/agency/demos/sample-and-sons/index.html'])
  if (fs.existsSync(f)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /id="reviews"|#reviews/, f);
console.log('All good: refuses unfinished sites, SEO tags, business schema, sitemap, reviews and contact form.');
