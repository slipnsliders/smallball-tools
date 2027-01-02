// ⚽ Soccer match results robot (Benton, Jan 1 2027: "we need auto reporting", for Keep the Cup). Every 5 minutes it reads SmallBall
// Soccer's match lists with the sign-in and keeps docs/soccer/matches.json: finished matches of the last 7 days, all kinds.
// READ-ONLY on SmallBall. Only matches whose showing is over, so no spoilers. Numbers only: no owner names. Reads the club and match lists only. Run by .github/workflows/soccer-matches.yml.
//   matches.json  { v, checked: when the last reading without errors began, matches: [[match, home club, away club, home goals, away goals, "big" | "exhibition", show from, show until, when Play was pressed (null if not known)], ...newest first] }
//   SB_COOKIE=... node scripts/soccer-matches.mjs [--out docs/soccer/matches.json] [--cache <file>] [--pause 300] [--base http://...]
// --cache: what the last reading knew, so the next one only asks about clubs that played since. No cache = every club's list is read.
// Two safety nets (Benton, Jan 2 2027: "double check keep cup systems"): more than 10 minutes since the last good reading = every
// club's list is read, because an exhibition may have come and gone unseen; and the clubs in an open Keep the Cup charge are always
// asked, however long SmallBall's club lists (200 at most) get.   [--board <file>: the ladder's board; otherwise origin/main's]
// The file is saved when there is a new result, or when "checked" is 25 minutes old (every save rebuilds the website).
import fs from "fs"; import path from "path"; import { execFileSync } from "child_process";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const BASE = arg("base", "https://play.smallball.com"), OUT = arg("out", "docs/soccer/matches.json"), CACHE = arg("cache", ""), PAUSE = +arg("pause", 300);
const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, ""), DAYS = 7, STALE = 25 * 60e3, now = Date.now();
if (!COOKIE) { console.error("No SB_COOKIE."); process.exit(1); }

async function api(p) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(BASE + "/soccer/api" + p, { redirect: "error", signal: AbortSignal.timeout(30000), headers: { "User-Agent": "SmallBall-Tools soccer results", Accept: "application/json", Cookie: COOKIE } }).catch(() => null);
    if (r && (r.status === 401 || r.status === 403)) throw new Error("SmallBall said " + r.status + " (log-in cookie expired?)");
    if (r && r.status === 404) return {};
    const j = r && r.ok ? await r.json().catch(() => null) : null;
    await new Promise((d) => setTimeout(d, j ? PAUSE : PAUSE * 5 * (i + 1)));
    if (j) return j;
  }
  throw new Error("SmallBall kept failing on " + p);
}

const old = readJ(OUT, { matches: [] }), cache = (CACHE && readJ(CACHE, null)) || { played: {}, wait: {} };
const full = !(now - (cache.at || 0) < 10 * 60e3); if (full) cache.played = {};
const inCharge = () => { try { const f = arg("board", ""), b = JSON.parse(f ? fs.readFileSync(f, "utf8") : execFileSync("git", ["show", "origin/main:docs/cup/board.json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); return (b.charges || []).map((c) => +c.ch.no).filter((n) => n > 0); } catch { return []; } };
// the clubs of a Soccer Republic season or a Slow Pitch Soccer bracket that is on (smallball.club/republic/, /soccer/slowpitch/): always asked too, so no match there waits for the next full reading
const fromBot = async (path, pick) => { try { return pick(await (await fetch("https://smallball-bot.bamafan425.workers.dev" + path, { signal: AbortSignal.timeout(15000) })).json()).map(Number); } catch { return []; } };
const inSeason = async () => (BASE !== "https://play.smallball.com" ? [] : (await Promise.all([fromBot("/republic", ({ season: z }) => (["on", "cup"].includes(z.phase) ? Object.keys(z.sb) : [])), fromBot("/soccer-slow", ({ cup: z }) => (z.on && !z.on.champ ? Object.keys(z.on.clubs) : []))])).flat());
const rows = new Map((old.matches || []).map((m) => [m[0], m])), wait = {}, played = {}, had = new Set([...rows.values()].map((m) => m[0] + (m[8] ? "+" : "")));   // a match whose Play time turns up later counts as news
const see = (m) => {
  if (!m || m.match_id == null || m.status === "failed") return;
  const until = Date.parse(m.show_until);
  if (m.status === "done" && m.home_goals != null && m.away_goals != null && until <= Date.now()) { rows.set(+m.match_id, [+m.match_id, +m.home_id, +m.away_id, +m.home_goals, +m.away_goals, String(m.kind), m.show_from, m.show_until, m.created_at ?? rows.get(+m.match_id)?.[8] ?? null]); delete wait[m.match_id]; }
  else if (!rows.has(+m.match_id) && !(now - (until || now) > DAYS * 864e5)) wait[m.match_id] = [+m.home_id, until || 0];   // on now: that club is asked again until the score is posted
};
try {
  const clubs = new Map(); let all = false;
  for (const s of ["new", "played", "stars", "name"]) { const l = (await api(`/clubs?sort=${s}&limit=200&q=`)).clubs; if (!Array.isArray(l) || !l.length) throw new Error("No club list."); l.forEach((c) => clubs.set(+c.club_id, c.record?.played ?? 0)); if (l.length < 200) { all = true; break; } }
  const ask = new Set([...clubs].filter(([id, n]) => n !== (cache.played[id] ?? 0)).map(([id]) => id));
  for (const [id, [home, until]] of Object.entries(cache.wait)) { wait[id] = [home, until]; if (until <= Date.now()) ask.add(home); }
  inCharge().concat(await inSeason()).forEach((id) => ask.add(id));
  if (full && !all) { for (const id of Object.keys(readJ(path.join(path.dirname(OUT), "founders.json"), {}).clubs || {})) if (!clubs.has(+id)) ask.add(+id); for (const m of rows.values()) for (const id of [m[1], m[2]]) if (!clubs.has(id)) ask.add(id); }   // clubs the lists leave out
  for (const id of ask) { const l = (await api(`/clubs/${id}/matches`)).matches; if (!Array.isArray(l)) continue; l.forEach(see); }
  for (const [id, n] of clubs) played[id] = n;
  for (const v of Object.values(await api("/on-air"))) if (Array.isArray(v)) v.forEach(see);   // read last, so it only adds
  const at = (m) => Date.parse(m[7]), matches = [...rows.values()].filter((m) => now - at(m) < DAYS * 864e5).sort((a, b) => at(b) - at(a) || b[0] - a[0]);
  const fresh = matches.filter((m) => !had.has(m[0] + (m[8] ? "+" : ""))).length;
  if (fresh || !old.checked || now - Date.parse(old.checked) >= STALE) { fs.writeFileSync(OUT, `{"v":1,"checked":"${new Date(now).toISOString()}","matches":[\n${matches.map((m) => JSON.stringify(m)).join(",\n")}\n]}\n`); console.log("Saved."); }
  if (CACHE) fs.writeFileSync(CACHE, JSON.stringify({ at: now, played, wait }));
  console.log(`${clubs.size} clubs, ${ask.size} asked, ${fresh} new results, ${Object.keys(wait).length} still showing, ${matches.length} in the file.`);
} catch (e) { console.error("Nothing saved: " + e.message); process.exit(1); }
