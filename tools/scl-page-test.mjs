// 🎓 smallball.club/scl/ and its robot: made-up seasons before, during and after games, on a computer and a phone.
// usage: node tools/scl-page-test.mjs [picture folder]      FIREFOX=1 runs the page part in Playwright's Firefox
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import http from "http";
import { build, game, clean, good, save } from "../scripts/scl-schedule.mjs";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : " -> " + JSON.stringify(x))); if (!c) bad++; };
const pics = process.argv[2], H = 36e5, now = Date.now(), iso = (t) => new Date(t).toISOString();

// --- the robot's reading of SCL's feed
const S = [["alabama", "Alabama", "Southeastern (SEC)", "claimed", "3249", "Real Name"], ["michigan", "Michigan", "Big Ten", "claimed", "846"], ["texas", "Texas <b>", "Southeastern (SEC)", "claimed", "77"], ["iowa", "Iowa", "Big Ten", "available"], ["ucla", "UCLA", "Big Ten", "reserved"], ["akron", "Akron", "Mid-American (MAC)", "interest"]]
  .map(([id, name, conference, status, club, claimedBy]) => ({ id, name, conference, status, club, claimedBy }));
const side = (k) => { const s = S.find((x) => x.id === k); return { clubId: s.club || null, schoolId: s.id, schoolName: s.name }; };
const G = (id, a, h, o, c, status, result, ev = "e1") => ({ id, event: { id: ev, kind: "challenge", name: "Big Ten-Southeastern (SEC) Challenge" }, slot: 1, opensAt: iso(o), closesAt: iso(c), away: side(a), home: side(h), status, result: result || null });
const dir = (o = {}) => ({ schools: S, registrationOpen: true, rosterLock: { target: 69, status: "locked" }, ...o });
const make = (games, o) => ({ updated: now, ...build(dir(o), [{ season: 69, games }, { season: 69, games: games.slice(0, 1) }]) });
const two = make([G("a", "michigan", "alabama", now + H, now + 90 * H, "upcoming")]);
ok(two.games.length === 1, "robot: a game both clubs list is saved once", two.games.length);
ok(!/Real Name|claimedBy/.test(JSON.stringify(two)), "robot: no owner names"); ok(!JSON.stringify(two).includes("<"), "robot: no tags from the feed");
ok(two.schools.length === 5 && two.locked && two.open, "robot: claimed, open and reserved schools only", two);
ok(game(G("b", "iowa", "texas", now, now + H, "final", { outcome: "played", gameId: "9", awayRuns: 3, homeRuns: 2, firstPitchAt: iso(5000) })).r.t === 5000, "robot: first pitch is kept"); ok(game(G("b", "iowa", "texas", now, now + H, "upcoming")).a.id === "", "robot: a side with no club is empty");
let threw = 0; try { build(dir(), [{ season: 69, games: [] }, { season: 70, games: [] }]); } catch (e) { threw = 1; } ok(threw, "robot: mixed seasons are refused");

ok(make([], {}).opens === 0 && build(dir(), [{ season: 69, games: [] }], { seasons: [{ season: 69, opensAt: iso(5000) }] }).opens === 5000, "robot: the season's opening is kept");
ok(build(dir(), [{ season: 69, games: [] }], null, { iowa: "#ffcd00" }).schools.find((s) => s.sid === "iowa").col === "#ffcd00", "robot: school colors when known");
{ const c = clean({ awards: [{ winners: [{ nickname: "Real Name", schools: ["Iowa <b>"] }] }], rank: 2, poll: null }); ok(c.awards[0].winners[0].nickname === "Real" && !/</.test(JSON.stringify(c)) && c.rank === 2 && c.poll === null, "robot: nicknames follow the first-name rule, no tags", c); }
{ let n = 0; for (const d of [null, { apiVersion: 2, provider: "scl", rankings: [] }, { apiVersion: 1, provider: "scl", environment: "sample", rankings: [] }, { apiVersion: 1, provider: "scl" }]) try { good(d, "rankings"); } catch (e) { n++; } ok(n === 4, "robot: another version, sample data or a missing list is refused", n); }
{ const f = path.join(fs.mkdtempSync("/tmp/scl-"), "x.json"); ok(save(f, { a: 1 }, 1e12) && !save(f, { a: 1 }, 1e12 + 6e5) && save(f, { a: 2 }, 1e12 + 6e5) && save(f, { a: 2 }, 1e12 + 4 * H), "robot: saves on a change or every 3 hours, else leaves the file"); }

