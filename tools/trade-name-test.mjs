// ✏️ No trading name yet: Accept, No thanks, Put up for trade, an offer link and a comment all ask for one on the spot and then finish.
// The real pages in Chromium with the real bot and trading relay on fake storage. node tools/trade-name-test.mjs [phone]
import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { execSync } from "child_process";
const { chromium } = createRequire(import.meta.url)(execSync("npm root -g").toString().trim() + "/playwright");
const { world } = await import("./card-trading-test.mjs");
const pk = (t) => JSON.parse(fs.readFileSync(`docs/cards/packs/486/${t}.json`)), at = new Date(Date.now() - 3600e3).toISOString(); let mint = 100;
const mk = (t, i) => ({ ...pk(t).men[i], par: "", ed: "xmas", club: pk(t).club, season: 486, at, mint: mint++ }), id = (c) => c.mint + "-" + Date.parse(c.at).toString(36), six = (t) => [0, 1, 2, 3, 4, 5].map((i) => mk(t, i));
const A = six("1008"), Z = { ann: { clubs: ["1008"], cards: A } }; for (const k of ["bob", "cat", "dan", "eve", "gus"]) Z[k] = { clubs: ["654"], cards: six("654") };
Z.fay = { clubs: ["654"], cards: [...six("654"), ...six("654")] };
const W = await world(Z), tb = W.obj.tBase.bind(W.obj); W.obj.tBase = async (b) => Object.assign(await tb(b) || {}, { turnin: true });
const T = { ".mjs": "text/javascript", ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json" }, phone = process.argv[2] === "phone", br = await chromium.launch(), errs = [];
await W.as("ann", { do: "name", x: "Annie" });
const as = async (k) => {
  const cx = await br.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 900 }, hasTouch: phone });
  await cx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()), h = u.hostname, H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-type": "application/json" };
    if (q.method() === "OPTIONS") return r.fulfill({ status: 200, headers: H, body: "" });
    if ((h.startsWith("sbsn-live") && u.pathname === "/trade") || (h.startsWith("smallball-bot") && u.pathname.startsWith("/cards"))) { const x = await W[h.startsWith("sbsn") ? "relay" : "bot"](new Request(q.url(), { method: q.method(), headers: { "cf-connecting-ip": k }, body: q.postData() || undefined })).catch(() => null); let y = x && await x.text(); if (k === "fay" && h.startsWith("smallball-bot")) { try { const j = JSON.parse(y); if (j.cards) y = JSON.stringify(Object.assign(j, { cap: 150, capAt: 1, turnin: true })); } catch { /* not json */ } } return x ? r.fulfill({ status: x.status, headers: H, body: y }) : r.abort(); }
    if (h === "smallball.club") { let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ contentType: T[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (h.includes("google") || h.includes("gstatic")) return r.abort(); return r.fulfill({ status: 200, headers: H, body: "{}" }); });
  await cx.addInitScript((a) => localStorage.setItem("sbx-alerts-me", JSON.stringify(a)), { e: k + "@example.com", k: "signkey-" + k });
  const p = await cx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errs.push(k + " " + e.message)); return p; };
