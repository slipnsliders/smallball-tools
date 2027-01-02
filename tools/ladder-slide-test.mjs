// 🪜 Ladder rows slide to their new spots (docs/assets/ladder-slide.js) on the Hill, the Farm Hill and Keep the Cup: only after a real move,
// the true order is always what the page holds, nothing for people who ask for less motion, nothing left running, smooth on a slow phone.
// usage: node tools/ladder-slide-test.mjs
import { createRequire } from "module"; import assert from "assert/strict"; import fs from "fs"; import http from "http"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch {} }
const docs = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "../docs"), ok = (m) => console.log("  ok   " + m), J = (f) => JSON.parse(fs.readFileSync(path.join(docs, f), "utf8"));
const srv = http.createServer((q, r) => { let f = path.join(docs, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" }[path.extname(f)] || "application/octet-stream" }); r.end(b); }); }).listen(0);
const base = "http://127.0.0.1:" + srv.address().port, H = J("hill/board.json"), C = { ...J("cup/sample.json") };
const big = (n) => Array.from({ length: n }, (_, i) => ({ ...H.ladder[i % H.ladder.length], rank: i + 1, name: "Owner " + (i + 1), clubId: String(5000 + i) }));
const b = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
async function open(at, { hill = H, cup = C, seen = {}, w = 1280, calm = false } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 1000 }, reducedMotion: calm ? "reduce" : "no-preference" }), p = await ctx.newPage(); p.errs = []; p.lib = 0; p.cup = cup; p.on("pageerror", (e) => p.errs.push(e.message));
  await ctx.route("**/*", (r) => { const u = r.request().url(); if (u.includes("auto-animate")) p.lib++; if (/board\.json/.test(u)) return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(/cup\//.test(u) ? p.cup : hill) }); return u.startsWith(base) ? r.continue() : r.abort(); });
  await ctx.addInitScript((s) => { for (const k in s) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(s[k])); localStorage.setItem("hth-tour-v1", "1");
    const I = window.setInterval; window.setInterval = (f, t, ...a) => I(f, t === 6e4 ? 5000 : t, ...a);   // the Cup looks for news every minute: 5 seconds here
    window.__run = []; const A = Element.prototype.animate; Element.prototype.animate = function (k, o) { const a = A.call(this, k, o); if (this.dataset.k) window.__run.push({ k: this.dataset.k, from: JSON.stringify(k[0]) }); return a; }; }, seen);
  await p.goto(base + at); await p.waitForSelector("[data-k]", { state: "attached" }); return p;
}
const order = (p, q) => p.$$eval(q + " [data-k]", (L) => L.map((e) => e.dataset.k)), look = (p, q) => p.$eval(q + " [data-k]", (e) => e.scrollIntoView({ block: "center" })), ran = (p) => p.evaluate(() => window.__run), nap = (p) => p.waitForTimeout(2800);
const ids = H.ladder.map((x) => String(x.clubId)), old = ids.slice(); old.splice(6, 0, old.splice(3, 1)[0]);   // today's #4 was #7's neighbor: three clubs moved down one
let p;
try {
  p = await open("/hill/", { seen: { "hth-seen-hill": ["x", ...old] } }); await look(p, "#p-hill .climb"); await nap(p);
  assert.deepEqual([...new Set((await ran(p)).filter((x) => !/translate\(0px, 0px\)/.test(x.from)).map((x) => x.k))].sort(), ids.slice(3, 7).sort()); assert.deepEqual(await order(p, "#p-hill .climb"), ids);
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem("hth-seen-hill"))), [String(H.ace.clubId), ...ids]); assert.equal(await p.evaluate(() => document.querySelectorAll(".climb [data-k][style*=translate]").length), 0); ok("Hill: only the four clubs that traded spots move, and the order is the true one");
  await p.evaluate(() => { window.__run.length = 0; }); await p.reload(); await look(p, "#p-hill .climb"); await nap(p); assert.deepEqual(await ran(p), []); ok("the next look: nothing moved, nothing slides"); assert.deepEqual(p.errs, []);
  p = await open("/hill/"); await look(p, "#p-hill .climb"); await nap(p); assert.deepEqual(await ran(p), []); assert.equal(p.lib, 0); ok("first visit: no slide, and AutoAnimate isn't fetched");
  const F = H.farm.ladder.map((x) => String(x.clubId)); p = await open("/hill/", { seen: { "hth-seen-farm": [F.at(-1), ...F.slice(0, -1)] } }); await nap(p); assert.deepEqual(await ran(p), []); await p.click('.tabs a[data-t="farm"]'); await look(p, "#p-farm .climb"); await nap(p); assert.ok((await ran(p)).length); assert.deepEqual(await order(p, "#p-farm .climb"), F); ok("Farm Hill: waits until the tab is opened; the old Farm Dog slides down to its new spot");
  p = await open("/hill/", { seen: { "hth-seen-hill": old }, calm: true }); await look(p, "#p-hill .climb"); await nap(p); assert.deepEqual(await ran(p), []); assert.deepEqual(await order(p, "#p-hill .climb"), ids); ok("less motion asked for: no slide");
  // Keep the Cup redraws in place once a minute
  const L = C.ladder.map((x) => x.no); p = await open("/cup/", { w: 390 }); await look(p, "#ladder"); await nap(p); const two = structuredClone(C); [two.ladder[1], two.ladder[3]] = [two.ladder[3], two.ladder[1]]; two.ladder.push({ rank: 10, name: "New", club: "New FC", no: "9999", w: 0, d: 0, l: 0 }); two.ladder.forEach((x, i) => { x.rank = i + 1; }); p.cup = two;
  await p.waitForFunction(() => window.__run.length, null, { timeout: 70000 }); await nap(p); assert.deepEqual(await order(p, "#ladder"), two.ladder.map((x) => x.no)); const m = (await ran(p)).filter((x) => !/translate\(0px, 0px\)/.test(x.from)).map((x) => x.k); assert.ok(m.includes(L[1]) && m.includes(L[3]) && !m.includes(L[6]), m.join()); assert.deepEqual(p.errs, []); ok("Keep the Cup: slides while the page is open, new club at the bottom");
  // a slow phone (4x slower) with 60 clubs, everybody moved
  const B = { ...H, ladder: big(60) }; p = await open("/hill/", { w: 390, hill: B, seen: { "hth-seen-hill": B.ladder.map((x) => x.clubId).reverse() } }); await (await p.context().newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth), w0 = await wide(); await look(p, "#p-hill .climb"); const gaps = await p.evaluate(() => new Promise((done) => { const g = []; let last = 0, on = 0; const t0 = performance.now(); requestAnimationFrame(function f(t) { const live = [...document.querySelectorAll(".climb [data-k]")].some((e) => e.getAnimations().some((a) => a.playState === "running" && !a.animationName)); if (live && last) g.push(Math.round(t - last)); if (live) on = 1; last = live ? t : 0; if ((on && !live) || performance.now() - t0 > 15000) return done(g); requestAnimationFrame(f); }); }));
  const late = gaps.filter((g) => g > 34).length; console.log("       frames " + gaps.length + ", longest " + Math.max(...gaps) + " ms, over 34 ms: " + late); assert.ok(gaps.length > 10); assert.ok(await wide() <= w0, "the slide made the page wider"); ok("60 clubs on a slow phone");
  await nap(p); assert.deepEqual(await order(p, "#p-hill .climb"), B.ladder.map((x) => x.clubId)); assert.deepEqual(p.errs, []);
  console.log("All good.");
} finally { await b.close(); srv.close(); }
