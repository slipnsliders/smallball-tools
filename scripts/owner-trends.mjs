// 📈 Owner trends (Benton, Dec 28 2026: "I'd be curious to see how many owners grow over the next couple of months. Need this for active
// and inactive owners. Trends and graphs"). Player leaders robot, right after owners.mjs. No secret of its own: SmallBall's public game list.
//   node scripts/owner-trends.mjs            add every finished day that isn't saved yet (does nothing until a new day is over)
//   node scripts/owner-trends.mjs --redo     work the page's file out again from the saved days
// Days are Eastern. An owner STARTED a game when one of their clubs was the visiting club (Slip's rule, same as owners.mjs). A sleeping
// club in an exhibition doesn't count: anybody can put two old clubs on the field.
//   active = started a game in the last 7 days   quiet = started one since the comeback, but not in the last 7 days
//   never  = holds an awake club and has never started a game (SmallBall doesn't show the past, so this one begins Dec 27)
// Club counts and kit owners come from owners.json at the end of each day (they begin Dec 12 and Dec 19).
// Files in docs/owners/trends/: days.json = who started each day (account numbers only) and when new accounts joined: the only record,
// never reset or hand-edit it. trends.json = the counts for smallball.club/owners/trends/. One save a day, so it never holds up the website.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { HIDE } from "./new-owners.mjs";
const DOCS = path.join(path.dirname(fileURLToPath(import.meta.url)), "../docs"), OUT = path.join(DOCS, "owners/trends"), DAY = 864e5;
export const FIRST = "2026-11-21", NEW_FROM = 716924, QUIET = 7;   // the comeback; the first account made since; days without a start before an owner is quiet
const readJ = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return d; } };
const ET = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
export const etDay = (t) => { const d = ET.format(new Date(t)); return d < FIRST ? FIRST : d; };   // the doors opened late on Nov 20: that night counts as the first day
export const plus = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);

// Games -> { day: { n: games, b: BigLeague, p: ProLeague (the rest are exhibitions), g: Good Matches, c: clubs that played, o: [accounts that started one] } }. own = club -> account for awake clubs, asleep = the same for sleeping ones
export function starters(rows, own, asleep = {}) {
  const D = {};
  for (const g of rows) {
    if (!g.finished_at) continue;
    const d = etDay(g.finished_at), x = (D[d] = D[d] || { n: 0, b: 0, p: 0, g: 0, c: new Set(), o: new Set() }), a = g.away_team_id; x.n++; x.c.add(a).add(g.home_team_id);
    if (g.kind === "big") x.b++; else if (g.kind === "pro") x.p++; if (g.good_match) x.g++;
    const k = own[a] || (g.kind !== "exhibition" && asleep[a]); if (k) x.o.add(String(k));
  }
  for (const d in D) D[d] = { ...D[d], c: D[d].c.size, o: [...D[d].o].map(Number).sort((a, b) => a - b) };
  return D;
}
export function work(W) {   // days.json -> trends.json
  const hid = (k) => HIDE.has(+k), days = Object.keys(W.days).sort(), first = {}, last = {}, rows = [], isNew = (k) => +k >= NEW_FROM;
  const joined = {}; for (const [k, d] of Object.entries(W.join)) if (!hid(k)) { const x = d < FIRST ? FIRST : d; joined[x] = (joined[x] || 0) + 1; }
  for (const d of days) {
    const o = W.days[d].o.map(String).filter((k) => !hid(k)), fr = [0, 0]; for (const k of o) { if (!first[k]) { first[k] = d; fr[+isNew(k)]++; } last[k] = d; }
    const from = plus(d, 1 - QUIET), act = Object.keys(last).filter((k) => last[k] >= from), s = W.snap[d] || [null, null], x = W.days[d], c = (W.clubs || {})[d] || [null, null, null, null, null];
    // day, games, owners who started that day, active, quiet, active on a new account, first game ever since the comeback (old accounts, new accounts), new accounts, owners holding an awake club, of those never started,
    // BigLeague games, ProLeague games, exhibitions, Good Matches, clubs that played, awake clubs, of those new, of those from the old days, ProLeague clubs, Club Kit owners spotted in the last 30 days
    rows.push([d, W.days[d].n, o.length, act.length, Object.keys(first).length - act.length, act.filter(isNew).length, fr[0], fr[1], joined[d] || 0, s[0], s[1], x.b, x.p, x.n - x.b - x.p, x.g, x.c, ...c]);
  }
  // weeks run Saturday to Friday, from the comeback. Of the owners who first played that week, how many are active now?
  const end = days.at(-1), live = plus(end, 1 - QUIET), weeks = [];
  for (let w = FIRST; w <= end; w = plus(w, 7)) {
    const to = plus(w, 6), K = Object.keys(first).filter((k) => first[k] >= w && first[k] <= to), R = rows.filter((r) => r[0] >= w && r[0] <= to), sum = (i) => R.reduce((a, r) => a + r[i], 0), c = (f) => K.filter(f).length;
    weeks.push({ w, to, full: to <= end ? 1 : 0, old: sum(6), neu: sum(7), join: sum(8), games: sum(1), stay: to < live ? [c((k) => !isNew(k)), c((k) => !isNew(k) && last[k] >= live), c(isNew), c((k) => isNew(k) && last[k] >= live)] : null });
  }
  return { v: 1, thru: end, quiet: QUIET, rows, weeks };
}

