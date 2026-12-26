// ➕ Add a team (smallball.club/tournaments/admin/): Tournament Central adAdd_ and the bot's /entries, with pretend sheets. Nothing is sent.
// Then the page itself in Chrome (computer and phone) against that same pretend script. Run: node tools/add-team-test.mjs [picture folder]
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import { createRequire } from "node:module";
let fails = 0; const ok = (c, what, x) => { console.log((c ? "✅ " : "❌ ") + what + (c ? "" : " " + JSON.stringify(x))); if (!c) fails++; };
const c = vm.createContext({ console, Date, JSON, Math, Utilities: {}, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) } });
vm.runInContext(fs.readFileSync("tournament-script/SmallBallTournament.gs", "utf8").replace(/^const (\w+_) =/gm, "var $1 ="), c);
const tc = (s) => vm.runInContext(s, c);
tc(`var ENT = { open: [], drawn: [], slow: [] }, NOWS = '', DRAWN = { drawn: 1 }, POSTS = [], ROST = [], LOGS = [];
  var OWN = { 1: 'o1', 2: 'o1', 3: 'o2', 7: 'o7', 8: 'o7' }, NAMES = { 1: 'Dogs', 2: 'Cats', 3: 'Birds', 4: 'Giants', 7: 'Sevens', 8: 'Eights' };
  slots_ = () => ['open', 'drawn', 'slow']; withSlot_ = (s, f) => { const p = NOWS; NOWS = s; try { return f(); } finally { NOWS = p; } };
  cfg_ = () => ({ TOURNEY_NAME: { open: 'Friday Cup', drawn: 'Christmas Night', slow: 'Slow Pitch' }[NOWS] || '', MIN_STARS: 0, MAX_STARS: NOWS === 'slow' ? 6 : 10, MAX_PER_OWNER: 1, SLUG: NOWS, PACE: NOWS === 'slow' ? 'slowpitch' : '' });
  when_ = () => Date.now() + 36e5; stateGet_ = () => DRAWN[NOWS] || null; props_ = () => ({ getProperty: () => '[]' }); boardUrl_ = () => 'https://smallball.club/t/' + NOWS + '/';
  entrants_ = () => ({ rows: ENT[NOWS] }); writeRow_ = () => {}; appendRow_ = (t, r) => { r._row = t.rows.length + 2; t.rows.push(r); };
  readTable_ = (n) => ({ rows: n === 'Clubs' ? [{ DiscordID: '123456789012345678', Discord: 'birdman', ClubID: '3' }] : ROST });
  sbClub_ = (id) => NAMES[id] ? { name: NAMES[id], lvl: id === '4' ? 9 : 5 } : null; sbStarLevel_ = (id) => (sbClub_(id) || {}).lvl; clubProfile_ = (id) => NAMES[id] ? { stars: 5 } : false; clubGames_ = () => [{}];
  ownerOf_ = (id) => OWN[id] || ''; sbOwner_ = (id) => OWN[id] ? 'Nick' + OWN[id] : ''; pubOwn_ = String; knownPerson_ = () => ({}); botKey_ = (d) => 'discord:' + d;
  log_ = (a, b, d) => LOGS.push(b + ' ' + d); post_ = (x) => POSTS.push(x); snapshot_ = () => {}; signupSend_ = () => false; cardClaim_ = () => {}; minC_ = () => 2; linksLine_ = () => ''; tag_ = dn_ = clubTxt_ = (r) => r.Club; now_ = () => new Date(); ts_ = tsR_ = String; esc_ = String;
  ENT.drawn.push({ _row: 2, Email: 'me@x.com', Discord: 'Slip', DiscordID: '', Owner: '', ClubID: '1', Club: 'Dogs', Stars: 5, Status: 'In' });`);
