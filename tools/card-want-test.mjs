// 🙋 "Want your players' cards?" and 🤝 "Offer him to his owner": the real card pages in Chromium, with the real bot, trading relay and
// Messages on fake storage. Run from the repo root: node tools/card-want-test.mjs [phone]
import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { execSync } from "child_process";
const { chromium } = createRequire(import.meta.url)(execSync("npm root -g").toString().trim() + "/playwright");
const { world } = await import("./card-trading-test.mjs");
const MO = "654"; const pk = (t) => JSON.parse(fs.readFileSync(`docs/cards/packs/486/${t}.json`)); let mint = 100;
const at = new Date(Date.now() - 3600e3).toISOString(), mk = (t, i, o = {}) => ({ ...pk(t).men[i], par: "", ed: "xmas", club: pk(t).club, season: 486, at, mint: mint++, ...o });
const W = await world({ you: { clubs: ["1008"], cards: [mk("1008", 0), mk("1008", 1), mk(MO, 2, { par: "gold", serial: 7 }), mk(MO, 3)] }, mo: { clubs: [MO], cards: [mk("1008", 0), mk("1008", 2), mk("1008", 3), mk("1008", 4), mk(MO, 3)] }, jw: { clubs: ["8897"], cards: [mk("1008", 5), mk("1008", 2)] }, no: { clubs: [], cards: [] } });
for (const [k, c] of [["you", "1008"], ["mo", MO], ["jw", "8897"]]) { const kk = "cards:" + W.id[k], B = JSON.parse(W.kv[kk]); B.xmas = { [c]: Date.now() }; W.kv[kk] = JSON.stringify(B); }
await W.as("mo", { do: "name", x: "Moonshot" });
// a real Messages object beside the trading one
const M = new Map(), S = { get: async (k) => structuredClone(M.get(k)), put: async (k, v) => { M.set(k, structuredClone(v)); }, delete: async (k) => M.delete(k), list: async ({ prefix = "" } = {}) => new Map([...M].filter(([k]) => k.startsWith(prefix))) };
const wf = globalThis.fetch; globalThis.fetch = async (u, o) => { const m = String(u).match(/(?:docs|smallball-tools|smallball\.club)\/((?:cards|hill|tournaments|t)\/[^?]+)/); if (m) { try { return new Response(fs.readFileSync("docs/" + m[1])); } catch { return new Response("", { status: 404 }); } } return wf(u, o); };
const PM = new W.obj.constructor({ storage: S }, { BOT: { fetch: (u, o) => (String(u).includes("/pm/note") ? new Response("{}") : W.bot(new Request(u, o))) } });
const pm = async (b) => (await PM.pm(new Request("https://relay/pm", { method: "POST", headers: { "x-ip": "t" }, body: JSON.stringify(b) }))).json(), au = (k) => ({ e: k + "@example.com", k: "signkey-" + k });
const T = { ".mjs": "text/javascript", ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };
const phone = process.argv[2] === "phone", br = await chromium.launch(), errs = [];
const as = async (k) => { const cx = await br.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 900 }, deviceScaleFactor: 1, hasTouch: phone });
  await cx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()), h = u.hostname, H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-type": "application/json" };
    if (q.method() === "OPTIONS") return r.fulfill({ status: 200, headers: H, body: "" });
    if (h.startsWith("sbsn-live") && u.pathname === "/pm") return r.fulfill({ status: 200, headers: H, body: JSON.stringify(await pm(JSON.parse(q.postData()))) });
    if (h.startsWith("sbsn-live") || (h.startsWith("smallball-bot") && u.pathname.startsWith("/cards"))) { const x = await W[h.startsWith("sbsn") ? "relay" : "bot"](new Request(q.url(), { method: q.method(), headers: { "cf-connecting-ip": k }, body: q.postData() || undefined })).catch((e) => (errs.push("mock " + e.message), null)); return x ? r.fulfill({ status: x.status, headers: H, body: await x.text() }) : r.abort(); }
    if (h === "smallball.club") { let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ contentType: T[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    if (h.includes("google") || h.includes("gstatic")) return r.abort(); return r.fulfill({ status: 200, headers: H, body: "{}" }); });
  if (k !== "out") await cx.addInitScript((a) => localStorage.setItem("sbx-alerts-me", JSON.stringify(a)), au(k)); const p = await cx.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", (e) => errs.push(k + " " + e.message)); return p; };
