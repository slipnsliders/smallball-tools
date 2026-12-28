// 🎲 Sim Cup sign-ups: the bot's /simcup route with pretend storage and SmallBall, then smallball.club/simcup/ and its organizer
// page in Chrome (computer and phone size) talking to that same bot.
// usage: node tools/simcup-signup-test.mjs [--shots=folder] [--bot-only]
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const { default: W } = await import(path.join(root, "discord-bot/worker.js"));
const kv = {}, meta = {}, realFetch = globalThis.fetch, people = {}; let sbUp = true;
for (let i = 1; i <= 12; i++) people[`p${i}@x.com`] = [String(100 + i)]; people["p1@x.com"].push("201"); people["thief@x.com"] = ["101"]; people["new@x.com"] = ["999"];
globalThis.fetch = async (u, o) => {
  u = String(u); const m = /games\/all\?club=(\d+)/.exec(u);
  if (m) return !sbUp ? new Response("", { status: 500 }) : Response.json({ rows: m[1] === "999" ? [] : [{ away_team_id: 5, away_name: "Other", home_team_id: +m[1], home_name: "Club <b>" + m[1] }] });
  if (u === "https://tc.test/") { const b = JSON.parse(o.body); return Response.json(b.secret === "adm" && people[b.email] && b.k === "k-" + b.email ? { ok: true, email: b.email, clubs: people[b.email] } : { ok: false, error: "Sign in again: your link ran out." }); }
  return new Response("{}", { status: 404 });
};
const env = { SHARED_SECRET: "adm", TOURNEY_URL: "https://tc.test/", LOGOS: { get: async (k) => kv[k] ?? null, put: async (k, v, o) => { kv[k] = v; meta[k] = o && o.metadata; }, delete: async (k) => { delete kv[k]; }, list: async ({ prefix }) => ({ keys: Object.keys(kv).filter((k) => k.startsWith(prefix)).map((name) => ({ name, metadata: meta[name] })), list_complete: true }) } };
const bot = async (method, body) => (await W.fetch(new Request("https://b.test/simcup", { method, body: body ? JSON.stringify(body) : undefined, headers: { "cf-connecting-ip": String(Math.random()) } }), env, { waitUntil() {} })).json();
const as = (n, b) => bot("POST", { email: n + "@x.com", k: "k-" + n + "@x.com", ...b }), adm = (b) => bot("POST", { key: "adm", ...b });
let r = await bot("GET"); ok(r.at === Date.parse("2027-01-03T20:00-05:00") && r.close === Date.parse("2027-01-02T20:00-05:00"), "the first night: Jan 3, 8 PM ET, lineups lock the day before", r); await adm({ do: "set", at: 0, close: 0 });
r = await bot("GET"); ok(r.ok && r.open && r.cap === 32 && !r.in.length, "starts open, 32 spots, nobody in", r);
ok((await bot("POST", { do: "join", email: "p1@x.com", k: "wrong", club: "101" })).signin, "a wrong sign-in is refused");
ok(/isn't on your/.test((await as("p1", { do: "join", club: "777" })).error), "a club that isn't on your list is refused");
ok(/hasn't played/.test((await as("new", { do: "join", club: "999" })).error), "a club with no games is refused");
sbUp = false; ok(/didn't answer/.test((await as("p1", { do: "join", club: "101" })).error) && !(await bot("GET")).in.length, "SmallBall down = nothing saved"); sbUp = true;
r = await as("p1", { do: "join", club: "101", dc: "<i>bob" }); ok(r.ok && r.mine[0] === "101" && r.in.length === 1, "joined", r); ok(!/[<>]/.test(JSON.stringify(r)), "no code gets through in names");
ok((await as("p1", { do: "join", club: "101" })).ok && (await bot("GET")).in.length === 1, "pressing twice changes nothing");
r = await as("p1", { do: "join", club: "201" }); ok(r.mine.length === 2 && r.in.length === 2, "a second club from the same owner goes in", r); r = await as("p1", { do: "out", club: "201" }); ok(r.ok && r.mine.join() === "101" && r.in.length === 1, "and out by itself", r); ok((await as("p1", { do: "out", club: "105" })).ok, "taking out a club that is not in does nothing"); ok(/already signed/.test((await as("thief", { do: "join", club: "101" })).error), "a club can't go in twice");
for (let i = 2; i <= 10; i++) { await new Promise((z) => setTimeout(z, 2)); await as("p" + i, { do: "join", club: String(100 + i) }); }
r = await bot("GET"); ok(r.in.length === 10 && r.in[0].id === "101" && r.in[9].id === "110", "ten in, in order"); ok(!/@|bob/.test(JSON.stringify(r)), "no emails or Discord names in public");
await as("p3", { do: "out", club: "102" }); ok((await bot("GET")).in.length === 10, "nobody can take out someone else's club"); r = await as("p2", { do: "out", club: "102" }); ok(r.ok && !r.mine.length && r.in.length === 9 && r.in[7].id === "109", "one drops out, the waiting list moves up");
ok((await adm({ do: "all" })).all[0].mail === "p1@x.com" && (await adm({ do: "all" })).all[0].dc === "ibob", "the organizer sees how to reach them"); ok(/Wrong/.test((await bot("POST", { key: "no", do: "all" })).error) && !(await bot("POST", { key: "no", do: "set", open: false })).ok, "wrong key refused");
await adm({ do: "set", close: Date.now() - 1000 }); ok(!(await bot("GET")).open && /closed/.test((await as("p11", { do: "join", club: "111" })).error) && /locked/.test((await as("p3", { do: "out", club: "103" })).error), "after the closing time nobody goes in or out");
r = await adm({ do: "drop", club: "110" }); ok(r.all.length === 8 && !r.all.some((x) => x.id === "110"), "the organizer can take a club out"); await adm({ do: "set", close: 0 }); ok((await bot("GET")).open, "and reopen");
if (process.argv.includes("--bot-only")) { console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0); }
// ---------- the pages
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} } if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const br = await pw.chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const [tag, width, height] of [["pc", 1280, 900], ["phone", 390, 844]]) {
  Object.keys(kv).forEach((k) => delete kv[k]); for (const i of [4, 5, 6]) { await as("p" + i, { do: "join", club: String(100 + i) }); await new Promise((z) => setTimeout(z, 2)); }
  const ctx = await br.newContext({ viewport: { width, height }, timezoneId: "America/Denver" }), errs = [], posts = [];
  await ctx.route("**/*", async (rt) => {
    const q = rt.request(), u = new URL(q.url()), J = (json) => rt.fulfill({ json, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    if (u.host === "smallball.club") { const f = path.join(root, "docs", u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); return fs.existsSync(f) ? rt.fulfill({ path: f }) : rt.fulfill({ status: 404 }); }
    if (/fonts\.g/.test(u.host)) return rt.continue().catch(() => {}); if (!u.host.includes("smallball-bot")) return rt.abort();
    if (q.method() === "OPTIONS") return J({}); if (u.pathname === "/simcup") return J(await bot(q.method(), q.method() === "POST" ? q.postDataJSON() : null));
    if (u.pathname === "/league/web") { const b = q.postDataJSON(); posts.push(b); return J(b.do === "verify" ? (b.code === "123456" ? { ok: true, email: b.email, k: "k-" + b.email } : { ok: false, error: "That code isn't right." }) : { ok: true, sent: true }); } return J({});
  });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); const T = (s) => p.textContent(s), pic = async (n, full) => { if (shots) await p.screenshot({ path: path.join(shots, tag + "-" + n + ".png"), fullPage: !!full }); };
  await p.goto("https://smallball.club/simcup/"); await p.waitForFunction(() => /spots left/.test(document.querySelector("#list").textContent)); ok(/29 spots left/.test(await T("#list")), tag + ": list and spots left"); await p.waitForTimeout(900); await p.evaluate(() => document.querySelector("figure img").loading = "eager"); await p.waitForTimeout(400); await pic("1-top"); await pic("2-full", true);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + ": nothing runs off the side");
  await p.click("#b-send"); ok(/Type your email/.test(await T("#err")), tag + ": asks for an email"); await p.fill("#club", "https://play.smallball.com/#/team/201"); await p.fill("#em", "P1@x.com"); await p.click("#b-send"); await p.waitForSelector("#v-code:not([hidden])"); ok(posts[0].do === "start" && posts[0].club === "201", tag + ": a pasted address works", posts);
  await p.fill("#code", "000000"); await p.click("#b-code"); await p.waitForFunction(() => /isn't right/.test(document.querySelector("#err").textContent)); await p.fill("#code", "123456"); await p.click("#b-code"); await p.waitForSelector("#v-pick:not([hidden])");
  ok((await p.getAttribute("#clubs button", "data-in")) === "201", tag + ": the club you typed is on top"); await p.locator("#sign").scrollIntoViewIfNeeded(); await pic("3-pick"); await p.click("[data-in='201']"); await p.waitForSelector("[data-out='201']"); ok(/spot 4 of 32/.test(await T("#clubs")) && /201/.test(await T("#list .me")), tag + ": in, spot 4"); await p.click("[data-in='101']"); await p.waitForSelector("[data-out='101']"); ok(/with 2 clubs/.test(await T("#p-h")) && (await p.$$("#list .me")).length === 2, tag + ": a second club too"); await pic("4-in");
  await adm({ do: "set", at: Date.parse("2027-01-11T01:00:00Z"), close: Date.parse("2099-01-10T01:00:00Z") }); await p.reload(); await p.waitForSelector("[data-out='201']"); ok(/Sun, Jan 10, 8:00 PM ET \(Sun 6:00 PM your time\)/.test(await T("#f-when")), tag + ": date in Eastern and your own time", await T("#f-when")); ok(/Jan 10, 8:00 PM ET/.test(await T("#q-bet")), tag + ": bets close when the show starts");
  const tp = await ctx.newPage(); tp.on("pageerror", (e) => errs.push(e.message)); await adm({ do: "set", at: Date.now() + 5 * 864e5 }); await tp.goto("https://smallball.club/tournaments/"); await tp.waitForFunction(() => /5 clubs in/.test(document.querySelector("#simmer-t").textContent)); ok(/Sign up/.test(await tp.textContent("#simmer-b")) && await tp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + ": on the tournaments page"); if (shots) await tp.screenshot({ path: path.join(shots, tag + "-6-tournaments.png") });
  if (width > 1000) { const l = tp.locator('a[href$="/simcup/"]', { hasText: "Jan 3" }).first(); await tp.waitForTimeout(500); await tp.locator("button.ddb", { hasText: "Play" }).first().click(); await l.waitFor({ state: "visible", timeout: 5000 }); ok(await l.isVisible(), tag + ": in the Play menu"); if (shots) await tp.screenshot({ path: path.join(shots, tag + "-7-menu.png") }); }
  await adm({ do: "set", at: Date.now() - 2 * 864e5 }); await tp.reload(); await tp.waitForFunction(() => document.querySelector("#simmer").hidden); ok(!(await tp.isVisible("#simmer")), tag + ": gone after the show"); await tp.close(); await adm({ do: "set", at: Date.parse("2027-01-11T01:00:00Z") });
  for (const c of ["201", "101"]) { await p.click(`[data-out="${c}"]`); await p.waitForSelector(`[data-in="${c}"]`); } ok(!(await p.$("#list .me")), tag + ": out again"); await p.click("#b-off"); ok(await p.isVisible("#v-form"), tag + ": sign out");
  await p.goto("https://smallball.club/simcup/admin/"); await p.fill("#k", "adm"); await p.click("#b-in"); await p.waitForSelector("#v:not([hidden])"); ok((await p.inputValue("#at")) === "2027-01-10T20:00", tag + ": organizer sees Eastern time", await p.inputValue("#at"));
  await p.fill("#at", "2027-07-04T19:30"); await p.fill("#cl", "2027-07-03T19:30"); await p.click("#b-save"); await p.waitForFunction(() => /Saved/.test(document.querySelector("#msg").textContent)); ok(JSON.parse(kv["simcup:cfg"]).at === Date.parse("2027-07-04T23:30:00Z"), tag + ": saves the Eastern time, summer too"); await pic("5-admin", true);
  await p.click("[data-x='104']"); await p.click("[data-x='104']"); await p.waitForFunction(() => /2 clubs/.test(document.querySelector("#n").textContent)); ok(!kv["simcup:e:104"], tag + ": take out needs two taps");
  await adm({ do: "set", open: false }); await p.goto("https://smallball.club/simcup/"); await p.waitForSelector("#v-shut:not([hidden])"); ok(true, tag + ": closed says so"); ok(!errs.length, tag + ": no page errors", errs); await ctx.close();
}
await br.close(); console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0);
