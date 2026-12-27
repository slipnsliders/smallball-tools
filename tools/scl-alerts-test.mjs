// 🎓 SmallBall College League alerts (Tournament Central 4.63). Runs the real script with a pretend sheet, clock and SCL answers:
// nothing is sent and no site is contacted. Run from the repo root: node tools/scl-alerts-test.mjs [real feeds .json: { club: answer }]
import fs from "node:fs"; import vm from "node:vm"; import crypto from "node:crypto";
let NOW = Date.parse("2027-01-02T02:00:00Z"); const H = 36e5, OPEN = Date.parse("2027-01-02T02:30:00Z"), CLOSE = Date.parse("2027-01-06T02:30:00Z");
class D extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
const et = (d) => new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
const ctx = vm.createContext({ console, Date: D, JSON, Math, Utilities: { formatDate: et, DigestAlgorithm: {}, Charset: {}, computeDigest: (a, s) => crypto.createHash("md5").update(s).digest(), base64EncodeWebSafe: (b) => Buffer.from(b).toString("base64url") } });
vm.runInContext(fs.readFileSync("tournament-script/SmallBallTournament.gs", "utf8"), ctx);
const run = (c) => vm.runInContext(c, ctx); let fails = 0; const ok = (c, what) => { console.log((c ? "✅ " : "❌ ") + what); if (!c) fails++; };
const FEED = {}, READS = []; ctx.answer = (u) => { const id = u.split("=").pop(); READS.push(id); const f = FEED[id]; return { getResponseCode: () => (f ? 200 : 503), getContentText: () => JSON.stringify(f || {}) }; };
run(`var ALR = [], PH = [], ML = [], SP = {}, LOG = [], FILES = { 'featured/scl.json': { clubs: [{ id: '11' }, { id: '22' }, { id: '33' }] } }, PLAYED = [], CHS = {}; log_ = (a, b, c) => { LOG.push(b + ' ' + c); if (/fail|ERROR/.test(b)) throw new Error(b + c); };
  lgKey_ = () => 'k'; alTab_ = () => ({ rows: ALR }); odGet_ = (p) => FILES[p] || null; writeRow_ = () => {}; lgRepsX_ = () => ({ rows: [] }); cfbSquads_ = () => ({ rows: [] }); clubGames_ = () => PLAYED; chSubs_ = () => CHS;
  CacheService = { getScriptCache: () => ({ get: () => null, put() {} }) }; UrlFetchApp = { fetchAll: (L) => L.map((x) => answer(x.url)) };
  PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => SP[k] || null, getProperties: () => Object.assign({}, SP), setProperty: (k, v) => { SP[k] = v; }, deleteProperty: (k) => { delete SP[k]; } }) };
  pushTo_ = (e, k, on, m) => { if (on) PH.push([e, k, m.title, m.body, m.url].join(' | ')); return 1; }; lgSendMail_ = (to, s, h, t) => { ML.push([to, s, h, t]); return true; };`);
const S = { 11: "Alabama", 22: "Michigan", 33: "Duke" }, side = (c) => ({ clubId: c, schoolId: "s" + c, schoolName: S[c] || c });
const G = (n, a, h, o = {}) => ({ id: "ev/" + n, event: { id: "ev", kind: "challenge", name: "Big Ten-SEC <b>Challenge</b>" }, slot: 1, opensAt: new Date(OPEN).toISOString(), closesAt: new Date(CLOSE).toISOString(), a, h, status: "upcoming", result: null, ...o });
const feed = (...L) => { for (const c of ["11", "22", "33"]) FEED[c] = { apiVersion: 1, season: 69, clubId: c, games: L.filter((g) => g.a === c || g.h === c).map((g) => ({ ...g, away: side(g.a), home: side(g.h), role: g.a === c ? "away" : "home", initiatingClubId: g.a, toDo: g.a === c && !g.result && g.status !== "report_pending" })) }; };
const who = (...L) => { ctx.O = JSON.stringify(L); run(`ALR = JSON.parse(O).map((o, i) => Object.assign({ Email: 'fan' + i + '@example.com', Clubs: '11', On: 'yes', Push: '-', NoMail: '-' }, o))`); };
const tick = () => { run("PH = []; ML = []; sclTick_(true)"); return run("PH.length") + "," + run("ML.length"); }, wipe = () => run("SP = {}");
const res = (a, h, o = {}) => ({ outcome: "played", gameId: "777", gameUrl: "x", firstPitchAt: new Date(OPEN + H).toISOString(), awayRuns: a, homeRuns: h, revision: 0, ...o });
const one = G(1, "11", "22"), two = G(2, "22", "11");

