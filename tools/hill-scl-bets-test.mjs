// 🎓 Club Bucks bets on SmallBall College League games (Hold the Hill 4.80): the real Hill script on a pretend clock, with a made-up week in
// the shape of SCL's public feed, then the real Bet Board page. Nothing touches the network.
// Run: node tools/hill-scl-bets-test.mjs [--live = also price SCL's real schedule] [folder for the pictures]
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import http from "node:http"; import assert from "node:assert"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2), live = args.includes("--live"), save = args.find((a) => a !== "--live");
const MIN = 60000, HR = 36e5, DAY = 864e5, OPEN = Date.parse("2027-01-02T02:30:00Z"), CLOSE = OPEN + 4 * DAY, iso = (t) => new Date(t).toISOString();
const side = (n, id) => ({ clubId: id, schoolId: n.toLowerCase(), schoolName: n });
const game = (id, a, h, o = OPEN, ev = "e1") => ({ id, event: { id: ev, kind: "challenge", name: "Test Challenge" }, slot: 1, opensAt: iso(o), closesAt: iso(o + 4 * DAY), away: a, home: h, status: "upcoming", result: null });
const T = { cin: side("Cincinnati", "947"), nw: side("Northwestern", "1443"), mia: side("Miami (FL)", "11588"), sc: side("South Carolina", "192659"), duke: side("Duke", "3247"), byu: side("BYU", "1478") };

function world() {
  const w = { now: OPEN - 2 * HR, props: {}, cache: {}, posts: [], receipts: [], down: false, feed: null, cfg: { SEASON: 2, SEASON_START: "2026-12-31 22:00", SEASON_END: "2027-02-07 23:59", BOOK_ON: "TRUE", BOOK_BANKROLL: 10000, BET_MAX_PCT: 25, BET_MAX_FLAT: 2500, BOOK_POST_BETS: "TRUE", SELF_JUICE: 0.1, SCL_BETS: "TRUE" },
    games: [game("g/0", T.cin, T.nw), game("g/1", T.nw, T.cin), game("m/0", T.mia, T.sc), game("m/1", T.mia, T.sc), game("d/0", T.duke, T.byu, OPEN + 7 * DAY, "e2")] };
  class FD extends Date { constructor(...a) { a.length ? super(...a) : super(w.now); } static now() { return w.now; } }
  const resp = (c, b) => ({ getResponseCode: () => c, getContentText: () => (typeof b === "string" ? b : JSON.stringify(b)) });
  const G = vm.createContext({ console, Date: FD, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => w.props[k] ?? null, setProperty: (k, v) => { w.props[k] = String(v); }, deleteProperty: (k) => { delete w.props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (w.cache[k] && w.cache[k].t > w.now ? w.cache[k].v : null), put: (k, v, s) => { assert.ok(v.length < 1e5, "cache fits"); w.cache[k] = { v, t: w.now + s * 1000 }; }, remove: (k) => { delete w.cache[k]; } }) },
    Utilities: { formatDate: (d, z, f) => (f === "MMM d" ? new Intl.DateTimeFormat("en-US", { timeZone: z, month: "short", day: "numeric" }).format(d) : new Intl.DateTimeFormat("en-CA", { timeZone: z }).format(d)) },
    UrlFetchApp: { fetch: (u) => {
      if (u === "https://scl.smallball.fans/api/v1/games") { w.asked = (w.asked || 0) + 1; return w.down ? resp(503, "") : resp(200, w.feed || { apiVersion: 1, currentSeason: 69, season: 69, games: w.games }); }
      if (/owners\/owners\.json/.test(u)) return resp(200, w.owners || { owners: [{ n: "Slip", teams: [{ id: 947, st: 8 }] }, { n: "Ann", teams: [{ id: 1443, st: 8 }, { id: 11588, st: 9 }] }, { n: "Bo", teams: [{ id: 192659, st: 7 }, { id: 3247, st: 8 }, { id: 1478, st: 8 }] }] });
      return resp(404, ""); } } });
  vm.runInContext(fs.readFileSync(path.join(root, "hold-the-hill/HoldTheHill.gs"), "utf8"), G); w.G = G;
  const S = vm.runInContext("SHEETS", G), Q = vm.runInContext("Q", G); w.bets = [];
  const P = [["slip@x", "Slip", "947"], ["fan@x", "Fan", "55"]].map(([e, d, c]) => ({ Email: e, Discord: d, Owner: "", Club: d + " FC", ClubID: c, Status: "Active", Rank: 1 }));
  Object.assign(G, { cfg_: () => ({ ...w.cfg }), log_() {}, now_: () => new FD(), parseWhen_: (r) => (r ? new Date(Date.parse(String(r).replace(" ", "T") + ":00-07:00")) : null), readTable_: (n) => ({ rows: n === S.BETS ? w.bets : [] }), appendObj_: (n, o) => { if (n === S.BETS) w.bets.push({ ...o }); }, writeRow_() {},
    players_: () => ({ rows: P }), farmReady_: () => false, isFarm_: () => false, hillStars_: () => (w.stars || {}), snapFine_: () => ({}), bookLook_: () => false, bookArt_: () => "", postBook_: (t) => w.posts.push(t), betAnnounce_: (...a) => { w.said = a; }, pendingQueue_: () => false });
  w.lines = () => [...G.sclChoices_()].map((o) => o.label); w.lab = (re) => { const l = w.lines().find((x) => re.test(x)); assert.ok(l, "a line for " + re); return l; };
  w.bet = (label, stake = 1000, who = "fan@x") => { G.doBet_({ email: who, f: { [Q.BET]: label, [Q.STAKE]: String(stake) } }, G.cfg_()); return w.bets.at(-1); };
  w.g = (id) => w.games.find((g) => g.id === id);
  w.play = (id, a, h, t = w.now) => Object.assign(w.g(id), { status: a == null ? "report_pending" : "final", result: { outcome: a == null ? "pending" : "played", gameId: "1", firstPitchAt: t ? iso(t) : null, awayRuns: a ?? null, homeRuns: h ?? null, revision: 0 } });
  w.tick = (m = 5) => { w.now += m * MIN; G.sclBetSettle_(); }; w.bank = (e = "fan@x") => { const b = G.bankrolls_(G.cfg_()); return e in b.bank ? b.bank[e] : b.base; };
  return w;
}
const no = (fn, re) => assert.throws(fn, (e) => re.test(String(e && e.message || e)), String(re));

