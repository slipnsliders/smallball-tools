// ⚾🌱 The 7.9★ line between the Slow Pitch leagues, and "once a Major, always a Major" (Tournament Central 4.74, Benton, Jan 1, 2027).
// Runs the real script with pretend sheets; nothing is sent. From the repo root: node tools/slow-pitch-line-test.mjs
import fs from "node:fs"; import vm from "node:vm";
let bad = 0; const ok = (c, what, x) => { console.log((c ? "ok   " : "FAIL ") + what + (c ? "" : " " + JSON.stringify(x))); if (!c) bad++; };
function world(o = {}) {
  const W = { P: {}, CA: {}, slot: null, posts: [], logs: [], down: false, peaks: { 10: [9], 11: [8], 12: [7], 13: [7], 14: [8], 15: [4] }, live: { 10: 9, 11: 7, 12: 7, 13: 7, 14: 7, 15: 4, 16: 8 },
    cfg: { maj: { TOURNEY_NAME: "Slow Pitch Major League", SLUG: "maj", PACE: "slowpitch", MIN_STARS: 7, MAX_STARS: 10 }, min: { TOURNEY_NAME: "Slow Pitch Minor League", SLUG: "min", PACE: "slowpitch", MIN_STARS: 0, MAX_STARS: 6 }, oth: { TOURNEY_NAME: "Friday", SLUG: "oth", PACE: "quickdraw", MIN_STARS: 0, MAX_STARS: 6 } },
    ent: { maj: [10, 11, 12, 13], min: [14, 15], oth: [] }, ...o };
  const row = (id, i) => ({ _row: i + 2, ClubID: String(id), Club: "Club" + id, Email: id + "@x.com", Stars: String(W.live[id]), Status: "In" }); for (const k in W.ent) W.ent[k] = W.ent[k].map(row);
  const c = vm.createContext({ console, W, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => W.P[k] ?? null, setProperty: (k, v) => { W.P[k] = v; }, deleteProperty: (k) => { delete W.P[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) }, CacheService: { getScriptCache: () => ({ get: (k) => W.CA[k] ?? null, put: (k, v) => { W.CA[k] = v; }, remove: (k) => { delete W.CA[k]; } }) },
    UrlFetchApp: { fetch: () => { if (W.down) throw new Error("down"); return { getContentText: () => JSON.stringify({ clubs: W.peaks }) }; } } });
  vm.runInContext(fs.readFileSync("tournament-script/SmallBallTournament.gs", "utf8").replace(/^const (\w+_) =/gm, "var $1 ="), c);
  vm.runInContext(`slots_ = () => ['maj', 'min', 'oth']; withSlot_ = (s, f) => { const p = W.slot; W.slot = s; try { return f(); } finally { W.slot = p; CUR_ = p; } }; const ws = withSlot_; withSlot_ = (s, f) => ws(s, () => { CUR_ = s; return f(); });
    cfg_ = () => Object.assign({}, W.cfg[W.slot] || {}); setCfg_ = (k, v) => { W.cfg[W.slot][k] = v; }; when_ = () => Date.now() + 1e8; stateGet_ = () => null; entrants_ = () => ({ rows: W.ent[W.slot] }); writeRow_ = () => {}; appendRow_ = (t, r) => { t.rows.push(Object.assign({}, r)); };
    props_ = () => ({ getProperty: (k) => W.P[W.slot + k] ?? null, setProperty: (k, v) => { W.P[W.slot + k] = v; }, deleteProperty: (k) => { delete W.P[W.slot + k]; } });
    snapshot_ = () => {}; log_ = (a, b, x) => W.logs.push(b + ' ' + x); post_ = (t) => W.posts.push(t); tag_ = (r) => '@' + r.ClubID; linksLine_ = () => ''; botChannel_ = () => ''; sbStarLevel_ = (id) => W.live[id] ?? null; myClubs_ = () => []; botMine_ = () => []; botKey_ = () => ''; boardUrl_ = () => '';`, c);
  W.run = (s) => vm.runInContext(s, c); W.tick = (s) => W.run(`withSlot_('${s}', () => liveStars_(false))`); W.in = (s) => W.ent[s].filter((r) => r.Status !== "Withdrawn").map((r) => +r.ClubID).sort((a, b) => a - b).join();
  return W;
}
let w = world(); w.run("spCut474_()");
ok(w.cfg.maj.MIN_STARS === 8 && w.cfg.min.MAX_STARS === 7 && w.cfg.oth.MAX_STARS === 6, "both leagues change over together, other tournaments don't", w.cfg);
ok(w.run("withSlot_('maj', () => starsTxt_(cfg_()))") === "8–10★ clubs" && w.run("withSlot_('min', () => starsTxt_(cfg_()))") === "0–7.9★ clubs" && w.run("withSlot_('oth', () => starsTxt_(cfg_()))") === "0–6★ clubs", "the range reads right");
w.tick("maj"); w.tick("min");
ok(w.in("maj") === "10,11,14" && w.in("min") === "12,13,15", "7★ clubs go to Minors; a 7★ club that has been 8★ stays in, or moves up to, Majors", [w.in("maj"), w.in("min")]);
ok(w.posts.length === 3 && w.posts.filter((p) => /is 7★ on SmallBall/.test(p)).length === 2 && /has been above 7\.9★/.test(w.posts[2]), "one note per move, with the reason", w.posts);
const n = w.posts.length; for (let i = 0; i < 4; i++) { w.tick("maj"); w.tick("min"); } ok(w.posts.length === n, "checked again and again: nobody moves back");
w.live[12] = 8; w.tick("min"); ok(w.in("maj") === "10,11,12,14", "a Minor League club that passes 7.9★ moves up", w.in("maj"));
w.tick("maj"); w.live[12] = 6; w.CA = {}; w.down = true; w.tick("maj"); w.tick("min"); ok(w.in("maj") === "10,11,12,14", "then drops to 6★ before the peaks file knows, with the file unreadable: still Major", w.in("maj"));
const fit = (s, st, id) => w.run(`withSlot_('${s}', () => starFits_(cfg_(), ${st}, '${id}'))`);
ok(!fit("min", 7, 11) && fit("maj", 7, 11) && fit("min", 7, 13) && !fit("maj", 7, 13) && fit("oth", 6, 11), "sign-ups follow the same rule, other tournaments go by stars alone");
const pick = (id) => w.run(`botPick_(slots_().slice(0, 2), { club_id: '${id}' }, { uid: '1' }, 'signup')`);
ok(pick(16) === "maj" && pick(13) === "min" && pick(11) === "maj", "/signup picks the right league", [pick(16), pick(13), pick(11)]);
const was = JSON.stringify(w.cfg); w.run("spCut474_()"); ok(JSON.stringify(w.cfg) === was, "the change over runs once");
console.log(bad ? bad + " failed" : "all passed"); process.exit(bad ? 1 : 0);