let bad = 0; const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), ok = (t, v) => { console.log(v ? "✅" : "❌", t); if (!v) bad++; };
try {
  const p = await as("you"); await p.goto("https://smallball.club/cards/open/?solo#mine"); await p.waitForSelector("#want .xmas"); const tx = await p.textContent("#want"); console.log(tx.replace(/\s+/g, " "));
  ok("4 men, grouped by collector, not the one I have", /pulled 4 of your men/.test(tx) && /Moonshot pulled/.test(tx) && !tx.includes(pk("1008").men[0].n)); ok("no sideways scroll", (await wide(p)) <= 0);
  
  await p.click("#want a.btn"); await p.waitForSelector(".team .man"); ok("Ask for them opens My team", (await p.textContent("#main")).includes(pk("1008").club.n));
  await p.fill("#nmF input", "Slip"); await p.click("#nmF .btn"); await p.waitForSelector("#nmF", { state: "detached" });
  // the other way: offer mo's gold man to mo
  const g = JSON.parse(W.kv["cards:" + W.id.you]).cards[2], id = g.mint + "-" + Date.parse(g.at).toString(36);
  await p.goto("https://smallball.club/cards/trade/#give=" + id); await p.waitForSelector("#gGo"); await p.fill("#gx", "any of my men"); await p.waitForTimeout(500); 
  await p.click("#gGo"); await p.waitForSelector("text=But the message didn't go"); ok("not signed in to Messages: says so, with the way there", await p.locator("text=Open Messages").count() === 1);
  await pm({ ...au("you"), do: "hi" }); await pm({ ...au("mo"), do: "hi" }); await p.click("[data-again]"); await p.waitForSelector("#gGo"); await p.fill("#gx", "any of my men"); await p.click("#gGo"); await p.waitForSelector("text=Offer sent");
  const L = await pm({ ...au("mo"), do: "list" }), R = await pm({ ...au("mo"), do: "read", tk: L.rows[0].tk }), msg = R.msgs[0].x; console.log(msg); const url = msg.match(/https:\S+/)[0]; ok("card is up for trade too", (await W.board()).list.some((x) => x.id === id));
  const q = await as("mo"); await q.goto(url); await q.waitForSelector("#send"); ok("the link opens an offer for that card", (await q.locator(`[data-get="${id}"][aria-pressed=true]`).count()) === 1); 
  await q.click("[data-give] >> nth=1"); await q.click("#send"); await q.waitForSelector("text=Offer sent"); const o = [...W.st].find(([k]) => k.startsWith("o:"))[1]; ok("accepted", (await W.as("you", { do: "accept", id: o.id })).ok); ok("he's home with his owner", (await W.binder("mo")).includes(g.mint) && !(await W.binder("you")).includes(g.mint));
  const q2 = await as("mo"); await q2.goto(url); await q2.waitForSelector("text=moved on"); ok("used link says he moved on", true);
  const s = await as("out"); await s.goto(url); await s.waitForSelector("#mail"); ok("signed out: asks to sign in", true);
  const e = await as("no"); await e.goto(url); await e.waitForSelector("text=You need a card to swap first"); ok("no cards: sent to rip a pack", true);
  await p.goto("https://smallball.club/cards/open/?solo"); await p.waitForSelector("#wantNo"); await p.click("#wantNo"); await p.reload(); await p.waitForTimeout(2500); ok("Not now stays quiet", !(await p.locator("#want .xmas").count()));
  // offer button on a big card in the binder
  await p.evaluate(() => localStorage.setItem("sbx-binder-view", "grid")); await p.reload(); await p.waitForSelector("#mineB .slot"); const c = p.locator("#mineB .slot"); let own = 0, oth = 0; for (let i = 0; i < await c.count(); i++) { await c.nth(i).click(); (await p.locator(".big >> text=Offer him to his owner").count()) ? oth++ : own++; await p.keyboard.press("Escape"); await p.evaluate(() => document.querySelectorAll(".big").forEach((x) => x.remove())); } console.log("own", own, "others", oth);
} catch (e) { bad++; console.log("❌ stopped:", e.message.split("\n")[0], ""); }
console.log("page errors:", errs.join(" | ") || "none"); await br.close(); process.exit(bad || errs.length ? 1 : 0);
