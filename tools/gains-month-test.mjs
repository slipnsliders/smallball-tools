// 🗓 Gains & Loss Factory, 14 days and Month (RiP's ask on Discord, Dec 29 2026). The record keeping first (day sums of what falls off the
// snapshot list: nothing lost, nothing counted twice, small), then the buttons on your club's 📜 Training log: computer, phone, iPad.
// usage: node tools/gains-month-test.mjs [--ext=folder] [--shots=folder] [--logic] [--computer] [--mobile]
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
const ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), shots = arg("shots"), chrome = "/usr/bin/google-chrome", kit = fs.readFileSync(path.join(ext, "kit.js"), "utf8");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x).slice(0, 500))); if (!c) fail++; };
const { skDays, skTrim } = new Function(kit.slice(kit.indexOf("  const SKD_KEEP ="), kit.indexOf("  function tpLog(team, d) {")) + "return { skDays, skTrim };")();
const DAY = 864e5, NOW = Date.now(), ME = 101, NM = ["Bridget Bishop", "Sarah Good", "Betty Parris", "Samuel Sewall", "John Willard", "Ann Putnam Jr", "Giles Corey", "Abigail Williams", "Martha Corey", "William Stoughton", "Tituba", "Cotton Mather"];
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
// a club played for `days`, read `perDay` times a day: what the kit would have stored, and every single rise and drop
function play(days, perDay) {
  const cur = Object.fromEntries(NM.map((_, i) => [ME * 100 + i, [40, 40, 30, 60, 40, 40, 40]])), L = { sessions: [] }, steps = []; let last = null;
  for (let i = days * perDay; i >= 0; i--) { const at = Math.round(NOW - 6e4 - i * DAY / perDay), before = JSON.parse(JSON.stringify(cur)), st = { at, g: 0, l: 0 };
    if (last) for (const id of Object.keys(cur)) { if (rnd() < 0.5) { const n = 1 + Math.floor(rnd() * 2); if (cur[id][2] + n < 99) { cur[id][2] += n; st.g += n; } } if (rnd() < 0.2 && cur[id][3] > 5) { cur[id][3]--; st.l++; } if (rnd() < 0.1 && cur[id][2] > 5) { cur[id][4]--; st.l++; cur[id][5]++; st.g++; } }
    const sk = JSON.parse(JSON.stringify(cur)); steps.push({ ...st, from: last }); if (last) L.sessions = L.sessions.concat({ from: last, to: at, at, before, after: sk, spent: {}, total: 0 }).slice(-40); last = at;
    (L.skh || (L.skh = [])).push({ at, sk }); skTrim(L, at); }
  return { L, steps, cur };
}
const total = (L, start) => { const D = skDays(L, NOW), end = D.length ? D[D.length - 1].t : 0, K = L.skh.filter((k) => k.at >= end); let g = 0, l = 0;
  for (const e of D) if (e.t > start) for (const m of Object.values(e.m)) for (const [k, n] of Object.entries(m)) +k < 7 ? (g += n) : (l += n);
  for (let i = 1; i < K.length; i++) for (const id of Object.keys(K[i].sk)) K[i].sk[id].forEach((v, j) => { const n = v - K[i - 1].sk[id][j]; n > 0 ? (g += n) : (l -= n); }); return { g, l }; };
const truth = (S, from) => S.filter((s) => s.from != null && s.from >= from - 1).reduce((a, s) => ({ g: a.g + s.g, l: a.l + s.l }), { g: 0, l: 0 });
for (const [n, perDay] of [["read 4 times a day", 4], ["read 30 times a day", 30]]) {
  const { L, steps } = play(40, perDay), first = L.skd[0].f, a = total(L, 0), b = truth(steps, first), kb = JSON.stringify(L.skd).length;
  ok(L.skh.length <= 150 && L.skh[0].at >= NOW - 16 * DAY, n + ": the snapshot list stays 150 at most, 15 days at most", L.skh.length);
  ok(first < NOW - 30 * DAY && first > NOW - 34 * DAY, n + ": the records reach back over a month and no further", (NOW - first) / DAY);
  ok(a.g === b.g && a.l === b.l && a.g > 100 && a.l > 20, n + ": every rise and drop is there once", [a, b]);
  ok(kb < 40000, n + ": the day sums are small (" + (kb / 1000).toFixed(1) + " KB, the snapshots " + (JSON.stringify(L.skh).length / 1000).toFixed(0) + " KB)");
  // an open tab with an older kit: its snapshots are joined back in, older ones included
  const M = JSON.parse(JSON.stringify(L)); M.skh = [{ at: L.skh[0].at - 5 * DAY, sk: L.skh[0].sk }, { at: L.skh[0].at - DAY, sk: L.skh[3].sk }, ...M.skh]; const c = total(M, 0); skTrim(M, NOW); const d = total(M, 0);
  ok(c.g === a.g && c.l === a.l && d.g === a.g && d.l === a.l, n + ": old snapshots that come back aren't counted twice", [a, c, d]);
}
{ // the kit as it is today, before this version: 15 days of snapshots, sessions once a day going back further
  const { L, steps } = play(38, 1), old = { sessions: L.sessions, skh: null }, S = L.sessions; old.skh = S.filter((s) => s.to > NOW - 15 * DAY).map((s) => ({ at: s.to, sk: s.after }));
  const a = total(old, 0), f = skDays(old, NOW)[0].f, b = truth(steps, f); ok(f < NOW - 30 * DAY && a.g === b.g && a.l === b.l, "first time: the older weeks come from the training sessions", [(NOW - f) / DAY, a, b]);
  ok(old.skd === undefined, "only looking changes nothing"); ok(skDays({ sessions: [] }, NOW).length === 0, "a brand-new club is fine"); }
