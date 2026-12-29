// 🎆 Home run fireworks (club-kit/extension/fireworks.js) on SmallBall's real game engine: its own demo game (/training?demo), no
// account and no real game. Finds real homers in the demo, plays them on the clock, and checks: nothing before the ball is past the
// fence, a few bursts for the home club, one puff for a visitor, the whole fence for a grand slam or a walk-off, every spark above
// the wall, gone by itself, no show for a skip, switched off, On Air, less motion, and the phone width; follows the ball camera.
// usage: node tools/fireworks-test.mjs [fireworks.js] [picture folder]     FF=1 = Firefox. Pages are kept in the temp folder like tools/ballcam-test.mjs.
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright", "playwright"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8"), src = fs.readFileSync(process.argv[2] || path.join(root, "club-kit/extension/fireworks.js"), "utf8"), cam = fs.readFileSync(path.join(root, "club-kit/extension/ballcam.js"), "utf8"), PICS = process.argv[3], FF = !!process.env.FF;
if (PICS) fs.mkdirSync(PICS, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
const b = FF ? await pw.firefox.launch() : await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function open({ on = true, init = "", vp = { width: 900, height: 760 }, ctx = {}, camera = false } = {}) {
  const c = await b.newContext({ viewport: vp, ...ctx }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message.slice(0, 200)));
  await p.route("**/*", (x) => {
    const u = new URL(x.request().url()); if (/^(data|blob):/.test(u.protocol)) return x.continue();
    if (u.pathname === "/training") return x.fulfill({ contentType: "text/html", body: html });
    if (/^\/(game|img|sprite|msgbar|parks)/.test(u.pathname) && u.hostname.endsWith("smallball.com")) { try { const f = get(u.href); return x.fulfill({ path: f, contentType: f.includes(".json") ? "application/json" : f.includes(".js") ? "text/javascript" : f.includes(".css") ? "text/css" : f.includes(".png") ? "image/png" : "application/octet-stream" }); } catch (_) {} }
    return x.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
  await p.addInitScript(init + ";" + (camera ? "try{localStorage.setItem('sbx-bcam','1')}catch(_){};" + cam + ";" : "") + src);
  await p.goto("https://play.smallball.com/training?demo&watch=0", { waitUntil: "load" }); await p.waitForFunction(() => window.smallball && window.smallballView, null, { timeout: 60000 });
  await p.evaluate((on) => { if (on) document.documentElement.dataset.sbxHrfw = "1"; window.N = []; document.addEventListener("sbx-hrfw", (e) => { const s = smallball, b = s.ballAt; N.push({ k: e.detail, gone: Math.hypot(b.x, b.y), homer: !!(s.play && s.play.homer) }); }); }, on);
  return { p, c };
}
// every homer in the demo games of a few seeds: which club, how many runs, walk-off or not. Found once, with the clock run fast and the switch off
async function find(p) { return p.evaluate(async () => {
  const e = smallball, out = []; let seed = 5146; const D = document.documentElement.dataset, was = D.sbxHrfw; D.sbxHrfw = "0";
  for (; seed < 5176; seed++) { e.seed = seed; e.reset("watch"); let last = null, pre = null, n = 0, w = ""; while (!e.gameOver && n++ < 600000) { if (e.phase === "windup" && w !== "windup") pre = { s: [...e.score], on: e.bases.filter(Boolean).length, inn: e.inning, top: e.top, c: e.clock }; w = e.phase; e.step(16); if (e.phase === "play" && e.play && e.play.homer && e.hit !== last) { last = e.hit; const r = pre.on + 1, d = pre.s[0] - pre.s[1]; out.push({ seed, at: pre.c, home: !pre.top, runs: r, off: !pre.top && pre.inn >= 9 && d >= 0 && r > d }); } }
    if (out.some((h) => h.home && h.runs < 4 && !h.off) && out.some((h) => !h.home) && out.some((h) => h.home && (h.off || h.runs === 4))) break; await new Promise((r) => setTimeout(r)); }
  D.sbxHrfw = was; return out; }); }
// go to the wind-up of that pitch (the games before it are played too: a new game starts from where the men of the last one stood), then let the page's own clock play it
const to = (p, h, skip) => p.evaluate(async ({ h, skip }) => { const e = smallball; for (let q = 5146; q <= h.seed; q++) { e.seed = q; e.reset("watch"); let k = 0; if (q < h.seed) while (!e.gameOver && k++ < 600000) e.step(16); } while (e.clock < h.at) e.step(16); if (skip) { await new Promise((r) => setTimeout(r, 300)); let n = 0; while (!(e.play && e.play.homer && e.phase === "play" && (e.ballTime > e.hit.path.totalTime || !e.ballLive)) && n++ < 3000) e.step(16); } }, { h, skip });
const shows = (p, ms = 25000) => p.waitForFunction(() => window.N.length, null, { timeout: ms }).then(() => p.evaluate(() => N[0]), () => null);
const wait = (p, ms) => p.waitForTimeout(ms), n = (p) => p.evaluate(() => N.length);
// what's painted: how many dots, how far across, and whether any of it is under SmallBall's own fence line (only for a park with no FIX)
const paint = (p) => p.evaluate(() => { const c = document.querySelector("#sbx-hrfw canvas:last-child"); if (!c) return null; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, V = smallballView, L = []; for (const s of smallball.park.top.segs) { const a = V.project(s.x0, s.y0, s.height), q = V.project(s.x1, s.y1, s.height); L.push([a.x, a.y], [q.x, q.y]); } L.sort((a, q) => a[0] - q[0]);
  const y = (x) => { for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const [a, q] = [L[i - 1], L[i]]; return q[0] - a[0] < 0.5 ? Math.max(a[1], q[1]) : a[1] + (q[1] - a[1]) * (x - a[0]) / (q[0] - a[0]); } return L[L.length - 1][1]; };
  let k = 0, low = 0, l = 1e9, r = -1; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const x = (i >> 2) % c.width, v = (i >> 2) / c.width | 0; k++; l = Math.min(l, x); r = Math.max(r, x); if (x > L[0][0] && v > y(x) + 3) low++; }
  const a = Element.prototype.getBoundingClientRect.call(document.getElementById("stage")), q = c.getBoundingClientRect(); return { k, low, wide: r - l, over: Math.abs(a.left - q.left) + Math.abs(a.top - q.top) + Math.abs(a.width - q.width) + Math.abs(a.height - q.height), pe: getComputedStyle(document.getElementById("sbx-hrfw")).pointerEvents }; });
