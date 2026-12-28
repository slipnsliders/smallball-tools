// 🏆 The one-time Weekend Sim Cup pop-up (kit.js mountSimCup): once per browser, until sign-ups close, never in Grumpy Mode or over a game.
//   node tools/simcup-pop-test.mjs [screenshot folder] [extension folder]
// Runs the phone and iPad editions too when the folder is the public kit's. SmallBall is a stand-in page; the pictures come from docs/simcup/img.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const req = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pw; for (const n of ["playwright-core", "playwright", "/opt/node-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = req(n); break; } catch (_) {} }
const shots = process.argv[2] || "", ext = path.resolve(process.argv[3] || path.join(root, "club-kit/extension")), site = process.env.SITE || path.join(root, "docs");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title><style>button{background:#c00;color:#fff;padding:20px;text-transform:uppercase}a{color:red}p{margin:30px}b{color:blue}img,video{max-width:100%}</style></head><body style="background:#e5e7eb"><nav><a href="/">Home</a></nav><main><h1>My club</h1><input id="nm"></main></body></html>';
let promo = false;   // is the promo video on the website?
const route = async (r) => {
  const u = new URL(r.request().url());
  if (u.protocol === "chrome-extension:") return r.continue();
  if (u.host === "play.smallball.com") return r.fulfill({ contentType: "text/html", body: u.pathname === "/blank-first" ? "x" : PAGE });
  if (u.pathname.endsWith("/promo.mp4")) return promo ? r.fulfill({ path: path.join(site, "simcup/img/clip.mp4") }) : r.fulfill({ status: 404, body: "" });
  if (u.host === "smallball.club" && u.pathname.startsWith("/simcup/img/")) return r.fulfill({ path: path.join(site, u.pathname) });
  return r.abort();
};
const ME = "https://play.smallball.com/", errs = [], NOW = Date.UTC(2026, 11, 28, 15), D = Date.now() - NOW;
// the page's clock: Monday morning, Dec 28, 2026 (or the time a case asks for)
const clock = (t) => `(() => { const R = Date, off = ${t} - R.now(); class D2 extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off); } static now() { return R.now() + off; } } window.Date = D2; })()`;
const base = { "sbx-film": "twelve-minutes", "sbx-pops": JSON.stringify({ mute: ["xmas", "pgt", "ssty"], seen: {} }), "sbx-tour-v1": "1", "sbx-grumpy-ad": "1", "sbx-starvote": "simple", "sbx-dt-sale": "1", "sbx-cards-tease": "1", "sbx-cards-party": "1", "sbx-seen-version": "99.0.0", "sbx-tnpromo": "open-2026-12b", "sbx-tnpromo-toss": String(NOW), "sbx-tnpromo-at": String(NOW), "sbx-ease": JSON.stringify({ from: "", n: 9, last: NOW }) };
const js = fs.readFileSync(path.join(ext, "kit.js"), "utf8"), pub = ext === path.join(root, "club-kit/extension");
const SRC = { ext: null, phone: path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), ipad: path.join(root, "club-kit/ipad/SmallBall-Club-Kit-iPad.user.js") };
const b = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const up = (p) => p.evaluate(() => !!document.getElementById("sbx-scpop"));
const seen = (p, ms = 15000) => p.waitForSelector("#sbx-scpop.in", { timeout: ms }).then(() => true, () => false);
// a clean browser as that player with the kit's page script in it
async function fresh({ ls = {}, url = ME, prep, ed = "ext", size = [1366, 768], at = NOW, m = false } = {}) {
  const c = await b.newContext({ viewport: { width: size[0], height: size[1] }, isMobile: m, hasTouch: m, deviceScaleFactor: m ? 2 : 1 }); await c.route("**/*", route); await c.addInitScript(clock(at));
  const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(ME + "blank-first"); await p.evaluate((o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, { ...base, ...ls });
  p.kit = async (u) => { await p.goto(u || ME); if (prep) await p.evaluate(prep); await p.addScriptTag({ content: SRC[ed] ? fs.readFileSync(SRC[ed], "utf8") : js }); };
  await p.kit(url); return p;
}
const fits = (p) => p.evaluate(() => { const E = document.getElementById("sbx-scpop"), B = E.querySelector(".scp-box"), q = (s) => [...E.querySelectorAll(s)].filter((e) => e.getClientRects().length)[0].getBoundingClientRect(), g = q(".scp-go"), x = q(".scp-x"), t = q("svg.scp-t"), d = q(".scp-dif"), bx = B.getBoundingClientRect(); return { side: bx.left >= 0 && bx.right <= innerWidth && B.scrollWidth <= B.clientWidth, top: bx.top >= 0 && bx.bottom <= innerHeight, all: B.scrollHeight <= B.clientHeight + 1, go: g.bottom <= innerHeight, title: t.width > 200 && d.top >= t.bottom - 1, x: x.right <= innerWidth && x.top >= 0, h: B.scrollHeight }; });
const snap = async (p, n) => { if (shots) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(shots, n + ".jpg"), type: "jpeg", quality: 90 }); } };
const runs = [
  async () => { const p = await fresh(); ok(await seen(p), "shows on the main page"); await p.waitForTimeout(700);
    const a = await p.evaluate(() => { const E = document.getElementById("sbx-scpop"), g = E.querySelector(".scp-go"), v = E.querySelector("video"); return [g.href, g.target, E.contains(document.activeElement), v.muted, E.querySelector(".scp-cd").textContent, E.className.includes("scp-05")]; });
    ok(a[0] === "https://smallball.club/simcup/" && a[1] === "_blank" && a[2] && a[3], "the button opens the sign-up page in a new tab; the clip is silent", a); ok(/\(4 days, 7 hours left\)/.test(a[4]), "counts down to Friday, 6 PM ET", a[4]); ok(a[5], "2005 look: its own frame");
    await snap(p, "computer-2005");
    for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1300], [1280, 640], [1024, 768], [768, 1024], [390, 844], [360, 640], [844, 390]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150); const f = await fits(p); ok(f.side && f.top && f.title && f.x && (h < 700 || w < 500 || (f.all && f.go)), "fits " + w + "x" + h + (f.all ? "" : " (scrolls inside)"), f); }
    await p.keyboard.press("Escape"); ok(!(await up(p)), "Esc closes it"); await p.kit(); await p.waitForTimeout(8000); ok(!(await up(p)), "never again after that"); },
  async () => { const p = await fresh({ ls: { "sbx-pal-2005": "1", "sbx-palette": JSON.stringify({ preset: "smallball" }) } }); ok(await seen(p), "Modern look: shows"); const c = await p.evaluate(() => document.getElementById("sbx-scpop").className); await snap(p, "computer-modern"); ok(!c.includes("scp-05"), "Modern look: rounded gold frame", c); await p.click("#sbx-scpop [data-no]"); ok(!(await up(p)), "Not now closes it"); },
  async () => { const p = await fresh({ ls: { "sbx-features": JSON.stringify({ grumpy: true }) } }); await p.waitForTimeout(9000); ok(!(await up(p)), "Grumpy Mode: stays away"); },
  async () => { const p = await fresh(); await seen(p); await p.waitForTimeout(800); ok(!(await p.isVisible(".scp-pr")), "no promo button while there is no promo video"); await p.close(); promo = true; const q = await fresh(); await seen(q); await q.waitForSelector(".scp-pr", { state: "visible", timeout: 5000 }); const f = await fits(q); ok(f.side && f.x && f.go && f.all, "promo button: fits", f); await snap(q, "computer-promo"); await q.click(".scp-pr"); await q.waitForTimeout(400); const v = await q.evaluate(() => { const v = document.querySelector("#sbx-scpop video"); return [v.src, v.muted, v.controls]; }); ok(/promo\.mp4$/.test(v[0]) && !v[1] && v[2], "plays the promo with sound and controls", v); promo = false; },
  async () => { const p = await fresh({ url: ME + "training" }); await p.waitForTimeout(9000); ok(!(await up(p)), "not in a game or the trainer"); },
  async () => { const p = await fresh({ at: Date.UTC(2027, 0, 1, 23, 1) }); await p.waitForTimeout(9000); ok(!(await up(p)), "gone once sign-ups close"); },
  async () => { const p = await fresh({ ls: { "sbx-pops": JSON.stringify({ mute: ["xmas", "pgt", "ssty", "simcup"], seen: {} }) } }); await p.waitForTimeout(9000); ok(!(await up(p)), "🔕 unticked in Pick which: stays away"); },
  async () => { const p = await fresh({ ls: { "sbx-ease": JSON.stringify({ from: "new", n: 1, day: new Date(NOW).toDateString(), last: NOW, k: "" }) } }); await p.waitForTimeout(9000); ok(!(await up(p)), "not on a new kit's first day"); },
  async () => { const p = await fresh({ ls: { "sbx-film": "" } }); await p.waitForTimeout(11000); ok(!(await up(p)), "leaves the visit to the film if that hasn't been seen"); },
  async () => { const p = await fresh({ prep: () => { const v = document.createElement("iframe"); v.id = "tv"; v.style.cssText = "position:fixed;right:0;bottom:0;width:320px;height:180px"; document.body.appendChild(v); } }); await p.waitForTimeout(9000); ok(!(await up(p)), "waits while something is playing in the corner"); await p.evaluate(() => document.getElementById("tv").remove()); ok(await seen(p), "and shows once that is closed"); },
  ...(pub ? [async () => { const p = await fresh({ ed: "phone", size: [390, 844], m: true }); ok(await seen(p), "phone edition: shows"); await p.waitForTimeout(600); const f = await fits(p); await snap(p, "phone"); ok(f.side && f.top && f.title && f.x && f.go, "phone edition: fits, button in view", f); },
    async () => { const p = await fresh({ ed: "ipad", size: [820, 1180], m: true }); ok(await seen(p), "iPad edition: shows"); await p.waitForTimeout(600); const f = await fits(p); await snap(p, "ipad"); ok(f.side && f.top && f.title && f.x && f.all, "iPad edition: fits", f); }] : []),
];
for (let i = 0; i < runs.length; i += 4) await Promise.all(runs.slice(i, i + 4).map((f) => f().catch((e) => ok(false, "a case stopped", e.message))));
ok(!errs.length, "no page errors", errs.slice(0, 3)); await b.close();
console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
