// 🤖 Puts discord-bot/worker.js live on Cloudflare (code only). Run by .github/workflows/deploy-bot.yml.
// Uses Cloudflare's "put script content" call, which swaps the code and leaves the Worker's settings alone
// (KV / R2 / email bindings, secrets, variables, cron triggers). As a guard it reads the Worker's bindings
// before and after, and fails loudly if any went missing.
// One setting it does add, once: CARDBOX, the cards' own storage (Durable Object CardStore in worker.js). Cloudflare's settings call replaces the
// whole list of bindings, so the change is first rehearsed on a throwaway Worker (made and deleted here) to prove that everything not
// named stays, secret values included. If the rehearsal fails, the bot is left as it was and keeps using KV.
// Needs: CF_API_TOKEN (repo secret). Optional: CF_ACCOUNT_ID, CF_WORKER (found by themselves when left out).
import { readFileSync, readdirSync } from 'node:fs';

const TOKEN = process.env.CF_API_TOKEN;
if (!TOKEN) { console.error('❌ The repo secret CF_API_TOKEN is missing. See docs/DEPLOY-SETUP.md (Discord bot).'); process.exit(1); }
const API = 'https://api.cloudflare.com/client/v4';
async function cf(path, opt = {}) {
  const r = await fetch(API + path, { ...opt, headers: { Authorization: 'Bearer ' + TOKEN, ...(opt.headers || {}) } });
  let j = null; try { j = await r.json(); } catch (e) { }
  if (!r.ok || !j || j.success === false) {
    const why = j && j.errors ? j.errors.map((e) => e.code + ' ' + e.message).join('; ') : 'HTTP ' + r.status;
    throw new Error(path.replace(/accounts\/[^/]+/, 'accounts/…') + ': ' + why);
  }
  return j.result;
}

let account = process.env.CF_ACCOUNT_ID;
if (!account) {
  const list = await cf('/accounts?per_page=50');
  if (list.length !== 1) throw new Error('This token sees ' + list.length + ' Cloudflare accounts; set the repo secret CF_ACCOUNT_ID to pick one.');
  account = list[0].id;
}
let name = process.env.CF_WORKER;
if (!name) {
  const scripts = (await cf('/accounts/' + account + '/workers/scripts')).map((s) => s.id);
  const pick = scripts.length === 1 ? scripts : [/bot/i, /discord/i].map((re) => scripts.filter((s) => re.test(s))).find((l) => l.length === 1) || [];
  if (pick.length !== 1) throw new Error('Could not tell which Worker is the bot. Workers found: ' + scripts.join(', ') + '. Set the repo variable or secret CF_WORKER to its name.');
  name = pick[0];
}
console.log('🤖 Worker: ' + name);

const base = '/accounts/' + account + '/workers/scripts/' + encodeURIComponent(name);
const names = async () => ((await cf(base + '/settings')).bindings || []).map((b) => b.type + ':' + b.name).sort();
const before = await names();
// Guard: the bot Worker has the bot's secrets (BOT_TOKEN, SHARED_SECRET); refuse to overwrite any other Worker.
if (!before.some((b) => /:(BOT_TOKEN|SHARED_SECRET)$/.test(b))) throw new Error('Worker "' + name + '" has no BOT_TOKEN or SHARED_SECRET, so it does not look like the Discord bot. Nothing was uploaded. Set CF_WORKER to the bot Worker\'s name.');
console.log('Bindings before (' + before.length + '): ' + before.join(', '));