async function page(before) {
  for (let t = 0; ; t++) try {
    const r = await fetch("https://play.smallball.com/games/all" + (before ? "?before=" + before : ""), { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("HTTP " + r.status);
    return (await r.json()).rows || [];
  } catch (e) { if (t > 3) throw e; await new Promise((k) => setTimeout(k, 1500 * (t + 1))); }
}
async function main() {
  const D = path.join(OUT, "days.json"), W = readJ(D); if (!W || !Object.keys(W.days || {}).length) throw new Error("docs/owners/trends/days.json is missing: bring it back from the repo's history, don't start over");
  const save = () => { const T = work(W); fs.writeFileSync(D, JSON.stringify(W)); fs.writeFileSync(path.join(OUT, "trends.json"), JSON.stringify(T)); return T; };
  if (process.argv.includes("--redo")) return void save();
  const done = Object.keys(W.days).sort().at(-1), last = etDay(Date.now() - DAY - 2 * 36e5);   // a day is counted two hours after it ends: long games show up late
  if (done >= last) return console.log("owner trends: saved through " + done);
  const aw = readJ(".owners-awake.json"), fresh = aw && Date.now() - Date.parse(aw.at) < 6 * 36e5, own = {}, asleep = {};   // from owners.mjs, minutes ago
  if (!fresh && Date.now() - Date.parse(last) < 2 * DAY) return console.log("owner trends: waiting for a fresh list of awake clubs");   // a later run today does it; after most of a day, go on without
  const base = (readJ(path.join(DOCS, "history/base.json")) || {}).clubs; if (!base) throw new Error("no Team History base");
  for (const [id, b] of Object.entries(base)) (b.asleep ? asleep : own)[id] = b.k;
  if (fresh) Object.assign(own, aw.clubs);
  const got = new Map(); let next = null, back = false;
  while (!back) { const R = await page(next); if (!R.length) break; for (const g of R) got.set(g.game_id, g); next = Math.min(...R.map((g) => +g.game_id)); const t = R.map((g) => Date.parse(g.finished_at)).filter(Boolean); back = t.length > 0 && Math.max(...t) < Date.parse(done) + DAY; if (got.size > 60000) throw new Error("never reached " + done); }   // midnight UTC is a few hours before the Eastern day ends: a little overlap
  const S = starters(got.values(), own, asleep);
  for (let d = plus(done, 1); d <= last; d = plus(d, 1)) W.days[d] = S[d] || { n: 0, b: 0, p: 0, g: 0, c: 0, o: [] };
  for (const o of (readJ(path.join(DOCS, "welcome/new.json")) || {}).owners || []) if (!W.join[o.k]) W.join[o.k] = o.d;
  if (fresh) { const st = new Set(Object.values(W.days).flatMap((x) => x.o)), all = [...new Set(Object.values(aw.clubs).map(Number))].filter((k) => !HIDE.has(k)); W.snap[last] = [all.length, all.filter((k) => !st.has(k)).length]; }
  const O = readJ(path.join(DOCS, "owners/owners.json")), h = O && Date.now() - Date.parse(O.updated_at) < 6 * 36e5 && O.health; if (h) (W.clubs = W.clubs || {})[last] = [h.awake, h.freshAwake, h.legAwake, h.plTeams, h.kit30 ?? null];
  const r = save().rows.at(-1); console.log(`owner trends: ${got.size} games read, ${r[0]}: ${r[3]} active, ${r[4]} quiet, ${r[10]} never started`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error("owner trends: " + e.message); process.exit(1); });
