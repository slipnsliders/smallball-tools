// 🌍 Challenges robot (Benton, Dec 26 2026: "an around the world mode where you try to beat a team from each country").
// Counts what the Club Kit's Challenges and Achievements page (#/challenges) and smallball.club/challenges show that SmallBall
// itself doesn't. Run hourly by .github/workflows/challenges.yml. No cookie: it reads only SmallBall's public pages.
//   1. From Real Stats' own days files (docs/realstats/<season>/days/, Dec 4 2026 on): each club's stamps (which win stamped a
//      country, and a gold stamp for a win over a club no more than one star below) and the kit's extra goals.
//   2. From SmallBall's public /teams/<id>/achievements: how many countries each touring club has beaten, all time. That number is
//      SmallBall's own and the tour board ranks by it. At most --max clubs a run, only ones that played since the last read.
// Official games only (BigLeague and ProLeague), like SmallBall's own count. Ties and games between one owner's clubs don't count.
// Writes, only when something changed:
//   docs/challenges/board.json   { v, updated_at, since, now: countries with a club, clubs, us: { st: stamps by every club, vis: countries somebody has played, un: [[country nobody has beaten, a club there, its name, stars, visited 1/0]] }, rows: [[id, club, owner, star10, countries beaten, of, gold, countries visited (played, won or not)]], news: [[when, id, country, beaten club, gold 1/0]], have: [clubs with each badge] }
//   docs/challenges/c/<last digit of the club ID>.json   { v, c: { "<id>": { p: { "<country>": [game, day, beaten club, its star10, runs, runs against, gold 1/0, own star10] }, az, st: [star levels beaten], ow: owners beaten, b: [wins for each badge] } } }
//   docs/challenges/next.json    { v, cn: { country: name }, t: { club ID: [name, star10] }, c: { "<id>": [[country, club to beat, gold 1/0], ...] } }: each touring club's
//                                best next countries (nextStops below), for the kit, the status page and SB Alerts.
//   docs/challenges/read.json    the robot's notes: { "<id>": { g: newest game when read, w: countries beaten, v: countries played but not beaten, of } }. Don't hand-edit.
// A stamp once given is kept, even if the beaten club changes its flag later. Never skills, mood or fit.
//
//   node scripts/challenges.mjs [--max 120] [--pause 500] [--base https://play.smallball.com] [--out docs/challenges]
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";

export const SINCE = "2026-12-04", FAIR = 10, GIANT = 15, NEWS = 200, STOPS = 6, VAULT = "1552";   // VAULT = the SmallBall.club Prize Vault: suggested only when nobody else flies its flag
export const BADGES = ["everybody", "walkoff", "comeback", "night", "onezero", "giant", "nohitter", "nine"];   // the order of `b`; the kit names them
const num = (x) => +x || 0, sum = (a) => a.reduce((t, x) => t + num(x), 0);
export const fresh = () => ({ p: {}, az: "", st: [], ow: 0, b: BADGES.map(() => 0) });

// Which badges one win earns. me/op = the game's sides (docs/realstats days files: r runs, ln runs by inning, b batting rows)
export function badges(g, me, op, home) {
  const B = Array.isArray(me.b) ? me.b : [], O = Array.isArray(op.b) ? op.b : [], a = me.ln || [], z = op.ln || [];
  let down = 0, x = 0, y = 0;   // the most runs this club trailed by at the end of an inning
  for (let i = 0; i < Math.max(a.length, z.length); i++) { x += num(a[i]); y += num(z[i]); down = Math.max(down, y - x); }
  return [
    B.length === 9 && B.every((r) => num(r[5]) > 0),
    home && a.length >= 9 && a.length === z.length && num(a.at(-1)) > 0 && sum(a.slice(0, -1)) <= sum(z),
    down >= 5, num(g.inn) >= 12, me.r === 1 && op.r === 0,
    num(me.s10) > 0 && num(op.s10) - num(me.s10) >= GIANT,
    O.length === 9 && sum(O.map((r) => r[5])) === 0,
    B.length === 9 && B.every((r) => num(r[8]) > 0)].map((v) => (v ? 1 : 0));
}