feed(one, two); who({}); ok(tick() === "0,0" && !READS.length, "off to start: SCL's site isn't even asked");
who({ Push: "g", SCL: "yes" }); ok(tick() === "0,0", "before the window opens: nothing");
NOW = OPEN; ok(tick() === "1,1", "the window opens: one phone alert and one email for both games"); const p = run("PH[0]"), m = run("ML[0]"); console.log("   " + p.replace(/\n/g, " / "));
ok(p.includes("🎓 Alabama vs Michigan: your window is open") && p.includes("Alabama at Michigan: you start this one") && p.includes("Michigan at Alabama: they start it"), "it says which one you start"); ok(p.endsWith("sbx_as=11#/team/22"), "a tap opens Play as your club"); ok(/Jan 5, 9:30/.test(p), "with the deadline in Eastern time");
ok((m[2].match(/▶ Play<\/a>/g) || []).length === 1 && !m[2].includes("<b>Challenge") && m[2].includes("they start it"), "the email has one Play button, and names are cleaned");
NOW += 6e5; ok(tick() === "0,0", "never twice");
NOW = CLOSE - 13 * H; ok(tick() === "0,0", "13 hours left: not yet"); NOW = CLOSE - 12 * H; const keep = run("JSON.stringify(SP)");
run(`PLAYED = [{ kind: 'big', away_team_id: 11, home_team_id: 22, finished_at: '${new Date(NOW + 6e5).toISOString()}' }]`); ok(tick() === "0,0", "a game already started on SmallBall: no last call"); run("PLAYED = []");
ok(tick() === "1,1" && run("PH[0]").includes("⏰ Last call: Alabama at Michigan") && !run("PH[0]").includes("they start"), "last call, only for the game you start: " + run("PH[0]").replace(/\n/g, " / ")); ok(tick() === "0,0", "one last call");
run(`SP = ${keep}`); who({ Clubs: "22", Push: "g" }); feed(one); tick(); ok(run("PH.length") === 0 || !run("PH[0]").includes("Last call"), "the home school gets no last call"); wipe();