let bad = 0; const ok = (v, t) => { console.log(v ? "✅" : "❌", t); if (!v) bad++; }, U = "https://smallball.club/cards/trade/", box = ".cnm[open]";
const offer = (k, i) => W.as("ann", { do: "offer", to: W.id[k], give: [id(A[i])], get: [id(Z[k].cards[i])] }), st = (o) => W.st.get("o:" + o.id).st;
const run = { async accept() {
  const o = await offer("bob", 0), p = await as("bob"); await p.goto(U + "#offers"); await p.click("[data-yes]"); await p.click("[data-yes]"); await p.waitForSelector(box);
  ok(/What should other players call you/.test(await p.textContent(box)) && st(o) === "open", "Accept without a name: the box opens right there, nothing traded yet");
  if (process.argv[3]) await p.screenshot({ path: process.argv[3] }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "it fits the screen");
  await p.click(box + " .alt"); await p.waitForSelector("text=Nothing changed"); ok(st(o) === "open" && await p.locator("[data-yes]:enabled").count() === 1, "Not now: the offer still waits");
  await p.click("[data-yes]"); await p.waitForSelector(box); await p.fill("#cnmI", "Annie"); await p.click(box + " .btn"); await p.waitForSelector("text=already uses"); ok(true, "a taken name says so in the box");
  await p.fill("#cnmI", "Pack1998"); await p.keyboard.press("Enter"); await p.waitForSelector("text=🤝 Traded"); ok(st(o) === "done" && (await W.binder("bob")).includes(A[0].mint), "name saved, and the trade went through by itself");
}, async no() { const o = await offer("cat", 1), p = await as("cat"); await p.goto(U + "#offers"); await p.click("[data-no]"); await p.fill("#cnmI", "Cat Fan"); await p.click(box + " .btn"); await p.waitForSelector("text=Turned down"); ok(st(o) === "no", "No thanks: asks, then turns it down");
}, async link() { await W.as("ann", { do: "up", c: id(A[3]) }); const p = await as("dan"); await p.goto(U + `#ask=${W.id.ann}.${id(A[3])}`); await p.waitForSelector(box); await p.fill("#cnmI", "Danny"); await p.click(box + " .btn"); await p.waitForSelector("#send"); ok(true, "an offer link: name, then the offer opens"); 
}, async up() { const p = await as("eve"), c = id(Z.eve.cards[2]); await p.goto(U + "#mine"); await p.click(`[data-up="${c}"]`); await p.waitForSelector(box); await p.fill("#cnmI", "Evie"); await p.click(box + " .btn"); await p.click('[data-do="up"]'); await p.waitForSelector(".tile.on"); ok((await W.board()).list.some((x) => x.id === c), "Put up for trade: name, then the card goes up");
}, async say() { const p = await as("gus"); await p.goto(`https://smallball.club/cards/#card=${id(A[4])}`); await p.fill(".cvw-f[data-nm] input", "Gus"); await p.click(".cvw-f button"); await p.waitForSelector(".cvw-f:not([data-nm]) input"); await p.fill(".cvw-f input", "What a card"); await p.click(".cvw-f button"); await p.waitForSelector(".cvw-t >> text=What a card"); ok(true, "a comment on a card: name, then the comment, without leaving the card");
}, async turnin() { const p = await as("fay"); await p.goto("https://smallball.club/cards/open/?solo#mine"); await p.waitForSelector('[data-mode="turnin"]'); await p.evaluate(() => localStorage.setItem("sbx-binder-view", "grid")); await p.click('[data-mode="turnin"]'); await p.waitForTimeout(600);
  for (let i = 0; i < 10; i++) await p.locator(".sbk:enabled", { hasText: /^(?!✓).*(Pick|Turn in)/ }).first().click(); await p.click("#tinGo"); await p.waitForSelector(box); await p.fill("#cnmI", "Fay"); await p.click(box + " .btn"); await p.waitForSelector(box, { state: "detached" }); let left = 12; for (let i = 0; i < 40 && left !== 2; i++) { await p.waitForTimeout(150); left = (await W.binder("fay")).filter((m) => Z.fay.cards.some((c) => c.mint === m)).length; } /* the new pack may be in there already */ ok(left === 2, "Turn in 10: name, then the 10 cards are turned in" + (left === 2 ? "" : `: ${left} left, page says "${await p.textContent("#mineSm")}"`)); } };
await Promise.all(Object.entries(run).map(([n, f]) => f().catch((e) => { bad++; console.log("❌", n, "stopped:", e.message.split("\n")[0]); })));
console.log("page errors:", errs.join(" | ") || "none"); await br.close(); process.exit(bad || errs.length ? 1 : 0);
