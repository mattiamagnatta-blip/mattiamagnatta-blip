import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { contrast, readable, textOn } from '../lib/color.mjs';
import { groupedHours, normalizeDay, parseDay } from '../lib/hours.mjs';
import { clientSchema, liveProblems, parse } from '../lib/schema.mjs';

const demo = () => JSON.parse(fs.readFileSync('clients/sample-and-sons.json', 'utf8'));
const live = () => JSON.parse(fs.readFileSync('tests/live-client.json', 'utf8'));
const problems = (/** @type {any} */ c) => liveProblems(parse(clientSchema, c, 'test'));

test('typed hours are understood, unclear ones are refused', () => {
  assert.equal(normalizeDay('9am-5pm'), '9:00-17:00');
  assert.equal(normalizeDay('9 to 5:30pm'), '9:00-17:30');
  assert.equal(normalizeDay('1-5pm'), '13:00-17:00');
  assert.equal(normalizeDay('8-11am'), '8:00-11:00');
  assert.equal(normalizeDay('9:00-17:00'), '9:00-17:00');
  assert.equal(normalizeDay('8am-12pm, 1pm-5pm'), '8:00-12:00, 13:00-17:00');
  assert.equal(normalizeDay('12am-12pm'), '0:00-12:00');
  assert.equal(normalizeDay('Closed'), 'closed');
  assert.equal(normalizeDay('by appointment'), 'appointment');
  for (const bad of ['9-5', 'morning', '25:00-26:00', '13pm-2pm', '9am']) assert.equal(normalizeDay(bad), null, bad);
  assert.equal(parseDay('9:00-9:00'), null);
});

test('days with the same hours are joined', () => {
  const rows = groupedHours({ monday: '9:00-17:00', tuesday: '9:00-17:00', wednesday: '9:00-17:00', thursday: 'closed', friday: 'closed', saturday: '9:00-12:30', sunday: 'closed' });
  assert.deepEqual(rows.map((r) => `${r.days}: ${r.label}`), ['Monday to Wednesday: 9 am – 5 pm', 'Thursday and Friday: Closed', 'Saturday: 9 am – 12:30 pm', 'Sunday: Closed']);
});

test('any brand color gives readable text', () => {
  for (const c of ['#ffff00', '#808080', '#ff0000', '#00ff88', '#000000', '#ffffff', '#767676', '#d3352f']) {
    assert.ok(contrast(textOn(c), c) >= 4.5, `text on ${c}`);
    for (const bg of ['#ffffff', '#101010', '#f4b6c4']) assert.ok(contrast(readable(c, bg), bg) >= 4.5, `${c} on ${bg}`);
  }
});

test('demos can never carry reviews, and a review needs a source', () => {
  const review = { quote: 'x', name: 'y', source: 'Google' };
  assert.throws(() => parse(clientSchema, { ...demo(), reviews: [review] }, 't'), /demo cannot show reviews/);
  assert.throws(() => parse(clientSchema, { ...live(), reviews: [{ quote: 'x', name: 'y' }] }, 't'), /source/);
});

test('typos in field names are caught', () => {
  assert.throws(() => parse(clientSchema, { ...demo(), hourz: {} }, 't'), /hourz/);
});

test('a live site must be complete', () => {
  assert.deepEqual(problems(live()), []);
  assert.match(problems(demo()).join(), /url.*phone.*accessKey/);
  assert.match(problems({ ...live(), hoursNote: 'TODO ask owner' }).join(), /placeholder/);
  assert.match(problems({ ...live(), hoursNote: '[your note]' }).join(), /placeholder/);
  assert.match(problems({ ...live(), phone: '310-555-0123' }).join(), /555/);
  assert.match(problems({ ...live(), url: 'https://example.com' }).join(), /real https/);
});

/** Runs the real command with typed answers. @param {string[]} answers @param {string} dir */
function newClient(answers, dir) {
  fs.mkdirSync(path.join(dir, 'clients'), { recursive: true });
  return spawnSync(process.execPath, ['scripts/new-client.mjs'], {
    input: `${answers.join('\n')}\n`,
    encoding: 'utf8',
    env: { ...process.env, LOCALSITES_CLIENTS_DIR: path.join(dir, 'clients'), LOCALSITES_PHOTOS_DIR: path.join(dir, 'photos') },
  });
}
const ANSWERS = (/** @type {string} */ photoDir) => [
  'live', 'Zoë’s Test & Trim', '', 'barber', '', '', 'red', '#AA3322', '', // name, file name, kind, trade, design, bad color, color, accent
  '555', '(555) 555-0199', '', '', 'Exampleville', 'CA', '', 'Exampleville, Sampleton', 'maps.app.goo.gl/abc',
  'yes', '9-5', '9am-5pm', '9 to 1pm', 'closed', '',
  '', 'Haircut | $30 | Clippers or scissors', 'Shave', '', // first blank is refused
  '', '', '', // headline, text, about
  '', '', '', '', photoDir, 'The front window', '',
];

test('new-client writes a valid file from typed answers and invents nothing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'localsites-'));
  const shots = path.join(dir, 'in');
  fs.mkdirSync(shots);
  fs.copyFileSync('photos/sample-and-sons/shaving-bowl.jpg', path.join(shots, 'IMG 01.JPG'));
  fs.copyFileSync('photos/sample-and-sons/shaving-bowl.jpg', path.join(shots, 'IMG 02.JPG'));
  const r = newClient(ANSWERS(shots), dir);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const c = JSON.parse(fs.readFileSync(path.join(dir, 'clients/zoes-test-and-trim.json'), 'utf8'));
  parse(clientSchema, c, 'result');
  assert.equal(c.demo, true, 'not ready, so it stays a demo');
  assert.equal(c.hours.monday, '9:00-17:00');
  assert.equal(c.hours.saturday, '9:00-13:00');
  assert.deepEqual(c.services, [{ name: 'Haircut', price: '$30', description: 'Clippers or scissors' }, { name: 'Shave' }]);
  assert.deepEqual(c.reviews, []);
  assert.equal(c.about, undefined);
  assert.equal(c.colors.brand, '#aa3322');
  assert.deepEqual(c.hero, { headline: 'Barbershop in Exampleville', photo: { file: 'img-01.jpg', alt: 'The front window' } });
  assert.ok(fs.existsSync(path.join(dir, 'photos/zoes-test-and-trim/img-01.jpg')));
  fs.rmSync(dir, { recursive: true });
});

test('new-client saves nothing when stopped halfway', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'localsites-'));
  const r = newClient(['demo', 'Half'], dir);
  assert.equal(r.status, 1);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'clients')), []);
  fs.rmSync(dir, { recursive: true });
});