// games = the days files' games, oldest first. places = docs/players/places.json `c`. old = the clubs saved last time.
export function count(games, places, old = {}) {
  const C = {}, owners = {}, info = (id) => places[id] || {};
  for (const g of games) {
    if ((g.k !== "big" && g.k !== "pro") || !g.a || !g.h || g.a.r === g.h.r) continue;
    const home = g.h.r > g.a.r, me = home ? g.h : g.a, op = home ? g.a : g.h, mi = info(me.t), oi = info(op.t);
    if (mi.o && mi.o === oi.o) continue;
    const c = C[me.t] = C[me.t] || fresh(), s = num(op.s) || Math.ceil(num(op.s10) / 10), L = /[A-Za-z]/.exec(op.n || "");
    if (oi.c2) { const gold = num(me.s10) > 0 && num(op.s10) > 0 && op.s10 >= me.s10 - FAIR ? 1 : 0, had = c.p[oi.c2]; if (!had || (gold && !had[6])) c.p[oi.c2] = [g.id, new Date(g.at).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), op.n, num(op.s10), me.r, op.r, gold, num(me.s10)]; }
    if (L && !c.az.includes(L[0].toUpperCase())) c.az += L[0].toUpperCase();
    if (s >= 1 && s <= 10 && !c.st.includes(s)) c.st.push(s);
    if (oi.o) (owners[me.t] = owners[me.t] || new Set()).add(oi.o);
    badges(g, me, op, home).forEach((v, i) => { c.b[i] += v; });
  }
  for (const id of new Set([...Object.keys(C), ...Object.keys(old)])) {
    const c = C[id] = C[id] || fresh(), o = old[id] || {};
    c.ow = Math.max(owners[id] ? owners[id].size : 0, num(o.ow));
    for (const [k, p] of Object.entries(o.p || {})) if (!c.p[k] || (p[6] && !c.p[k][6])) c.p[k] = p;
    c.az = [...new Set(c.az + (o.az || ""))].sort().join(""); c.st = [...new Set([...c.st, ...(o.st || [])])].sort((a, b) => a - b);
    c.b = c.b.map((v, i) => Math.max(v, num((o.b || [])[i])));
    c.p = Object.fromEntries(Object.entries(c.p).sort((a, b) => a[0].localeCompare(b[0])));
  }
  return C;
}

// Adds one club's answer to the robot's notes, and any new country to the news. Returns the countries that are new.
export function addRead(R, news, id, ans, newest, when) {
  const L = (ans && ans.countries) || []; if (!L.length) return null;
  const w = L.filter((x) => x.wins > 0).map((x) => x.a2).sort(), was = R[id], add = was ? w.filter((x) => !was.w.includes(x)) : [];
  // visited = played there, no win yet (Benton, Dec 26 2026: "Visiting a country is playing but not winning")
  R[id] = { g: newest, w, v: L.filter((x) => x.games > 0 && !(x.wins > 0)).map((x) => x.a2).sort(), of: L.length };
  for (const a of add) news.unshift([when, +id, a]);
  news.splice(NEWS); return add;
}

// The countries each club should try next (Benton, Dec 26 2026: "we need to encourage filling out countries"). R = the robot's notes,
// star = each club's latest star10, clubs = who can be suggested (played lately). One club per country it hasn't beaten: the
// weakest one that still gives a gold stamp, or the strongest one below that. The easiest gold comes first, then plain stamps.
export function nextStops(R, places, star, clubs, n = STOPS) {
  const by = {}, out = {};
  for (const id of clubs) { const p = places[id]; if (p && p.c2 && star[id]) (by[p.c2] = by[p.c2] || []).push(id); }
  for (const a in by) by[a].sort((x, y) => star[x] - star[y] || x - y);
  for (const id in R) {
    const me = star[id], own = (places[id] || {}).o; if (!me || !R[id].w.length) continue; const won = new Set(R[id].w), L = [];
    for (const a in by) {
      if (won.has(a)) continue; const T = by[a].filter((t) => t !== id && !(own && places[t].o === own)); if (!T.length) continue;
      const fair = T.find((t) => star[t] >= me - FAIR), t = fair && star[fair] <= me + 5 ? fair : T.filter((x) => star[x] < me - FAIR).pop() || fair;
      L.push([a, +t, star[t] >= me - FAIR ? 1 : 0]);
    }
    const hard = (x) => (star[x[1]] > me + 5 ? 2 : x[2] ? 0 : 1);
    L.sort((x, y) => hard(x) - hard(y) || star[x[1]] - star[y[1]] || x[0].localeCompare(y[0])); if (L.length) out[id] = L.slice(0, n);
  }
  return out;
}

// What every club has done together (Benton, Dec 26 2026: "Less of a competition and more of a journey together"): all stamps, and
// the countries with a club that nobody has beaten yet, each with one club to play there (the one seen most lately).
export function together(R, now, places, newest, star) {
  const been = new Set(), seen = new Set(), out = []; let st = 0;
  for (const r of Object.values(R)) { st += r.w.length; for (const a of r.w) been.add(a); for (const a of r.v || []) seen.add(a); }
  for (const a of now) {
    if (been.has(a)) continue;
    const t = Object.keys(places).filter((id) => places[id].c2 === a).sort((x, y) => (x === VAULT) - (y === VAULT) || String(newest[y] || "").localeCompare(String(newest[x] || "")) || x - y)[0];
    out.push(t ? [a, +t, places[t].n || "Club " + t, Math.ceil(num(star[t]) / 10), seen.has(a) ? 1 : 0] : [a, 0, "", 0, seen.has(a) ? 1 : 0]);
  }
  return { st, vis: now.filter((a) => been.has(a) || seen.has(a)).length, un: out.sort((x, y) => x[0].localeCompare(y[0])) };
}