const most = async (p, ms, name) => { let M = { k: 0, low: 0, wide: 0, over: 0, pe: "none" }; const end = Date.now() + ms; while (Date.now() < end) { const a = await paint(p); if (a) { if (a.k > M.k && PICS && name) await p.screenshot({ path: `${PICS}/${name}.png` }); M = { k: Math.max(M.k, a.k), low: Math.max(M.low, a.low), wide: Math.max(M.wide, a.wide), over: Math.max(M.over, a.over), pe: a.pe }; } await wait(p, 150); } return M; };
const gone = (p) => p.waitForFunction(() => !document.getElementById("sbx-hrfw") && !window.__sbxFw.busy(), null, { timeout: 15000 }).then(() => true, () => false);

const A = await open(), all = await find(A.p); const few = all.find((h) => h.home && h.runs < 4 && !h.off), vis = all.find((h) => !h.home), big = all.find((h) => h.home && (h.off || h.runs === 4));
ok(few && vis && big, "homers to test with", { few, vis, big }); ok((await n(A.p)) === 0, "switched off: whole games of homers, no show");
await Promise.all([(async () => {
  await A.c.close(); const { p, c } = await open(); await to(p, few); ok((await n(p)) === 0, "nothing as the pitch is thrown"); const s = await shows(p); ok(s && s.k === "few" && s.homer, "home homer: a few bursts", s); const m = await most(p, 2600, "1-few"); ok(m.k > 400 && m.low === 0 && m.over < 3 && m.pe === "none", "all of it above the wall, right on the park, presses go through", m);
  ok(await gone(p), "gone by itself"); ok((await n(p)) === 1, "once"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})(), (async () => {
  const { p, c } = await open(); await to(p, vis); const s = await shows(p); ok(s && s.k === "puff", "visitor: one sad puff", s); const m = await most(p, 4200, "2-puff"); ok(m.k > 60 && m.wide < 160 && m.low === 0, "small, above the wall", m); ok(await gone(p), "puff gone by itself"); await c.close();
})(), (async () => {
  const { p, c } = await open(); await to(p, big); const s = await shows(p); ok(s && s.k === "all", "slam or walk-off: the whole fence", s); const m = await most(p, 6500, "3-all"); ok(m.k > 3000 && m.low === 0 && m.wide > 600, "from pole to pole, above the wall", m); ok(await gone(p), "whole fence gone by itself"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})(), (async () => {
  const { p, c } = await open({ camera: true }); await to(p, few); const s = await shows(p, 40000); ok(s && s.k === "few", "with 🎥 Follow the ball", s); await wait(p, 700); const z = await p.evaluate(() => __sbxCam.s); if (PICS) await p.screenshot({ path: PICS + "/4-cam.png" }); await wait(p, 2300); const z2 = await p.evaluate(() => [__sbxCam.s, __sbxFw.busy()]); ok(z > 1.1 && (!z2[1] || z2[0] < z), "it leans in for the wall, then the whole park for the show", [z, z2]); if (PICS) await p.screenshot({ path: PICS + "/5-cam-out.png" }); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})(), (async () => {
  const { p, c } = await open({ vp: { width: 390, height: 760 }, ctx: FF ? {} : { hasTouch: true, isMobile: true } }); await to(p, few); const s = await shows(p); ok(s && s.k === "few", "phone", s); const m = await most(p, 2000, "6-phone"); ok(m.k > 150 && m.low === 0 && m.over < 3, "phone: lighter, still on the park", m); const cs = await p.evaluate(() => document.querySelectorAll("#sbx-hrfw canvas").length); ok(FF || cs <= 1, "phone: no glow sheet", cs); await c.close();
})(), (async () => {
  const S = await open(); await to(S.p, few, true); await wait(S.p, 3000); ok((await n(S.p)) === 0, "a skip past the ball: nothing"); await S.c.close();
  const O = await open({ init: "sessionStorage.setItem('sbx-onair-tab','1');" }); await to(O.p, few); await wait(O.p, 12000); ok((await n(O.p)) === 0, "On Air: nothing"); await O.c.close();
  const M = await open({ ctx: { reducedMotion: "reduce" } }); await to(M.p, few); await wait(M.p, 12000); ok((await n(M.p)) === 0, "less motion: nothing"); await M.c.close();
})()]);
await b.close(); console.log(bad ? bad + " failed" : "all ok"); process.exit(bad ? 1 : 0);
