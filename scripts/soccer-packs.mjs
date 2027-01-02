// ⚽🃏 What the soccer card packs are made of (Benton, Jan 2 2027: "soccer card packs for the first days of the games", "for folks who
// started a soccer team only", then "Yes, both packs"). Works docs/cards/soccer/ out from files we already have, so the bot only reads
// two small ones per pack. Asks SmallBall nothing. Run by .github/workflows/soccer-matches.yml after soccer-stats and soccer-founders.
//   docs/cards/soccer/index.json     { v: 2 = the goals are in, s: season, closes, clubs: { "<soccer club>": { n: name, f: founder no., b: [the founder's baseball clubs], p: [days played, Eastern], g: [days it scored] } } }
//     f only says which soccer clubs have the same founder. No b = we know of no baseball club, so the owner types the club's number.
//   docs/cards/soccer/c/<club>.json  { c, cn, cl, col, nth: nth club to play, at: first match, xi: [names], m: [{ gm, o: other club, d: day,
//     men: [[id, name, place, goals, assists, shots, passes, balls won, saves, clean sheet]] }], mo: [{ f: win|goal|hat|clean, i: match, n, id, by, g }] }
//     a match also has go: [[man, when on the match clock, his nth goal of the match, 1 = late winner]] when the club scored (Celebrations Packs)
//     gm = [match, day, our goals, their goals, their name]
// Exhibitions don't count. Match numbers only: never skills, never an owner's name. Worked out again each run, so don't hand-edit.
// Test: node tools/soccer-packs-test.mjs
import fs from "fs"; import path from "path";
import { clock } from "../docs/soccer/realstats/stats.mjs";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const DATA = arg("data", "docs/soccer/realstats/data"), OUT = arg("out", "docs/cards/soccer"), SEASON = +arg("season", 1);   // launch packs: Season 1 only
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8")), save = (f, o) => { const s = JSON.stringify(o) + "\n"; fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== s) fs.writeFileSync(f, s); };
const S = J(`${DATA}/${SEASON}/season.json`), F = J(arg("founders", "docs/soccer/founders.json")).clubs, BB = J(arg("base", "docs/history/base.json")).clubs, dir = `${DATA}/${SEASON}/days`;
const day = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const M = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => J(path.join(dir, f))).filter((m) => m.k !== "exhibition").sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id - b.id));
const LATE = 51e4, C = {}; let nth = 0;   // LATE: the last minute and a half of a ten-minute match
for (const m of M) for (const [u, o, side] of [[m.h, m.a, 0], [m.a, m.h, 1]]) {
  const c = C[u.t] = C[u.t] || { c: u.t, nth: ++nth, at: m.at, xi: u.men.slice().sort((a, b) => a[2] - b[2]).slice(0, 11).map((x) => x[1]), m: [], mo: [] };
  const i = c.m.length, won = c.m.some((x) => x.gm[2] > x.gm[3]), scored = c.m.some((x) => x.gm[2] > 0), d = day(m.at), nm = (id) => (u.men.find((x) => x[0] === id) || [])[1];
  Object.assign(c, { cn: u.n, cl: u.l, col: u.c });
  c.m.push({ gm: [m.id, d, u.g, o.g, o.n], o: o.t, d, men: u.men.map((x) => [x[0], x[1], x[2], x[3], x[4], x[5], x[7], x[9], x[10], x[2] === 0 && o.g === 0 ? 1 : 0]) });
  { const n = [0, 0], by = {}, go = []; for (const x of m.goals) { const s = x[1] === side ? 0 : 1; n[s]++; if (s || !nm(x[2])) continue; by[x[2]] = (by[x[2]] || 0) + 1; go.push([x[2], clock(x[0]), by[x[2]], u.g > o.g && n[0] === o.g + 1 && x[0] >= LATE ? 1 : 0]); } if (u.g) c.m[i].go = go; }
  if (!won && u.g > o.g) c.mo.push({ f: "win", i });
  const g = m.goals.find((x) => x[1] === side && nm(x[2])); if (!scored && g) c.mo.push({ f: "goal", i, n: nm(g[2]), id: g[2], by: clock(g[0]) });
  for (const x of u.men) if (x[3] >= 3) c.mo.push({ f: "hat", i, n: x[1], id: x[0], g: x[3] });
  const k = u.men.find((x) => x[2] === 0); if (k && o.g === 0) c.mo.push({ f: "clean", i, n: k[1], id: k[0] });
}
const own = {}; for (const [t, c] of Object.entries(BB)) if (c.h) (own[c.h] = own[c.h] || []).push(+t);
const no = new Map(), clubs = {};
for (const [id, x] of Object.entries(F)) { if (!x.f) continue; if (!no.has(x.f)) no.set(x.f, no.size + 1); const p = C[id] ? [...new Set(C[id].m.map((y) => y.d))] : [], g = C[id] ? [...new Set(C[id].m.filter((y) => y.go).map((y) => y.d))] : []; clubs[id] = Object.assign({ n: x.n, f: no.get(x.f) }, own[x.f] ? { b: own[x.f] } : {}, p.length ? { p } : {}, g.length ? { g } : {}); }
for (const c of Object.values(C)) save(`${OUT}/c/${c.c}.json`, c);
save(`${OUT}/index.json`, { v: 2, s: SEASON, closes: S.closes, clubs });
console.log(`${Object.keys(clubs).length} soccer clubs with a founder, ${Object.values(clubs).filter((x) => x.p).length} have played, ${Object.values(clubs).filter((x) => !x.b).length} without a baseball club.`);
