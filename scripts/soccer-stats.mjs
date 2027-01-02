// ⚽📊 Soccer Real Stats robot (Benton, Jan 1 2027): SmallBall's own match report for every finished match in docs/soccer/matches.json,
// saved for smallball.club/soccer/realstats/. READ-ONLY on SmallBall. Runs right after scripts/soccer-matches.mjs in the same robot
// (.github/workflows/soccer-matches.yml), so a match is only read once its showing is over. Match numbers and men's names only:
// never skills or owner names.
//   docs/soccer/realstats/data/index.json               { v, seasons: [{ n, name, opens, closes, matches }] newest first }
//   docs/soccer/realstats/data/<season>/days/<day>.json  every match that day (Eastern), the only record: never reset or hand-edit
//   docs/soccer/realstats/data/<season>/season.json      what the page opens with, and clubs/<club>.json each club's men match by match.
//                                                        Both are worked out from days/ by docs/soccer/realstats/stats.mjs (field names there)
//   SB_COOKIE=... node scripts/soccer-stats.mjs [--max 60] [--pause 300] [--base http://...] [--matches <file>] [--data <folder>]
//   node scripts/soccer-stats.mjs --redo      works season.json and clubs/ out again from days/, reads nothing from SmallBall
import fs from "fs";
import path from "path";
import { build } from "../docs/soccer/realstats/stats.mjs";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { if (e.code === "ENOENT") return d; throw e; } };   // a broken file stops the robot rather than being written over
const BASE = arg("base", "https://play.smallball.com"), DATA = arg("data", "docs/soccer/realstats/data"), PAUSE = +arg("pause", 300), MAX = +arg("max", 60), REDO = process.argv.includes("--redo");
const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, "");
const save = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== s) fs.writeFileSync(f, s); };
const dayOf = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const ls = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
async function api(p) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(BASE + "/soccer/api" + p, { redirect: "error", signal: AbortSignal.timeout(30000), headers: { "User-Agent": "SmallBall-Tools soccer stats", Accept: "application/json", Cookie: COOKIE } }).catch(() => null);
    if (r && (r.status === 401 || r.status === 403)) throw new Error("SmallBall said " + r.status + " (log-in cookie expired?)");
    const j = r && r.ok ? await r.json().catch(() => null) : null;
    await new Promise((d) => setTimeout(d, j ? PAUSE : PAUSE * 5 * (i + 1)));
    if (j || (r && r.status < 500)) return j;
  }
  throw new Error("SmallBall kept failing on " + p);
}
const num = (v) => { const n = Number(v); if (v == null || !Number.isFinite(n)) throw new Error("a number is missing"); return n; };
function rowOf(rep, clubs) {
  const m = rep.match, side = (s) => { const T = rep[s], t = rep.team[s], c = clubs[m[s + "_id"]] || {};
    const men = T.men.filter((x) => x.line).map((x) => { const l = x.line; return [num(x.man_id), String(x.name), num(x.place), num(l.goals), num(l.assists), num(l.shots), num(l.on_goal), num(l.passes), num(l.completed), num(l.steals), num(l.saves), num(l.conceded)]; });
    if (men.length < 11) throw new Error("men are missing");
    return { t: num(m[s + "_id"]), n: String(m[s + "_name"]), l: String(m[s + "_letters"] || ""), c: [m[s + "_kit"]?.shirt || "", m[s + "_kit"]?.shorts || ""], st: c.stars ?? null, house: c.house ? 1 : 0, g: num(m[s + "_goals"]), sh: num(t.shots), sog: num(t.on_goal), pos: num(t.possession), ck: num(t.corners), off: num(t.offsides), men }; };
  return { id: num(m.match_id), at: m.show_until, k: String(m.kind), h: side("home"), a: side("away"), goals: rep.goals.map((g) => [num(g.ms), g.home ? 0 : 1, g.man ?? null, g.assist ?? null]) };
}

