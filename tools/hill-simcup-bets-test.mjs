// 🤖 Club Bucks bets on the Sim Cup (Hold the Hill 4.82): the real bot (/simcup, /simcup/draw) and the real Hill script on one pretend
// clock, then the real Bet Board page. Nothing touches the network. Run: node tools/hill-simcup-bets-test.mjs [folder for the pictures]
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import http from "node:http"; import assert from "node:assert"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), save = process.argv[2], MIN = 60000, HR = 36e5, LOCK = Date.UTC(2027, 0, 1, 23), SHOW = Date.UTC(2027, 0, 2, 1), DAY = 24 * HR;
const { default: W } = await import(path.join(root, "discord-bot/worker.js")), RealDate = Date, realFetch = globalThis.fetch;
let now = LOCK - HR; const D = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
globalThis.Date = D;
let beacon = true, rounds = []; globalThis.fetch = async (u) => { const m = /\/public\/(\d+)$/.exec(String(u)); if (!m) throw new Error("no network: " + u); rounds.push(+m[1]); return beacon ? Response.json({ round: +m[1], randomness: (+m[1]).toString(16).padStart(64, "0") }) : new Response("", { status: 503 }); };

function world(size = 16) {
  now = LOCK - HR; beacon = true; rounds = []; const kv = {}, meta = {}, w = { props: {}, cache: {}, posts: [], bets: [], down: false, feed: null, old: {}, cfg: { SEASON: 2, SEASON_START: "2026-12-31 22:00", SEASON_END: "2027-02-07 23:59", BOOK_ON: "TRUE", BOOK_BANKROLL: 10000, BET_MAX_PCT: 25, BET_MAX_FLAT: 2500, STATE_SEASON_CLOSED: "" } };
  const env = { SHARED_SECRET: "adm", LOGOS: { get: async (k) => kv[k] ?? null, put: async (k, v, o) => { kv[k] = v; meta[k] = o && o.metadata; }, delete: async (k) => { delete kv[k]; }, list: async ({ prefix }) => ({ keys: Object.keys(kv).filter((k) => k.startsWith(prefix)).map((name) => ({ name, metadata: meta[name] })), list_complete: true }) } };
  for (let i = 0; i < size; i++) env.LOGOS.put("simcup:e:" + (100 + i), "{}", { metadata: { n: i === 1 || i === 2 ? "Twins" : i === 3 ? "A Very Long Club Name That Goes On|And On Forever" : "Club " + (100 + i), at: 1000 + i, eh: "x" } });
  w.http = async (p, body) => (await W.fetch(new Request("https://b.test" + p, body ? { method: "POST", body: JSON.stringify(body), headers: { "cf-connecting-ip": String(Math.random()) } } : {}), env, { waitUntil() {} })).json();
  w.sync = async () => (w.feed = await w.http("/simcup")); w.adm = async (b) => { const r = await w.http("/simcup", { key: "adm", ...b }); await w.sync(); return r; };
  const resp = (c, b) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(b) });
  const G = vm.createContext({ console, Date: D, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => w.props[k] ?? null, setProperty: (k, v) => { assert.ok(v.length < 9000, "property fits"); w.props[k] = String(v); }, deleteProperty: (k) => { delete w.props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (w.cache[k] && w.cache[k].t > now ? w.cache[k].v : null), put: (k, v, s) => { w.cache[k] = { v, t: now + s * 1000 }; }, remove: (k) => { delete w.cache[k]; } }) },
    Utilities: { formatDate: (d, z) => new Intl.DateTimeFormat("en-CA", { timeZone: z }).format(d) }, UrlFetchApp: { fetch: (u) => { if (!/\/simcup\?t=/.test(u)) return resp(404, {}); const n = +(/&n=(\d+)/.exec(u) || [])[1]; return w.down ? resp(503, {}) : resp(200, { ...((n && w.old[n]) || w.feed), now }); } } });
  vm.runInContext(fs.readFileSync(path.join(root, "hold-the-hill/HoldTheHill.gs"), "utf8"), G); w.G = G; const S = vm.runInContext("SHEETS", G), Q = vm.runInContext("Q", G);
  w.stars = {}; for (let i = 0; i < size; i++) w.stars[100 + i] = { stars: 92 - i * 3 };
  const P = [["slip@x", "Slip", "101"], ["fan@x", "Fan", "55"]].map(([e, d, c]) => ({ Email: e, Discord: d, Owner: "", Club: d, ClubID: c, Status: "Active", Rank: 1 }));
  Object.assign(G, { cfg_: () => ({ ...w.cfg }), log_() {}, now_: () => new D(), parseWhen_: (r) => (r ? new D(D.parse(String(r).replace(" ", "T") + ":00-07:00")) : null), readTable_: (n) => ({ rows: n === S.BETS ? w.bets : [] }), appendObj_: (n, o) => { if (n === S.BETS) w.bets.push({ ...o }); }, writeRow_() {}, ownerRows_: () => ({ rows: P }), playersAll_: () => ({ rows: P }),
    players_: () => ({ rows: P }), farmReady_: () => false, isFarm_: () => false, hillStars_: () => w.stars, snapFine_: () => ({}), bookLook_: () => false, postBook_: (t) => w.posts.push(t), betAnnounce_: (...a) => { w.said = a; }, lockIfOver_() {}, freeBetUsed_: (e) => w.bets.some((b) => /^FB-/.test(b.BetID) && b.Email === e), acct_: (e) => e, tourChoices_: () => [], pothChoices_: () => [] });
  w.lines = () => [...(G.simChoices_() || [])].map((o) => o.label); w.lab = (re) => { const l = w.lines().find((x) => re.test(x)); assert.ok(l, "a line for " + re + "\n" + w.lines().join("\n")); return l; };
  w.bet = (l, stake = 1000, who = "fan@x") => { assert.equal(G.doSimBet_({ email: who, f: { [Q.BET]: l, [Q.STAKE]: String(stake) } }, G.cfg_(), P.find((p) => p.Email === who), l, stake), true); return w.bets.at(-1); };
  w.tick = (m = 5) => { now += m * MIN; G.simBetSettle_(); }; w.bank = (e = "fan@x") => { const b = G.bankrolls_(G.cfg_()); return e in b.bank ? b.bank[e] : b.base; };
  return w;
}
const no = (fn, re) => assert.throws(fn, (e) => re.test(String(e && e.message || e)), String(re));
const draw = (w, night) => w.http("/simcup/draw" + (night ? "?night=" + night : ""));
let labels;

