// 🎥 Follow the ball (club-kit/extension/ballcam.js) on SmallBall's real game engine: its own demo game (/training?demo), no
// account and no real game. Checks: off until the kit or a press says on, big moments only (whole park the rest of the time), the ball stays in the picture, fouls get a short look, the picture's place on the page never
// changes, the game itself is untouched, live games at the live clock, whole park when fast, the name under the mouse, a skin's
// side strips, no camera and no button on SmallBall's plain drawing, On Air decided by the desk only, phones.
// usage: node tools/ballcam-test.mjs [ballcam.js]     Pages are kept in the temp folder like tools/easy-watching-test.mjs.
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8"), src = fs.readFileSync(process.argv[2] || path.join(root, "club-kit/extension/ballcam.js"), "utf8");
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function open(init = "", { live = false, q = "", vp = { width: 760, height: 640 } } = {}) {
  const c = await b.newContext({ viewport: vp }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message.slice(0, 200)));
  await p.route("**/*", (x) => {
    const u = new URL(x.request().url()); if (/^(data|blob):/.test(u.protocol)) return x.continue();
    if (u.pathname === "/training") return x.fulfill({ contentType: "text/html", body: html });
    if (/^\/games\/\d+$/.test(u.pathname)) { const n = Date.now(); return x.fulfill({ contentType: "application/json", body: JSON.stringify({ game_id: 0, now: new Date(n).toISOString(), finished_at: new Date(n - 3e5).toISOString(), pregame_ms: 60000, live_until: live ? new Date(n + 6e5).toISOString() : null }) }); }
    if (/^\/(game|img|sprite|msgbar|parks)/.test(u.pathname) && u.hostname.endsWith("smallball.com")) { try { const f = get(u.href); return x.fulfill({ path: f, contentType: f.includes(".json") ? "application/json" : f.includes(".js") ? "text/javascript" : f.includes(".webp") ? "image/webp" : f.includes(".jpg") ? "image/jpeg" : "image/png" }); } catch (_) {} }
    return x.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
  // the test turns the page's clock by hand
  await p.addInitScript(`{const r=requestAnimationFrame.bind(window);window.__q=[];window.requestAnimationFrame=f=>window.__man?(__q.push(f),1):r(f);const n=performance.now.bind(performance);performance.now=()=>window.__man?window.__t:n();}` + init + ";" + src);
  await p.goto("https://play.smallball.com/training?demo&watch=0" + q, { waitUntil: "load" }); await p.waitForFunction(() => window.smallball && window.smallballView, null, { timeout: 15000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__t = performance.now(); window.__man = 1; }); await p.waitForTimeout(150);
  await p.evaluate(() => { smallball.seed = 5146; smallball.reset("watch"); while (smallball.clock < 86000) smallball.step(16);
    window.play = (n, sp = 1, each) => { const e = smallball; for (let i = 0; i < n && !e.gameOver; i++) { __t += 1000 / 60; const q = __q; __q = []; for (const f of q) f(__t); for (let k = 1; k < sp; k++) { e.step(16); if (i % 3) e.step(16); } if (each) each(e); } }; });
  return { p, c };
}
const ON = "localStorage.setItem('sbx-bcam','1');", btn = (p) => p.evaluate(() => document.querySelector("#sbx-bcam-grp button")?.getAttribute("aria-pressed") ?? null), zoom = (p) => p.evaluate(() => __sbxCam.s);
// a spot the camera goes in for: bottom of the 9th, tied, two outs
const tight = (p) => p.evaluate(() => { const e = smallball; e.inning = 9; e.top = false; e.bso.out = 2; e.score[0] = e.score[1] = 0; let i = 0; while (__sbxCam.s < 1.6 && i++ < 90) { e.inning = 9; e.bso.out = 2; e.score[0] = e.score[1]; play(10); } return __sbxCam.s; });
const place = (p) => p.evaluate(() => { const r = Element.prototype.getBoundingClientRect.call(document.getElementById("stage")); return [r.x, r.y, r.width, r.height].join(); });
await Promise.all([(async () => {
  const { p, c } = await open(); ok((await btn(p)) === "false", "off until the kit or a press says on, with its button"); await p.evaluate(() => play(120)); ok((await zoom(p)) === 1, "off: the whole park"); const r0 = await place(p);
  await p.evaluate(() => document.querySelector("#sbx-bcam-grp button").click()); await p.evaluate(() => play(150)); ok((await zoom(p)) === 1, "pressed: an easy inning stays wide", await p.evaluate(() => [__sbxCam.s, smallball.phase, smallball.inning, smallball.bases, smallball.bso, smallball.ballAt])); await tight(p); ok((await zoom(p)) > 1.5, "tied in the 9th, two outs: it leans in", await zoom(p)); ok((await place(p)) === r0, "the picture keeps its place on the page");
  ok(await p.evaluate(() => localStorage.getItem("sbx-bcam") === "1"), "and it's remembered");
  const h = await p.evaluate(() => { const e = smallball, m = e.defence()[7], v = e.personView(m), q = __sbxCam.at(smallballView.project(v.x, v.y, 0)), st = document.getElementById("stage"), r = Element.prototype.getBoundingClientRect.call(st), x = r.x + q.x * r.width / 1160, y = r.y + (q.y - 25) * r.height / 730; st.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, bubbles: true })); const n = document.getElementById("hovername"); return { hid: n.hidden, t: n.textContent, dx: Math.round(parseFloat(n.style.left) - (x - r.x)) }; });
  ok(!h.hid && h.t && Math.abs(h.dx) < 30, "mouse over the pitcher up close: his name, over his head", h);
  await p.evaluate(() => { document.querySelector("#sbx-bcam-grp button").click(); play(240); }); ok((await zoom(p)) === 1, "pressed again: back to the whole park"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})(), (async () => {
  const { p, c } = await open(ON);
  const r = await p.evaluate(() => { const o = { n: 0, out: 0, hop: 0, plays: 0, j: [] }; let h = null, last = null, c1 = null, c2 = null, a1 = null; const end = Date.now() + 25000; while (Date.now() < end && o.plays < 30) play(60, 1, (e) => {
    const c0 = __sbxCam.at({ x: 580, y: 500 }); if (last && e.phase !== "change") o.hop = Math.max(o.hop, Math.hypot(c0.x - last.x, c0.y - last.y)); last = c0;
    const s = __sbxCam.s, w = { x: (580 - c0.x) / s, y: (365 - c0.y) / s }; if (e.phase !== "play") c1 = c2 = a1 = null; else { if (c1 && c2) { const a = { x: s * (w.x - 2 * c1.x + c2.x), y: s * (w.y - 2 * c1.y + c2.y) }; if (a1) o.j.push(Math.hypot(a.x - a1.x, a.y - a1.y)); a1 = a; } c2 = c1; c1 = w; }   // how much the camera's push changes from one frame to the next
    if (e.phase !== "play" || !e.hit) return; if (h !== e.hit) { h = e.hit; o.plays++; } if (e.play && e.play.homer && (!e.ballLive || e.ballTime > e.hit.path.totalTime)) return;
    const d = e.ballShow || { dx: 0, dy: 0 }, g = smallballView.project(e.ballAt.x + d.dx, e.ballAt.y + d.dy, e.ballAt.z); const F = Math.abs(e.ballAt.x) - e.ballAt.y > 0; if (F) return;   // fouls get a short look only
    if (g.x < 95 || g.x > 1065 || g.y < 0 || g.y > 705) return;   // out of the park's picture anyway
    const q = __sbxCam.at(g); o.n++; if (q.x < 0 || q.x > 1160 || q.y < 0 || q.y > 730) o.out++; }); o.j.sort((a, b) => a - b); o.shake = +o.j[Math.floor(o.j.length * 0.95)].toFixed(2); delete o.j; return o; });
  ok(r.shake < 0.6, "a smooth ride: no shaking after a hit", r.shake);
  ok(r.plays >= 8 && r.out / r.n < 0.01, "the ball stays in the picture", r); ok(r.hop < 60, "no jumps: at most " + Math.round(r.hop) + " of 1160 a frame");
  await p.evaluate(() => play(400, 4)); await p.evaluate(() => { let i = 0; while (smallball.phase !== "play" && i++ < 60) play(10, 4); play(20, 4); }); ok((await zoom(p)) < 1.25, "4×: the whole park", await zoom(p));
  const s = await p.evaluate(() => { const e = smallball; while (!e.gameOver) e.step(16); const a = [e.score.join("-"), e.pitchCount]; e.seed = 5146; e.reset("watch"); while (!e.gameOver) e.step(16); return [a, [e.score.join("-"), e.pitchCount]]; }); ok(s[0].join() === s[1].join(), "the game comes out the same: score and pitches", s);
  await p.evaluate(() => play(200)); ok((await zoom(p)) === 1, "after the last out: the whole park"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})(), (async () => {
  const { p, c } = await open(ON, { live: true }); const k = await p.evaluate(() => { document.body.dataset.live = "1"; const a = smallball.clock; play(600); return [(smallball.clock - a) / 1.6 / 10000]; }); k.push(await tight(p)); ok(Math.abs(k[0] - 1) < 0.02 && k[1] > 1.1, "live game: it follows, and the clock runs at live speed", k); await c.close();
  const A = await open(ON + "sessionStorage.setItem('sbx-onair-tab','1');"); await tight(A.p); ok((await btn(A.p)) === null && (await zoom(A.p)) === 1, "On Air tab: no button, and your own switch doesn't count");
  await A.p.evaluate(() => { document.documentElement.dataset.sbxOacam = "1"; window.__man = 0; }); await A.p.waitForTimeout(700); await A.p.evaluate(() => { __t = performance.now(); window.__man = 1; }); await A.p.waitForTimeout(150); await tight(A.p); ok((await zoom(A.p)) > 1.5, "On Air tab: the desk's mark turns it on"); await A.c.close();
})(), (async () => {
  const { p, c } = await open(ON, { q: "&renderer=canvas2d" }); ok((await btn(p)) === null && await p.evaluate(() => document.documentElement.dataset.sbxNocam === "1"), "SmallBall's plain drawing: no button, no camera"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
  const H = await open(ON + "localStorage.setItem('sbx-bcam-on','0');"); await H.p.evaluate(() => play(150)); ok((await btn(H.p)) === null && (await zoom(H.p)) === 1, "⚙ switch off: gone, and the whole park"); await H.c.close();
  const S = await open(ON); const t = await S.p.evaluate(() => { const st = document.getElementById("stage"), d = document.createElement("div"); d.id = "sbx-skin-sides"; d.style.cssText = `position:absolute;left:0;top:0;width:${st.offsetWidth}px;height:${st.offsetHeight}px`; d.innerHTML = '<i style="position:absolute;left:0;top:0;width:50px;height:100%"></i>'; st.after(d); return 1; }).then(() => tight(S.p)).then(() => S.p.evaluate(() => { const d = document.getElementById("sbx-skin-sides"); const w = document.querySelector(".stage-wrap").getBoundingClientRect(); return [d.style.transform + d.style.visibility, d.firstChild.getBoundingClientRect().right <= w.left + 1]; })); ok(/scale.*hidden/.test(t[0]) && t[1], "a skin's side strips move out with the park and aren't drawn", t); await S.c.close();
})()]);
await (async () => {
  // Big moments: a whole game, what the camera went in for
  const { p, c } = await open("localStorage.setItem('sbx-bcam','1');");
  const r = await p.evaluate(() => { smallball.seed = 901; smallball.reset("watch"); const o = { pitches: 0, near: 0, bad: 0, risp: 0, rispIn: 0, deep: 0, deepIn: 0, hr: 0, hrIn: 0, easy: 0, easyIn: 0, mid: 0, midIn: 0 }; let P = null, X = null, h = null, was = ""; const e = smallball, end = Date.now() + 40000;
    const close = () => { if (X) { if (X.risp) { o.risp++; o.rispIn += X.z > 1.2; } else if (X.hr) { o.hr++; o.hrIn += X.z > 1.15; } else if (X.d > 312) { o.deep++; o.deepIn += X.z > 1.15; } else if (X.d < 270 && !X.t) { o.easy++; o.easyIn += X.z > 1.02; } else if (!X.f) { o.mid++; o.midIn += X.z > 1.02; } } X = null; };
    while (Date.now() < end && !e.gameOver) { if (e.phase === "change") { let i = 0; while (i++ < 4000 && e.phase === "change") e.step(16); } play(4, 1, () => { const s = __sbxCam.s;
      if (e.phase === "windup" && was !== "windup") { const me = e.top ? 0 : 1, dn = e.score[1 - me] - e.score[me], m = e.bases.filter(Boolean).length, q = e.bso; P = { t: (q.ball === 3 && q.strike === 2 && q.out === 2) || (e.inning >= 8 && dn >= 0 && ((m && dn <= m) || (q.out === 2 && dn <= 3))), risp: e.bases[1] || e.bases[2] }; o.pitches++; }
      if (e.phase === "flight" && was === "windup" && s > 1.5) { o.near++; if (!P.t) o.bad++; } was = e.phase;
      if (e.phase === "play" && e.hit) { if (h !== e.hit) { close(); h = e.hit; X = { ...P, d: 0, z: 1 }; } if (Math.abs(e.ballAt.x) > e.ballAt.y + 20) X.risp = X.t = X.f = 1; if (e.ballHolder == null) X.d = Math.max(X.d, Math.hypot(e.ballAt.x, e.ballAt.y)); X.z = Math.max(X.z, s); X.hr = !!(e.play && e.play.homer); if (X.f) { X.d = 200; X.risp = 0; } } else close(); }); }
    return o; });
  ok(r.pitches > 60 && r.near / r.pitches < 0.25 && !r.bad, "Big moments: most pitches wide, close ones only in a tight spot", r);
  ok(r.risp > 0 && r.rispIn >= r.risp * 0.85, "Big moments: in for a ball in play with a man on second or third"); ok(r.hrIn === r.hr && r.deepIn >= r.deep * 0.8, "Big moments: in for a ball hit deep"); ok(r.easy > 0 && !r.easyIn, "Big moments: easy ones stay wide"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})();
await b.close(); console.log(bad ? bad + " FAILED" : "all ok"); process.exit(bad ? 1 : 0);
