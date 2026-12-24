// 💬 Trade talk on the trade page is the shared cards feed (docs/cards/talk.mjs): the real page in Chromium, with the real bot and trading
// relay on fake storage. Run from the repo root: node tools/trade-talk-test.mjs [phone|computer] [screenshot folder]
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
  W.obj.limit = () => true; await W.as("mo", { do: "post", x: "Words only, from before" }); const cidOf = (c) => c.mint + "-" + Date.parse(c.at).toString(36), moC = JSON.parse(W.kv["cards:" + W.id.mo]).cards; await W.as("mo", { do: "post", t: "trade", c: cidOf(moC[1]), x: "Any gold" });
  const p = await as("you"); await p.goto("https://smallball.club/cards/trade/#talk"); await p.waitForSelector("#talk .ctk-p"); const B = p.locator("#talk .ctk-new"), L = p.locator("#talk .ctk-p");
  ok("old and new posts in Trade talk", await L.count() === 2 && /Words only/.test(await p.textContent("#talk"))); ok("no sideways scroll", (await wide(p)) <= 0);
  await L.first().locator(".ctk-c").click(); await p.waitForSelector("#big[open] .cc"); ok("a card opens big", true); await p.click("#big [data-do=shut]");
  await p.click("[data-tk=new][data-tkid=show]"); await B.locator("input").fill("Slip"); await B.locator("button.ctk-go").click(); await B.locator(".ctk-pick").waitFor(); ok("my cards to pick from", await B.locator(".ctk-c").count() === 4);
  await B.locator("textarea").fill("Half a post"); await p.click("[data-tab=board]"); await p.waitForSelector("#main .tile"); ok("mo's for-trade post is on the board", await p.locator("#main .tile").count() === 1); await p.click("[data-tab=talk]"); ok("a half-written post is still there after changing tabs", await B.locator("textarea").inputValue() === "Half a post");
  await B.locator("textarea").fill("Best pull yet"); await B.locator("button.ctk-go").click(); await p.waitForFunction(() => document.querySelectorAll("#talk .ctk-p").length === 3); ok("posted, and the dashboard's feed has it", (await W.board("?feed=1")).posts.some((x) => x.x === "Best pull yet" && x.t === "show"));
  await p.click("[data-tk=new][data-tkid=trade]"); await B.locator("textarea").fill("Any Pigs"); await B.locator("button.ctk-go").click(); await p.waitForFunction(() => document.querySelectorAll("#talk .ctk-p").length === 4); await p.waitForTimeout(700); await p.click("[data-tab=board]"); ok("my for-trade post is on the board too", await p.locator("#main .tile").count() === 2); await p.click("[data-tab=talk]");
  const w = L.filter({ hasText: "Words only" }); await w.locator("[data-tk=re]").click(); await w.locator("input").fill("I have one"); await w.locator("form button").click(); await p.waitForSelector("#talk .ctk-re"); ok("a reply shows", /I have one/.test(await p.textContent("#talk")));
  if (process.argv[3]) await p.screenshot({ path: `${process.argv[3]}/talk-${phone ? "phone" : "computer"}.png` });
  await L.filter({ hasText: "Any gold" }).locator("a").click(); await p.waitForSelector("#send"); ok("Make an offer opens the offer for that card", await p.locator(`[data-get="${cidOf(moC[1])}"][aria-pressed=true]`).count() === 1);
  const q = await as("out"); await q.goto("https://smallball.club/cards/trade/#talk"); await q.waitForSelector("#talk .ctk-p"); await q.click("[data-tk=new][data-tkid=want]"); ok("signed out: reads posts, asks for an email to post", await q.locator("#talk input[type=email]").count() === 1);
} catch (e) { bad++; console.log("❌ stopped:", e.message.split("\n")[0], ""); }
console.log("page errors:", errs.join(" | ") || "none"); await br.close(); process.exit(bad || errs.length ? 1 : 0);
