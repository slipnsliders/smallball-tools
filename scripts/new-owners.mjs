// 👋 New owners: builds docs/welcome/new.json for the Welcome Wagon page (smallball.club/welcome/, Benton, Dec 28, 2026).
//
//  • SmallBall numbers its accounts in order and its owner pages are public (/owners/<number>, no log-in), so the newest
//    owners are the highest numbers. Reads the last DAYS days of them, plus the next few numbers for anyone new.
//  • To go easy on SmallBall, owners with 5 or more games are read again only every 6 hours.
//  • Owner names follow Slip's rule (shown() in history.mjs): a real first + last name is saved as the first name only.
//  • Left out: accounts with no club, SmallBall's own test accounts, and the numbers in HIDE (tests and second accounts,
//    or an owner who asked not to be listed; add a number there and it's gone on the next run).
//  • "New and playing" (f: 1, Benton, Dec 28: "feature new owners that are very likely to be truly new and playing games"):
//    featured() below. The file only ever says who is featured, never why somebody isn't.
//  • The file is saved only when something besides the time changed (a save restarts the website's build).
//
//   node scripts/new-owners.mjs [--base https://play.smallball.com] [--out docs/welcome/new.json] [--pause 250]
import fs from "fs";
import path from "path";
import url from "url";
import { shown } from "./history.mjs";

export const DAYS = 30, GOAL = 5, FIRST = 717041;   // FIRST = the first account made in the relaunch's opening week (Nov 23, 2026)
export const HIDE = new Set([717089, 717099, 717076, 717105, 717114, 717129, 717148, 717149, 717150, 717151, 717152, 717153, 717154, 717158]);
export const LATER = new Set([717174, 717198]);   // listed, but not in the featured group
const DAY = 864e5, RELAUNCH = "2026-11-01";

// One owner page -> one line for the page (null = not listed)
export function line(d, old, now) {
  const id = d.account_id, clubs = (d.clubs || []).filter((c) => !c.vaulted);
  if (!id || HIDE.has(id) || !clubs.length || /^\s*gen\s*test\s*$/i.test(d.nick || "")) return null;
  const g = clubs.reduce((n, c) => n + (c.career_games || 0), 0), w = clubs.reduce((n, c) => n + (c.career_wins || 0), 0);
  const top = clubs.slice().sort((a, b) => (b.career_games || 0) - (a.career_games || 0) || a.team_id - b.team_id)[0];
  const o = { k: id, n: shown(d.nick), d: String(d.since).slice(0, 10), g, w, c: top.team_id, cn: top.name, st: top.star10 || 1, cl: clubs.length };
  const v = d.avatar; if (v && /^[a-z0-9_-]{1,24}$/i.test(v.pose || "")) o.a = [v.pose, +v.hat || 0, +v.uni || 0, +v.skin || 0];   // the owner's little man on SmallBall, in their club's colors
  if (d.country_a2 || top.country_a2) o.cc = d.country_a2 || top.country_a2;
  if (clubs.some((c) => String(c.founded_on || RELAUNCH) < RELAUNCH)) o.old = 1;   // holds a club from the old days: more of a welcome back
  const lp = old && old.g < g ? now : old && old.lp; if (lp) o.lp = lp;            // when we first saw the last new game
  return o;
}

