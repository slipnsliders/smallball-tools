// 🎬 smallball.club front page pictures: each visit opens on the next one, and they keep turning with the mouse resting on them. node tools/home-slides-test.mjs [firefox]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { execSync } from "node:child_process";
const req = createRequire(import.meta.url); let pw; for (const n of ["playwright-core", "playwright"]) { try { pw = pw || req(n); } catch { try { pw = pw || req(path.join(execSync("npm root -g").toString().trim(), n)); } catch {} } }
const root = path.resolve(import.meta.dirname, "../docs"), T = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".json": "application/json" };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/") || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, "index.html"); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/`, shots = process.env.SHOTS; let bad = 0;
const ok = (v, n, x) => { console.log((v ? "ok   " : "FAIL ") + n + (v ? "" : " " + JSON.stringify(x))); if (!v) bad++; };
const b = await pw[process.argv[2] === "firefox" ? "firefox" : "chromium"].launch();
const up = (p) => p.evaluate(() => [...document.querySelectorAll("#nb-c button:not(#nb-p)")].findIndex((x) => x.getAttribute("aria-current") === "true"));
const shown = (p) => p.evaluate(() => [...document.querySelectorAll("#nb .ds")].map((x) => +getComputedStyle(x).opacity).join());
async function page(o) { const c = await b.newContext(o), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); await p.route((u) => u.hostname !== "127.0.0.1", (r) => r.request().url().endsWith("/simcup") ? r.fulfill({ json: { ok: true, off: o.off, close: Date.UTC(2027, 0, 1, 23), in: Array(18).fill({}) }, headers: { "access-control-allow-origin": "*" } }) : /fonts\.g/.test(r.request().url()) && shots ? r.continue() : r.abort()); await p.clock.install({ time: o.time || Date.UTC(2026, 11, 28, 20) }); return p; }
for (const [n, o] of [["computer", { viewport: { width: 1371, height: 716 } }], ["phone", { viewport: { width: 390, height: 844 }, hasTouch: true }], ["less motion", { reducedMotion: "reduce" }]]) {
  const p = await page(o), got = [], op = [];
  for (let i = 0; i < 6; i++) { await p.goto(url, { waitUntil: "load" }); got.push(await up(p)); op.push(await shown(p)); if (shots && i < 5) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, n.replace(" ", "-") + i + ".png") }); } }
  ok(got.join() === "1,2,3,4,0,1", n + ": six visits open on Sim Cup, Coaches mode, film, soccer, park, Sim Cup", got); ok(op.join(" ") === "1,0,0,0 0,1,0,0 0,0,1,0 0,0,0,1 0,0,0,0 1,0,0,0", n + ": the right picture is up at once, no fade from the park", op);
  if (n === "computer") {
    ok(/^Sign-ups close in 4 days, 3 hours$/.test(await p.innerText("#cp-q")), "counts down to the lock", await p.innerText("#cp-q")); ok(await p.innerText("#cp-n") === "18 clubs signed up so far", "counts the clubs", await p.innerText("#cp-n"));
    const h = await p.locator("#nb").boundingBox(); await p.mouse.move(h.x + 20, h.y + 60); await p.clock.runFor(10000); ok(await up(p) === 2, "turns with the mouse resting on the picture", await up(p));
    await p.locator("#cm-go").hover(); await p.clock.runFor(20000); ok(await up(p) === 2, "waits while the mouse is on the button", await up(p));
    await p.mouse.move(3, 300); await p.clock.runFor(10000); ok(await up(p) === 3, "then goes on", await up(p));
    await p.click("#nb-p"); await p.clock.runFor(30000); ok(await up(p) === 3, "❚❚ stops it", await up(p)); await p.click("#nb-p"); await p.clock.runFor(10000); ok(await up(p) === 4, "▶ starts it again", await up(p));
    await p.click("#nb-c button:nth-child(3)"); await p.clock.runFor(30000); ok(await up(p) === 2, "a picked dot stays", await up(p));
  }
  if (n === "phone") { await p.evaluate(() => { const nb = document.getElementById("nb"); for (const t of ["pointerdown", "pointercancel"]) nb.dispatchEvent(new PointerEvent(t, { pointerType: "touch", bubbles: true })); }); await p.clock.runFor(10000); ok(await up(p) === 2, "a scroll doesn't stop it", await up(p)); await p.touchscreen.tap(20, 300); await p.clock.runFor(20000); ok(await up(p) === 2, "a tap does", await up(p)); }
  if (n === "less motion") { await p.clock.runFor(30000); ok(await up(p) === 1, "no turning by itself", await up(p)); }
  ok(!p.errs.length, n + ": no errors", p.errs); await p.context().close();
}
{ const p = await page({ time: Date.UTC(2027, 0, 2, 20) }); await p.goto(url); await p.waitForTimeout(400); ok(await up(p) === 0, "after the lock a new visitor starts at the park", await up(p)); await p.goto(url); await p.waitForTimeout(400); ok(await p.innerText("#cp-q") === "This weekend, 8 PM ET on SBSN" && await p.innerText("#cp-go") === "See the clubs", "and the Sim Cup says it's on", await p.innerText("#cp-q")); }
{ const p = await page({ off: true }); await p.goto(url); await p.waitForTimeout(400); ok(await up(p) === 2 && await p.locator("#nb-c button:visible").count() === 5, "called off: it steps aside, dot and all", await up(p)); }
await b.close(); srv.close(); console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
