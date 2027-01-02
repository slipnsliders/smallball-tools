// ⚽ Soccer alerts (Tournament Central 4.77). Runs the real script with a pretend sheet, ladder and results: nothing is sent.
// Run from the repo root: node tools/soccer-alerts-test.mjs
import fs from "node:fs"; import vm from "node:vm";
const ctx = vm.createContext({ console, Date, JSON, Math, Utilities: { formatDate: () => "Sat 9:00 PM", computeDigest: (_, k) => k, base64EncodeWebSafe: (k) => { let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(16).padStart(8, "0"); }, DigestAlgorithm: {}, Charset: {} } });
vm.runInContext(fs.readFileSync("tournament-script/SmallBallTournament.gs", "utf8"), ctx);
const run = (code) => vm.runInContext(code, ctx); let fails = 0; const ok = (c, what) => { console.log((c ? "✅ " : "❌ ") + what); if (!c) fails++; };
run(`var ALR = [], PH = [], ML = [], SP = {}, FILES = {}; log_ = (a, b, c) => { if (/fail|ERROR/.test(b)) throw new Error(b + c); }; lgKey_ = () => 'k';
  alTab_ = () => ({ rows: ALR }); odGet_ = (p) => FILES[p] || null; writeRow_ = () => {}; lgRepsX_ = () => ({ rows: [] }); cfbSquads_ = () => ({ rows: [] }); sclClubs_ = () => [];
  CacheService = { getScriptCache: () => ({ get: () => null, put() {} }) };
  PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => SP[k] || null, getProperties: () => SP, setProperty: (k, v) => { SP[k] = v; }, deleteProperty: (k) => { delete SP[k]; } }) };
  pushTo_ = (e, k, on, m) => { if (on) PH.push([e, k, m.title, m.body, m.url, m.tag].join(' | ')); return 1; }; lgSendMail_ = (to, s, h, t) => { ML.push([to, s, h, t]); return true; };`);