// Is this owner shown under "New and playing"? c = { now, own: owners.json rows by account, names: old owner names -> how many
// old accounts had it, got: accounts that were handed a club by another owner, meet: share of games against one single owner }
const norm = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[\s_.\-]+/g, "").trim();   // the same as normNick in owners.mjs
export function featured(o, c) {
  const w = c.own.get(String(o.k)), same = c.names[norm(o.n)] || 0, m = c.meet.get(String(o.k));
  return !!w && !o.old && !LATER.has(o.k) && Date.parse(o.d) >= c.now - 21 * DAY &&   // joined in the last three weeks, no club from the old days
    o.g >= 3 && (w.sg || 0) >= 2 && (w.la || 0) * 1000 >= c.now - 7 * DAY &&           // playing: started two games or more, one of them this week
    w.bk !== 2 && !(same >= 1 && same <= 5) &&                                       // not a rare name the old game already had (David or Jesse says nothing)
    !c.got.has(String(o.k)) && !(m && m.n >= 8 && m.top / m.n >= 0.5);
}
export function facts(now) {
  const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (_) { return d; } };
  const own = new Map(((read("docs/owners/owners.json", {}).owners) || []).map((x) => [String(x.k), x])), of = new Map(), names = {}, meet = new Map();
  for (const x of own.values()) for (const t of x.teams || []) of.set(+t.id, String(x.k));
  for (const [n, e] of Object.entries(read(".owners-old.json", {}).nicks || {})) names[n] = e[0];
  const got = new Set((read("docs/history/handoffs.json", {}).log || []).map((h) => String(h.to))), R = "docs/realstats", met = {}, from = new Date(now - 22 * DAY).toISOString().slice(0, 10);
  for (const s of fs.existsSync(R) ? fs.readdirSync(R).filter((x) => /^\d+$/.test(x)) : []) for (const f of fs.existsSync(`${R}/${s}/days`) ? fs.readdirSync(`${R}/${s}/days`) : []) {
    if (f.slice(0, 10) < from) continue;
    for (const g of read(`${R}/${s}/days/${f}`, {}).games || []) { const a = of.get(+g.a.t), h = of.get(+g.h.t); if (a !== h) for (const [x, y] of [[a, h], [h, a]]) if (x > "717") { const e = met[x] = met[x] || {}; e[y || "?" + (x === a ? g.h.t : g.a.t)] = (e[y || "?" + (x === a ? g.h.t : g.a.t)] || 0) + 1; } }
  }
  for (const [k, e] of Object.entries(met)) { const v = Object.values(e); meet.set(k, { n: v.reduce((a, b) => a + b, 0), top: Math.max(...v) }); }
  return { now, own, names, got, meet };
}

async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
  const BASE = arg("base", "https://play.smallball.com").replace(/\/$/, ""), OUT = arg("out", "docs/welcome/new.json"), PAUSE = Number(arg("pause", 250));
  const now = Date.now(), sec = Math.floor(now / 1000), cutoff = new Date(now - DAYS * DAY).toISOString().slice(0, 10);
  let P = null; try { P = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (_) {}
  const old = new Map(((P && P.owners) || []).map((o) => [o.k, o])), out = [], full = !P || sec - (P.full || 0) > 6 * 3600;
  let from = 0, last = (P && P.last) || 0, miss = 0;
  const get = async (id) => {
    for (let t = 0; t < 3; t++) {
      try { const r = await fetch(BASE + "/owners/" + id, { headers: { accept: "application/json", "user-agent": "SmallBall-Tools new owners" }, signal: AbortSignal.timeout(15000) });
        if (r.status === 404) return null; if (r.ok) return await r.json(); } catch (_) {}
      await new Promise((r) => setTimeout(r, 1500 * (t + 1)));
    }
    throw new Error("SmallBall didn't answer for owner " + id);   // nothing is saved: the page keeps the last good list
  };
  for (let id = (P && P.from) || FIRST; miss < 10; id++) {
    const was = old.get(id);
    if (!full && was && was.g >= GOAL && was.a && was.d >= cutoff) { out.push({ ...was }); from = from || id; last = Math.max(last, id); continue; }
    const d = await get(id); await new Promise((r) => setTimeout(r, PAUSE));
    if (!d || !d.account_id) { if (id > last) miss++; continue; }
    miss = 0; last = Math.max(last, id);
    if (String(d.since).slice(0, 10) < cutoff) continue;
    from = from || id;
    const o = line(d, was, sec); if (o) out.push(o);
  }
  if (!out.length) throw new Error("no owners found");
  const C = facts(now); for (const o of out) if (featured(o, C)) o.f = 1; else delete o.f;
  const N = { v: 1, days: DAYS, goal: GOAL, from, last, full: full ? sec : P.full, hide: [...HIDE].filter((x) => x >= from), owners: out.sort((a, b) => b.k - a.k) };
  const same = (x) => JSON.stringify([x.owners, x.last, x.hide]);
  if (P && same(P) === same(N)) { console.log("New owners: no change (" + out.length + ")"); return; }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(Object.assign({ at: new Date(now).toISOString() }, N)) + "\n");
  console.log(`New owners: ${out.length} in ${DAYS} days, ${out.filter((o) => o.g >= GOAL).length} with ${GOAL}+ games, newest account ${last}, new and playing: ${out.filter((o) => o.f).map((o) => o.n).join(", ")}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === url.fileURLToPath(import.meta.url)) main().catch((e) => { console.error("new-owners: " + e.message); process.exit(1); });
