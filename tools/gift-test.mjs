// 🎁 smallball.club/gift/: the present stays shut until Christmas morning, unwraps in three taps, and hands the name to the games.
// node tools/gift-test.mjs [folder for pictures]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), out = process.argv[2], T = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg" };
const srv = http.createServer((q, r) => { let f = path.join("docs", decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; try { const b = fs.readFileSync(f); r.writeHead(200, { "content-type": T[f.split(".").pop()] || "application/octet-stream" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
await new Promise((r) => srv.once("listening", r)); const at = "http://localhost:" + srv.address().port, b = await chromium.launch(); let bad = 0;
const ok = (v, s) => { console.log((v ? "ok   " : "FAIL ") + s); if (!v) bad++; }, shot = (p, n, o) => out && p.screenshot({ path: out + "/" + n + ".png", ...o });
for (const [name, w, h] of [["phone", 390, 844], ["small", 360, 640], ["ipad", 820, 1180], ["computer", 1440, 900]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900 }), p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()));
  await p.clock.setFixedTime(new Date(2026, 11, 24, 15)); await p.goto(at + "/gift/"); await p.waitForTimeout(500); await shot(p, name + "-shut");
  await p.click("#box"); ok(await p.locator("#stage").getAttribute("data-step") === "0" && /9 hours/.test(await p.textContent("#hint")), name + ": shut on Christmas Eve, " + await p.textContent("#hint"));
  const B = await p.locator("#box").boundingBox(); ok(B.y + B.height < h + 40, name + ": the present is on the first screen"); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ": nothing sticks out sideways");
  await p.clock.setFixedTime(new Date(2026, 11, 25, 6)); await p.reload(); await p.waitForTimeout(300); ok(await p.textContent("#hint") === "Tap the bow!", name + ": opens Christmas morning");
  for (let i = 1; i < 4; i++) { await p.click("#box"); await p.waitForTimeout(i < 3 ? 900 : 300); await shot(p, name + "-" + i); await p.waitForTimeout(i < 3 ? 0 : 1300); }
  ok(await p.locator("#go").isVisible() && await p.locator("#games a").count() === 9, name + ": three taps and the games are out"); await shot(p, name + "-open"); await shot(p, name + "-all", { fullPage: true });
  await p.click("#who >> text=Grandma"); ok(/grandma”/.test(await p.textContent("h1")), name + ": the grown-up changes"); await p.fill("#other", "Papa Joe"); ok(/Papa Joe”/.test(await p.textContent("h1")), name + ": or any name");
  await p.click("#fb"); await p.waitForTimeout(700); ok(await p.locator("#sbc-fb").count() === 1, name + ": the feedback form opens"); await shot(p, name + "-fb"); await p.reload();
  ok(await p.inputValue("#other") === "Papa Joe", name + ": remembered"); for (let i = 1; i < 4; i++) { await p.click("#box"); await p.waitForTimeout(1000); }
  await p.fill("#kid", "Sam"); await p.click("#go"); await p.waitForURL(/\/hit\//); await p.waitForTimeout(2500); ok(await p.evaluate(() => JSON.parse(localStorage["hit-me"]).n) === "Sam", name + ": the name is on their player"); await shot(p, name + "-hit");
  ok(!await p.locator("#sbc-fb-tab").isVisible(), name + ": no feedback tab in front of the child"); ok(!errs.length, name + ": no errors " + errs.join(" | ")); await c.close();
}
{ const p = await b.newPage(); await p.clock.setFixedTime(new Date(2026, 11, 24, 15)); await p.goto(at + "/gift/?peek=1#from=grandpa"); ok(await p.textContent("#hint") === "Tap the bow!" && /grandpa”/.test(await p.textContent("h1")), "peek opens early and the link says who it's from"); await p.goto("about:blank"); await p.goto(at + "/gift/?peek=1#from=badword"); ok(/dad”/.test(await p.textContent("h1")), "a made-up name in the link is ignored"); }
{ const p = await b.newPage(); await p.goto(at + "/hit/"); await p.waitForSelector("#start:not([hidden])"); await p.evaluate(() => localStorage.setItem("hit-par", JSON.stringify({ games: { hit: true, catch: true, derby: false } }))); await p.goto(at + "/gift/?peek=1"); ok(await p.locator(".derby").count() === 0, "no Derby if a grown-up turned it off"); }
await b.close(); srv.close(); console.log(bad ? bad + " failed" : "All good"); process.exit(bad ? 1 : 0);
