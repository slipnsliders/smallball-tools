// Test for the Stock Draft Report (docs/stock-draft/): off until its data says so, and the sample works on a computer and a phone.
//   node tools/stock-draft-test.mjs [folder for screenshots]
import fs from "fs"; import path from "path"; import http from "http"; import url from "url"; import { createRequire } from "module";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), docs = path.join(root, "docs"), shots = process.argv[2], req = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "playwright", "/opt/node22/lib/node_modules/playwright", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = req(p); break; } catch (_) {} }
let bad = 0; const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) bad++; };
const live = JSON.parse(fs.readFileSync(path.join(docs, "stock-draft/data.json"), "utf8")), raw = fs.readFileSync(path.join(docs, "stock-draft/data.json"), "utf8") + fs.readFileSync(path.join(docs, "stock-draft/sample.json"), "utf8");
ok(!/score|learn|forget|roll|rank/i.test(raw), "the data files hold no private number");
const links = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "stock-draft") walk(p); } else if (/\.(html|m?js)$/.test(e.name) && fs.readFileSync(p, "utf8").includes("stock-draft/")) links.push(path.relative(root, p)); } })(docs);
if (live.state !== "open") ok(!links.length, "nothing on the site links to it while it's off " + links.join(", "));
const T = { html: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json" };
const srv = http.createServer((q, s) => { let p = path.join(docs, decodeURIComponent(q.url.split("?")[0])); if (p.endsWith("/")) p += "index.html"; if (!p.startsWith(docs) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": T[p.split(".").pop()] || "application/octet-stream" }); s.end(fs.readFileSync(p)); });
await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const base = `http://127.0.0.1:${srv.address().port}/stock-draft/`;
const b = await pw.chromium.launch();
for (const [name, width, height] of [["computer", 1200, 900], ["phone", 390, 844]]) {
  const cx = await b.newContext({ viewport: { width, height }, reducedMotion: "reduce" }), errs = []; await cx.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
  const p = await cx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  if (live.state !== "open") { await p.goto(base); await p.waitForFunction(() => /yet/.test(document.getElementById("sd").textContent)); ok(!(await p.$("#sd-grid")), name + ": off, no clubs shown"); }
  await p.goto(base + "?sample"); await p.waitForSelector("#sd-club h2");
  ok((await p.$$("#sd-grid tbody tr")).length === 16 && /made up/.test(await p.textContent(".sd-sample")), name + ": the sample shows 16 clubs and says it's made up");
  await p.click("#sd-grid tr:nth-child(4) button"); const club = await p.textContent("#sd-club h2"); await p.click("#sd-want"); await p.selectOption("#sd-vs", { index: 2 });
  ok(/Gold is/.test(await p.textContent("#sd-club")) && (await p.$$("#sd-chart polyline")).length === 16, name + ": two clubs side by side");
  if (shots) await p.screenshot({ path: path.join(shots, `stock-${name}.png`), fullPage: true });
  await p.reload(); await p.waitForSelector("#sd-list li"); ok((await p.textContent("#sd-list")).includes(club), name + ": a starred club is still on the list after a refresh");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ": nothing runs off the side"); ok(!errs.length, name + ": no page errors " + errs.join(" | ")); await cx.close();
}
await b.close(); srv.close(); console.log(bad ? bad + " failed" : "All good"); process.exit(bad ? 1 : 0);
