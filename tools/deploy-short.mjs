// 🔗 Puts short-names/worker.js live on Cloudflare as the Worker "smallball-short". Run by .github/workflows/deploy-short.yml.
// It only ever writes that one Worker. Then it looks (reads only) at what else uses a name under smallball.club, and tries the
// short addresses for real, so the log says whether the two one-time steps in short-names/README.md are done.
// Needs the repo secret CF_API_TOKEN, the same one that puts the Discord bot live.
import { readFileSync } from 'node:fs';
import { NAMES, target } from '../short-names/worker.js';

const NAME = 'smallball-short', ZONE = 'smallball.club', TOKEN = process.env.CF_API_TOKEN;
if (!TOKEN) { console.error('❌ The repo secret CF_API_TOKEN is missing. See docs/DEPLOY-SETUP.md.'); process.exit(1); }
async function cf(path, opt = {}) {
  const r = await fetch('https://api.cloudflare.com/client/v4' + path, { ...opt, headers: { Authorization: 'Bearer ' + TOKEN } });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.success === false) throw new Error(path.replace(/(accounts|zones)\/[^/?]+/, '$1/…') + ': ' + (j && j.errors ? j.errors.map((e) => e.code + ' ' + e.message).join('; ') : 'HTTP ' + r.status));
  return j.result;
}
let account = process.env.CF_ACCOUNT_ID;
if (!account) {
  const list = await cf('/accounts?per_page=50');
  if (list.length !== 1) throw new Error('This token sees ' + list.length + ' Cloudflare accounts; set the repo secret CF_ACCOUNT_ID to pick one.');
  account = list[0].id;
}
const fd = new FormData();
fd.append('metadata', new Blob([JSON.stringify({ main_module: 'worker.js', compatibility_date: '2026-12-01' })], { type: 'application/json' }));
fd.append('worker.js', new Blob([readFileSync('short-names/worker.js', 'utf8')], { type: 'application/javascript+module' }), 'worker.js');
await cf('/accounts/' + account + '/workers/scripts/' + NAME, { method: 'PUT', body: fd });
console.log('✅ ' + NAME + ' is uploaded with ' + Object.keys(NAMES).length + ' names.');

// The log is public, so names we don't already list here are only counted. Anything but 0 = look in Cloudflare before adding the route.
const ours = [ZONE, 'www.' + ZONE, '*.' + ZONE];
const look = async (what, fn) => { try { const all = [...new Set(await fn())], other = all.filter((n) => !ours.includes(n.replace(/\/.*$/, ''))); console.log(what + ': ' + (all.filter((n) => !other.includes(n)).join(', ') || 'none of ours') + '; others: ' + other.length); } catch (e) { console.log(what + ': could not look (' + e.message + ')'); } };
const zone = async () => { const z = await cf('/zones?name=' + ZONE); if (!z.length) throw new Error('the token does not see ' + ZONE); return z[0].id; };
await look('Worker custom domains', async () => (await cf('/accounts/' + account + '/workers/domains')).filter((d) => d.zone_name === ZONE).map((d) => d.hostname));
await look('Worker routes', async () => (await cf('/zones/' + (await zone()) + '/workers/routes')).map((r) => r.pattern));
await look('DNS names Cloudflare stands in front of', async () => (await cf('/zones/' + (await zone()) + '/dns_records?per_page=100')).filter((r) => r.proxied).map((r) => r.name));

let live = 0;
for (const n of [...Object.keys(NAMES), 'no-such-name']) {
  const from = 'https://' + n + '.' + ZONE + '/?t=1';
  const got = await fetch(from, { redirect: 'manual', signal: AbortSignal.timeout(15000) }).then((r) => r.status + ' ' + (r.headers.get('location') || ''), (e) => 'no answer (' + ((e.cause && e.cause.code) || e.message) + ')');
  if (got === '302 ' + target(from)) live++; else console.log('⏳ ' + n + '.' + ZONE + ': ' + got);
}
console.log(live === Object.keys(NAMES).length + 1 ? '✅ Every short address works.' : '⏳ ' + live + ' of ' + (Object.keys(NAMES).length + 1) + ' answer. Until the two Cloudflare steps in short-names/README.md are done, that is expected.');
for (const u of ['https://' + ZONE + '/', 'https://www.' + ZONE + '/hill/']) console.log(u + ' -> ' + await fetch(u, { redirect: 'manual' }).then((r) => r.status + ' ' + (r.headers.get('location') || ''), (e) => e.message));
