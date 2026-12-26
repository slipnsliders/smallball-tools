// 🌍 Around the World alerts (Tournament Central 4.61). Runs the real script with a pretend sheet and pretend counts: nothing is
// sent. Run from the repo root: node tools/world-alerts-test.mjs
import fs from "node:fs"; import vm from "node:vm";
const ctx = vm.createContext({ console, Date, JSON, Math, Utilities: { formatDate: () => "Sat 9 PM" } });
vm.runInContext(fs.readFileSync("tournament-script/SmallBallTournament.gs", "utf8"), ctx);
const run = (code) => vm.runInContext(code, ctx);
let fails = 0; const ok = (c, what) => { console.log((c ? "✅ " : "❌ ") + what); if (!c) fails++; };
const T = (min) => new Date(Date.now() - min * 60000).toISOString();
run(`var ALR = [], PH = [], ML = [], SP = {}, FILES = {}; log_ = (a, b, c) => { if (/fail|ERROR/.test(b)) throw new Error(b + c); }; lgKey_ = () => 'k';
  alTab_ = () => ({ rows: ALR }); odGet_ = (p) => FILES[p] || null; writeRow_ = () => {}; lgRepsX_ = () => ({ rows: [] }); cfbSquads_ = () => ({ rows: [] });
  CacheService = { getScriptCache: () => ({ get: () => null, put() {} }) };
  PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => SP[k] || null, setProperty: (k, v) => { SP[k] = v; }, deleteProperty: (k) => { delete SP[k]; } }) };
  pushTo_ = (e, k, on, m) => { if (on) PH.push([e, k, m.title, m.body, m.url].join(' | ')); return 1; }; lgSendMail_ = (to, s, h, t) => { ML.push([to, s, h, t]); return true; };`);
const board = (news) => { ctx.N = JSON.stringify(news); run(`FILES['challenges/board.json'] = { rows: [[11, 'Test <Tigers>', 'Fan', 60, 34, 124, 5], [12, 'Test Bears', 'Fan', 50, 2, 124, 0]], news: JSON.parse(N) }`); };
run(`FILES['challenges/next.json'] = { cn: { co: 'Colombia', pe: 'Peru', cu: 'Cuba' }, t: { 77: ['Lima Llamas', 52] }, c: { 11: [['pe', 77, 1]], 12: [] } }`);
const who = (o) => { ctx.O = JSON.stringify(o); run(`ALR = [Object.assign({ Email: 'fan@example.com', Clubs: '11 12', On: 'yes', Push: '-', NoMail: '-', World: '' }, JSON.parse(O))]`); };
const tick = () => { run("PH = []; ML = []; wcTick_(true)"); return [run("PH.length"), run("ML.length")].join(); };
const old = [T(90), 11, "cu", "Miami", 0], a = [T(20), 11, "co", "Cereal Killers", 1], b = [T(19), 12, "pe"];
board([old]); who({ World: "yes" }); ok(tick() === "0,0", "the first run only marks where to start");
board([a, old]); ok(tick() === "0,1", "a new country: one email, no phone"); const m = run("ML[0]");
ok(m[1] === "🌍 Test <Tigers> beat Colombia (34 countries)", "subject: " + m[1]); ok(m[2].includes("Test &lt;Tigers&gt;") && !m[2].includes("<Tigers>"), "names are escaped");
ok(["Cereal Killers", "Gold stamp", "Peru", "Lima Llamas", "5.2★", "sbx_as=11#/team/77", "smallball.club/challenges/#11"].every((x) => m[2].includes(x)), "it says who, gold, and the next stop with Play");
ok(tick() === "0,0", "the same country is never sent twice");
who({ Push: "w" }); board([b, a, old]); ok(tick() === "1,0", "phone only"); ok(/^fan@example.com \| w \| 🌍 Test Bears beat Peru \(2 countries\) \| Stamped!/.test(run("PH[0]")), run("PH[0]"));
run("SP.WC_AT = '" + old[0] + "'"); who({ Push: "w", World: "yes" }); ok(tick() === "1,1", "two clubs, still one note"); ok(run("ML[0][1]") === "🌍 2 new countries for your clubs" && run("PH[0]").includes("Next stop: Peru. Beat Lima Llamas (5.2★) for gold"), run("PH[0]"));
run("SP.WC_AT = '" + old[0] + "'"); who({ World: "yes", Prefs: '{"11":{"e":0}}' }); tick(); ok(run("ML[0][1]") === "🌍 Test Bears beat Peru (2 countries)", "a club with email off is left out");
run("SP.WC_AT = '" + old[0] + "'"); who({}); ok(tick() === "0,0" && !run("SP.WC_AT"), "nobody asked: nothing sent, and no pile-up for the first person who does");
who({ World: "yes", On: "no" }); ok(tick() === "0,0", "paused: nothing");
who({ World: "yes" }); run("SP.WC_AT = '" + old[0] + "'; KEEP = FILES['challenges/next.json']; delete FILES['challenges/next.json']"); ok(tick() === "0,0" && run("SP.WC_AT") === old[0], "half the data: wait and try again"); run("FILES['challenges/next.json'] = KEEP"); ok(tick() === "0,1", "and then it goes");
// the switches, through the real alWeb_
const save = (P) => run(`(() => { const v = alWeb_({ do: 'prefs', email: 'fan@example.com', k: 'k', emailOn: true, prefs: ${JSON.stringify(JSON.stringify(P))} }); return [v.world, v.push, ALR[0].World].join('|'); })()`);
who({}); ok(save({ _own: 1, _px: "-", _ex: "-" }) === "no||", "off to start"); ok(save({ _own: 1, _we: "yes", _px: "mdcftrphlbw" }) === "yes|mdcftrphlbw|yes", "email and phone on, with every other phone alert kept");
ok(save({ _own: 1, _px: "-" }) === "yes||yes", "a page from before the update leaves it alone"); ok(run("alWeb_({ do: 'unsub', email: 'fan@example.com', k: 'k' }).world") === "no", "Unsubscribe covers it");
// the Round-Up's daily next stop
const R = run("JSON.stringify(wcNext_(wcData_(), '11'))"); ok(R.includes('"n":34') && R.includes('"land":"Peru"'), "Round-Up reads the same numbers");
const paper = run("(() => { const X = { T: [], done: [], O: { owners: [{ n: 'Fan', teams: [{ id: 11, n: 'Test Tigers' }] }] }, WC: wcData_() }; ruYday_ = () => []; return ruMail_('', X, ['11'], { due: [], deck: [] }, 'c', true); })()");
ok(paper.includes("Around the World") && paper.includes("Next stop: <b>Peru</b>") && paper.includes("for a gold stamp"), "the club card shows a next stop");
const none = run("(() => { const X = { T: [], done: [], O: { owners: [] }, WC: { b: {}, x: {} } }; return ruMail_('', X, ['11'], { due: [], deck: [] }, 'c', true); })()"); ok(!none.includes("Around the World"), "no counts, no line");
console.log(fails ? fails + " failed" : "Around the World alerts: all good."); process.exit(fails ? 1 : 0);
