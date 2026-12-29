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
// 👆 swiping: real touches on a phone, then mouse drag, trackpad, arrows and keys on a computer
{ const p = await page({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), cdp = await p.context().newCDPSession(p), T = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const swipe = async (x0, y0, x1, y1, mid) => { await T("touchStart", x0, y0); for (let i = 1; i <= 8; i++) await T("touchMove", x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); if (mid) await mid(); await T("touchEnd"); await p.clock.runFor(400); };
  await p.goto(url); let half;
  await swipe(330, 480, 110, 490, async () => { await p.waitForTimeout(120); half = await p.evaluate(() => [...document.querySelectorAll("#nb .ds")].map((x) => Math.round(new DOMMatrix(getComputedStyle(x).transform).e)).join()); if (shots) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(shots, "swipe-mid.png") }); } });
  ok(half === "-220,170,0,0", "phone: the pictures follow the finger", half); ok(await up(p) === 2, "phone: a swipe left goes to the next picture", await up(p));
  await swipe(60, 480, 300, 480); ok(await up(p) === 1, "phone: a swipe right goes back", await up(p));
  await swipe(60, 480, 300, 480); ok(await up(p) === 0 && await shown(p) === "0,0,0,0", "phone: and back to the ballpark", [await up(p), await shown(p)]);
  const row = await p.locator("#sb-lg").boundingBox(); await swipe(300, row.y + 20, 80, row.y + 25); ok(await up(p) === 1 && p.url() === url, "phone: a swipe that starts on a link moves the picture, doesn't open the link", [await up(p), p.url()]);
  await swipe(200, 480, 170, 480); await p.clock.runFor(30000); const y0 = await p.evaluate(() => scrollY); await swipe(200, 600, 210, 250); ok(await p.evaluate(() => scrollY) > y0 + 100 && await up(p) === 1, "phone: up and down still scrolls the page", await up(p));
  ok(await p.evaluate(() => !document.querySelector("#nb.sw, #nb .gl, #nb [style*=translate]") && document.documentElement.scrollWidth <= innerWidth), "phone: nothing left behind", await p.evaluate(() => [[...document.querySelectorAll("#nb.sw, #nb .gl, #nb [style*=translate]")].map((x) => x.outerHTML.slice(0, 200)), document.documentElement.scrollWidth, innerWidth])); ok(!p.errs.length, "phone: no errors", p.errs); }
{ const p = await page({ viewport: { width: 1371, height: 716 } }); await p.goto(url); const go = async (f, want, n) => { await f(); await p.clock.runFor(700); ok(await up(p) === want, "computer: " + n, await up(p)); };
  const drag = async (x0, x1) => { await p.mouse.move(x0, 420); await p.mouse.down(); await p.mouse.move((x0 + x1) / 2, 422, { steps: 4 }); await p.mouse.move(x1, 424, { steps: 4 }); await p.mouse.up(); };
  await go(() => p.click("#nb-r"), 2, "the right arrow"); await go(() => p.click("#nb-l"), 1, "the left arrow"); await go(() => p.keyboard.press("ArrowRight"), 2, "the → key"); await go(() => p.keyboard.press("ArrowLeft"), 1, "the ← key");
  await go(() => drag(900, 500), 2, "a mouse drag"); await go(() => drag(900, 880), 2, "a tiny drag springs back"); await go(async () => { for (let i = 0; i < 12; i++) await p.mouse.wheel(30, 0); }, 3, "one trackpad swipe = one picture"); await go(() => p.mouse.wheel(0, 40), 3, "the wheel still scrolls");
  await p.evaluate(() => scrollTo(0, 0)); await go(async () => { for (let i = 0; i < 5; i++) await p.click("#nb-r"); }, 3, "five quick clicks go all the way round");
  const g = await p.locator("#cm-go").count(); await p.click("#nb-c button:nth-child(3)"); await p.clock.runFor(1500); await Promise.all([p.waitForURL((u) => String(u) !== url), p.click("#cm-go")]); ok(g && p.url() !== url, "computer: a plain click still opens the button", p.url()); ok(!p.errs.length, "computer: no errors while swiping", p.errs); }
await b.close(); srv.close(); console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
