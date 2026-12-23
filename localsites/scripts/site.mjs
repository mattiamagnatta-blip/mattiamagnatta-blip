// npm run dev   -- <name>            preview a site while you edit
// npm run build -- <name>            make the finished files in dist/<name>/
// npm run check -- <name>            list what is left before a site can go live
// <name> is a file in clients/, or "agency" for your own sales site (the default).
// Add --design <design> to try another look without changing the file.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { DESIGNS } from '../lib/designs.mjs';
import { agencyProblems, liveProblems } from '../lib/schema.mjs';
import { ROOT, clientNames, loadAgency, loadClient } from './load.mjs';
import { preparePhotos } from './photos.mjs';

/** @param {string[]} args @param {NodeJS.ProcessEnv} env @returns {Promise<void>} */
const next = (args, env) =>
  new Promise((ok, fail) => {
    const p = spawn(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), ...args], { stdio: 'inherit', env: { ...process.env, ...env } });
    p.on('exit', (code) => (code ? fail(new Error(`next ${args[0]} failed`)) : ok()));
  });

/** @param {string} dir @returns {string[]} */
const htmlFiles = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.html')).map((f) => path.join(dir, f));

const BANNER = 'Sample design, not an official site';

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { design: { type: 'string' }, port: { type: 'string' } } });
  const [command, name = 'agency'] = positionals;
  if (values.design && !(values.design in DESIGNS)) throw new Error(`Unknown design. Pick one of: ${Object.keys(DESIGNS).join(', ')}`);

  const agency = name === 'agency' ? loadAgency() : null;
  const client = agency ? null : loadClient(name);
  const names = agency ? agency.examples.map((e) => e.client) : [name];
  if (agency) {
    const real = names.filter((n) => !loadClient(n).demo);
    if (real.length) throw new Error(`agency.json lists ${real.join(', ')} as an example, but that is not a demo. Link to a real client's own site instead.`);
  }
  const hidden = agency ? agency.draft : client?.demo;
  const problems = agency ? agencyProblems(agency) : client ? liveProblems(client) : [];
  const list = problems.map((p) => `  - ${p}`).join('\n');
  const file = agency ? 'agency.json' : `clients/${name}.json`;
  const flag = agency ? '"draft": false' : '"demo": false';

  if (command === 'check') {
    console.log(problems.length ? `${file}: fix these before going live:\n${list}` : `${file}: ready. ${hidden ? `Set ${flag} to go live.` : ''}`);
    process.exitCode = problems.length ? 1 : 0;
    return;
  }
  if (command === 'build' && !hidden && problems.length) throw new Error(`${file} is set to go live (${flag}) but is not ready:\n${list}`);

  // public/ is rebuilt every time so one client's files never end up in another client's site.
  fs.rmSync(path.join(ROOT, 'public'), { recursive: true, force: true });
  if (agency) fs.cpSync(path.join(ROOT, 'assets/previews'), path.join(ROOT, 'public/previews'), { recursive: true });
  await preparePhotos(names);
  const env = { SITE: name, DESIGN: values.design ?? '', NEXT_TELEMETRY_DISABLED: '1' };
  if (command === 'dev') return next(['dev', ...(values.port ? ['--port', values.port] : [])], env);
  if (command !== 'build') throw new Error('Use dev, build or check.');

  await next(['build'], env);
  // A look you are only trying out gets its own folder, so it can't be deployed by mistake.
  const folder = values.design ? `${name}--${values.design}` : name;
  const dist = path.join(ROOT, 'dist', folder);
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dist), { recursive: true });
  fs.renameSync(path.join(ROOT, 'out'), dist);

  // Read by Cloudflare Pages and Netlify.
  const noindex = hidden ? '  X-Robots-Tag: noindex\n' : agency ? '/demos/*\n  X-Robots-Tag: noindex\n' : '';
  fs.writeFileSync(
    path.join(dist, '_headers'),
    `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n${noindex}/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n`,
  );

  // Last safety check, on the finished files themselves.
  for (const f of htmlFiles(dist)) {
    const rel = path.relative(dist, f);
    if (/404|_not-found/.test(rel)) continue;
    const html = fs.readFileSync(f, 'utf8');
    const isDemo = agency ? rel.startsWith('demos') : Boolean(client?.demo);
    if (html.includes(BANNER) !== isDemo) throw new Error(`${rel}: sample banner is ${isDemo ? 'missing' : 'on a real site'}`);
    if (/<meta name="robots" content="noindex/.test(html) !== Boolean(isDemo || hidden)) throw new Error(`${rel}: noindex is wrong`);
  }
  console.log(`\nDone: dist/${folder}/${hidden ? ` (hidden from Google: ${agency ? 'draft' : 'demo'} mode)` : ''}`);
  if (hidden && problems.length) console.log(`Before going live:\n${list}`);
}

main().catch((e) => {
  console.error(`\n${e.message}\n`);
  if (/no clients/.test(e.message)) console.error(`(${clientNames().length} client files found)`);
  process.exitCode = 1;
});