const men = (cur) => NM.map((name, i) => { const id = ME * 100 + i, s = cur[id], o = { slot: i, player_id: id, name, position: ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"][i] || null, bats: i < 9 ? i : null, overall: 5, pose: "stance", skin: 0, mood: 80, tp: 50, season: {}, career: {} }; ["pitch_skill", "catch_skill", "pass_power", "run_speed", "swing_skill", "swing_power", "contact_odds"].forEach((k, q) => { o[k] = s[q]; }); return o; });
export const full = play(40, 8), short = play(9, 4);
let NOWSK = full.cur;
const prof = () => ({ team_id: ME, name: "Salem Village", mine: true, league_id: 0, season: 487, star10: 7, stars: 66, hat: 1, uni: 2, career_wins: 60, career_games: 100, founded_on: "2025-01-01", owner_id: 5, owner_nick: "Pat", record: [], roster: men(NOWSK), games: [], history: [], batting_order: [0, 1, 2, 3, 4, 5, 6, 7, 8], field_pos: [0, 1, 2, 3, 4, 5, 6, 7, 8], team_tp: 50, team_tp_max: 1200, parks: [], inventory: { tickets: [], unlocks: [] }, title_seasons: [], owners: [], trained: {}, last_trained_at: new Date(NOW - DAY).toISOString(), server_time: new Date().toISOString() });
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SmallBall</title><style>td,th{padding:4px 8px}.nm,.card,.chip{padding:20px;background:#fff}</style></head><body><header class="top"><nav id="nav" class="main"><a href="#/">Home</a></nav><select id="who-team"><option value="101">Salem Village</option></select></header><main id="view" class="wrap"></main>
<script>async function go(){const m=location.hash.match(/team\\/(\\d+)/),v=document.getElementById("view");if(!m){v.innerHTML="<h1>SmallBall</h1>";return}const t=await(await fetch("/teams/"+m[1]+"/profile")).json();
v.innerHTML='<div class="teamhead"><div><h1>'+t.name+'</h1><div class="facts"></div></div><div class="th-side"><div class="th-btns"></div></div></div><h2 class="sec">The squad</h2><div class="scroll"><table class="t squad"><thead><tr><th></th><th>Pos</th><th>Bats</th><th>Name</th><th class="sortable">Overall</th></tr></thead><tbody>'+t.roster.map(m=>'<tr class="man" data-pid="'+m.player_id+'"><td></td><td>'+(m.position||"bench")+"</td><td></td><td><b>"+m.name+'</b></td><td data-v="5"><span class="stars" title="5 stars">★</span></td></tr>').join("")+'</tbody></table></div>'}addEventListener("hashchange",go);go()</script></body></html>`;
const route = (r) => { const u = new URL(r.request().url()), j = (d) => r.fulfill({ contentType: "application/json", body: JSON.stringify(d) });
  if (u.protocol === "chrome-extension:") return r.continue(); if (u.host !== "play.smallball.com") return r.fulfill({ status: 404, body: "" });
  if (u.pathname === "/account/me") return j({ account: { id: 5, nick: "Tester", email: "" }, teams: [{ team_id: ME, name: "Salem Village", star10: 7 }] });
  if (/^\/teams\/\d+\/profile$/.test(u.pathname)) return j(prof()); if (u.pathname === "/games/all") return j({ rows: [], more: false });
  if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: PAGE }); return r.fulfill({ status: 404, contentType: "application/json", body: "{}" }); };
const seed = (L) => { for (const [a, b] of Object.entries({ "sbx-tour-v1": "1", "sbx-start": "sb", "sbx-tnpromo-at": String(Date.now()), "sbx-popmode": "grumpy", "sbx-lf-mode": "both", "sbx-lf-days": "7", "sbx-own-clubs": "[101]", "sbx-tplog-v1": JSON.stringify({ 101: L }) })) localStorage.setItem(a, b); };
const read = (p) => p.evaluate(() => { const c = document.querySelector("#sbx-recap .trd.lf"), rg = [...c.querySelectorAll(".rg")].pop(), n = (i) => +c.querySelectorAll(".lfk b")[i].textContent.replace("−", "-"), w = c.getBoundingClientRect(), bs = [...rg.children].map((b) => b.getBoundingClientRect());
  return { btn: [...rg.children].map((b) => b.textContent).join("|"), on: (rg.querySelector(".on") || {}).textContent, g: n(0), l: -n(1), notes: [...c.querySelectorAll(".ft")].map((x) => x.textContent), out: bs.some((b) => b.right > Math.min(w.right, innerWidth) + 1 || b.left < 0), rows: new Set(bs.map((b) => Math.round(b.top))).size, wide: Math.max(c.scrollWidth - c.clientWidth, w.right - innerWidth) }; });
async function one(p, name, load, H, tag) {
  NOWSK = H.cur; await load("/#/team/101"); await p.waitForSelector("[data-atlog]", { state: "attached", timeout: 15000 }); await p.waitForTimeout(1000);
  for (let i = 0; i < 16 && !(await p.$("#sbx-recap .trd.lf")); i++) { if (i === 0 || i === 8) await p.evaluate(() => document.querySelector("[data-atlog]").click()); await p.waitForTimeout(400); }   // the club page's own 📜 Training log button
  if (!(await p.$("#sbx-recap .trd.lf"))) return ok(false, name + ": the Training log opens");
  const was = {}; for (const [d, t] of [["7", "7 days"], ["14", "14 days"], ["30", "Month"]]) { await p.click(`#sbx-recap [data-lfd="${d}"]`); await p.waitForTimeout(300); const s = await read(p); was[d] = s;
    ok(s.btn === "24 h|3 days|7 days|14 days|Month" && s.on === t, `${name}: ${t} is there and lights up`, s); ok(!s.out && s.wide <= 1, `${name}: ${t} fits (${s.rows} row)`, s);
    if (shots) await (await p.$("#sbx-recap .trd.lf")).screenshot({ path: path.join(shots, `${name}-${tag}-${d}.png`) }); }
  return was;
}
async function all(p, name, load, put) {
  await put(full.L); let w = await one(p, name, load, full, "full"); if (!w) return;
  for (const d of [7, 14, 30]) { const lo = truth(full.steps, NOW - (d - 0.6) * DAY), hi = truth(full.steps, NOW - (d + 0.8) * DAY), s = w[d]; ok(s.g >= lo.g && s.g <= hi.g && s.l >= lo.l && s.l <= hi.l, `${name}: ${d} days adds up (+${s.g} −${s.l})`, [lo, s, hi]); ok(s.notes.length === 1, `${name}: ${d} days, nothing missing to tell about`, s.notes); }
  await put(short.L); w = await one(p, name, load, short, "short"); if (!w) return; const t = truth(short.steps, 0);
  ok(w[30].g === t.g && w[30].l === t.l && w[7].notes.length === 1, `${name}: 9 days of records, Month shows all 9`, [t, w[30]]); ok(/isn't a whole month yet/.test(w[30].notes[0]) && /14 days yet/.test(w[14].notes[0]), `${name}: and says since when, and the day it's whole`, w[30].notes); console.log("       " + w[30].notes[0]);
}
if (!process.argv.includes("--logic")) {
if (!process.argv.includes("--mobile")) { const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckgm-")), { executablePath: chrome, headless: true, viewport: { width: 1360, height: 900 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
  await ctx.route("**/*", route); const errs = [], p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
  // the kit moves the records to its own database: clear that first, then hand them over in page storage
  const put = async (L) => { await p.goto("https://play.smallball.com/robots.txt"); await p.evaluate(async () => { localStorage.clear(); await new Promise((r) => { const q = indexedDB.open("sbx-kit-save", 1); q.onupgradeneeded = () => q.result.createObjectStore("s"); q.onsuccess = () => { const t = q.result.transaction("s", "readwrite"); t.objectStore("s").clear(); t.oncomplete = () => { q.result.close(); r(); }; }; q.onerror = r; }); }); await p.evaluate(seed, L); };
  await all(p, "computer", async (u) => { await p.goto("https://play.smallball.com" + u); }, put); ok(!errs.length, "computer: no page errors", errs); await ctx.close(); }
if (!process.argv.includes("--computer")) { const b = await pw.chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  for (const [name, dev, f] of [["phone", "iPhone 13", "phone/SmallBall-Club-Kit.user.js"], ["ipad", "iPad Pro 11", "ipad/SmallBall-Club-Kit-iPad.user.js"]]) { const d = pw.devices[dev], code = fs.readFileSync(path.join(root, "club-kit", f), "utf8"), errs = []; let ctx, p;
    await all({ click: (...a) => p.click(...a), evaluate: (...a) => p.evaluate(...a), $: (...a) => p.$(...a), waitForSelector: (...a) => p.waitForSelector(...a), waitForTimeout: (...a) => p.waitForTimeout(...a) }, name, async (u) => { await p.goto("https://play.smallball.com" + u); await p.addScriptTag({ content: code }); },
      async (L) => { if (ctx) await ctx.close(); ctx = await b.newContext({ ...d, userAgent: d.userAgent.replace(/Chrome\/[\d.]+ /, "") }); await ctx.route("**/*", route); p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 200))); await p.goto("https://play.smallball.com/robots.txt"); await p.evaluate(seed, L); });
    ok(!errs.length, name + ": no page errors", errs); await ctx.close(); } await b.close(); }
}
console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
