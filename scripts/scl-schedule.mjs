// 🎓 SmallBall College League matchups: every published SCL game, copied from the league's public schedule feed
// (https://scl.smallball.fans/developers/schedule/) into docs/scl/schedule.json for smallball.club/scl/ (SBSN reads it too), so visitors read
// our one copy and don't each ask SCL's site about every club. Also the school directory: who is taken, who is open.
// School names, conferences, public club IDs, times and results only: no owner names, no school logos.
// The feed is a full picture each time, so the copy is replaced whole. If any club can't be read, the last copy stays.
// usage: node scripts/scl-schedule.mjs [output file]    test: node tools/scl-page-test.mjs
import fs from "fs";
import { pathToFileURL } from "url";
const SITE = "https://scl.smallball.fans", HEAD = { accept: "application/json", "user-agent": "smallball-tools-robot" };
const FRESH = 6 * 3600e3;   // with nothing new, still save a new "checked" time this often (the page warns after 12 hours)
const text = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
const id = (v) => (/^\d{1,12}$/.test(String(v == null ? "" : v)) ? String(v) : "");
const time = (v) => { const t = Date.parse(v); return Number.isFinite(t) ? t : 0; };
const runs = (v) => (Number.isInteger(v) && v >= 0 ? v : null);

// One feed game in our short form: ev/kind/name = its event, n = slot, o/c = window opens/closes, a/h = away/home
// (s school, sid school id, id club), st = status, r = result (o outcome, g SmallBall game id, a/h runs, t first pitch or 0)
export function game(g) {
  const side = (s) => ({ s: text(s && s.schoolName, 60), sid: text(s && s.schoolId, 60), id: id(s && s.clubId) });
  const out = { id: text(g.id, 120), ev: text(g.event && g.event.id, 80), kind: text(g.event && g.event.kind, 30), name: text(g.event && g.event.name, 90), n: runs(g.slot),
    o: time(g.opensAt), c: time(g.closesAt), a: side(g.away), h: side(g.home), st: text(g.status, 30) };
  const r = g.result;
  if (r) out.r = { o: text(r.outcome, 30), g: id(r.gameId), a: runs(r.awayRuns), h: runs(r.homeRuns), t: time(r.firstPitchAt) };
  return out.id && out.o && out.c ? out : null;
}
export function schools(d) {
  return d.schools.filter((s) => s && ["claimed", "available", "reserved"].includes(s.status))
    .map((s) => ({ n: text(s.name, 60), sid: text(s.id, 60), conf: text(s.conference, 60), st: s.status, id: s.status === "claimed" ? id(s.club) : "" }))
    .filter((s) => s.n).sort((a, b) => (a.n < b.n ? -1 : 1));
}
export function build(dir, feeds) {
  const seasons = [...new Set(feeds.map((f) => f.season))];
  if (seasons.length !== 1 || !Number.isInteger(seasons[0])) throw new Error("the clubs' answers are for different seasons: " + seasons.join(", "));
  const G = new Map();
  for (const f of feeds) for (const x of f.games) { const g = game(x); if (g) G.set(g.id, g); }
  const lock = dir.rosterLock || {};
  return { season: seasons[0], open: dir.registrationOpen === true, locked: lock.status === "locked" && lock.target === seasons[0],
    schools: schools(dir), games: [...G.values()].sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1)) };
}
async function get(p, tries = 3) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(SITE + p, { headers: HEAD, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("answered " + r.status); return await r.json(); }
    catch (e) { if (i >= tries) throw new Error(p + ": " + e.message); await new Promise((ok) => setTimeout(ok, 2000 * i)); }
  }
}
async function main(out) {
  const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : null;
  let next;
  try {
    const dir = await get("/api/schools");
    if (!Array.isArray(dir.schools) || !dir.schools.length) throw new Error("no school list in the answer");
    const clubs = schools(dir).map((s) => s.id).filter(Boolean), feeds = [];
    if (!clubs.length) throw new Error("no claimed schools in the answer");
    await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < clubs.length; i += 3) {   // three at a time, easy on SCL's site
      const f = await get("/api/v1/schedule?club=" + clubs[i]);
      if (f.apiVersion !== 1 || String(f.clubId) !== clubs[i] || !Array.isArray(f.games)) throw new Error("club " + clubs[i] + ": not the answer we know");
      feeds.push(f);
    } }));
    next = build(dir, feeds);
    if (old && old.season === next.season && old.games.length && !next.games.length) throw new Error("every game is gone");
  } catch (e) { console.log("Couldn't read the College League (" + e.message + "). Keeping the last copy."); return; }
  const { updated, ...was } = old || {};
  if (old && JSON.stringify(was) === JSON.stringify(next) && Date.now() - updated < FRESH) { console.log("No change: " + next.games.length + " games."); return; }
  fs.writeFileSync(out, JSON.stringify({ updated: Date.now(), ...next }).replace(/(\{"(?:id|n)":)/g, "\n$1") + "\n");
  console.log("Saved " + next.games.length + " games, " + next.schools.length + " schools, season " + next.season + ".");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv[2] || "docs/scl/schedule.json");