const T = (min) => new Date(Date.now() + min * 60000).toISOString(), P = (no, club, name) => ({ no: String(no), club, name }), A = P(1234, "Numbers FC", "Fan"), B = P(3266, "Chews <b>", "Crez"), C = P(2290, "Corsairs", "Wilson");
const files = (o) => { ctx.F = JSON.stringify(o); run("Object.assign(FILES, JSON.parse(F))"); }, cup = (charges, results = []) => files({ "cup/board.json": { title: "Cup Holder", charges, results } }), games = (...m) => files({ "soccer/matches.json": { matches: m } });
files({ "soccer/founders.json": { clubs: { 1234: { n: "Numbers FC" }, 3266: { n: "Chews <b>" } } } });
const who = (...L) => { ctx.O = JSON.stringify(L.map((o, i) => ({ Email: `fan${i || ""}@example.com`, Clubs: "1234", On: "yes", Push: "s", NoMail: "-", Soccer: "on 1234", SocMail: "", ...o }))); run("ALR = JSON.parse(O)"); };
const tick = (fresh) => { run((fresh ? "SP = {};" : "") + "PH = []; ML = []; scTick_(true)"); return [run("PH.length"), run("ML.length")].join(); }, ph = (i = 0) => run(`PH[${i}]`);
const ch = (c, d, o = {}) => ({ type: "Ladder", status: "Open", need: 2, by: T(50), ch: c, df: d, ...o }), m = (id, h, a, hg, ag, end, kind = "exhibition") => [id, h, a, hg, ag, kind, T(end - 13), T(end), T(end - 13)];
// charges
games(); cup([ch(B, A)]); who({}); ok(tick(true) === "1,0", "charged: one phone alert"); ok(ph() === "fan@example.com | s | ⚔️ Numbers FC has been charged | Chews <b> (Crez) is coming for your spot in Keep the Cup. They start the match by Sat 9:00 PM ET and need to win by 2 or more. | https://smallball.club/cup/ | soc3266v1234", ph());
ok(tick() === "0,0", "never twice"); ok((who({ SocMail: "yes", Push: "-" }), tick(true)) === "0,1" && run("ML[0][2]").includes("Chews &lt;b&gt;"), "email only, names escaped");
cup([ch(A, B)]); who({}); ok(tick(true) === "0,0", "your own charge: nothing, you just made it"); cup([ch(B, A, { status: "Reported" }), ch(B, A, { by: T(-5) })]); ok(tick(true) === "0,0", "played or out of time: nothing");
cup([ch(B, A, { type: "Final", need: 1 })]); who({}, { Soccer: "on 3266" }); ok(tick(true) === "2,0" && /Either of you starts it/.test(ph(0)) && /club\/3266/.test(ph(0)) && /club\/1234/.test(ph(1)), "the match for the first Cup: both are told, each with the other's club");
// finals
cup([]); who({}); games(m(8, 1234, 3266, 6, 0, -5)); ok(tick(true) === "1,0", "a final"); ok(ph().includes("⚽ ✅ Numbers FC beat Chews <b>, 6-0 | Exhibition. | https://play.smallball.com/soccer#/match/8"), ph()); ok(tick() === "0,0", "once");
games(m(9, 3266, 1234, 2, 1, -5, "big")); tick(true); ok(ph().includes("❌ Numbers FC lost to Chews <b>, 2-1 | League match."), ph()); games(m(9, 1234, 555, 1, 1, -5)); tick(true); ok(ph().includes("🤝 Numbers FC drew with Club 555, 1-1"), ph());
games(m(10, 1234, 3266, 1, 0, 4)); ok(tick(true) === "0,0", "still showing: no spoiler"); games(m(10, 1234, 3266, 1, 0, -200)); ok(tick(true) === "0,0", "hours old: not sent to somebody who just joined"); games(m(10, 77, 3266, 1, 0, -5)); ok(tick(true) === "0,0", "somebody else's match");
who({ Soccer: "on 1234 3266" }); games(m(8, 1234, 3266, 6, 0, -5)); ok(tick(true) === "1,0", "both clubs yours: one alert");
// a Cup match waits for the ladder's word
who({}); cup([ch(B, A, { status: "Reported" })]); games(m(11, 1234, 3266, 2, 1, -5)); ok(tick(true) === "0,0", "the ladder hasn't ruled: wait"); cup([], [{ at: T(-1), ch: B, df: A, s: [1, 2], text: "Fan keeps #1" }]); ok(tick() === "1,0" && ph().includes("Keep the Cup: Fan keeps #1."), ph());
cup([ch(B, A, { status: "Review" })]); games(m(12, 1234, 3266, 2, 1, -40)); ok(tick(true) === "1,0", "no word after 30 minutes: the score goes anyway"); run("delete FILES['cup/board.json']"); ok(tick(true) === "0,0", "ladder file unreadable: try again"); cup([]); ok(tick() === "1,0", "and then it goes");
// who gets it
games(m(8, 1234, 3266, 6, 0, -5)); for (const [o, w] of [[{ Soccer: "" }, "no soccer club (a baseball club with the same number)"], [{ Soccer: "off 1234" }, "soccer off"], [{ On: "no" }, "paused"], [{ Push: "mdf" }, "neither box ticked"]]) { who(o); ok(tick(true) === "0,0", w + ": nothing"); }
// saving, through the real alWeb_
const save = (o) => run(`(() => { const v = alWeb_({ do: 'prefs', email: 'fan@example.com', k: 'k', emailOn: true, prefs: ${JSON.stringify(JSON.stringify({ _own: 1, ...o }))} }); return JSON.stringify(v.soc) + v.push + '|' + ALR[0].Soccer; })()`);
who({ Soccer: "", Push: "-" }); ok(save({}) === '{"on":true,"clubs":[],"mail":"no"}|', "off to start: " + save({})); ok(save({ _soc: "on 1234, <x> 3266", _socm: "yes", _px: "mdcftrphlbwgs" }) === '{"on":true,"clubs":["1234","3266"],"mail":"yes"}mdcftrphlbwgs|on 1234 3266', "clubs, email and phone saved, every other phone alert kept");
ok(save({}).startsWith('{"on":true,"clubs":["1234","3266"],"mail":"yes"}'), "a page from before the update leaves it alone"); ok(save({ _soc: "off 1234 3266" }).includes('"on":false,"clubs":["1234","3266"]'), "off remembers the clubs"); run("alWeb_({ do: 'unsub', email: 'fan@example.com', k: 'k' })"); ok(run("ALR[0].SocMail") === "no", "Unsubscribe covers it");
console.log(fails ? fails + " failed" : "Soccer alerts: all good."); process.exit(fails ? 1 : 0);
