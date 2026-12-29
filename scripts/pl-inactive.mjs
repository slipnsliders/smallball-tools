// 💤 Who has gone quiet in the ProLeague (Benton, Dec 28 2026: "Guess true inactive teams and mark teams in PL who haven't initiated a PL
// game with a zzz and if they haven't with a BL game then a dark zzz. A master list of those teams and stats on how many inactive since
// comeback in PL"). Player leaders robot, every half hour, after owners.mjs. No secret: SmallBall's public game list.
//   node scripts/pl-inactive.mjs            read the new games and save docs/owners/inactive/
//   node scripts/pl-inactive.mjs --all      read every game since the comeback again (about 600 pages)
// The visiting club starts every game. Marks, for this season:
//   1 = 💤 no ProLeague game started   2 = dark 💤 no ProLeague or BigLeague game started
//   3 = dark 💤 and probably inactive: its owner hasn't started any game with any club in 7 days either
// Files: starts.json = each club's last start (ProLeague, BigLeague, anything else) since the comeback, Nov 21 2026: the only record, don't
// reset or hand-edit it; `seasons` in it holds each season's last count. marks.json = the marks, for the Club Kit. list.json = the page.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { shown } from "./history.mjs";
const DOCS = path.join(path.dirname(fileURLToPath(import.meta.url)), "../docs"), OUT = path.join(DOCS, "owners/inactive"), DAY = 86400;
export const QUIET = 7, SETTLE = 3;   // days without a start before an owner looks gone; days into a season before 💤 marks 1 and 2 begin
const readJ = (p) => { try { return JSON.parse(fs.readFileSync(path.join(DOCS, p), "utf8")); } catch (_) { return null; } };
const secs = (s) => Math.round(Date.parse(s) / 1000) || 0;

export function addGames(starts, rows) {   // starts = { club: [last ProLeague, last BigLeague, last other] }
  for (const g of rows) { const k = g.kind === "pro" ? 0 : g.kind === "big" ? 1 : 2, t = secs(g.finished_at), a = +g.away_team_id; if (!a || !t) continue; const x = (starts[a] = starts[a] || [0, 0, 0]); if (t > x[k]) x[k] = t; }
  return starts;
}
export function count(st, starts, clubs, open, now) {   // st = standings.json, clubs = Team History's base (who owns what), open/now in seconds
  const last = (id) => Math.max(0, ...(starts[id] || [])), own = {}, lg = {}, rows = [], tot = [0, 0, 0, 0, 0], early = now - open < SETTLE * DAY;
  for (const id in starts) { const k = clubs[id] && clubs[id].k; if (k) own[k] = Math.max(own[k] || 0, last(id)); }
  for (const [n, L] of Object.entries(st || {})) {
    if (!(+n > 0) || !L || !(L.rows || []).length) continue;
    const c = (lg[n] = [0, 0, 0, 0, 0]);   // clubs, no ProLeague start, no ProLeague or BigLeague start, probably inactive, nothing since the comeback
    for (const r of L.rows) {
      const id = r.team_id, s = starts[id] || [0, 0, 0], b = clubs[id] || {}, ol = Math.max(last(id), own[b.k] || 0), z = s[0] < open, d = z && s[1] < open, gone = d && now - ol >= QUIET * DAY, m = gone ? 3 : early ? 0 : d ? 2 : z ? 1 : 0;
      [1, z, d, gone, !last(id)].forEach((v, i) => { c[i] += +v; tot[i] += +v; });
      if (m) rows.push([id, r.name || "Club " + id, +n, shown(b.n || r.owner_nick || "") || "", m, last(id), ol, r.star10 || 0]);
    }
  }
  return { early, tot, lg, rows };
}
async function page(before) {
  for (let t = 0; ; t++) try {
    const r = await fetch("https://play.smallball.com/games/all" + (before ? "?before=" + before : ""), { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("HTTP " + r.status);
    return (await r.json()).rows || [];
  } catch (e) { if (t > 3) throw e; await new Promise((k) => setTimeout(k, 1500 * (t + 1))); }
}
async function main() {
  const all = process.argv.includes("--all"), W = (!all && readJ("owners/inactive/starts.json")) || { v: 1, top: 0, seasons: {}, c: {} }, stop = W.top - 400;   // a long game can show up after newer ones, so read a little past the newest
  if (!W.top && !all) throw new Error("starts.json is missing: run with --all");
  const got = []; let next = null, end = false;
  while (!end) { const R = await page(next); got.push(...R); const low = R.length ? Math.min(...R.map((g) => +g.game_id)) : 0; end = !R.length || low <= Math.max(1, stop); next = low; if (got.length > 60000) throw new Error("never reached the last game read"); }
  addGames(W.c, got); W.top = Math.max(W.top, ...got.map((g) => +g.game_id));
  const clubs = (readJ("history/base.json") || {}).clubs; if (!clubs) throw new Error("no Team History base");
  const ids = fs.readdirSync(path.join(DOCS, "seasons")).filter((x) => /^\d+$/.test(x)).sort((a, b) => a - b), now = Math.round(Date.now() / 1000), n = ids.at(-1), S = readJ(`seasons/${n}/season.json`).season;
  const shut = secs(S.closes_at), R = count(readJ(`seasons/${n}/standings.json`), W.c, clubs, secs(S.opened_at), Math.min(now, shut));
  if (!R.tot[0]) throw new Error("no ProLeague tables");
  if (now < shut) W.seasons[n] = R.tot;   // past the close, the last count before it stands
  const old = readJ("owners/inactive/marks.json"), c = Object.fromEntries(R.rows.map((r) => [r[0], r[4]])), body = JSON.stringify([c, R.lg]);
  const at = new Date(now * 1000).toISOString(), w = (f, d) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(d));
  fs.mkdirSync(OUT, { recursive: true });
  if (old && old.closes === S.closes_at && JSON.stringify([old.c, old.lg]) === body && now - secs(old.at) < DAY / 2) return console.log("inactive: nothing new");
  w("starts.json", W); w("marks.json", { v: 1, at, closes: S.closes_at, lg: R.lg, c });
  w("list.json", { v: 1, at, season: n, opens: S.opened_at, closes: S.closes_at, early: +R.early, tot: R.tot, lg: R.lg, seasons: W.seasons, rows: R.rows });
  console.log(`inactive: ${got.length} games read, ${R.tot.join(" / ")} (clubs, no PL start, no PL or BL, probably inactive, nothing since the comeback)`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error("inactive: " + e.message); process.exit(1); });