const index = readJ(path.join(DATA, "index.json"), { v: 1, seasons: [] }), have = new Set(), changed = new Set();
const dirs = ls(DATA).filter((d) => /^\d+$/.test(d)), days = {};
for (const s of dirs) { days[s] = {}; for (const f of ls(path.join(DATA, s, "days"))) { const l = readJ(path.join(DATA, s, "days", f), []); days[s][f.slice(0, -5)] = l; l.forEach((m) => have.add(m.id)); } if (REDO) changed.add(s); }
let read = 0, wait = 0, trouble = null;
if (!REDO) {
  const todo = (readJ(arg("matches", "docs/soccer/matches.json"), { matches: [] }).matches || []).filter((m) => !have.has(m[0])).reverse().slice(0, MAX);
  if (!todo.length) { console.log("No new matches."); process.exit(0); }
  if (!COOKIE) { console.error("No SB_COOKIE."); process.exit(1); }
  try {
    const clubs = {}; for (const s of ["new", "played", "stars", "name"]) { const l = (await api(`/clubs?sort=${s}&limit=200&q=`))?.clubs || []; l.forEach((c) => (clubs[c.club_id] = c)); if (l.length < 200) break; }
    const now = (await api("/season"))?.season;
    for (const t of todo) {
      const rep = await api(`/matches/${t[0]}/report`); let row = null;
      try { if (rep?.goals && rep.team) row = rowOf(rep, clubs); } catch (e) { console.log(`Match ${t[0]}: ${e.message}`); }
      if (!row || row.h.g !== t[3] || row.a.g !== t[4]) { wait++; continue; }   // SmallBall hasn't counted it yet: tried again next time
      const s = String(num(rep.match.season_id)), d = dayOf(row.at); ((days[s] = days[s] || {})[d] = days[s][d] || []).push(row); changed.add(s); read++;
      let e = index.seasons.find((x) => x.n === +s); if (!e) index.seasons.push((e = { n: +s, name: String(rep.match.season || "Season " + s), opens: null, closes: null, matches: 0 }));
    }
    if (now) { const e = index.seasons.find((x) => x.n === +now.season_id); if (e) { e.name = now.name || e.name; e.opens = now.opened_at || null; e.closes = now.closes_at || null; } }
  } catch (e) { trouble = e; }
}
for (const s of changed) {
  for (const [d, l] of Object.entries(days[s])) save(path.join(DATA, s, "days", d + ".json"), "[\n" + l.sort((a, b) => a.id - b.id).map((m) => JSON.stringify(m)).join(",\n") + "\n]\n");
  const e = index.seasons.find((x) => x.n === +s); if (!e) throw new Error("Season " + s + " is not in index.json");
  e.matches = Object.values(days[s]).reduce((t, l) => t + l.length, 0);
  const { season, logs } = build(e, days[s], {}), big = ["clubs", "matches", "men", "best"], rest = Object.fromEntries(Object.entries(season).filter(([k]) => !big.includes(k)));
  const part = (v) => (Array.isArray(v) ? "[\n" + v.map((x) => JSON.stringify(x)).join(",\n") + "\n]" : "{\n" + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ":" + JSON.stringify(x)).join(",\n") + "\n}");   // a line each, so git keeps only what changed
  save(path.join(DATA, s, "season.json"), JSON.stringify(rest).slice(0, -1) + "," + big.map((k) => `"${k}":${part(season[k])}`).join(",\n") + "}\n");
  for (const [c, l] of Object.entries(logs)) save(path.join(DATA, s, "clubs", c + ".json"), part(l) + "\n");
}
if (changed.size) { index.seasons.sort((a, b) => b.n - a.n); save(path.join(DATA, "index.json"), JSON.stringify(index) + "\n"); }
console.log(REDO ? "Worked out again." : `${read} match reports saved, ${wait} not ready yet.`);
if (trouble) { console.error("Stopped early: " + trouble.message); process.exit(1); }