const code = readFileSync('discord-bot/worker.js', 'utf8');
if (!/export default\s*\{/.test(code)) throw new Error('discord-bot/worker.js is not a module Worker (no export default).');
const fd = new FormData();
fd.append('metadata', new Blob([JSON.stringify({ main_module: 'worker.js' })], { type: 'application/json' }));
fd.append('worker.js', new Blob([code], { type: 'application/javascript+module' }), 'worker.js');
// 🎨 The drawing kit for club cards and matchup graphics (discord-bot/art/), loaded by worker.js only when needed.
const TYPES = { mjs: 'application/javascript+module', wasm: 'application/wasm', ttf: 'application/octet-stream', png: 'application/octet-stream' };
for (const f of readdirSync('discord-bot/art')) { const t = TYPES[f.split('.').pop()]; if (t) fd.append('art/' + f, new Blob([readFileSync('discord-bot/art/' + f)], { type: t }), 'art/' + f); }
await cf(base + '/content', { method: 'PUT', body: fd });
console.log('✅ Code uploaded (' + code.length + ' bytes).');

// 🗄 the cards' storage
async function addCardbox(worker) {
  const cur = (await cf('/accounts/' + account + '/workers/scripts/' + encodeURIComponent(worker) + '/settings')).bindings || [];
  if (cur.some((b) => b.name === 'CARDBOX')) return false;
  const settings = { bindings: cur.map((b) => ({ type: 'inherit', name: b.name })).concat([{ type: 'durable_object_namespace', name: 'CARDBOX', class_name: 'CardStore' }]), migrations: { new_tag: 'cards-v1', new_sqlite_classes: ['CardStore'] } };
  const f = new FormData(); f.append('settings', new Blob([JSON.stringify(settings)], { type: 'application/json' }));
  await cf('/accounts/' + account + '/workers/scripts/' + encodeURIComponent(worker) + '/settings', { method: 'PATCH', body: f });
  const now = ((await cf('/accounts/' + account + '/workers/scripts/' + encodeURIComponent(worker) + '/settings')).bindings || []).map((b) => b.name), gone = cur.filter((b) => !now.includes(b.name));
  if (gone.length || !now.includes('CARDBOX')) throw new Error('Bindings after the change on ' + worker + ': ' + now.join(', ') + (gone.length ? '. MISSING: ' + gone.map((b) => b.name).join(', ') : ''));
  return true;
}
async function rehearse() {
  const t = name + '-rehearsal', path = '/accounts/' + account + '/workers/scripts/' + encodeURIComponent(t), word = 'w' + Math.random().toString(36).slice(2);
  if ((await cf('/accounts/' + account + '/workers/scripts')).some((s) => s.id === t)) throw new Error('A Worker called ' + t + ' is already there. Nothing was changed.');
  const src = `export class CardStore { constructor(s) { this.s = s.storage; } async fetch() { const n = ((await this.s.get('n')) || 0) + 1; await this.s.put('n', n); return Response.json({ n }); } }
export default { async fetch(q, env) { const n = env.CARDBOX ? (await (await env.CARDBOX.get(env.CARDBOX.idFromName('a')).fetch('https://x/')).json()).n : 0; return Response.json({ same: env.S === env.P && !!env.S, n }); } };`;
  const f = new FormData(); f.append('metadata', new Blob([JSON.stringify({ main_module: 'w.js', compatibility_date: '2025-10-08', bindings: [{ type: 'secret_text', name: 'S', text: word }, { type: 'plain_text', name: 'P', text: word }] })], { type: 'application/json' }));
  f.append('w.js', new Blob([src], { type: 'application/javascript+module' }), 'w.js');
  await cf(path, { method: 'PUT', body: f });
  try {
    await addCardbox(t);
    await cf(path + '/subdomain', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: true }) });
    const sub = (await cf('/accounts/' + account + '/workers/subdomain')).subdomain; let last = '';
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const o = await fetch('https://' + t + '.' + sub + '.workers.dev/').then((r) => r.json()).catch((e) => { last = e.message; return null; });
      if (o) { last = JSON.stringify(o); if (o.n > 1 && o.same) return; }
    }
    throw new Error('The rehearsal Worker never showed its secret and its storage together (' + last + ').');
  } finally { await cf(path + '?force=true', { method: 'DELETE' }).catch((e) => console.log('⚠ Could not delete ' + t + ': ' + e.message)); }
}
if (!before.some((b) => /:CARDBOX$/.test(b)) && /export class CardStore\b/.test(code)) {
  console.log('🗄 Adding the cards\' storage (CARDBOX). Rehearsing on a throwaway Worker first…');
  await rehearse(); console.log('✅ Rehearsal passed: secrets kept, storage counts.');
  await addCardbox(name); console.log('✅ CARDBOX is on.');
}

const after = await names();
const lost = before.filter((b) => after.indexOf(b) < 0);
if (lost.length) { console.error('❌ Bindings missing after the upload: ' + lost.join(', ') + '. Re-add them in Cloudflare → the Worker → Settings → Bindings.'); process.exit(1); }
console.log('✅ All ' + after.length + ' bindings still there. The bot is live.');