async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
  const BASE = arg("base", "https://play.smallball.com").replace(/\/$/, ""), OUT = arg("out", "docs/challenges"), PAUSE = +arg("pause", 500), MAX = +arg("max", 120), J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const get = async (u) => { const r = await fetch(BASE + u, { headers: { Accept: "application/json", "User-Agent": "SmallBall-Tools challenges robot (github.com/slipnsliders/smallball-tools)" }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("SmallBall said " + r.status + " for " + u); return r.json(); };
  // a saved file that is there but can't be read stops the robot, so it never starts the counts over
  const had = (f, d) => (fs.existsSync(path.join(OUT, f)) ? J(path.join(OUT, f)) : d);
  const places = J("docs/players/places.json").c, G = [];
  for (const s of fs.readdirSync("docs/realstats").filter((x) => /^\d+$/.test(x))) { const dir = "docs/realstats/" + s + "/days"; if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) G.push(...(J(path.join(dir, f)).games || [])); }
  G.sort((a, b) => String(a.at).localeCompare(String(b.at)) || a.id - b.id);
  const old = {}; for (let i = 0; i < 10; i++) Object.assign(old, had("c/" + i + ".json", { c: {} }).c);
  const C = count(G, places, old), newest = {}, name = {}, star = {}, wins = {};
  for (const g of G) for (const t of [g.a, g.h]) if (t) { newest[t.t] = g.at; name[t.t] = t.n; if (t.s10) star[t.t] = t.s10; }
  for (const id in C) wins[id] = Object.keys(C[id].p).length;

  const R = had("read.json", {}), B0 = had("board.json", { news: [] }), news = B0.news.slice(), when = new Date().toISOString();
  let now = B0.now || 0, lands = null; try { lands = (await get("/world")).filter((x) => x.now > 0).map((x) => x.a2); now = lands.length || now; } catch (e) { console.log(e.message); }
  const due = Object.keys(C).filter((id) => newest[id] && wins[id] && (!R[id] || !R[id].v || R[id].g < newest[id]))
    .sort((a, b) => (R[b] ? R[b].w.length : wins[b]) - (R[a] ? R[a].w.length : wins[a]));
  // the leaders first, then whoever has waited longest, so a busy top never starves the rest
  const first = due.slice(0, Math.ceil(MAX / 2)), rest = due.slice(first.length).sort((a, b) => String((R[a] || {}).g || "").localeCompare(String((R[b] || {}).g || "")));
  let read = 0, bad = 0;
  for (const id of [...first, ...rest].slice(0, MAX)) {
    try { if (addRead(R, news, id, await get("/teams/" + id + "/achievements"), newest[id], when)) read++; bad = 0; } catch (e) { if (++bad >= 5) { console.log("SmallBall isn't answering, stopping here: " + e.message); break; } }
    await sleep(PAUSE);
  }
  const rows = Object.keys(R).filter((id) => R[id].w.length).map((id) => [+id, (places[id] || {}).n || name[id] || "Club " + id, (places[id] || {}).o || "", star[id] || 0, R[id].w.length, R[id].of, Object.entries((C[id] || fresh()).p).filter(([k, p]) => p[6] && R[id].w.includes(k)).length, R[id].v ? R[id].w.length + R[id].v.length : null])
    .sort((a, b) => b[4] - a[4] || b[6] - a[6] || a[0] - b[0]);
  // who beat whom, for stamps the robot could trace to a game
  for (const n of news) if (n.length < 4) { const p = ((C[n[1]] || {}).p || {})[n[2]]; if (p) n.push(p[2], p[6]); }
  const last = Object.values(newest).sort().pop() || "", lately = Object.keys(newest).filter((id) => Date.parse(last) - Date.parse(newest[id]) < 14 * 864e5);
  const stops = nextStops(R, places, star, lately), T = {}, cn = {};
  for (const L of Object.values(stops)) for (const [, t] of L) T[t] = [(places[t] || {}).n || name[t] || "Club " + t, star[t]];
  for (const p of Object.values(places)) if (p.c2 && p.cn) cn[p.c2] = p.cn;
  const have = BADGES.map((_, i) => Object.values(C).filter((c) => c.b[i]).length);
  fs.mkdirSync(path.join(OUT, "c"), { recursive: true });
  let files = 0; const put = (f, d) => { const p = path.join(OUT, f), t = JSON.stringify(d) + "\n"; if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== t) { fs.writeFileSync(p, t); files++; } };
  for (let i = 0; i < 10; i++) put("c/" + i + ".json", { v: 1, c: Object.fromEntries(Object.entries(C).filter(([id]) => +id % 10 === i)) });
  put("read.json", R); put("next.json", { v: 1, cn, t: T, c: stops });
  const board = { v: 1, updated_at: B0.updated_at || when, since: SINCE, now, clubs: rows.length, us: lands && lands.length ? together(R, lands, places, newest, star) : B0.us, rows, news, have };
  if (JSON.stringify(board) !== JSON.stringify(B0)) put("board.json", { ...board, updated_at: when });
  console.log(`Challenges: ${G.length} games, ${Object.keys(C).length} clubs with a win. Read ${read} of ${due.length} clubs due. ${files} file(s) changed. Leader: ${rows[0] ? rows[0][1] + " " + rows[0][4] : "none"}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main().catch((e) => { console.error(e.message); process.exit(1); });
