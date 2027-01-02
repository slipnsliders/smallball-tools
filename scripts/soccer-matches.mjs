// ⚽ Soccer match results robot (Benton, Jan 1 2027: "we need auto reporting", for Keep the Cup). Every 5 minutes it reads SmallBall
// Soccer's match lists with the sign-in and keeps docs/soccer/matches.json: finished matches of the last 7 days, all kinds.
// READ-ONLY on SmallBall. Only matches whose showing is over, so no spoilers. Numbers only: no owner names, no skills; it never opens a
// match's own record (that holds both clubs' skills). Run by .github/workflows/soccer-matches.yml.
//   matches.json  { v, checked: when the last reading without errors began, matches: [[match, home club, away club, home goals, away goals, "big" | "exhibition", show from, show until, when Play was pressed (null if not known)], ...newest first] }
//   SB_COOKIE=... node scripts/soccer-matches.mjs [--out docs/soccer/matches.json] [--cache <file>] [--pause 300] [--base http://...]
// --cache: what the last reading knew, so the next one only asks about clubs that played since. No cache = every club's list is read.
// The file is saved when there is a new result, or when "checked" is 25 minutes old (every save rebuilds the website).
import fs from "fs";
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
const rows = new Map((old.matches || []).map((m) => [m[0], m])), wait = {}, played = {}, had = new Set([...rows.values()].map((m) => m[0] + (m[8] ? "+" : "")));   // a match whose Play time turns up later counts as news
const see = (m) => {
  if (!m || m.match_id == null || m.status === "failed") return;
  const until = Date.parse(m.show_until);
  if (m.status === "done" && m.home_goals != null && m.away_goals != null && until <= Date.now()) { rows.set(+m.match_id, [+m.match_id, +m.home_id, +m.away_id, +m.home_goals, +m.away_goals, String(m.kind), m.show_from, m.show_until, m.created_at ?? rows.get(+m.match_id)?.[8] ?? null]); delete wait[m.match_id]; }
  else if (!rows.has(+m.match_id) && !(now - (until || now) > DAYS * 864e5)) wait[m.match_id] = [+m.home_id, until || 0];   // on now: that club is asked again until the score is posted
};
try {
  const clubs = new Map();
  for (const s of ["new", "played", "stars", "name"]) { const l = (await api(`/clubs?sort=${s}&limit=200&q=`)).clubs; if (!Array.isArray(l) || !l.length) throw new Error("No club list."); l.forEach((c) => clubs.set(+c.club_id, c.record?.played ?? 0)); if (l.length < 200) break; }
  const ask = new Set([...clubs].filter(([id, n]) => n !== (cache.played[id] ?? 0)).map(([id]) => id));
  for (const [id, [home, until]] of Object.entries(cache.wait)) { wait[id] = [home, until]; if (until <= Date.now()) ask.add(home); }
  for (const id of ask) { const l = (await api(`/clubs/${id}/matches`)).matches; if (!Array.isArray(l)) continue; l.forEach(see); }
  for (const [id, n] of clubs) played[id] = n;
  for (const v of Object.values(await api("/on-air"))) if (Array.isArray(v)) v.forEach(see);   // read last, so it only adds
  const at = (m) => Date.parse(m[7]), matches = [...rows.values()].filter((m) => now - at(m) < DAYS * 864e5).sort((a, b) => at(b) - at(a) || b[0] - a[0]);
  const fresh = matches.filter((m) => !had.has(m[0] + (m[8] ? "+" : ""))).length;
  if (fresh || !old.checked || now - Date.parse(old.checked) >= STALE) { fs.writeFileSync(OUT, `{"v":1,"checked":"${new Date(now).toISOString()}","matches":[\n${matches.map((m) => JSON.stringify(m)).join(",\n")}\n]}\n`); console.log("Saved."); }
  if (CACHE) fs.writeFileSync(CACHE, JSON.stringify({ played, wait }));
  console.log(`${clubs.size} clubs, ${ask.size} asked, ${fresh} new results, ${Object.keys(wait).length} still showing, ${matches.length} in the file.`);
} catch (e) { console.error("Nothing saved: " + e.message); process.exit(1); }