const go = (o) => JSON.parse(tc(`JSON.stringify(adAdd_(${JSON.stringify(o)}))`));
let r = go({ do: "list" }); ok(r.ok && r.open.map((t) => t.t).join() === "open,slow", "only tournaments taking sign-ups are listed (a drawn one isn't)", r);
r = go({ do: "look", club: "3" }); ok(r.n === "Birds" && r.who === "birdman" && r.tag && r.fits.every((f) => f.s === "ok"), "look up: name, who runs it, where it fits", r);
r = go({ do: "look", club: "4" }); ok(r.fits.find((f) => f.t === "slow").s === "stars", "a 9★ club doesn't fit the 0–6★ one", r);
r = go({ do: "look", club: "999" }); ok(!r.ok && /no club with ID 999/.test(r.error), "a wrong ID is refused", r);
r = go({ do: "add", t: "open", club: "1" }); ok(r.ok && r.did.n === "Dogs" && tc("ENT.open[0].Email") === "me@x.com" && tc("ENT.open[0].Discord") === "Slip", "added as the owner we know from another tournament", r);
ok(!/me@x/.test(JSON.stringify(go({ do: "list" }))) && !/me@x/.test(JSON.stringify(go({ do: "look", club: "1" }))), "no email address ever goes to the page");
r = go({ do: "add", t: "open", club: "1" }); ok(!r.ok && /already signed up/.test(r.error), "the same club twice: refused", r);
r = go({ do: "add", t: "open", club: "2" }); ok(!r.ok && r.ask && /Dogs/.test(r.error) && tc("ENT.open.length") === 1 && tc("ENT.open[0].ClubID") === "1", "same owner's second club: asks first, and the first club is not swapped out", r);
r = go({ do: "add", t: "open", club: "2", force: true }); ok(r.ok && tc("ENT.open.length") === 2 && tc("ENT.open[0].ClubID") === "1", "add it anyway: both are in", r);
r = go({ do: "add", t: "drawn", club: "3" }); ok(!r.ok && tc("ENT.drawn.length") === 1, "a drawn tournament is never touched", r);
r = go({ do: "add", t: "slow", club: "4" }); ok(!r.ok && /9★/.test(r.error), "stars are checked at sign-up too", r);
go({ do: "add", t: "slow", club: "7" }); r = go({ do: "add", t: "slow", club: "8", force: true }); ok(!r.ok && !r.ask && tc("ENT.slow.length") === 1, "Slow Pitch never goes over the owner limit", r);
r = go({ do: "add", t: "open", club: "4", discord: "@big", discordId: "12" }); ok(!r.ok && /Discord user ID/.test(r.error), "a bad Discord ID is caught", r);
r = go({ do: "add", t: "open", club: "4", discord: "@big", discordId: "223456789012345678" }); ok(r.ok && r.did.tag && r.did.who === "big" && tc("ENT.open[2].Email") === "discord:223456789012345678", "a typed Discord ID owns the entry, so they can withdraw it themselves", r);
r = go({ do: "drop", t: "open", club: "4" }); ok(r.ok && tc("ENT.open[2].Status") === "Withdrawn", "take out", r);
r = go({ do: "drop", t: "drawn", club: "1" }); ok(!r.ok && tc("ENT.drawn[0].Status") === "In", "nobody comes out of a drawn bracket", r);
// the bot's door
const W = fs.readFileSync("discord-bot/worker.js", "utf8"), i = W.indexOf("async function entriesRoute"), src = W.slice(i, W.indexOf("\n}\n", i) + 3); let sent = [];
const wc = vm.createContext({ Response, LOGO_CORS: { "access-control-allow-origin": "*" }, clanLimit: async () => true, call: async (e, w, p) => { sent.push([w, p]); return go(p); } });
vm.runInContext(src, wc); const door = async (body) => { wc.REQ = { method: "POST", json: async () => body }; const x = await vm.runInContext("entriesRoute(REQ, { SHARED_SECRET: 'sekret' })", wc); return { s: x.status, o: await x.json() }; };
let d = await door({ do: "list" }); ok(d.s === 403 && !sent.length, "no key: refused, the script is never asked", d);
d = await door({ do: "list", key: "nope" }); ok(d.s === 403 && !sent.length, "wrong key: refused", d);
d = await door({ do: "list", key: "sekret", via: "x", secret: "y" }); ok(d.o.ok && sent[0][0] === "tourney" && sent[0][1].via === "admin" && !("secret" in sent[0][1]), "right key: passed on, extra fields dropped", sent);
// the page
const req = createRequire(["/opt/npm-tools/", "/opt/node-tools/", process.cwd() + "/"].find((p) => fs.existsSync(p + "node_modules/playwright-core")) || process.cwd() + "/"), { chromium } = req("playwright-core");
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] }), pics = process.argv[2];
for (const [name, vp] of [["computer", { width: 1280, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  tc("ENT.open = []; ENT.slow = [];");
  const p = await (await b.newContext({ viewport: vp })).newPage(), errs = []; p.on("pageerror", (e) => errs.push(String(e))); p.on("dialog", () => errs.push("dialog"));
  await p.route("**/*", async (rt) => { const u = new URL(rt.request().url());
    if (u.pathname === "/entries") { const x = await door(JSON.parse(rt.request().postData())); return rt.fulfill({ status: x.s, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(x.o) }); }
    let f = path.join("docs", u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? rt.fulfill({ path: f }) : rt.fulfill({ status: 404, body: "" }); });
  await p.goto("http://site.test/tournaments/admin/"); await p.fill("#k", "wrong"); await p.click("#go"); await p.waitForSelector("#msg .err"); ok(await p.isHidden("#add"), name + ": a wrong key opens nothing");
  await p.fill("#k", "sekret"); await p.click("#go"); await p.waitForSelector("#ids", { state: "visible" });
  await p.fill("#ids", "1, 2 4 999"); await p.click("#look"); await p.waitForFunction(() => document.querySelectorAll("#found .at-row").length === 4 && !document.getElementById("look").disabled);
  ok(/0–6★/.test(await p.textContent("#found")) && /no club with ID 999/.test(await p.textContent("#found")), name + ": four IDs looked up, each with its own answer");
  if (pics) await p.screenshot({ path: path.join(pics, name + "-lookup.png"), fullPage: true });
  await p.click('[data-add="0"][data-t="0"]'); await p.waitForSelector("#found .good"); await p.click('[data-add="1"][data-t="0"]'); await p.waitForSelector("[data-force]");
  await p.click("[data-force]"); await p.waitForFunction(() => document.querySelectorAll("#found .good").length === 2); ok(tc("ENT.open.length") === 2, name + ": add, asked about the same owner, add anyway");
  await p.fill('[data-di="2"]', "").catch(async () => { await p.click("#found .at-row:nth-child(3) summary"); await p.fill('[data-di="2"]', "223456789012345678"); });
  await p.fill('[data-di="2"]', "223456789012345678"); await p.click('[data-add="2"][data-t="0"]'); await p.waitForFunction(() => document.querySelectorAll("#found .good").length === 3); ok(tc("ENT.open[2].DiscordID") === "223456789012345678", name + ": the typed Discord ID is used", tc("ENT.open"));
  if (pics) await p.screenshot({ path: path.join(pics, name + "-added.png"), fullPage: true });
  await p.click('[data-drop="0"][data-t="0"]'); ok(tc("ENT.open[0].Status") === "In", name + ": Take out asks first"); await p.click('[data-drop="0"][data-t="0"]'); await p.waitForFunction(() => /is out/.test(document.getElementById("msg").textContent)); ok(tc("ENT.open[0].Status") === "Withdrawn", name + ": Take out works");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ": nothing runs off the side"); ok(!errs.length, name + ": no errors", errs); await p.close();
}
await b.close(); console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);
