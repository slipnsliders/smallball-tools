// 📺 Rip Party days: the Community Channel page is the Rip Dashboard with the game small beside it, until RIP_END; then the channel is as it was.
// usage: node tools/rip-channel-test.mjs [kit folder]     phone / iPad: node tools/rip-channel-test.mjs --phone file.user.js | --ipad file.user.js     (SHOTS=<folder> saves pictures)
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2), dev = /^--(phone|ipad)$/.test(args[0] || "") ? args.shift().slice(2) : "";
const src = path.resolve(args[0] || path.join(root, "club-kit/extension")), SH = process.env.SHOTS, exe = "/usr/bin/google-chrome";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const css = "<style>body{margin:0;background:#123;font:16px serif}html,body{overflow-x:hidden}button{background:#fff;color:#111;border:2px solid #333;padding:10px}a{color:#00f}.stage-wrap{position:relative;width:100%;aspect-ratio:1160/730;background:#264}</style>", head = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title>${css}</head><body>`;
const HOME = head + '<div id="app"><header class="top"><nav id="nav"><a href="#/">Home</a></nav></header><main id="view">stand-in page</main></div></body></html>';
const GAME = head + '<div class="stage-col"><div class="stage-wrap"><canvas></canvas><div class="sb" aria-label="Scoreboard"><div class="sb-time">▲3</div><div class="sb-bso"></div><div class="sb-line"><table><tr><th></th><th>1</th><th class="r">R</th></tr><tr><th>Mudcats</th><td>1</td><td class="r">1</td></tr><tr><th>Aces</th><td>0</td><td class="r">0</td></tr></table></div></div></div></div></body></html>';
const MIME = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp" }, cors = { "access-control-allow-origin": "*" };
const P = JSON.parse(fs.readFileSync(path.join(root, "docs/cards/packs/486/1064.json"))), t0 = Date.now(); let mint = 1;
const card = (i, x) => ({ ...P.men[i % P.men.length], b: undefined, club: P.club, ed: "xmas", season: 486, mint: mint++, at: new Date(t0).toISOString(), ...x });
const packs = Array.from({ length: 14 }, (_, k) => ({ id: "aaaaaaaaaaaa-" + k, at: t0 - (k + 1) * 60000, src: "xmas", no: 1 + (k % 5), n: 12, club: { t: P.club.t, n: P.club.n }, who: ["Sample Sam", "Test Tina", "Cal"][k % 3], rx: {}, cards: Array.from({ length: 12 }, (_, i) => card(i + k, i ? {} : { par: "holo" })) }));
const rips = { ok: true, now: t0, packs, big: [{ id: "b1", at: t0, who: "Cal", card: card(3, { par: "one", one: 1 }) }], show: [], lines: [], tot: { packs: 1234, cards: 9000, people: 40, gold: 9, holo: 80, one: 2 } };
const move = (code, over) => { const out = code.replace(/const RIP_END = [^,]+(?:,[^,]+){3}\)/, "const RIP_END = " + (Date.now() + (over ? -36e5 : 36e5))); if (out === code) throw new Error("no RIP_END in the kit"); return out; };
async function run(name, { over, off }) {
  let ctx, close, inject = async () => {};
  if (dev) { const br = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--no-sandbox", "--disable-site-isolation-trials", "--disable-features=IsolateOrigins,site-per-process"] }); ctx = await br.newContext({ ...pw.devices[dev === "phone" ? "iPhone 13" : "iPad Pro 11 landscape"] }); close = () => br.close(); const code = move(fs.readFileSync(src, "utf8"), over); inject = (p) => p.addScriptTag({ content: code }); }
  else { const X = fs.mkdtempSync(path.join(os.tmpdir(), "rchx-")); fs.cpSync(src, X, { recursive: true }); const k = path.join(X, "kit.js"); fs.writeFileSync(k, move(fs.readFileSync(k, "utf8"), over));
    ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "rchp-")), { executablePath: exe, headless: true, viewport: { width: 1400, height: 900 }, args: [`--disable-extensions-except=${X}`, `--load-extension=${X}`, "--no-sandbox"] }); close = async () => { await ctx.close(); fs.rmSync(X, { recursive: true, force: true }); }; }
  const opened = [];
  await ctx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()), J = (json) => r.fulfill({ json, headers: cors }); if (u.protocol === "chrome-extension:") return r.continue();
    if (u.host === "smallball.club") { let f = path.join(root, "docs", decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ contentType: MIME[path.extname(f)] || "text/plain", body: fs.readFileSync(f), headers: cors }) : r.fulfill({ status: 404, body: "" }); }
    if (u.pathname === "/rips") return J({ ...rips, now: Date.now() }); if (u.pathname === "/cards/party") return J({ ok: true, on: true, at: 1, end: Date.now() + 864e5, now: Date.now() });
    if (u.pathname === "/grabs") return J({ ok: true, now: Date.now(), on: true, off: false, every: 14, cap: 3, next: Date.now() + 3e5, cur: { id: "g1", no: 1, at: t0, open: t0, ends: t0 + 84e4, cards: Array.from({ length: 6 }, (_, i) => card(i + 40)), got: [] } });
    if (u.pathname === "/trade") return J({ ok: true, now: t0, names: {}, list: [], done: [], posts: [] }); if (/workers\.dev$/.test(u.host) && u.pathname === "/channel") return J({ pick: { id: 5, away: "Mudcats", home: "Aces", live: 0, start: Date.now() - 6e4, t0: Date.now() - 6e4, until: Date.now() + 24e5 } });
    if (u.host === "play.smallball.com") return q.resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: /training/.test(u.pathname) ? GAME : HOME }) : /\/games\/all/.test(u.pathname) ? J({ rows: [] }) : /\/games\/5$/.test(u.pathname) ? J({ id: 5, park_id: 1 }) : J({});
    return /fonts\.g/.test(u.host) ? r.continue().catch(() => {}) : r.abort(); });
  await ctx.addInitScript((off) => { try { if (location.host !== "play.smallball.com") return; ["sbx-tour-v1", "sbx-xmas-2026", "sbx-chan-chat-v2", "sbx-cards-party3", "sbx-dt-sale", "sbx-grumpy-ad"].forEach((k) => localStorage.setItem(k, "1")); localStorage.setItem("sbx-pops", JSON.stringify({ mute: ["mykit", "new", "tnp", "want", "ssty", "pgt", "cfb", "clan", "logo", "sky", "xmas", "cardask", "cards", "cardfree", "dtsale", "bb"] })); localStorage.setItem("sbx-seen-version", "99.0.0"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); localStorage.setItem("sbx-store-move", JSON.stringify({ snooze: Date.now() + 864e8 })); localStorage.setItem("sbx-features", JSON.stringify(off ? { cardmsg: false, sbsn: false } : { sbsn: false })); } catch (_) {} }, off);
  const p = await ctx.newPage(), errs = [], n = name + (dev ? " (" + dev + ")" : "") + ": "; p.on("pageerror", (e) => errs.push(e.message)); ctx.on("page", (x) => opened.push(x));
  const see = () => p.evaluate(() => { const g = (q) => { const e = document.querySelector("#sbx-chpage " + q); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(Math.round); }; return { dash: g(".ch-dash iframe"), v: g("[data-v]"), chat: g(".ch-c"), pt: g('[data-cm="pt"]'), own: g(".ch-own"), wide: document.documentElement.scrollWidth <= innerWidth + 1, w: innerWidth }; });
  try {
    await p.goto("https://play.smallball.com/#/sbsn"); await inject(p); await p.waitForSelector("#sbx-chpage .ch-c", { timeout: 25000 }); await p.waitForTimeout(3500); const s = await see();
    if (over || off) ok(!s.dash && s.v && (dev || s.v[2] > 600) && s.pt, n + "the channel as it was: big game, Party tab, no dashboard", s);
    else {
      ok(s.dash && s.v && s.dash[2] * s.dash[3] > 2 * s.v[2] * s.v[3] && s.dash[3] >= 460, n + `the dashboard is the big part (${s.dash}) and the game is small (${s.v})`, s);
      ok(s.chat && s.own && !s.pt && s.wide, n + "the chat is there, no second Party tab, nothing too wide", s);
      const cross = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]; ok(!cross(s.dash, s.v) && !cross(s.dash, s.chat) && !cross(s.v, s.chat), n + "nothing sits on anything else", s);
      const f = p.frameLocator("#sbx-chpage .ch-dash iframe"); await f.locator("#hero h2").filter({ hasText: "Sample Sam" }).waitFor({ timeout: 15000 }); ok(true, n + "the newest pack shows");
      ok(!(await f.locator("#sbk-bar").isVisible()) && !(await f.locator("#tv").isVisible()), n + "no second site bar or stream box in it");
      if (SH) { await p.waitForTimeout(1500); await p.screenshot({ path: `${SH}/ripchan-${dev || "computer"}.png` }); }
      const tab = async (q, re, what) => { const k = opened.length; await f.locator(q).first().click(); for (let i = 0; i < 30 && opened.length === k; i++) await p.waitForTimeout(100); const u = opened[k] ? (await opened[k].waitForURL(/smallball/, { timeout: 5000 }).catch(() => {}), opened[k].url()) : ""; ok(re.test(u) && opened.length === k + 1, n + what + " opens on the website in a new tab", u); if (opened[k]) await opened[k].close(); };
      await tab(".rd-go a", /smallball\.club\/(rips\/\?rip|cards\/open\/)/, "Rip my packs"); await tab('[data-tk="new"]', /smallball\.club\/rips\/#talk/, "Show off a pull"); await tab("#free a", /smallball\.club\/(grab|rips)\//, "Claim a card");
      await f.locator("#hero .rd-lead").click(); await p.waitForTimeout(700); ok(await f.locator("dialog[open]").count() === 1 && opened.length === 3, n + "a tapped card opens right there");
    }
  } catch (e) { ok(false, n + "ran", String(e).slice(0, 400)); }
  if (SH && (over || off)) await p.screenshot({ path: `${SH}/ripchan-${dev || "computer"}-${over ? "after" : "off"}.png` }).catch(() => {});
  ok(!errs.length, n + "no page errors", errs); await close();
}
await Promise.all([run("party days", {}), run("card messages off", { off: true }), run("after Sunday", { over: true })]);
console.log(fail ? `${fail} FAILED` : "all ok"); process.exit(fail ? 1 : 0);