NOW = OPEN + H; who({ Push: "g", SCL: "yes" }); feed(one, two); tick(); feed({ ...one, status: "report_pending" }, two); NOW += 6e5; ok(tick() === "0,0", "game found: quiet until the score is in");
feed({ ...one, status: "final", result: res(8, 3) }, two); NOW = OPEN + H + 20 * 60000; ok(tick() === "0,0", "final in but still airing: no spoiler"); NOW = OPEN + H + 26 * 60000;
ok(tick() === "1,1" && run("PH[0]").includes("✅ Alabama beat Michigan, 8-3") && run("PH[0]").endsWith("watch=777"), run("PH[0]").replace(/\n/g, " / ")); ok(!/8-3/.test(run("ML[0][1]")), "the score isn't in the subject line"); ok(tick() === "0,0", "one final");
feed({ ...one, status: "final", result: res(8, 9, { revision: 1 }) }, two); ok(tick() === "1,1" && run("PH[0]").includes("Result changed: ❌ Alabama lost to Michigan, 9-8"), "a changed result is sent as one");
feed({ ...one, status: "forfeit", result: res(null, null, { outcome: "forfeit-away", gameId: null, revision: 2 }) }, two); ok(tick() === "1,1" && run("PH[0]").includes("🏳️ Alabama forfeited to Michigan"), "forfeit, seen by the school that didn't play");
who({ Clubs: "22", Push: "g" }); run("SP2 = SP"); wipe(); feed(one); NOW = OPEN + H; tick(); feed({ ...one, status: "forfeit", result: res(null, null, { outcome: "forfeit-away", gameId: null }) }); NOW = CLOSE + H; ok(tick() === "1,0" && run("PH[0]").includes("✅ Michigan won by forfeit over Alabama"), "and by the school that did");
wipe(); who({ Push: "g" }); feed({ ...one, status: "final", result: res(8, 3) }); ok(tick() === "0,0", "turning alerts on doesn't send old results");
for (const st of ["vacated", "resolved", "something-new", "awaiting_result"]) { wipe(); NOW = OPEN + H; feed({ ...one, status: st }); FEED[11].games[0].toDo = false; if (tick() !== "0,0") ok(false, st + " sent something"); } ok(true, "vacated, resolved and unknown statuses send nothing");
wipe(); NOW = OPEN + H; feed(one); delete FEED[11]; ok(tick() === "0,0" && run("LOG.join()").includes("could not read 1 of 1"), "SCL's site down: nothing goes out"); feed(one); ok(tick() === "1,0", "back up: the alert goes then");
wipe(); feed({ ...one, h: "44" }); FEED[11].games[0].home = { clubId: null, schoolName: "" }; ok(tick() === "0,0", "no opponent yet: nothing");
// who hears what
const both = () => { wipe(); NOW = OPEN + H; feed(one, two); };
both(); who({ Push: "g", On: "no" }); ok(tick() === "0,0", "paused: nothing"); both(); who({ Push: "g", SCL: "yes", Prefs: '{"11":{"e":0}}' }); ok(tick() === "1,0", "club with email off: phone only"); both(); who({ Push: "g", Prefs: '{"11":{"d":0}}' }); ok(tick() === "0,0", "club with game alerts off: nothing");
both(); who({ Clubs: "11 22", Push: "g" }, { SCL: "yes" }, { Clubs: "99", Push: "g", SCL: "yes" }); READS.length = 0; ok(tick() === "1,1" && READS.sort().join() === "11,22", "each club is read once; a club in no school is never asked about");
both(); who({ Push: "gf", SCL: "yes" }); tick(); run("CHS = { 11: [{ e: 'fan0@example.com', kinds: 'peb', mine: 'f' }] }"); feed({ ...one, status: "final", result: res(8, 3) }, two); NOW = OPEN + 2 * H; ok(tick() === "0,0", "⚔ Challenged already sends that final: not twice"); run("CHS = {}");
NOW += 11 * 24 * H; feed(); tick(); ok(!run("Object.keys(SP).length"), "old marks are cleaned up");
// the switches, through the real alWeb_
const save = (P) => run(`(() => { const v = alWeb_({ do: 'prefs', email: 'fan0@example.com', k: 'k', emailOn: true, prefs: ${JSON.stringify(JSON.stringify(P))} }); return [v.scl, v.push, ALR[0].SCL].join('|'); })()`);
who({}); ok(save({ _own: 1, _px: "-" }) === "no||", "off to start, shown because club 11 plays for a school"); ok(save({ _own: 1, _sc: "yes", _px: "mdcftrphlbwg" }) === "yes|mdcftrphlbwg|yes", "email and phone on, with every other phone alert kept"); ok(save({ _own: 1, _px: "g" }) === "yes|g|yes", "a page from before the update leaves it alone");
ok(run("alWeb_({ do: 'unsub', email: 'fan0@example.com', k: 'k' }).scl") === "no", "Unsubscribe covers it"); who({ Clubs: "99" }); ok(save({ _own: 1 }) === "||", "no school: no row");
if (process.argv[2]) {   // every real club at the real opening and at last call
  const R = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), ids = Object.keys(R); Object.assign(FEED, R); wipe(); ctx.IDS = JSON.stringify(ids); run("FILES['featured/scl.json'] = { clubs: JSON.parse(IDS).map((id) => ({ id })) }"); who(...ids.map((id) => ({ Clubs: id, Push: "g" })));
  NOW = OPEN; ok(tick() === ids.length + ",0", ids.length + " real schools: one alert each at opening"); console.log("   " + run("PH[0]").replace(/\n/g, " / ")); ok(run("PH.every((x) => /you start this one/.test(x) && /they start it/.test(x))"), "each starts one and hosts one"); NOW = CLOSE - 6 * H; ok(tick() === ids.length + ",0", "one last call each"); ok(run("Object.values(SP).every((v) => v.length < 8500)"), "marks fit: " + run("Object.values(SP).map((v) => v.length).join()"));
}
console.log(fails ? fails + " failed" : "College League alerts: all good."); process.exit(fails ? 1 : 0);
