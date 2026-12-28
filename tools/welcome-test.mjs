// 👋 Welcome Wagon: the bot's /welcome route (pretend storage and SmallBall), the robot's rules, then the page in Chrome on a computer and a phone.
// usage: node tools/welcome-test.mjs [--shots=folder] [--bot-only]
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
// ---------- the robot
const { line } = await import(path.join(root, "scripts/new-owners.mjs"));
const acct = (id, nick, clubs, since = "2026-12-27T00:00:00.000Z") => ({ account_id: id, nick, since, clubs, stats: { games: clubs.reduce((n, c) => n + c.career_games, 0) } }), club = (id, g, f = "2026-12-27") => ({ team_id: id, name: "Club " + id, career_games: g, career_wins: 0, founded_on: f, star10: 1 });
let o = line(acct(717300, "Ann Example", [club(1900, 1), club(1901, 6)]), null, 100);
ok(o.n === "Ann" && o.c === 1901 && o.g === 7 && !o.lp, "first name only, the club they play most", o);
ok(line(acct(717300, "Ann", [club(1900, 9)]), { g: 7 }, 100).lp === 100, "a new game is noted"); ok(line(acct(717300, "Ann", [club(5, 0, "2004-01-01")]), null, 1).old === 1, "an old club means welcome back");
ok(!line(acct(1, "GenTest", [club(1, 0)]), null, 1) && !line(acct(2, "x", []), null, 1) && !line(acct(717158, "x", [club(1, 0)]), null, 1), "tests, no-club accounts and hidden numbers are left out");
// ---------- the bot
const { default: W } = await import(path.join(root, "discord-bot/worker.js")), kv = {}, real = globalThis.fetch, now = new Date().toISOString(); let down = false;
const people = { 3249: acct(3249, "Slip", [club(1, 5)], "2003-01-01"), 50: acct(50, "Bea Sample", [club(2, 5)], "2003-01-01"), 51: acct(51, "Cy", [club(3, 1)], "2003-01-01") }; for (let i = 0; i < 6; i++) people[717200 + i] = acct(717200 + i, "New" + i, [club(1800 + i, i)], now);
globalThis.fetch = async (u) => { if (down) throw new Error("down"); const m = /play\.smallball\.com\/owners\/(\d+)/.exec(String(u)); return m && people[m[1]] ? Response.json(people[m[1]]) : new Response("{}", { status: 404 }); };
const env = { SHARED_SECRET: "s3", LOGOS: { get: async (k) => kv[k] ?? null, put: async (k, v) => { kv[k] = v; }, delete: async (k) => { delete kv[k]; }, list: async () => ({ keys: [], list_complete: true }) } };
const bot = async (method, body) => (await W.fetch(new Request("https://b.test/welcome", { method, body: body ? JSON.stringify(body) : undefined, headers: { "cf-connecting-ip": "1" } }), env, { waitUntil() {} })).json();
const A = "a".repeat(32), B = "b".repeat(32), P = (d, id, k = "3249", tok = A) => bot("POST", { do: d, id: String(id), k, tok });
let r = await P("take", 717200); ok(r.ok && r.w[717200][0].n === "Slip" && r.w[717200][0].g === 0 && !JSON.stringify(r).includes('"th"'), "picked, and the browser's fingerprint stays private", r);
ok((await P("take", 717200)).w[717200].length === 1, "picking twice counts once"); ok(/another browser/.test((await P("done", 717200, "3249", B)).error), "another browser can't change it");
r = await P("take", 717200, "50", B); ok(r.w[717200][1].n === "Bea", "a full name is cut to the first name", r); ok(/Two people/.test((await P("take", 717200, "51", B)).error), "two greeters each, no more");
await P("take", 717201); await P("take", 717202); ok(/three to finish/.test((await P("take", 717203)).error), "three open at a time"); r = await P("done", 717201); ok(r.w[717201][0].da > 0 && (await P("take", 717203)).ok, "done frees a spot");
r = await P("drop", 717202); ok(r.ok && !r.w[717202], "letting go opens the spot"); ok(/That's you/.test((await P("take", 717204, "717204")).error), "nobody welcomes themselves");
ok(/new owners list/.test((await P("take", 50, "51")).error) && /No SmallBall owner/.test((await P("take", 717204, "99", B)).error), "old owners and made-up numbers are refused");
down = true; ok(/didn't answer/.test((await P("take", 717204, "51", B)).error), "SmallBall down = nothing saved"); down = false;
const S = JSON.parse(kv.welcome); S[717200][0].at -= 3 * 864e5; S[717201][0].at -= 9 * 864e5; kv.welcome = JSON.stringify(S); r = await bot("GET"); ok(r.w[717200].length === 1 && r.w[717201].length === 1, "a pick lapses after two days, a hello stays");
ok(/Wrong admin/.test((await bot("POST", { do: "clear", id: "717201", k: "3249", key: "x" })).error) && !(await bot("POST", { do: "clear", id: "717201", k: "3249", key: "s3" })).w[717201], "the admin key takes one off");
kv.welcome = "{broken"; ok((await P("take", 717204, "51", B)).error && kv.welcome === "{broken", "a list that won't read is never written over"); delete kv.welcome;
if (process.argv.includes("--bot-only")) { console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0); }
// ---------- the page
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core", "playwright", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} } if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const exe = ["/usr/bin/google-chrome", "/opt/pw-browsers/chromium"].find((f) => fs.existsSync(f)), br = await pw.chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const list = { v: 1, days: 30, goal: 5, from: 717200, last: 717204, hide: [], owners: [4, 3, 2, 1, 0].map((i) => ({ k: 717200 + i, n: i === 3 ? "Averyveryverylongownernamewithnospacesatall" : "New" + i, d: "2026-12-2" + i, g: i * 2, w: 0, c: 1800 + i, cn: i === 2 ? "The <b>Bold</b> Club" : "Club " + (1800 + i), st: 1, cl: 1 })) };
async function run(tag, opt) {
  delete kv.welcome; Object.keys(kv).forEach((k) => /rl:/.test(k) && delete kv[k]);
  const ctx = await br.newContext(opt), errs = [], wrote = []; await ctx.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.copied = t; } } }); });
  await ctx.route("**/*", async (rt) => { const q = rt.request(), u = new URL(q.url()), J = (j, s = 200) => rt.fulfill({ status: s, json: j, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    if (u.host.endsWith("workers.dev") && u.pathname === "/welcome") { if (q.method() === "OPTIONS") return J({}); if (q.method() === "POST") wrote.push(q.postDataJSON().do); return J(await bot(q.method(), q.postDataJSON())); }
    if (u.host === "play.smallball.com") { if (q.method() !== "GET") wrote.push("SMALLBALL " + q.method()); const id = u.pathname.split("/")[2]; return people[id] ? J(people[id]) : J({ error: "no such owner" }, 404); }
    if (u.host !== "smallball.club") return rt.abort(); if (u.pathname === "/welcome/new.json") return J(list); if (u.pathname === "/history/base.json") return J({ clubs: { 1: { k: "3249", n: "Slip", name: "Tide" }, 2: { k: "50", n: "Bea", name: "Bees" }, 9: { k: "3249", n: "Slip", name: "Second" } } });
    const f = path.join(root, "docs", u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); return fs.existsSync(f) ? rt.fulfill({ path: f }) : J({}, 404); });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); const pic = async (n, full) => { if (shots) await p.screenshot({ path: path.join(shots, tag + "-" + n + ".png"), fullPage: !!full }); }, T = (s) => p.textContent(s);
  await p.goto("https://smallball.club/welcome/"); await p.waitForFunction(() => document.querySelectorAll("#list .ww-card").length === 6);
  ok(/New5/.test(await T("#list .ww-card h3")), tag + ": somebody newer than the saved list is found and comes first"); ok(!(await p.$("#list b")) && /The <b>Bold<\/b> Club/.test(await T("#list")), tag + ": a club name can't add code");
  ok(/Joined December 24/.test(await T("#list")) && /days ago|yesterday|today/.test(await T("#list .ww-card .jn")), tag + ": every card says when they joined", await T("#list .ww-card .jn"));
  const fit = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".ww-card *, dialog[open] *")].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)); ok(await fit(), tag + ": everything fits"); await pic("1-list", true);
  await p.click("#next"); await p.fill("#wq", "slip"); await p.waitForSelector("[data-me]"); ok((await p.$$("[data-me]")).length === 1, tag + ": one line per owner"); await pic("2-who"); await p.fill("#wq", "9"); await p.waitForFunction(() => /Second/.test(document.querySelector("#ws").textContent)); await p.click("[data-me]"); await p.waitForSelector("#wt");
  const t = await p.inputValue("#wt"); ok(/Hi New4|Hi New2|Hi New1|Hi New0/.test(t) && /team\/9 /.test(t) && /smallball\.club has/.test(t) && /discord\.gg\/TyuPzcR5mR/.test(t) && /help\.$/.test(t) && t.length <= 500, tag + ": a starter note with your own club", t); ok(await fit(), tag + ": the note box fits"); await pic("3-note");
  await p.fill("#wt", "Hi & hello ’ 100%"); { const a = await p.getAttribute("#wtr", "href"), m = /\/training#sbxnote=(\d+)&t=(.*)$/.exec(a); ok(m && decodeURIComponent(m[2]) === "Hi & hello ’ 100%", tag + ": the trainer link carries the club and the words", a); } await p.fill("#wt", t);
  await p.click("#wcp"); await p.waitForFunction(() => document.querySelector("#wcp").textContent === "Copied"); ok((await p.evaluate(() => window.copied)) === t, tag + ": copied"); await p.click("dialog [data-x]"); ok(await p.isVisible("#mine .ww-card"), tag + ": it waits under Yours to welcome"); await pic("4-mine", true);
  await p.click("#mine [data-do=done]"); await p.waitForFunction(() => /Thank you/.test(document.querySelector("#dc").textContent)); await p.click("dialog [data-x]"); ok(await p.isVisible("#board") && !(await p.isVisible("#mine")), tag + ": the crew board counts it"); await p.click("[data-tab=all]"); ok(/Welcomed by Slip/.test(await T("#list")), tag + ": the card says who welcomed them"); await pic("5-after", true);
  ok(wrote.join() === "take,done", tag + ": nothing is ever sent to SmallBall", wrote); ok(!errs.length, tag + ": no page errors", errs); await ctx.close();
}
await run("computer", { viewport: { width: 1280, height: 900 } }); await run("phone", { ...pw.devices["iPhone 13"], defaultBrowserType: undefined });
await br.close(); console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0);