// --- the page
const FILES = {};   // made-up answers for the other feeds; without one the real file is served
let DATA = two; const root = path.resolve("docs"), TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png" };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html"; if (u === "/scl/schedule.json") { if (!DATA) { r.writeHead(500); return r.end(); } r.writeHead(200, { "content-type": "application/json" }); return r.end(JSON.stringify(DATA)); }
  const x = /^\/scl\/(\w+)\.json$/.exec(u); if (x && x[1] in FILES) { r.writeHead(FILES[x[1]] ? 200 : 500, { "content-type": "application/json" }); return r.end(JSON.stringify(FILES[x[1]])); }
  const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "text/plain" }); fs.createReadStream(f).pipe(r); });
await new Promise((y) => srv.listen(0, y)); const base = "http://localhost:" + srv.address().port;
const exe = fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {};
const br = process.env.FIREFOX ? await pw.firefox.launch() : await pw.chromium.launch({ ...exe, args: ["--no-sandbox"] });
const FEAT = { tournament: [], league: [{ id: "x", kind: "league", name: "SmallBall College League (SCL)", link: "https://scl.smallball.fans", nav: true }, { id: "y", kind: "league", name: "Another League", link: "https://example.com", nav: true }] };
async function open(d, w = 1280, h = 900, q = "", keep) {
  DATA = d; const c = keep || await br.newContext({ viewport: { width: w, height: h }, timezoneId: "America/Denver" }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message));
  await p.route((u) => u.hostname !== "localhost", (r) => (r.request().url().includes("/featured/list.json") ? r.fulfill({ json: FEAT, headers: { "access-control-allow-origin": "*" } }) : r.abort()));
  await p.goto(base + "/scl/" + q); await p.waitForFunction(() => !/Loading/.test(document.getElementById("list").textContent)); return p;
}
const T = (p, s) => p.$eval(s, (e) => e.innerText.replace(/\s+/g, " ").trim()), shot = async (p, n) => { if (pics) await p.screenshot({ path: path.join(pics, n + ".png"), fullPage: true }); };
const pair = (a, h, o, c, st, r, n, ev) => [G(n + "1", a, h, o, c, st[0], r && r[0], ev), G(n + "2", h, a, o, c, st[1], r && r[1], ev)];

