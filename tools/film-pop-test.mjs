// 🎬 The full screen film pop-up (kit.js mountFilm): once per browser, past Grumpy Mode, never over a game, a video or typing.
//   node tools/film-pop-test.mjs [screenshot folder] [extension folder]
// Runs the phone edition too when the folder is the public kit's. SmallBall is a stand-in page; the pictures come from docs/assets/home.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const req = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pw; for (const n of ["playwright-core", "playwright", "/opt/node-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = req(n); break; } catch (_) {} }
const shots = process.argv[2] || "", ext = path.resolve(process.argv[3] || path.join(root, "club-kit/extension"));
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title><style>button{background:#c00;color:#fff;padding:20px;text-transform:uppercase}a{color:red}p{margin:30px}img{max-width:100%}</style></head><body style="background:#e5e7eb"><nav><a href="/">Home</a></nav><main><h1>My club</h1><input id="nm"></main></body></html>';
const route = async (r) => {
  const u = new URL(r.request().url());
  if (u.protocol === "chrome-extension:") return r.continue();
  if (u.host === "play.smallball.com") return r.fulfill({ contentType: "text/html", body: PAGE });
  if (u.host === "smallball.club" && u.pathname.startsWith("/assets/home/")) return r.fulfill({ path: path.join(root, "docs", u.pathname) });
  return r.abort();
};
const ME = "https://play.smallball.com/", errs = [];
const base = { "sbx-pops": JSON.stringify({ mute: ["xmas", "pgt", "ssty"], seen: {} }), "sbx-tour-v1": "1", "sbx-grumpy-ad": "1", "sbx-starvote": "simple", "sbx-dt-sale": "1", "sbx-cards-tease": "1", "sbx-cards-party": "1", "sbx-seen-version": "99.0.0", "sbx-tnpromo": "open-2026-12b", "sbx-tnpromo-toss": String(Date.now()), "sbx-tnpromo-at": String(Date.now()), "sbx-ease": JSON.stringify({ from: "", n: 9, last: Date.now() }) };
const up = (p) => p.evaluate(() => !!document.getElementById("sbx-film"));
async function fresh(ctx, { ls = {}, url = ME, prep } = {}) {   // a clean browser as that player, then the page
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.route("**/*", (r) => r.request().url().includes("blank-first") ? r.fulfill({ contentType: "text/plain", body: "x" }) : r.fallback());
  await p.goto(ME + "blank-first"); await p.evaluate((o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, { ...base, ...ls });
  await p.goto(url); if (prep) await p.evaluate(prep); return p;
}
const seen = (p) => p.waitForSelector("#sbx-film.in", { timeout: 15000 }).then(() => true, () => false);
const fits = (p) => p.evaluate(() => { const E = document.getElementById("sbx-film"), q = (s) => [...E.querySelectorAll(s)].filter((e) => e.getClientRects().length)[0], b = [".fl-k", ".fl-t", ".fl-q", ".fl-go", ".fl-s", ".fl-no"].map((s) => { const e = q(s); if (e.tagName !== "P") return e.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }), x = q(".fl-x").getBoundingClientRect(); return { side: b.every((r) => r.left >= 0 && r.right <= innerWidth), order: b.every((r, i) => !i || r.top >= b[i - 1].bottom - 1), bottom: b[5].bottom <= innerHeight, x: !b.some((r) => r.right > x.left && r.left < x.right && r.top < x.bottom && r.bottom > x.top) }; });
const browser = async () => { const c = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckfl-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1366, height: 768 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] }); await c.route("**/*", route); return c; };   // a browser each: pages in one browser share what was seen
const ctx = await browser();
const GR = { "sbx-features": JSON.stringify({ grumpy: true }) };
{
  const p = await fresh(ctx); ok(await seen(p), "shows on the main page"); await p.waitForTimeout(900);
  ok(!(await p.$(".fl-g")), "no Grumpy line for everybody else");
  const a = await p.evaluate(() => { const g = document.querySelector("#sbx-film .fl-go"); return [g.href, g.target, document.getElementById("sbx-film").contains(document.activeElement)]; });
  ok(a[0] === "https://youtu.be/9ynazg4oJzc" && a[1] === "_blank" && a[2], "the button opens the film in a new tab and has the keyboard", a);
  if (shots) await p.screenshot({ path: path.join(shots, "computer.jpg"), type: "jpeg", quality: 88 });
  for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1300], [1024, 768], [768, 1024], [390, 844], [320, 568], [844, 390]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(120); const f = await fits(p); ok(f.side && f.order && f.x && (f.bottom || h < 420), "fits " + w + "x" + h, f); }
  await p.keyboard.press("Escape"); ok(!(await up(p)), "Esc closes it");
  await p.reload(); await p.waitForTimeout(9000); ok(!(await up(p)), "never again after that"); await p.close();
}
const runs = [
  async (ctx) => { const p = await fresh(ctx, { ls: GR }); ok(await seen(p), "Grumpy Mode: shows"); await p.waitForTimeout(900); ok(await p.$(".fl-g"), "Grumpy Mode: and says so"); if (shots) await p.screenshot({ path: path.join(shots, "computer-grumpy.jpg"), type: "jpeg", quality: 88 }); await p.click(".fl-no"); ok(!(await up(p)), "Not now closes it"); await p.reload(); await p.waitForTimeout(9000); ok(!(await up(p)), "Grumpy Mode: only that once"); },
  async (ctx) => { const p = await fresh(ctx, { url: ME + "training" }); await p.waitForTimeout(10000); ok(!(await up(p)), "not in a game or the trainer"); },
  async (ctx) => { const p = await fresh(ctx, { url: ME + "#/sbsn" }); await p.waitForTimeout(10000); ok(!(await up(p)), "not on the Community Channel"); },
  async (ctx) => { const p = await fresh(ctx, { prep: () => { const v = document.createElement("iframe"); v.id = "tv"; v.style.cssText = "position:fixed;right:0;bottom:0;width:320px;height:180px"; document.body.appendChild(v); } }); await p.waitForTimeout(10000); ok(!(await up(p)), "waits while something is playing in the corner"); await p.evaluate(() => document.getElementById("tv").remove()); ok(await seen(p), "and shows once that is closed"); },
  async (ctx) => { const p = await fresh(ctx, { ls: { "sbx-pops": JSON.stringify({ mute: ["xmas", "pgt", "ssty", "film"], seen: {} }) } }); await p.waitForTimeout(10000); ok(!(await up(p)), "🔕 unticked in Pick which: stays away"); },
  async (ctx) => { const p = await fresh(ctx, { ls: { "sbx-ease": JSON.stringify({ from: "new", n: 1, day: new Date().toDateString(), last: Date.now(), k: "" }) } }); await p.waitForTimeout(10000); ok(!(await up(p)), "not on a new kit's first day"); },
  async (ctx) => { const p = await fresh(ctx, { prep: () => document.getElementById("nm").focus() }); await p.bringToFront(); await p.waitForTimeout(10000); ok(!(await up(p)), "waits while you type"); },
];
await ctx.close();
for (let i = 0; i < runs.length; i += 3) await Promise.all(runs.slice(i, i + 3).map(async (f) => { const c = await browser(); try { await f(c); } finally { await c.close(); } }));
const phone = path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), js = fs.readFileSync(path.join(ext, "kit.js"), "utf8"), pub = ext === path.join(root, "club-kit/extension");
if (pub) {
  const b = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] }), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.route("**/*", route); const p = await fresh(c, { ls: GR }); await p.addScriptTag({ content: fs.readFileSync(phone, "utf8") });
  ok(await seen(p), "phone edition: shows"); await p.waitForTimeout(900); const f = await fits(p).catch(() => null); ok(f && f.side && f.order && f.bottom && f.x, "phone edition: fits", f);
  if (shots) await p.screenshot({ path: path.join(shots, "phone.jpg"), type: "jpeg", quality: 88 }); await b.close();
}
ok(!errs.length, "no page errors", errs.slice(0, 3));
console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
