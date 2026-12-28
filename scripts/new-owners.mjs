// 👋 New owners: builds docs/welcome/new.json for the Welcome Wagon page (smallball.club/welcome/, Benton, Dec 28, 2026).
//
//  • SmallBall numbers its accounts in order and its owner pages are public (/owners/<number>, no log-in), so the newest
//    owners are the highest numbers. Reads the last DAYS days of them, plus the next few numbers for anyone new.
//  • To go easy on SmallBall, owners with 5 or more games are read again only every 6 hours.
//  • Owner names follow Slip's rule (shown() in history.mjs): a real first + last name is saved as the first name only.
//  • Left out: accounts with no club, SmallBall's own test accounts, and the numbers in HIDE (tests and second accounts,
//    or an owner who asked not to be listed; add a number there and it's gone on the next run).
//  • The file is saved only when something besides the time changed (a save restarts the website's build).
//
//   node scripts/new-owners.mjs [--base https://play.smallball.com] [--out docs/welcome/new.json] [--pause 250]
import fs from "fs";
import path from "path";
import url from "url";
import { shown } from "./history.mjs";

export const DAYS = 30, GOAL = 5, FIRST = 717041;   // FIRST = the first account made in the relaunch's opening week (Nov 23, 2026)
export const HIDE = new Set([717089, 717099, 717076, 717105, 717114, 717129, 717148, 717149, 717150, 717151, 717152, 717153, 717154, 717158]);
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
    if (!full && was && was.g >= GOAL && was.a && was.d >= cutoff) { out.push(was); from = from || id; last = Math.max(last, id); continue; }
    const d = await get(id); await new Promise((r) => setTimeout(r, PAUSE));
    if (!d || !d.account_id) { if (id > last) miss++; continue; }
    miss = 0; last = Math.max(last, id);
    if (String(d.since).slice(0, 10) < cutoff) continue;
    from = from || id;
    const o = line(d, was, sec); if (o) out.push(o);
  }
  if (!out.length) throw new Error("no owners found");
  const N = { v: 1, days: DAYS, goal: GOAL, from, last, full: full ? sec : P.full, hide: [...HIDE].filter((x) => x >= from), owners: out.sort((a, b) => b.k - a.k) };
  const same = (x) => JSON.stringify([x.owners, x.last, x.hide]);
  if (P && same(P) === same(N)) { console.log("New owners: no change (" + out.length + ")"); return; }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(Object.assign({ at: new Date(now).toISOString() }, N)) + "\n");
  console.log(`New owners: ${out.length} in ${DAYS} days, ${out.filter((o) => o.g >= GOAL).length} with ${GOAL}+ games, newest account ${last}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === url.fileURLToPath(import.meta.url)) main().catch((e) => { console.error("new-owners: " + e.message); process.exit(1); });
