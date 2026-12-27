// ⚽ node tools/soccer-play-test.mjs [picture folder]   the Soccer Tracker (docs/soccer): search, champions, the clock after the start,
// and the Derby's penalty kicks inside the page. The bot is blocked, so a test round never lands on the real high score board.
import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const docs = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "../docs"), pics = process.argv[2] || "";
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg" };
const S = http.createServer((q, r) => { let p = path.join(docs, decodeURIComponent(q.url.split("?")[0])); if (p.endsWith("/")) p += "index.html"; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(p)] || "application/octet-stream" }); r.end(e ? "" : d); }); });
await new Promise((f) => S.listen(0, f)); const at = `http://localhost:${S.address().port}/soccer/`;
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) bad++; };
const b = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
await Promise.all([["computer", 1280, 900], ["phone", 390, 664]].map(async ([n, w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h } }); await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
  const p = await c.newPage(), err = []; p.on("pageerror", (e) => err.push(e.message)); const shot = (k) => pics && p.screenshot({ path: `${pics}/${n}-${k}.png` });
  await p.goto(at); await p.waitForTimeout(800); await shot("top");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + ": nothing sticks out sideways");
  const z = await p.evaluate(() => { const r = document.querySelector(".hero").getBoundingClientRect(), i = [...document.querySelectorAll(".hero>*,.go2>*")].map((e) => e.getBoundingClientRect()); return [Math.round(r.bottom), innerHeight, Math.max(...i.map((x) => x.bottom)), document.querySelector(".go2").getBoundingClientRect().bottom, document.querySelector(".down").getBoundingClientRect().top]; });
  ok(Math.abs(z[0] - z[1]) < 3 && z[2] <= z[1] && (!z[4] || z[3] <= z[4]), n + ": the opening fills the screen and nothing is cut off", z);
  await p.fill("#q", "7694"); ok(/MerovinGian/.test(await p.innerText("#hits")), n + ": finds an old club by number");
  await p.fill("#cq", "212"); ok(/lostpatriot/.test(await p.innerText("#clist")), n + ": finds a season's champion");
  ok(/play\.smallball\.com\/soccer/.test(await p.innerText("#page")), n + ": shows the game's page");
  ok(/^\d+\.\d+\.\d+$/.test(await p.innerText("#vnow")) && (await p.$$("#vlist li")).length > 2, n + ": the version tracker lists the versions");
  await p.click("#hbtn"); const f = await (await p.waitForSelector("#box iframe")).contentFrame(); await f.waitForFunction(() => globalThis.derbyTest && derbyTest.now.scr === "play", null, { timeout: 20000 }); await p.waitForTimeout(1500); await shot("play");
  const r = await (await f.$("#cv")).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * .8; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(x + i * 8, y - i * .08 * r.height); await p.waitForTimeout(16); } await p.mouse.up();
  ok(await f.waitForFunction(() => derbyTest.now.dots.length === 1, null, { timeout: 9000 }).then(() => true, () => false), n + ": a swipe takes a penalty kick");
  await p.click("#pbtn"); ok(!(await p.$("#box iframe")), n + ": Close puts the game away"); ok(!err.length, n + ": no page errors", err); await c.close();
}));
const p = await b.newPage(); await p.addInitScript(() => { const o = Date.now; Date.now = () => o() + 40 * 864e5; }); await p.goto(at); ok(/has started/.test(await p.innerText("header.hero")), "after the start the clock gives way"); await b.close(); S.close(); process.exit(bad ? 1 : 0);