{ // what is offered, and at what price
  const w = world(), L = w.lines(); assert.equal(L.length, 8, "four games this week, next week's not yet"); L.forEach((l) => assert.ok(l.length <= 90, l));
  assert.ok(L.some((l) => /^🎓 SCL · Miami \(FL\) @ South Carolina #2 · Miami \(FL\) wins \(−\d+\)$/.test(l)), L.join("\n")); assert.equal(new Set(L).size, 8);
  assert.match(w.lab(/Cincinnati @ Northwestern · Cinc/), /\(−110\)/, "even clubs"); assert.match(w.lab(/Carolina #1 · Miami/), /\(−1\d{3}\)/, "two stars better is a heavy favorite");
  assert.deepEqual([...w.G.betOpts_()].filter((l) => /^🎓/.test(l)), L); assert.match(L.join(), /^((?!Slip|Ann).)*$/, "no owner names");
  w.stars = { 947: { stars: 85 }, 1443: { stars: 75 } }; w.cache = {}; assert.match(w.lab(/Cincinnati @ Northwestern · Cinc/), /\(−3\d\d\)/);
  w.now = OPEN + 5 * DAY; w.cache = {}; assert.equal(w.lines().length, 2, "a passed window takes no bets, next week's is up");
  w.cfg.SCL_BETS = "FALSE"; assert.equal(w.lines().length, 0); w.cfg.SCL_BETS = "TRUE"; w.cfg.SEASON_END = "2027-01-13 23:59"; w.cache = {}; assert.equal(w.lines().length, 0, "nothing that could outlast the Hill season");
}
{ // placing: closed games, moved odds, own game, SCL down
  const w = world(), l = w.lab(/Cincinnati @ Northwestern · North/); const b = w.bet(l); assert.equal(b.Market, "SCL"); assert.equal(w.bank(), 9000); assert.equal(w.said[2], "Northwestern beats Cincinnati");
  assert.match([...w.G.myOpenBets_(w.G.cfg_(), "fan@x")][0].what, /^🎓 Northwestern beats Cincinnati$/);
  w.play("g/0"); assert.ok(w.lines().includes(l), "the saved list still has it"); no(() => w.bet(l), /closed/); assert.equal(w.bets.length, 1);
  const l2 = w.lab(/Northwestern @ Cincinnati · Cinc/); w.stars = { 947: { stars: 85 } }; no(() => w.bet(l2), /odds moved/);
  no(() => w.bet(w.lab(/Northwestern @ Cincinnati · North/), 100, "slip@x"), /never against yourself/); const me = w.lab(/Northwestern @ Cincinnati · Cinc/), o = Number(/−(\d+)\)$/.exec(me)[1]); assert.ok(w.bet(me, 100, "slip@x").Odds < -o, "extra juice on yourself");
  w.down = true; no(() => w.bet(w.lab(/Miami \(FL\) @ South Carolina #1 · South/)), /can't be read/); assert.equal(w.lines().length, 0, "lines off while SCL is down"); no(() => w.bet("🎓 SCL · Nobody @ Nowhere · Nobody wins (−110)"), /can't be read/);
  w.down = false; w.now += 3 * MIN; const f = w.bet(w.lab(/Carolina #1 · South/), 0); assert.match(f.BetID, /^FB-/); no(() => w.bet(w.lab(/Carolina #2 · South/), 0), /free bet/);
}
{ // a played game pays, only once it has aired; a correction settles it again both ways
  const w = world(), a = w.bet(w.lab(/Cincinnati @ Northwestern · Cinc/)), b = w.bet(w.lab(/Cincinnati @ Northwestern · North/)); w.now += 3 * HR; const t = w.now; w.play("g/0"); w.tick(); assert.equal(a.Status, "Open"); w.play("g/0", 7, 3, t); w.tick(10); assert.equal(a.Status, "Open", "still airing"); w.tick(15);
  assert.deepEqual([a.Status, b.Status], ["Won", "Lost"]); assert.equal(w.bank(), 10000 + a.Profit - 1000); assert.match(w.posts.at(-1), /Fan\*\* · Cincinnati beats Northwestern · \*\*\+/); const n = w.posts.length; w.tick(); assert.equal(w.posts.length, n, "said once");
  w.down = true; w.tick(); w.down = false; w.play("g/0", 3, 7, t); w.tick(); assert.deepEqual([a.Status, b.Status], ["Lost", "Won"]); assert.equal(w.bank(), 10000 + b.Profit - 1000); assert.match(w.posts.at(-1), /SCL changed the result: now a loss/);
  Object.assign(w.g("g/0"), { status: "forfeit", result: { outcome: "forfeit-home", awayRuns: 9, homeRuns: 0, firstPitchAt: null } }); w.tick(); assert.deepEqual([a.Status, b.Status], ["Push", "Push"]); assert.equal(w.bank(), 10000);
  w.now = CLOSE + 8 * DAY; w.play("g/0", 7, 3, t); w.tick(); assert.equal(a.Status, "Push", "a week after the window it stands"); const asked = w.asked; w.tick(); assert.equal(w.asked, asked, "nothing to settle, SCL isn't asked");
}
{ // money back: tie, forfeit, thrown out, late bet, new club, never decided
  const cases = { tie: [(w) => w.play("g/0", 4, 4, w.now), /tie/], forfeit: [(w) => Object.assign(w.g("g/0"), { status: "forfeit", result: { outcome: "forfeit-away", awayRuns: 0, homeRuns: 9, firstPitchAt: null } }), /forfeit/], vacated: [(w) => Object.assign(w.g("g/0"), { status: "vacated", result: null }), /thrown out/],
    resolved: [(w) => Object.assign(w.g("g/0"), { status: "resolved", result: null }), /thrown out/], late: [(w) => w.play("g/0", 9, 1, w.now - 3 * HR), /after first pitch/], club: [(w) => { w.g("g/0").away = side("Cincinnati", "99999"); }, /changed clubs/], never: [(w) => { w.g("g/0").status = "awaiting_result"; w.now = CLOSE + 7 * DAY; }, /no result/] };
  for (const [k, [set, why]] of Object.entries(cases)) { const w = world(), b = w.bet(w.lab(/Cincinnati @ Northwestern · Cinc/)); w.now += 2.5 * HR; w.tick(); assert.equal(b.Status, "Open", k); set(w); w.tick(30); assert.equal(b.Status, "Push", k); assert.equal(w.bank(), 10000, k); assert.match(w.posts.at(-1), why, k); }
  // the late bet goes back as soon as the start time is known, the one before it stands
  const w = world(), l = w.lab(/Cincinnati @ Northwestern · Cinc/), a = w.bet(l); w.now += 3 * HR; const t = w.now; w.now += 4 * MIN; const b = w.bet(w.lab(/Cincinnati @ Northwestern · Cinc/)); w.play("g/0", null, null, t); w.tick(1); assert.deepEqual([a.Status, b.Status], ["Open", "Push"]);
  // no start time in the feed: only a bet from before the window counts
  const v = world(), c = v.bet(v.lab(/Cincinnati @ Northwestern · Cinc/)); v.now = OPEN + HR; const d = v.bet(v.lab(/Cincinnati @ Northwestern · Cinc/)); v.play("g/0", 9, 1, 0); v.tick(); assert.deepEqual([c.Status, d.Status], ["Won", "Push"]);
  // a status we don't know, or a score that's missing: wait
  const u = world(), e = u.bet(u.lab(/Cincinnati @ Northwestern · Cinc/)); u.now += 3 * HR; u.g("g/0").status = "under_review"; u.tick(60); u.play("g/0", 5, 2, u.now); u.g("g/0").result.homeRuns = null; u.tick(60); assert.equal(e.Status, "Open");
}
{ // canceled: gone from the schedule for six hours. A short gap, SCL being down, or an odd answer changes nothing.
  const w = world(), b = w.bet(w.lab(/Cincinnati @ Northwestern · Cinc/)), all = w.games; w.games = all.slice(1); w.tick(); w.tick(5 * 60); assert.equal(b.Status, "Open"); w.games = all; w.tick(); w.games = all.slice(1); w.tick(); w.tick(5 * 60); assert.equal(b.Status, "Open", "the count starts over");
  w.down = true; w.tick(5 * HR / MIN); w.down = false; w.feed = { apiVersion: 2, games: [] }; w.tick(); assert.equal(b.Status, "Open"); w.feed = null; w.tick(); assert.equal(b.Status, "Push"); assert.match(w.posts.at(-1), /game canceled/); assert.equal(w.props.SCL_GONE, "{}".replace("{}", w.props.SCL_GONE)); w.tick(); assert.equal(w.props.SCL_GONE, "{}");
}
{ // the Hill season ends: nothing stays open, even with SCL down. A free bet costs nothing when it loses.
  const w = world(), b = w.bet(w.lab(/Cincinnati @ Northwestern · Cinc/)); w.down = true; w.G.sclBetSettle_(true); assert.equal(b.Status, "Push"); assert.equal(w.bank(), 10000);
  const v = world(), f = v.bet(v.lab(/Cincinnati @ Northwestern · Cinc/), 0); v.now += 3 * HR; v.play("g/0", 1, 2, v.now); v.tick(30); assert.equal(f.Status, "Lost"); assert.equal(v.bank(), 10000);
}
console.log("script: all good");

let labels;
{ const w = world(); if (live) { const r = await fetch("https://scl.smallball.fans/api/v1/games"); assert.equal(r.status, 200); w.feed = await r.json(); w.owners = JSON.parse(fs.readFileSync(path.join(root, "docs/owners/owners.json"))); const st = JSON.parse(fs.readFileSync(path.join(root, "docs/hill/club-stars.json"))).clubs; w.stars = st; }
  labels = w.lines(); if (live) { assert.ok(labels.length > 0); labels.forEach((l) => assert.ok(l.length <= 90, l)); assert.equal(new Set(labels).size, labels.length); console.log("live: " + labels.length + " lines from " + w.feed.games.length + " real games\n" + labels.slice(0, 6).join("\n")); } }

// ── the Bet Board
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright", "/opt/node22/lib/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found: page not tested"); process.exit(2); }
const board = JSON.parse(fs.readFileSync(path.join(root, "docs/hill/board.json"))); board.betOpts = board.betOpts.filter((l) => !/^🎓/.test(l)).slice(0, 12).concat(labels);
const sch = JSON.parse(fs.readFileSync(path.join(root, "docs/scl/schedule.json"))), srv = http.createServer((q, s) => { const f = path.join(root, "docs", decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); try { const b = f.endsWith("hill/board.json") ? JSON.stringify(board) : fs.readFileSync(f); s.setHeader("content-type", f.endsWith(".html") ? "text/html" : f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : "application/json"); s.end(b); } catch { s.statusCode = 404; s.end(); } });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const at = `http://127.0.0.1:${srv.address().port}/hill/bets/`, exe = fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {}, br = await pw.chromium.launch(exe);
for (const [n, vw] of [["computer", { width: 1280, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  const p = await br.newPage({ viewport: vw }), errs = [], sent = []; p.on("pageerror", (e) => errs.push(String(e))); await p.addInitScript(() => localStorage.setItem("sbx-alerts-me", '{"e":"fan@x","k":"k"}'));
  await p.route((u) => u.hostname !== "127.0.0.1", (r) => { if (!/league\/web/.test(r.request().url())) return r.abort(); const b = r.request().postDataJSON(); if (b.do === "hbet") sent.push(b); return r.fulfill({ json: b.do === "hbetme" ? { ok: true, me: { name: "Fan", club: "Fan FC", bank: 10000, cap: 420, on: true, free: true, open: [] } } : { ok: true } }); });
  await p.goto(at); await p.waitForSelector(".tabs button"); const tab = p.locator('[data-g="scl"]').first(); assert.match(await tab.innerText(), new RegExp("College\\s*" + labels.length)); await tab.click(); assert.equal(await p.locator("#secs .card").count(), labels.length / 2);
  const txt = await p.locator("#secs").innerText(); assert.match(txt, /SCL doesn't run or endorse/); assert.match(txt, /forfeit/); assert.match(txt, /Cincinnati @ Northwestern/); if (sch.games.some((g) => g.c > Date.now())) assert.match(txt, /Can start|Must be played by/); assert.ok(await p.locator('.odd[style*="border-left"]').count() > 0, "school colors"); assert.equal(await p.locator("#secs img").count(), 0, "no logos");
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");
  if (save) { fs.mkdirSync(save, { recursive: true }); await p.screenshot({ path: path.join(save, "college-bets-" + n + ".png") }); await p.locator("#secs .box").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(save, "college-bets-" + n + "-rules.png") }); }
  const first = p.locator(".odd").first(), want = await first.getAttribute("data-l"); await first.click(); await p.locator("#t-bt button", { hasText: "Bet now" }).click(); await p.waitForTimeout(300); assert.equal(sent.length, 1); assert.equal(sent[0].pick, want); assert.deepEqual(errs, []); await p.close();
}
await br.close(); srv.close(); console.log("page: all good");
