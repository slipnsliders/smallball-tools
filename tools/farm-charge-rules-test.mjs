// 🌱 Farm Hill charges in SB Alerts and the iPhone widget go by the Farm's own rules. Everything is made up; no site is contacted.
// Run from the repo root: node tools/farm-charge-rules-test.mjs [folder for pictures]   (needs playwright)
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import vm from "node:vm"; import assert from "node:assert"; import { createRequire } from "node:module";
let pw; try { pw = createRequire(import.meta.url)("playwright"); } catch { pw = createRequire("/opt/node-tools/node_modules/")("playwright"); }
const H = 36e5, iso = (h) => new Date(Date.now() + h * H).toISOString();
// 1. what the Hill script puts on the board
{
  const G = vm.createContext({ console, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty: () => {} }) }, CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) }, SpreadsheetApp: { getActive: () => ({ getSheetByName: () => ({}) }) }, Utilities: { formatDate: () => "" } });
  vm.runInContext(fs.readFileSync("hold-the-hill/HoldTheHill.gs", "utf8"), G);
  const man = (id, who, r) => ({ Email: who + "@x.com#" + id, Discord: who, ClubID: String(id), Status: "Active", Rank: r }), rows = [man(1, "al", 0), man(2, "bo", 1), man(3, "bo", 2)], C = { SEASON: 1.5, COOLDOWN_HOURS: 12, ITEMS_ON: "true" };
  const it = (e, k, a, notes) => ({ Email: e, Item: k, Action: a, Season: 1.5, Notes: notes || "" });
  const tables = { [vm.runInContext("SHEETS.MATCHES", G)]: [{ Date: iso(-2), WinnerEmail: "bo@x.com#3", LoserEmail: "al@x.com#1" }, { Date: iso(-13), WinnerEmail: "bo@x.com#2", LoserEmail: "al@x.com#1" }], [vm.runInContext("SHEETS.ITEMS", G)]: [it("bo@x.com", "eraser", "Bought", "🌱 Farm item"), it("bo@x.com", "mulligan", "Bought")] };
  Object.assign(G, { readTable_: (n) => ({ rows: tables[n] || [] }), farmRules_: () => true, itemCooling_: () => null, log_: (a, b, c) => { throw Error(b + c); } });
  const R = G.farmRematch_(C, { rows }); assert.equal(R.length, 1); assert.equal(R[0].a + "-" + R[0].b, "1-3"); assert.ok(Math.abs(Date.parse(R[0].until) - Date.now() - 10 * H) < 6e4);
  const I = G.farmItems_(C, { rows }), full = G.itemPrices_(C); assert.equal(JSON.stringify(I.holders), '[{"name":"bo","items":[{"k":"eraser","n":1}],"cool":false}]', "only the Farm item counts"); assert.equal(I.prices.eraser, Math.round(full.eraser * 0.33)); assert.ok(!("slot" in I.prices) && !("golden" in I.prices));
  console.log("✅ Hill script: rematch waits, Farm bag and prices");
}
const p = (rank, name, id, x) => ({ rank, name, club: name + " Club", clubId: id, w: 1, l: 1, ...x }), men = (gk) => [p(1, "One", 101, gk && { gk: 7 }), p(2, "Two", 102, gk && { gk: 7 }), p(3, "Three", 103, gk && { gk: 5 }), p(4, "Four", 104, gk && { gk: 5 }), p(5, "Fan", 11, gk && { gk: 5 }), p(6, "Six", 106, gk && { gk: 5 })];
const farmOld = { ace: p(0, "Dog", 100), ladder: men(), charges: [], moundOpenTo: 1, bell: { open: false, margin: 3 } };
const farmNew = { ...farmOld, ladder: men(1), reach: 3, anyWin: false, rematch: [{ a: "103", b: "11", until: iso(5) }], items: { prices: { eraser: 330, mulligan: 330, knuckles: 413, bounty: 248 }, holders: [{ name: "Two", items: [{ k: "knuckles", n: 1 }], cool: false }] } };
const board = (farm) => ({ reach: 3, moundOpenTo: 2, formLink: "https://example.com/f", ace: p(0, "Ace", 900), ladder: [p(1, "Main", 901)], charges: [], items: { prices: { eraser: 1000, mulligan: 1000 }, holders: [{ name: "Fan", items: [{ k: "eraser", n: 2 }, { k: "mulligan", n: 1 }], cool: false }] }, wallet: [{ name: "Fan", bank: 5000, items: ["🧽×2", "🔁"] }], farm });
// 2. the iPhone widget
{
  const src = fs.readFileSync("docs/alerts/widget-core.js", "utf8"), a = src.indexOf("function hillMine("), hm = vm.runInNewContext("(" + src.slice(a, src.indexOf("\n}\n", a) + 2) + ")", { Date });
  const t = (f) => hm(board(f), ["11"])[0].t.map((x) => x.n + ": " + x.s).join(" | ");
  assert.equal(t(farmOld), "#2 Two: win by 4+ | #3 Three: win by 3+ | #4 Four: just win"); assert.equal(t(farmNew), "#2 Two: win by 2+ | #3 Three: ⏳ rematch wait | #4 Four: just win");
  assert.match(t({ ...farmNew, bell: { open: true, margin: 3 } }), /^🌱 Dog: 🔔 Bell · win by 3\+/); assert.match(t({ ...farmNew, moundOpenTo: 5 }), /^🌱 Dog: title shot/);
  console.log("✅ widget");
}
// 3. the page
const T = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png" };
const srv = http.createServer((q, r) => { const u = new URL(q.url, "http://x"), f = path.join("docs", u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "text/plain" }); r.end(e ? "" : b); }); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
async function page(farm, pic, tap) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: "block" }), P = await c.newPage(), errs = [], sent = []; P.on("pageerror", (e) => errs.push(String(e)));
  await P.route((u) => u.hostname !== "127.0.0.1", (r) => { const q = r.request(), j = (o) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(o) });
    if (q.method() === "OPTIONS") return j({}); if (/hill\/board/.test(q.url())) return j(board(farm)); if (/\/league\/web/.test(q.url())) { const x = JSON.parse(q.postData()); sent.push(x); return j(x.do === "me" ? { ok: true, email: "f@e.com", k: "k", clubs: ["11"], on: true, prefs: {}, push: "md", noMail: "" } : { ok: false }); } return r.abort(); });
  await P.addInitScript(() => localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: "f@e.com", k: "k" })));
  await P.goto("http://127.0.0.1:" + srv.address().port + "/alerts/?app=1", { waitUntil: "load" }); await P.waitForTimeout(900); await P.click('[data-sec="c-mound"]'); await P.waitForTimeout(400);
  const chips = await P.$$eval("#hill-list .hcl.fm .ht", (L) => L.map((x) => x.childNodes[0].textContent.replace("🥊 ", "") + ": " + x.querySelector("small").textContent + (x.tagName === "A" ? "" : " [off]"))); let box = "";
  if (tap) { await P.click(`#hill-list .hcl.fm a[data-hc="${tap}"]`); box = await P.innerText("#hill-list .hcl.fm .hcf"); await P.click("#hill-list .hcl.fm .hcf .go"); await P.waitForTimeout(200); }
  const dir = process.argv[2]; if (dir) { fs.mkdirSync(dir, { recursive: true }); if (tap) { await P.reload(); await P.waitForTimeout(900); if (!(await P.isVisible("#hill-list .hcl.fm"))) await P.click('[data-sec="c-mound"]'); await P.click(`#hill-list .hcl.fm a[data-hc="${tap}"]`); } await (await P.$("#hill-list .hcl.fm")).screenshot({ path: path.join(dir, pic + ".png") }); }
  assert.deepEqual(errs, []); await c.close(); return { chips, box, sent: sent.filter((x) => x.do === "hcharge") };
}
const [A, N, D, W] = await Promise.all([page(farmOld, "farm-before-hill-update", "102"), page(farmNew, "farm-charge", "102"), page({ ...farmNew, moundOpenTo: 5 }, "farm-dog", "farm dog"), page({ ...farmNew, anyWin: true, rematch: [] }, "any-win")]);
assert.deepEqual(A.chips, ["#2 Two: win by 4+", "#3 Three: win by 3+", "#4 Four: just win", "#1 One: 🪜 with a Ladder Jump"], "an older board still gets the Farm's rules"); assert.ok(!/bag|₵/.test(A.box), "no Hill items offered on a Farm charge");
assert.deepEqual(N.chips, ["#2 Two: 🥊 knuckles on: +1 run · win by 2+", "#3 Three: ⏳ rematch " + new Date(farmNew.rematch[0].until).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }) + " [off]", "#4 Four: just win", "#1 One: 🪜 with a Ladder Jump"]);
assert.match(N.box, /Farm bag: nothing that fits/); assert.match(N.box, /₵330/); assert.ok(!/IN YOUR BAG|₵1000/.test(N.box)); assert.equal(N.sent[0].item, "", "nothing is bought unless it's picked");
assert.match(D.chips[0], /Dog: title shot/); assert.equal(D.sent[0].item, "", "a Hill Mulligan is never picked for the Farm Dog"); assert.equal(W.chips[0], "#2 Two: 🥊 knuckles on: +1 run · just win");
console.log("✅ SB Alerts page"); await b.close(); srv.close(); console.log("All good");