{ // when lines are up, and what they say
  const e = world(3); await e.sync(); assert.equal(e.lines().length, 0, "nothing under 4 clubs");
  const o = world(); await o.sync(); const early = o.lines(); assert.equal(early.length, 32, "up while clubs still join"); const bet = o.bet(o.lab(/Club 105 wins/)); o.stars[105].stars = 95; o.cache = {}; assert.notDeepEqual(o.lines(), early, "the odds follow the stars until the lock"); no(() => o.bet(early.find((l) => /Club 105 wins/.test(l))), /odds moved/); assert.equal(bet.Status, "Open");
  const w = world();
  now = LOCK + MIN; await w.sync(); w.cache = {}; const L = labels = w.lines(); assert.equal(L.length, 32, "16 clubs, two bets each"); assert.equal(new Set(L).size, 32); L.forEach((l) => assert.ok(l.length <= 90 && !/[|<>]/.test(l), l));
  assert.ok(L.some((l) => /Twins #101 wins/.test(l)) && L.some((l) => /Twins #102 wins/.test(l)), "same names are told apart"); assert.match(L[0], /^🤖 SIM CUP 8 to 10★ · Club 100 wins it all \(/, "the favorite first");
  assert.deepEqual([...w.G.betOpts_()].filter((l) => /^🤖/.test(l)), L);
  w.stars[100].stars = 20; w.cache = {}; assert.deepEqual(w.lines(), L, "prices stay put once the list is locked");
  await w.adm({ do: "drop", club: "100" }); w.cache = {}; assert.equal(w.lines().length, 30, "a club taken out: new prices for the rest");
  w.cfg.SIM_BETS = "FALSE"; assert.equal(w.lines().length, 0); w.cfg.SIM_BETS = "TRUE"; w.cfg.SEASON_END = "2027-01-05 12:00"; w.cache = {}; assert.equal(w.lines().length, 0, "the last night counts"); w.cfg.SEASON_END = "2027-01-04 23:59"; w.cache = {}; assert.equal(w.lines().length, 0, "nothing that could outlast the Hill season"); 
  const s = world(6); now = LOCK + MIN; await s.sync(); assert.equal(s.lines().length, 6, "under 8 clubs: no top 4 bets"); const t = world(3); now = LOCK + MIN; await t.sync(); assert.equal(t.lines().length, 0);
  const u = world(); now = LOCK + MIN; await u.sync(); u.stars = {}; assert.equal(u.lines().length, 0, "no stars, no prices"); delete u.props.SIM_PRICES; u.cache = {}; u.stars = world(16).stars; now = LOCK + MIN; delete u.stars[104]; assert.equal(u.lines().length, 30, "one club without stars has no line");
  const big = world(32); now = LOCK + MIN; await big.sync(); assert.equal(big.lines().length, 64); const full = world(70); now = LOCK + MIN; await full.sync(); assert.equal(full.lines().length, 64, "32 a bracket play, the rest are on the waiting list"); assert.ok(!full.lines().some((l) => /Club 1(3[2-9]|[4-6]\d)/.test(l)));
}
{ // placing: open until the show starts and not a second later; the draw can't exist before that
  const w = world(); now = LOCK + MIN; await w.sync(); const l = w.lab(/Club 100 wins/), b = w.bet(l); assert.equal(b.Market, "SIM"); assert.equal(w.bank(), 9000); assert.match(w.said[2], /Club 100 wins the Sim Cup/); assert.match([...w.G.myOpenBets_(w.G.cfg_(), "fan@x")][0].what, /^🤖 Club 100 wins the Sim Cup, 8 to 10★$/);
  const own = w.lab(/#101 wins/), o = Number(/([−+]\d+)\)$/.exec(own)[1].replace("−", "-")), mine = w.bet(own, 100, "slip@x"); assert.ok(mine.Odds < o, "your own club: extra juice"); w.bet(l, 100, "slip@x"); no(() => w.bet(l, 99999), /only have/);
  w.down = true; w.cache = {}; no(() => w.bet(l), /can't be read/); w.down = false; w.cache = {}; no(() => w.bet(l.replace(/\(.*/, "(+9000)")), /odds moved/);
  now = SHOW - 1000; w.bet(l, 100); assert.equal((await draw(w)).draw, null); const n = w.bets.length;
  now = SHOW; w.cache = {}; no(() => w.bet(l, 100), /closed/); assert.equal(w.lines().length, 0); assert.equal(w.bets.length, n); assert.equal((await draw(w)).draw, null); assert.equal(rounds.length, 0, "the number isn't even asked for before bets close");
  // the field and the date are frozen from the show time on, so the number can't be known while a bet is possible
  assert.match((await w.adm({ do: "set", at: SHOW + HR })).error, /started/); assert.match((await w.adm({ do: "drop", club: "100" })).error, /started/); assert.match((await w.adm({ do: "result", n: 1, bk: 3, places: ["100", "101", "102", "103"] })).error, /drawn/);
  now = SHOW + MIN; beacon = false; const none = await draw(w); assert.equal(none.draw, null); assert.match(none.wait, /Try again/); beacon = true; now += 30 * MIN; const a = await draw(w); assert.match(a.draw, /^[0-9a-f]{64}$/);
  const when = (r) => (1692803367 + (r - 1) * 3) * 1000; assert.ok(when(a.round) >= SHOW + MIN && when(a.round) < SHOW + MIN + 3000, "the first number published a minute after bets close, whenever it's asked for");
  const last = now; beacon = false; now += HR; assert.equal((await draw(w)).draw, a.draw, "the same number forever"); assert.equal((await draw(w, 1)).draw, a.draw); beacon = true;
  // each night has its own number, and nobody gets a later one early
  for (const k of [2, 3]) { now = SHOW + (k - 1) * DAY + MIN - 1; const x = await draw(w, k); assert.equal(x.draw, null); assert.equal(x.opens, SHOW + (k - 1) * DAY + MIN); now += 1; const y = await draw(w, k); assert.match(y.draw, /^[0-9a-f]{64}$/); assert.notEqual(y.draw, a.draw); assert.ok(when(y.round) >= y.opens); }
  for (const bad of ["night=4", "night=0", "night=x", "night=1.5", "n=2", "n=0"]) assert.match((await w.http("/simcup/draw?" + bad)).error, /No such night/); assert.equal((await w.http("/simcup/draw?n=1&night=1")).draw, a.draw); now = last;
}
{ // before the show the organizer can still move it; bets already placed stand
  const w = world(); now = LOCK + MIN; await w.sync(); const b = w.bet(w.lab(/Club 100 wins/)); assert.ok((await w.adm({ do: "set", at: SHOW + 24 * HR })).ok); assert.match((await w.adm({ do: "set", at: now - HR })).error, /passed/); now = SHOW + HR; w.cache = {}; assert.ok(w.lines().length, "still open"); assert.equal((await draw(w)).draw, null); w.tick(); assert.equal(b.Status, "Open");
}
const show = async (w) => { now = SHOW + MIN; assert.ok((await draw(w)).draw); assert.match((await w.adm({ do: "result", n: 1, bk: 3, places: ["100", "101", "102", "103"] })).error, /drawn/, "no result before the last night"); now = SHOW + 2 * DAY + MIN; assert.ok((await draw(w, 3)).draw); now += 2 * HR; };
{ // paid from the result, ten minutes after the champion; corrected both ways; never on a timer
  const w = world(); now = LOCK + MIN; await w.sync(); const a = w.bet(w.lab(/Club 106 wins/)), b = w.bet(w.lab(/Club 100 wins/)), c = w.bet(w.lab(/Club 100 makes/)), f = w.bet(w.lab(/Club 108 wins/), 0); await show(w); await w.sync(); w.tick(12 * 60); assert.equal(a.Status, "Open", "no result yet = wait");
  for (const bad of [["100"], ["100", "100", "101", "102"], ["100", "101", "102", "999"], null]) assert.ok((await w.adm({ do: "result", n: 1, bk: 3, places: bad })).error); assert.match((await w.adm({ do: "result", n: 2, bk: 3, places: ["106", "100", "101", "102"] })).error, /isn't this cup/); assert.ok((await w.http("/simcup", { key: "no", do: "result", n: 1, bk: 3, places: ["106", "100", "101", "102"] })).error);
  assert.ok((await w.adm({ do: "result", n: 1, bk: 3, places: ["106", "100", "101", "102"] })).ok); w.tick(5); assert.equal(a.Status, "Open", "not while the show is wrapping up"); w.tick(6); assert.deepEqual([a, b, c, f].map((x) => x.Status), ["Won", "Lost", "Won", "Lost"]);
  assert.equal(w.bank(), 10000 + a.Profit + c.Profit - 1000); assert.match(w.posts.at(-1), /Sim Cup bets[\s\S]*Club 106 wins the Sim Cup[\s\S]*2 tickets torn up/); const n = w.posts.length; w.tick(); assert.equal(w.posts.length, n, "paid once");
  await w.adm({ do: "result", n: 1, bk: 3, places: ["100", "106", "101", "102"] }); w.tick(); assert.deepEqual([a, b, c].map((x) => x.Status), ["Lost", "Won", "Won"]); assert.equal(w.bank(), 10000 + b.Profit + c.Profit - 1000); assert.match(w.posts.at(-1), /corrected/);
}
{ // money back: called off, late, taken out of the field, the Hill season ends, the next cup
  const w = world(); now = LOCK + MIN; await w.sync(); const b = w.bet(w.lab(/Club 100 wins/)), g = w.bet(w.lab(/Club 105 wins/)); await w.adm({ do: "drop", club: "105" }); w.tick(); assert.equal(g.Status, "Open"); const late = { ...b, BetID: "B-9", Placed: new D(SHOW + 1) }; w.bets.push(late); await show(w); await w.sync(); w.tick(); assert.deepEqual([b, g, late].map((x) => x.Status), ["Open", "Push", "Push"]); assert.match(w.posts.at(-1), /wasn't in the field/); assert.match(w.posts.at(-1), /after the show started/);
  await w.adm({ do: "cancel" }); w.tick(); assert.equal(b.Status, "Push"); assert.equal(w.bank(), 10000); assert.match(w.posts.at(-1), /called off/);
  const x = world(); now = LOCK + MIN; await x.sync(); const c = x.bet(x.lab(/Club 100 wins/)); x.down = true; x.tick(); assert.equal(c.Status, "Open"); x.G.simBetSettle_(true); assert.equal(c.Status, "Push"); assert.equal(x.bank(), 10000);
  const y = world(); now = LOCK + MIN; await y.sync(); const d = y.bet(y.lab(/Club 100 wins/)); await show(y); await y.sync(); y.was = y.feed; now = SHOW + 2 * DAY + 17 * HR; await y.sync(); assert.equal(y.feed.n, 2, "Monday: the next weekend by itself"); assert.equal(y.feed.at, SHOW + 7 * DAY); assert.equal((await draw(y)).draw, null); y.tick(); assert.equal(d.Status, "Open", "the old cup can't be read: wait"); y.old[1] = await y.http("/simcup?n=1"); assert.equal(y.old[1].in.length, 16); y.tick(); assert.equal(d.Status, "Open", "its result may still come"); now += 3 * DAY; y.tick(); assert.equal(d.Status, "Push"); assert.match(y.posts.at(-1), /never got a result/);
}
{ // the Weekend Sim Cup: three star brackets, a new cup every weekend, last weekend's bets still paid
  const w = world(24), clubs = (a, n, bk) => Array.from({ length: n }, (_, i) => ({ id: String(a + i), n: "Club " + (a + i), bk }));
  const cup = (n, from, more) => ({ ok: true, n, off: false, open: true, at: from, nights: [from, from + DAY, from + 2 * DAY], cap: 64, in: [...clubs(100, 9, 3), ...clubs(109, 5, 2), ...clubs(114, 3, 1), { id: "120", n: "Club 120", bk: 3, wait: true }], res: null, ...more });
  w.feed = cup(1, SHOW); const L = w.lines(); assert.equal(L.length, 9 * 2 + 5, "9 clubs: both bets; 5: winner only; 3: none yet; the waiting list: none"); assert.ok(L.every((l) => l.length <= 90) && !L.some((l) => /Club 120|Under 5/.test(l)));
  assert.deepEqual(L.slice(0, 1).map((l) => l.split(" · ")[0]), ["🤖 SIM CUP 5 to 7.9★"]); const top = w.bet(w.lab(/8 to 10★ · Club 100 wins/)), four = w.bet(w.lab(/8 to 10★ · Club 102 makes/)), mid = w.bet(w.lab(/7\.9★ · Club 109 wins/)), hop = w.bet(w.lab(/7\.9★ · Club 110 wins/));
  assert.equal(top.Pick, "win|100|Club 100|3"); assert.match(w.said[2], /Club 110 wins the Sim Cup, 5 to 7\.9★/);
  w.feed.open = false; w.feed.in.find((x) => x.id === "110").bk = 3; now = SHOW + MIN; w.cache = {}; assert.equal(w.lines().length, 0); w.tick(); assert.equal(hop.Status, "Push"); assert.match(w.posts.at(-1), /moved to another bracket/); assert.equal(top.Status, "Open");
  now = SHOW + 2 * DAY + HR; w.feed.res = { 2: { places: ["111", "109", "112", "113"], t: now } }; w.tick(11); assert.deepEqual([top, four, mid].map((x) => x.Status), ["Open", "Open", "Lost"], "each bracket pays by itself");
  w.old[1] = w.feed; w.feed = cup(2, SHOW + 7 * DAY); now = SHOW + 3 * DAY; w.cache = {}; const next = w.lines(); assert.equal(next.length, 23, "a fresh set for the next weekend"); const later = w.bet(w.lab(/8 to 10★ · Club 100 wins/)); assert.equal(later.ChallengeID, "SIM:2"); w.tick(); assert.equal(top.Status, "Open", "still waiting for last weekend's result");
  w.old[1].res[3] = { places: ["100", "101", "103", "104"], t: now }; w.tick(11); assert.deepEqual([top, four, later].map((x) => x.Status), ["Won", "Lost", "Open"], "paid after the next cup opened, and only that cup's bets"); assert.match(w.posts.at(-1), /Club 100 wins the Sim Cup, 8 to 10★/);
  w.old[1].res[3].places = ["101", "100", "102", "104"]; w.tick(); assert.deepEqual([top, four].map((x) => x.Status), ["Lost", "Won"], "corrected");
  const f = world(24); f.feed = cup(1, SHOW); f.feed.in = [...clubs(100, 64, 3), ...clubs(200, 64, 2), ...clubs(300, 64, 1)].map((x) => ({ ...x, n: x.n.padEnd(40, "x") })); f.feed.in.forEach((x, i) => (f.stars[x.id] = { stars: 90 - i * 0.4 })); const t0 = performance.now(), all = f.lines(); assert.equal(all.length, 384); assert.ok(all.every((l) => l.length <= 90), "long names fit"); assert.ok(Buffer.byteLength(f.cache.SIM_LINES.v) < 1e5, "the cache holds a full weekend"); console.log("192 clubs priced in " + Math.round(performance.now() - t0) + " ms");
  const g = world(24); g.feed = cup(1, SHOW); g.feed.in.push(...clubs(130, 9, 1)); for (let i = 0; i < 9; i++) g.stars[130 + i] = { stars: 40 - i }; g.lines().length; labels = g.lines();
}
{ // the prices: every club's chances add up, better stars never cost less, the house keeps an edge
  const G = world().G, imp = (o) => (o < 0 ? -o / (100 - o) : 100 / (100 + o));
  for (const n of [4, 8, 13, 16, 21, 32]) { const st = Array.from({ length: n }, (_, i) => 9 - i * 0.15), R = [...G.simChances_(st)]; assert.ok(Math.abs(R.reduce((a, x) => a + x.win, 0) - 1) < 1e-9 && Math.abs(R.reduce((a, x) => a + x.top, 0) - 4) < 1e-9); R.forEach((x, i) => { assert.ok(x.top >= x.win); if (i) assert.ok(x.win <= R[i - 1].win + 0.03); }); assert.ok(R.reduce((a, x) => a + imp(G.simOdds_(x.win, 1.12)), 0) > 1.05); }
  const E = [...G.simChances_(Array(16).fill(8))]; E.forEach((x) => assert.ok(Math.abs(x.win - 1 / 16) < 0.02 && Math.abs(x.top - 0.25) < 0.04, JSON.stringify(x))); assert.equal(G.simOdds_(0, 1.12), 5000);
}
console.log("bot and script: all good"); globalThis.Date = RealDate; globalThis.fetch = realFetch;

// ── the Bet Board
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright", "/opt/node22/lib/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found: page not tested"); process.exit(2); }
const board = JSON.parse(fs.readFileSync(path.join(root, "docs/hill/board.json"))); board.betOpts = board.betOpts.filter((l) => !/^🤖/.test(l)).slice(0, 12).concat(labels);
const srv = http.createServer((q, s) => { const f = path.join(root, "docs", decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); try { const b = f.endsWith("hill/board.json") ? JSON.stringify(board) : fs.readFileSync(f); s.setHeader("content-type", f.endsWith(".html") ? "text/html" : f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : f.endsWith(".json") ? "application/json" : "application/octet-stream"); s.end(b); } catch { s.statusCode = 404; s.end(); } });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const at = `http://127.0.0.1:${srv.address().port}/hill/bets/#simcup`, exe = fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {}, br = await pw.chromium.launch(exe);
for (const [n, vw] of [["computer", { width: 1280, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  const p = await br.newPage({ viewport: vw, deviceScaleFactor: save ? 2 : 1 }), errs = [], sent = []; p.on("pageerror", (e) => errs.push(String(e))); await p.addInitScript(() => localStorage.setItem("sbx-alerts-me", '{"e":"fan@x","k":"k"}'));
  await p.route((u) => u.hostname !== "127.0.0.1", (r) => { const u = r.request().url(); if (/\/simcup$/.test(u)) return r.fulfill({ json: { ok: true, at: SHOW, in: [] } }); if (!/league\/web/.test(u)) return r.abort(); const b = r.request().postDataJSON(); if (b.do === "hbet") sent.push(b); return r.fulfill({ json: b.do === "hbetme" ? { ok: true, me: { name: "Fan", club: "Fan FC", bank: 10000, cap: 420, on: true, free: true, open: [] } } : { ok: true } }); });
  await p.goto(at); await p.waitForSelector(".tabs button.on"); await p.waitForTimeout(400); assert.match(await p.locator(".tabs button.on").innerText(), new RegExp("Sim Cup\\s*" + labels.length), "the link opens this section"); assert.equal(await p.locator("#secs .card").count(), 5); assert.equal(await p.locator("#secs .odd").count(), labels.length);
  const txt = await p.locator("#secs").innerText(); assert.match(txt, /Under 5★: who wins it all\?/i); assert.match(txt, /who makes the top 4\?/i); assert.match(txt, /Bets close/); assert.match(txt, /public random number/); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");
  if (save) { fs.mkdirSync(save, { recursive: true }); await p.locator("#secs").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(save, "simcup-bets-" + n + ".png"), fullPage: n === "computer" }); }
  const first = p.locator("#secs .odd").first(), want = await first.getAttribute("data-l"); await first.click(); await p.locator("#t-bt button", { hasText: "Bet now" }).click(); await p.waitForTimeout(300); assert.equal(sent.length, 1); assert.equal(sent[0].pick, want); assert.deepEqual(errs, []); await p.close();
}
await br.close(); srv.close(); console.log("page: all good");