{ const real = JSON.parse(fs.readFileSync("docs/scl/schedule.json", "utf8")); real.updated = now; const p = await open(real);
  ok(p.errs.length === 0, "real file: no page errors", p.errs); ok((await p.$$("#list .box")).length > 0, "real file: matchups show"); await shot(p, "real-computer");
  const b = await p.evaluateHandle(() => document.getElementById("sbk-bar").shadowRoot); await p.waitForFunction(() => [...document.getElementById("sbk-bar").shadowRoot.querySelectorAll(".ddm a")].some((a) => /Another League/.test(a.textContent)));
  const m = await b.evaluate((r) => [...r.querySelectorAll(".ddm a")].filter((a) => /College League/.test(a.textContent)).map((a) => new URL(a.href).pathname)); ok(m.length === 1 && m[0] === "/scl/", "menu: SCL is listed once and opens this page", m);
  const f = await open(real, 390, 844); ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "phone: nothing hangs off the side"); await shot(f, "real-phone"); }
{ const p = await open(make([...pair("michigan", "alabama", now + H, now + 90 * H, ["upcoming", "upcoming"], null, "a"), ...pair("texas", "michigan", now + 169 * H, now + 260 * H, ["upcoming", "upcoming"], null, "b")]));
  ok((await T(p, "#gh")) === "Opening week matchups", "before: opening week", await T(p, "#gh")); ok(/^Opens .* ET \(.*\)\. Play by .* ET/.test(await T(p, "#win")), "before: Eastern first, own time beside it", await T(p, "#win"));
  ok(/Each school starts one/.test(await T(p, "#list")) && /Big Ten-SEC Challenge/.test(await T(p, "#list")) && !/Southeastern/.test(await T(p, "#list")), "before: who starts, short event name", await T(p, "#list"));
  await p.click("#weeks [data-w='1']"); ok(/Texas/.test(await T(p, "#list")), "before: the next week's button works", await T(p, "#list"));
  await p.selectOption("#pick", "alabama"); ok(/Alabama's games/.test(await T(p, "#gh")) && /Michigan starts it/.test(await T(p, "#list")) && !/Texas/.test(await T(p, "#list")), "before: one school's games, each with who starts it", await T(p, "#list"));
  const q = await open(DATA, 390, 844, "", p.context()); ok((await q.inputValue("#pick")) === "alabama", "the school you picked is remembered");
  const l = await open(DATA, 390, 844, "?school=michigan", p.context()); ok((await l.inputValue("#pick")) === "michigan", "a link can open one school");
  const s = await T(p, "#schools"); ok(/3 schools have an owner/.test(s) && /1 more is open to reserve for next season/.test(s), "schools: counts and next season", s); ok(!/Akron/.test(s), "schools: conferences that aren't open are left out");
  const o = await open(make([], { rosterLock: {} })); ok(/1 more is open to claim/.test(await T(o, "#schools")) && /No games are on the schedule/.test(await T(o, "#list")), "empty schedule and open claims", await T(o, "#schools")); ok(o.errs.length === 0, "empty: no page errors", o.errs);
  const x = await open(make([], { registrationOpen: false })); ok(/Sign-ups are closed/.test(await T(x, "#lead")), "closed sign-ups say so"); }
{ const live = make([...pair("michigan", "alabama", now - 5 * H, now + 60 * H, ["final", "forfeit"], [{ outcome: "played", gameId: "5", awayRuns: 7, homeRuns: 3 }, { outcome: "forfeit-away", gameId: null, awayRuns: null, homeRuns: null }], "a"), ...pair("texas", "michigan", now - 5 * H, now + 60 * H, ["open", "report_pending"], [null, { outcome: "pending", gameId: "6", awayRuns: null, homeRuns: null }], "b"), G("z", "texas", "alabama", now - 5 * H, now + 60 * H, "something_new", null, "e9")]);
  const p = await open(live), t = await T(p, "#list"); await shot(p, "live-computer"); ok((await T(p, "#gh")) === "This week's matchups" && /^Open now/.test(await T(p, "#win")), "live: this week, open now", await T(p, "#win"));
  ok(!/7|forfeits/.test(t) && (t.match(/Show result/g) || []).length === 2, "live: results are hidden at first", t); ok(/Texas b starts it/.test(t) && /Score on the way/.test(t) && /Waiting on the result/.test(t), "live: open, on the way, and an unknown status says wait", t);
  await p.click("#list .show"); let u = await T(p, "#list"); ok(/Michigan 7, Alabama 3/.test(u) && !/forfeits/.test(u), "live: one tap shows one result", u);
  await p.click("#scores"); u = await T(p, "#list"); ok(/Alabama forfeits/.test(u), "live: show all scores", u); await p.click("#scores"); ok((await T(p, "#list")).match(/Show result/g).length === 2, "live: hide them again");
  const f = await open(live, 360, 740); ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "live phone: nothing hangs off the side"); await shot(f, "live-phone"); }
{ const old = make(pair("michigan", "alabama", now - 100 * H, now - 5 * H, ["awaiting_result", "open"], null, "a")); old.updated = now - 13 * H; const p = await open(old);
  ok(/haven't heard from SCL/.test(await T(p, "#stale")), "old copy: says so"); ok(!/starts it/.test(await T(p, "#list")), "closed window: nobody is told to start", await T(p, "#list"));
  const x = await open(null); ok(/didn't load/.test(await T(x, "#list")), "no data: says so with a link"); }
// --- standings, poll, brackets, honors
const TAB = async (p, t) => { await p.click("#lg-tabs a[href='#" + t + "']"); await p.waitForFunction((t) => !/Loading/.test(document.getElementById("lg-" + t).textContent), t); return T(p, "#lg-" + t); };
const top = { updated: now, apiVersion: 1, provider: "scl", season: 69 }, R0 = (w, l, t = 0) => ({ w, l, t });
{ Object.assign(FILES, { rankings: { ...top, poll: null, rankingWeek: null, rankings: [] }, brackets: { ...top, tournaments: [] }, honors: { ...top, programHonors: [], awards: [] },
    standings: { ...top, conferences: [{ name: "Big Ten", teams: ["iowa", "michigan"].map((k) => ({ entryId: "69:" + k, schoolId: k, schoolName: side(k).schoolName, clubId: "5", position: 1, reviewRequired: true, conferenceRecord: R0(0, 0), overallRecord: R0(0, 0), playedRecord: R0(0, 0), runsFor: 0, runsAgainst: 0, playedStreak: null })) }] } });
  const p = await open(two), a = [await TAB(p, "standings"), await TAB(p, "poll"), await TAB(p, "brackets"), await TAB(p, "honors")];
  ok(/No games have counted yet/.test(a[0]) && !/T1|settling/.test(a[0]), "nothing yet: standings start even", a[0]); ok(/No poll yet/.test(a[1]) && /No brackets yet/.test(a[2]) && /No honors yet/.test(a[3]), "nothing yet: poll, brackets and honors say so", a);
  ok(/Tennessee 4/.test(a[3]) && /our own count, and it leaves out the 9 seasons/.test(a[3]) && /Season 68 St. Francis Xavier/.test(a[3]) && /Season 20 Not known/.test(a[3]), "past champions: titles are our own count, unknown seasons say so", a[3].slice(0, 400));
  ok(a.every((t) => /from the SmallBall College League, which has the final word/.test(t)), "every tab credits SCL"); ok((await p.$$eval(".lg-from a", (l) => l.every((x) => x.href.startsWith("https://scl.smallball.fans/")))), "every credit links to SCL"); ok(p.errs.length === 0, "nothing yet: no page errors", p.errs); }
{ const t = (k, pos, c, o, st, rev) => ({ entryId: "69:" + k, schoolId: k, schoolName: side(k).schoolName, clubId: "5", position: pos, reviewRequired: !!rev, conferenceRecord: c, overallRecord: o, playedRecord: o, runsFor: 31, runsAgainst: 20, playedStreak: st });
  FILES.standings = { ...top, conferences: [{ name: "Big Ten", teams: [t("michigan", 1, R0(3, 1), R0(5, 1, 1), { result: "win", games: 3 }), t("iowa", 2, R0(1, 1), R0(2, 2), null, 1), t("ucla", 2, R0(1, 1), R0(2, 2), null, 1)] }, { name: "Southeastern (SEC)", teams: [t("alabama", null, R0(0, 0), R0(1, 0), null)] }] };
  const k = (id, rank, points, ranked, previousRank, firstPlaceVotes = 0) => ({ entryId: "69:" + id, schoolId: id, schoolName: side(id).schoolName, conference: "x", rank, points, ranked, previousRank, firstPlaceVotes });
  FILES.rankings = { ...top, poll: { week: 2, size: 25, publishedAt: iso(now), ballotCount: 11, electorate: 48 }, rankingWeek: 2, rankings: [k("michigan", 1, 90, true, 3, 8), k("alabama", 2, 80, true, null, 1), k("ucla", 3, 70, true, 2), k("iowa", 4, 5, false, null)] };
  const m = (id, name, round, l, r, a, b, w) => ({ id, name, round, leftSource: l, rightSource: r, leftEntryId: a, rightEntryId: b, winnerEntryId: w, loserEntryId: null, status: w ? "final" : "pending", winsNeeded: round === 2 ? 2 : 1, fixtureIds: [] });
  FILES.brackets = { ...top, tournaments: [{ id: "b10", kind: "conference", name: "Big Ten Tournament", officialUrl: "javascript:alert(1)", champion: { entryId: "69:iowa", schoolId: "iowa", revision: 1 }, seeds: ["michigan", "ucla", "iowa", "alabama"].map((q, i) => ({ seed: i + 1, entryId: "69:" + q, schoolId: q })), matches: [m("g1", "Semifinal 1", 1, "S:1", "S:4", "69:michigan", "69:alabama", "69:michigan"), m("g2", "Semifinal 2", 1, "S:2", "S:3", null, null, null), m("g3", "Final", 2, "W:g1", "W:g2", "69:michigan", null, null)] }] };
  FILES.honors = { ...top, programHonors: [{ schoolId: "iowa", schoolName: "Iowa", honor: "conference-champion", eventId: "x", revision: 1, seed: 3, awardedAt: null }], awards: [{ week: 8, award: "coach-of-the-year", scope: "league", winners: [{ publicProfileId: "1", nickname: "Skip", schools: ["michigan"] }] }] };
  const d = make(pair("michigan", "alabama", now + H, now + 90 * H, ["upcoming", "upcoming"], null, "a")), p = await open(d, 1280, 900, "?school=michigan#standings"); await p.waitForSelector("#lg-standings table"); let u = await T(p, "#lg-standings"); await shot(p, "standings-computer");
  ok(!(await p.isVisible("#games")) && await p.isVisible("#standings"), "a link opens its own tab"); ok(/1 Michigan 3-1 5-1-1 31-20 W3/.test(u) && /T2\* Iowa/.test(u) && /– Alabama/.test(u) && /SCL is still settling/.test(u), "standings: places, ties and records as SCL has them", u);
  await p.selectOption("#pick", "michigan", { force: true }).catch(() => {}); u = await TAB(p, "poll"); await shot(p, "poll-computer"); ok(/Week 2 poll/.test(u) && /1 Michigan \(8 first-place votes\) Up 2 90/.test(u) && /2 Alabama .*New 80/.test(u) && /3 UCLA Down 1 70/.test(u) && /Also got votes: Iowa 5/.test(u) && /11 ballots/.test(u), "poll: rank, move, votes", u);
  u = await TAB(p, "brackets"); await shot(p, "brackets-computer"); ok(/Iowa won it all/.test(u) && /1 Michigan won/.test(u) && /2 UCLA/.test(u) && /Winner of Semifinal 2/.test(u) && /first to 2 wins/.test(u), "brackets: seeds, winners, who's next", u); ok(!(await p.$("#lg-brackets a[href^='javascript']")), "brackets: only links to SCL's site");
  u = await TAB(p, "honors"); await shot(p, "honors-computer"); ok(/Conference champion Iowa \(seed 3\)/.test(u) && /Coach of the year League Skip \(Michigan\)/.test(u), "honors: titles and awards", u.slice(0, 300));
  await p.click("#lg-tabs a[href='#games']"); ok(/#1 Michigan vs #2 Alabama/.test(await T(p, "#list")), "matchups: poll rank beside the school", await T(p, "#list")); ok(p.errs.length === 0, "all feeds: no page errors", p.errs);
  const kt = await open(d, 1280, 900, "#kit"); ok(await kt.isVisible("#kit") && !(await kt.isVisible("#games")) && /Turn it off/.test(await T(kt, "#kit")), "kit: the link opens where it lives in the Club Kit"); await shot(kt, "kit-computer");
  { const has = (f, l) => { const x = fs.readFileSync(f, "utf8"); return l.filter((w) => !x.includes(w)); }; const miss = has("club-kit/extension/kit.js", ["🎓 College League schedule", "🎓 School chips", "🎓 College home parks", "Use my own skins", "📋 Games, Season & Explorer", "🖼️ Logos & badges", "📺 Game player", "🌐 Every page", "📺 Community Channel"]).concat(has("docs/alerts/index.html", ["🎓 College League", "What's in your paper"])); ok(!miss.length, "kit: every switch it names is still called that", miss); }
  const f = await open(d, 360, 740); await f.click("#lg-tabs a[href='#kit']"); ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "phone: kit fits"); await shot(f, "kit-phone"); for (const t of ["standings", "poll", "brackets", "honors", "schools"]) { if (t === "schools") await f.click("#lg-tabs a[href='#schools']"); else await TAB(f, t); ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "phone: " + t + " fits"); await shot(f, t + "-phone"); }
  FILES.standings = null; const x = await open(d); ok(/didn't load/.test(await TAB(x, "standings")) && /\S/.test(await T(x, "#how")), "a feed that's missing says so, the rest works"); }
await br.close(); srv.close(); console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
