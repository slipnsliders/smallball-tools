// 🎁 Ripping your own packs on the Rip Dashboard (docs/rips/rip.mjs, the Rip page in a panel): the real pages, bot and relay with fake
// storage, clock set to Christmas Eve. Sign in, rip, close half way and come back, the pack lands in the feed, old links and practice.
// Needs Playwright + Chrome. Run from the repo root: node tools/rip-here-test.mjs [screenshot folder]   (ONLY=computer|phone)
import fs from "fs"; import os from "os"; import path from "path"; import { createRequire } from "module"; import { pathToFileURL } from "url";
const D0 = Date, off = D0.parse("2026-12-25T00:05:00Z") - D0.now();
globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(D0.now() + off); } static now() { return D0.now() + off; } };
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "rippage-")), rq = createRequire(import.meta.url);
let pw; for (const m of ["playwright", "/opt/node-tools/node_modules/playwright-core"]) try { pw = pw || rq(m); } catch { /* next */ }
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rips-")), "relay.mjs");
fs.writeFileSync(f, fs.readFileSync("sbsn-live/worker.js", "utf8").replace("import { DurableObject } from 'cloudflare:workers';", "class DurableObject { constructor(c, e) { this.ctx = c; this.env = e; } }"));
const { default: BOT } = await import("../discord-bot/worker.js"), { SbsnLive, default: RELAY } = await import(pathToFileURL(f).href);
const kv = { "cards:party": JSON.stringify({ at: Date.now() - 300000 }) }, KV = { get: async (k) => kv[k] ?? null, put: async (k, v) => { kv[k] = v; }, list: async ({ prefix }) => ({ keys: Object.keys(kv).filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) };
const cnt = {}, take = (p) => Array.isArray(p.takes) ? { ok: true, starts: p.takes.map((x) => take(x).start) } : ((cnt[p.key] ||= p.floor || 0), p.max && cnt[p.key] + (p.n || 1) > p.max ? { ok: true, start: 0 } : (cnt[p.key] += p.n || 1, { ok: true, start: cnt[p.key] - (p.n || 1) + 1 }));
globalThis.fetch = async (u, o) => { u = String(u); const m = u.match(/(?:docs|smallball-tools|smallball\.club)\/((?:cards|hill|tournaments|t|realstats)\/[^?]+)/);
  if (m) return fs.existsSync("docs/" + m[1]) ? new Response(fs.readFileSync("docs/" + m[1])) : new Response("", { status: 404 });
  if (u.includes("gql.twitch.tv")) return Response.json({ data: { user: null } }); if (!o || !o.body) return new Response("", { status: 404 });
  const b = JSON.parse(o.body); if (b.via === "cardtake") return Response.json(take(b)); if (b.do === "login") return Response.json({ ok: true }); if (b.do === "verify") return Response.json(b.code === "123456" ? { ok: true, email: b.email, k: "goodkey123" } : { ok: false, error: "no" }); return Response.json(b.k === "goodkey123" ? { ok: true, email: b.email, clubs: ["1008"] } : { ok: false, error: "no" }); };
globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const benv = { CLANS: KV, TOURNEY_URL: "https://tc.test/", SHARED_SECRET: "s" }, objs = {}, env = { SBSN_KEY: "sk" }, wait = { waitUntil() {} };
const store = () => { const M = new Map(), g = { M, get: async (k) => structuredClone(M.get(k)), put: async (k, v) => { M.set(k, structuredClone(v)); }, delete: async (k) => { for (const x of [].concat(k)) M.delete(x); },
  list: async ({ prefix = "", limit = 1e9, reverse, end } = {}) => { let K = [...M.keys()].filter((k) => k.startsWith(prefix) && (!end || k < end)).sort(); if (reverse) K.reverse(); return new Map(K.slice(0, limit).map((k) => [k, structuredClone(M.get(k))])); } }; g.transaction = (fn) => fn(g); return g; };
env.BOT = { fetch: (u, o) => BOT.fetch(new Request(u, o), benv, wait) };
env.LIVE = { idFromName: (n) => n, get: (n) => { const O = objs[n] = objs[n] || new SbsnLive({ storage: store() }, env); return { fetch: (u, o) => O.fetch(new Request(u, o)) }; } };
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const b = await pw.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? {} : { executablePath: "/usr/bin/google-chrome" });
async function run(name, opt, who) {
const ctx = await b.newContext(opt);
await ctx.addInitScript(`{const D=Date,off=${off};globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}}}`);
await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()); try {
  if (u.host === "smallball.club") { let p = "docs" + decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html"; return fs.existsSync(p) ? r.fulfill({ body: fs.readFileSync(p), contentType: T[p.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); }
  const W = /^sbsn-live/.test(u.host) ? [RELAY, env] : /workers\.dev$/.test(u.host) ? [BOT, benv] : null; if (!W) return r.fulfill({ status: 404, body: "", headers: cors });
  if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
  const a = await W[0].fetch(new Request(u.href, q.method() === "POST" ? { method: "POST", body: q.postData(), headers: { "cf-connecting-ip": "1.1.1.1" } } : {}), W[1], wait); return r.fulfill({ status: a.status, body: Buffer.from(await a.arrayBuffer()), headers: { ...Object.fromEntries(a.headers), ...cors } });
} catch (e) { console.log("route", u.href, e.message); return r.fulfill({ status: 500, body: "{}", headers: cors }); } });
const feed = async () => (await RELAY.fetch(new Request("https://r.test/rips"), env, wait)).json(), until = async (fn, ms = 40000) => { for (let i = 0; i < ms / 500; i++) { const x = await fn(); if (x) return x; await new Promise((r) => setTimeout(r, 500)); } return null; };
const n = name + ": ", p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(12000);
const shot = (x) => p.screenshot({ path: `${OUT}/here-${name}-${x}.png` }), inside = () => p.evaluate(() => innerWidth >= document.documentElement.scrollWidth);
// 1. somebody new: the button opens the packs on this page, sign in there, pick a pack
await p.goto("https://smallball.club/rips/"); const F = p.frameLocator("#rip iframe"); ok(!(await p.isVisible("#rip")), n + "closed until you ask for it"); await shot("0-page");
await p.click(".rd-go a >> nth=0"); await F.locator("#mineX input").first().waitFor(); ok(/\/rips\/\?rip#mine$/.test(p.url()) && await p.isVisible("#rip"), n + "Rip my packs opens on the dashboard, address " + p.url().split("club")[1]);
ok(!(await F.locator("h1").isVisible()) && await inside(), n + "no second title, nothing runs off the side"); ok(await p.waitForFunction(() => { const r = document.querySelector("#rip").getBoundingClientRect(); return r.top >= 0 && r.top < 120 && r.bottom <= innerHeight + 5; }, null, { timeout: 6000 }).then(() => true, () => false), n + "the whole panel fits the window"); await shot("1-signin");
await F.locator("#mineX input").first().fill(who); await F.locator("#mineX button").first().click(); await F.locator('#mineX input[inputmode="numeric"], #mineX input[autocomplete="one-time-code"]').first().fill("123456"); await F.locator("#mineX button").first().click();
await F.locator("button[data-x]").first().waitFor(); ok((await p.evaluate(() => localStorage.getItem("sbx-alerts-me"))).includes(who), n + "signed in once for the whole site"); await shot("2-packs");
await F.locator("button[data-x]").first().click(); await F.locator("#pk").click(); await F.locator("#deck").waitFor(); const flip = async (max) => { for (let i = 0; i < max && await F.locator("#btns").isHidden() && await F.locator("#sbxDone").isHidden(); i++) { await F.locator("body").evaluate(() => { const d = document.querySelector("#deck"); if (d && !d.dataset.busy) d.click(); }); await p.waitForTimeout(300); } };
// 2. half way: close it, look around, come back to the same pack
await flip(8); const half = await F.locator("#binder .slot").count(); await shot("3-ripping"); await p.click("#rip .rd-rb button"); ok(!(await p.isVisible("#rip")) && p.url().endsWith("/rips/") && await inside(), n + "closed half way, back on the dashboard"); ok(!(await feed()).packs.some((x) => x.at && x.who === name), n + "an unfinished pack stays out of the feed");
await p.click(".rd-go a >> nth=0"); await p.waitForTimeout(700); const now = await F.locator("#binder .slot").count(); ok(half > 0 && now >= half && await F.locator("#deck").isVisible() && await F.locator("#btns").isHidden(), `${n}the half-opened pack is still there (${half} cards flipped)`);
ok(await F.locator("#deck").evaluate((d) => { const r = d.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), n + "and it's what you see");
await flip(80); ok(await F.locator("#btns").isVisible() || await F.locator("#sbxDone").isVisible(), n + "ripped to the last card (finish box shows)"); await p.waitForSelector("#rip .rd-rb button.done"); await shot("4-done");
// 3. it lands in the feed on the same page
await until(async () => (await feed()).packs.length); await p.click("#rip .rd-rb button"); ok(await p.waitForFunction(() => /Also in the pack|just now/.test(document.querySelector("#hero").textContent), null, { timeout: 20000 }).then(() => true, () => false), n + "your pack lands in the feed on the same page"); await shot("5-feed");
// 3b. a pack left half way by closing the page: every card is in the binder, and it reaches the feed on a later visit
{ await p.goto("https://smallball.club/rips/?rip"); const G = F.locator("button[data-leg]"); await G.waitFor(); const n0 = (await feed()).packs.length, mineN = () => F.locator("body").evaluate(async () => { const m = JSON.parse(localStorage.getItem("sbx-alerts-me")); const o = await (await fetch("https://smallball-bot.bamafan425.workers.dev/cards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "me", email: m.e, k: m.k }) })).json(); return o.cards.length; }), c0 = await mineN();
  await G.click(); await F.locator("#pk").click(); await F.locator("#deck .fl.up").waitFor(); const half = await p.evaluate(() => JSON.parse(localStorage.getItem("sbx-rip-half") || "[]")); ok(half.length === 1 && half[0].src === "leg", n + "a pack being opened is noted, a finished one isn't");
  await p.reload(); await F.locator("#mineX .xmas").waitFor(); ok(await mineN() >= c0 + half[0].cards.length, n + "page reloaded half way: every card of that pack is in the binder"); await p.waitForTimeout(600); ok((await feed()).packs.length === n0, n + "and it isn't in the feed yet");
  await p.evaluate(() => { const L = JSON.parse(localStorage.getItem("sbx-rip-half")); L[0].at -= 11 * 60000; localStorage.setItem("sbx-rip-half", JSON.stringify(L)); }); await p.reload(); await F.locator("#mineX .xmas").waitFor();
  ok(await until(async () => (await feed()).packs.length === n0 + 1, 15000) && await p.waitForFunction(() => JSON.parse(localStorage.getItem("sbx-rip-half")).length === 0).then(() => true, () => false), n + "ten minutes on, it reaches the feed once"); await p.goto("https://smallball.club/rips/"); }
// 4. back button, binder, links elsewhere on the page
await p.click(".rd-go a >> nth=1"); await p.waitForTimeout(800); ok(await F.locator("#book").evaluate((d) => { const r = d.getBoundingClientRect(); return r.height > 50 && r.top < innerHeight && r.bottom > 0; }), n + "My binder opens at the binder"); await shot("6-binder"); await p.goBack(); ok(!(await p.isVisible("#rip")), n + "the back button closes it");
await p.locator("#sbc-cards a", { hasText: "Rip" }).first().click(); ok(await p.isVisible("#rip") && /\/rips\//.test(p.url()), n + "the cards bar's Rip button opens it too");
const top = await F.locator('a[href*="trade/"]').first().evaluate((a) => { a.addEventListener("click", (e) => e.preventDefault()); a.click(); return a.target; }); ok(top === "_top", n + "a link to another page leaves the panel");
// 5. old addresses, handed over whole
const old = async (u) => { await p.goto("https://smallball.club" + u); if (/\/cards\/open/.test(p.url())) await p.waitForURL(/\/rips\//).catch(() => {}); };
await old("/cards/open/#1064"); ok(await F.locator(".pk-club").waitFor().then(() => true, () => false), n + "a club link shows that club's pack");
const id = await p.evaluate(async (e) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("cards|" + e)))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 12), who);
await old("/cards/open/#b" + id); ok(await F.locator("body").evaluate(async () => { for (let i = 0; i < 30; i++) { if (document.querySelectorAll(".slot").length) return true; await new Promise((r) => setTimeout(r, 300)); } return false; }), n + "a shared binder link shows the binder");
await old("/cards/open/?practice&s=2"); await F.locator("#prSkip").waitFor(); await F.locator("#pv a").first().click(); await p.waitForTimeout(1500); ok(await F.locator("#prSkip").isVisible() && await F.locator("html.in-rips").count() === 1 && p.frames().length < 5, n + "practice works, and another practice owner stays in the panel"); ok(await p.locator("#rip iframe").count() === 1 && await F.locator("#rip").count() === 0, n + "never a dashboard inside the dashboard"); await shot("7-practice");
ok(!errs.length, n + "no page errors " + errs.join(" | ").slice(0, 300)); await ctx.close();
}
const O = process.env.ONLY;
if (O !== "phone") await run("computer", { viewport: { width: 1366, height: 860 } }, "ann@example.com");
if (O !== "computer") await run("phone", { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }, "bob@example.com");
await b.close(); console.log(fails ? "\n" + fails + " failed" : "\nAll good · pictures in " + OUT); process.exit(fails ? 1 : 0);
