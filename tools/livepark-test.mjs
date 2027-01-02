// 🐬 Living parks (club-kit/extension/livepark.js) on SmallBall's real game engine: its own demo game (/training?demo&park=12), no account
// and no real game. Checks: Modern Ocean Park comes alive with the skin on (as skins.js hands it over), nothing is added to the page, the
// field and the still parts stay put, SmallBall's own Ocean Park and other parks are left alone, the switch works mid-game, less motion,
// slow devices step down and then stop for good, a busy page doesn't, art that won't load, phone width, no page errors.
// usage: node tools/livepark-test.mjs [picture folder]     FF=1 = Firefox. Pages are kept in the temp folder like tools/ballcam-test.mjs.
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright", "playwright"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8"), rd = (f) => fs.readFileSync(path.join(root, "club-kit/extension", f), "utf8"), src = rd("skins.js") + "\n" + rd("livepark.js"), PICS = process.argv[2], FF = !!process.env.FF;
const skin = "data:image/jpeg;base64," + fs.readFileSync(get("https://smallball-bot.bamafan425.workers.dev/skins/c12-modern-ocean-park-b6eax.jpg")).toString("base64"); if (PICS) fs.mkdirSync(PICS, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
const b = FF ? await pw.firefox.launch({ firefoxUserPrefs: { "webgl.force-enabled": true } }) : await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wait = (p, ms) => p.waitForTimeout(ms), st = (p) => p.evaluate(() => window.__sbxLive && [__sbxLive.state, __sbxLive.fps, __sbxLive.n || 0, __sbxLive.err || ""]);
const is = (p, s, ms = 30000) => p.waitForFunction((s) => window.__sbxLive && __sbxLive.state === s, s, { timeout: ms }).then(() => true, () => false);
async function open({ on = true, park = 12, init = "", art = true, watch = "0", vp = { width: 900, height: 760 }, ctx = {}, code = src } = {}) {
  const c = await b.newContext({ viewport: vp, ...ctx }), p = await c.newPage(); p.errs = []; p.got = []; p.on("pageerror", (e) => p.errs.push(e.message.slice(0, 200)));
  await p.route("**/*", (x) => {
    const u = new URL(x.request().url()); if (/^(data|blob):/.test(u.protocol)) return x.continue();
    if (u.pathname === "/training") return x.fulfill({ contentType: "text/html", body: html });
    const L = /skins\/live\/([\w-]+\/\w+\.webp|parks\.json)$/.exec(u.pathname); if (L) { if (/webp/.test(L[1])) p.got.push(u.host + L[1]); return art === true || u.host.includes(art) ? x.fulfill({ path: path.join(root, "docs/skins/live", L[1]), contentType: /json/.test(L[1]) ? "application/json" : "image/webp", headers: { "access-control-allow-origin": "*" } }) : x.fulfill({ status: 404, body: "" }); }
    if (/^\/(game|img|sprite|msgbar|parks)/.test(u.pathname) && u.hostname.endsWith("smallball.com")) { try { const f = get(u.href); return x.fulfill({ path: f, contentType: f.includes(".json") ? "application/json" : f.includes(".js") ? "text/javascript" : f.includes(".css") ? "text/css" : f.includes(".png") ? "image/png" : f.includes(".jpg") ? "image/jpeg" : "application/octet-stream" }); } catch (_) {} }
    return x.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
  await p.addInitScript(({ s, on }) => { if (on && !localStorage.getItem("sbx-skins")) localStorage.setItem("sbx-skins", JSON.stringify({ 12: { src: s, name: "Modern Ocean Park" } })); }, { s: skin, on }); await p.addInitScript(init + ";" + code);
  await p.goto(`https://play.smallball.com/training?demo&watch=${watch}&park=${park}`, { waitUntil: "load" }); await p.waitForFunction(() => window.smallball && window.smallballView, null, { timeout: 60000 }); return { p, c };
}
// the park texture itself, read back from the graphics card
const read = (p) => p.evaluate(() => { const k = __sbxLive.on, g = k.gl, was = g.getParameter(g.FRAMEBUFFER_BINDING), f = g.createFramebuffer(), W = k.still.width, H = k.still.height, d = new Uint8Array(W * H * 4); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, k.tex, 0); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, was); g.deleteFramebuffer(f);
  const s = k.still.getContext("2d").getImageData(0, 0, W, H).data, box = (x0, y0, x1, y1) => { let e = 0, n = 0, m = 0; const q = k.w / 800; for (let y = Math.round(k.y + y0 * q); y < k.y + y1 * q; y++) for (let x = Math.round(k.x + x0 * q); x < k.x + x1 * q; x++) { const i = (y * W + x) * 4, v = Math.abs(d[i] - s[i]) + Math.abs(d[i + 1] - s[i + 1]) + Math.abs(d[i + 2] - s[i + 2]); e += v / 3; m = Math.max(m, v / 3); n++; } return Math.round(e / n * 100) / 100; };
  return { field: box(200, 300, 600, 500), water: box(745, 180, 800, 280), dolphin: box(655, 165, 725, 215), wall: box(520, 160, 700, 270) }; });
const shot = (p, n) => PICS && p.screenshot({ path: `${PICS}/${FF ? "ff-" : ""}${n}.png` });
await Promise.all([(async () => {
  const { p, c } = await open(); ok(await is(p, "on"), "Modern Ocean Park comes alive", await st(p)); const dom = await p.evaluate(() => document.querySelectorAll("canvas").length); await wait(p, 3000); const a = await st(p), r = await read(p); await shot(p, "1-alive"); ok(a[2] > 4, "it keeps moving", a); ok(r.water > 1.5 && r.dolphin > 5, "the water and the painted dolphin changed", r); ok(r.field < 2.5, "the field didn't", r.field);
  ok(p.got.length === 5, "art fetched once", p.got.length); ok((await p.evaluate(() => document.querySelectorAll("canvas").length)) === dom, "nothing added to the page");
  await p.evaluate(() => localStorage.setItem("sbx-livepark", "0")); ok(await is(p, "off", 5000), "switched off mid-game"); await wait(p, 300); const q = await read(p); ok(q.water === 0 && q.dolphin === 0 && q.field === 0, "SmallBall's still picture is back exactly", q); const n = (await st(p))[2]; await wait(p, 800); ok((await st(p))[2] === n, "nothing painted while off");
  await p.evaluate(() => localStorage.setItem("sbx-livepark", "1")); ok(await is(p, "on", 5000), "and on again"); ok(p.got.length === 5, "without fetching again"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})(), (async () => {
  for (const [o, m] of [[{ on: false, park: 9 }, "a park that isn't on the list: left alone"], [{ park: 9 }, "another park with the skin saved: left alone"]]) { const { p, c } = await open(o); await wait(p, 2500); const s = await st(p); ok(s[0] === "not a living park" && !p.got.length, m, s); ok(!p.errs.length, "no page errors", p.errs); await c.close(); }
  { const { p, c } = await open({ on: false, park: 2 }); ok(await is(p, "on"), "SmallBall's own League Park: the crowd moves", await st(p)); ok(p.got.length === 1, "only its mask is fetched", p.got); const d = () => p.evaluate(() => __sbxLive.cheer); await p.waitForFunction(() => __sbxLive.n > 3, null, { timeout: 20000 }); const a = await d();
    await p.evaluate(() => { const s = smallball.score.slice(); s[1] += 1; Object.defineProperty(smallball, "score", { configurable: true, get: () => s.slice() }); }); await p.waitForFunction(() => __sbxLive.cheer > 0.6, null, { timeout: 15000 }).catch(() => 0); const z = await d(); ok(a < 0.05 && z > 0.6, "home run scored: they jump up", [a, z]); const r = await read(p); ok(r.field < 0.5, "the field doesn't move", r.field); await shot(p, "3-league"); ok(!p.errs.length, "no page errors", p.errs); await c.close(); }
  { const fast = "const SI=window.setInterval;window.setInterval=(f,ms,...a)=>SI(f,ms===5000?60:ms,...a)", seen = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("sbx-parks-seen") || "{}"));   // 5 seconds of watching = 60 ms here
    const { p, c } = await open({ on: false, park: 2, watch: "00", init: fast }); ok(await p.waitForFunction(() => /sb-league/.test(localStorage.getItem("sbx-parks-seen") || ""), null, { timeout: 30000 }).then(() => true, () => false), "three minutes of a game: this park's card is earned", await seen(p)); ok((await seen(p))["sb-league"][1] === "SmallBall's League Park", "with its name", await seen(p)); await c.close();
    const q = await open({ on: false, park: 2, init: fast }); await wait(q.p, 6000); ok(!Object.keys(await seen(q.p)).length, "a practice game doesn't count", await seen(q.p)); await q.c.close(); }
  { const { p, c } = await open({ ctx: { reducedMotion: "reduce" } }); await wait(p, 2500); const s = await st(p); ok(s[0] === "off" && !p.got.length, "less motion: still, nothing fetched", s); await c.close(); }
  { const { p, c } = await open({ art: false }); ok(await is(p, "no art", 45000), "art won't load: still picture, no harm", await st(p)); ok(!p.errs.length, "no page errors", p.errs); await c.close(); }
  { const { p, c } = await open({ art: "smallball.club" }); ok(await is(p, "on"), "first address down: the second one is used", p.got.length); await c.close(); }
})(), (async () => {
  // the page is slow only while we paint: fewer frames, then off for good on this device
  const { p, c } = await open({ init: "const T0=setInterval(()=>{if(window.__sbxLive){__sbxLive.probe=(r)=>r?16:40;clearInterval(T0)}},1)" }); await is(p, "on"); ok(await p.waitForFunction(() => __sbxLive.fps < 30, null, { timeout: 60000 }).then(() => true, () => false), "slow device: fewer frames first", await st(p));
  ok(await is(p, "slow", 90000), "then back to the still picture", await st(p)); const q = await read(p); ok(q.water === 0, "exactly SmallBall's picture", q); ok(await p.evaluate(() => !!localStorage.getItem("sbx-livepark-slow")), "remembered on this device");
  await p.evaluate(() => { __sbxLive.probe = null; localStorage.setItem("sbx-livepark", "0"); }); await wait(p, 1500); await p.evaluate(() => localStorage.setItem("sbx-livepark", "1")); ok(await is(p, "on", 5000), "off and on again gives it another go"); await c.close();
})(), (async () => {
  const { p, c } = await open({ init: "const T0=setInterval(()=>{if(window.__sbxLive){__sbxLive.probe=()=>40;clearInterval(T0)}},1)" }); await is(p, "on"); const f = (await st(p))[1]; await wait(p, 15000); const s = await st(p); ok(s[0] === "on" && s[1] === f, "a page that's slow anyway isn't blamed on us", s); await c.close();
})(), (async () => {
  const { p, c } = await open({ vp: { width: 390, height: 760 }, ctx: FF ? {} : { hasTouch: true, isMobile: true } }); ok(await is(p, "on"), "phone width", await st(p)); ok(FF || (await st(p))[1] === 15, "phone: half the frames"); await wait(p, 1500); await shot(p, "2-phone"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})()]);
await b.close(); console.log(bad ? bad + " failed" : "all ok"); process.exit(bad ? 1 : 0);
