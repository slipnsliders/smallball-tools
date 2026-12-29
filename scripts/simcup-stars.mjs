// 🤖 Sim Cup stars robot: SmallBall's own 1 to 100 club stars for every club signed up for the Weekend Sim Cup, kept in
// docs/simcup/stars.json: { v: 1, clubs: { "<club id>": { stars } } }. The bot (simField in discord-bot/worker.js) picks each club's
// bracket from it and shows it the Club Kit's way: 61 = 7.0★, 70 = 7.9★, 86 = 9.5★ (SmallBall rounds up, so 61 to 70 is 7★).
// The file only changes when a rating or the sign-up list changes. Read-only on SmallBall. Needs SB_COOKIE.
// It also keeps docs/simcup/men.json, for weekends where the bench plays (Benton, Dec 28: "create a standard way to get whole team"):
// { v: 1, show, since, clubs: { "<club id>": [[player id, name, 1 = he has played a Good Match since `since`], ...] } }. The men come from
// the club's own page (so a man who left the club drops out), the Good Matches from Real Stats. Names only: never skills, mood or energy.
// `show` (false: the sign-up page says nothing about it) and `since` (Eastern day) are set by hand and kept.
//   node scripts/simcup-stars.mjs [--base https://play.smallball.com] [--bot <address>] [--out <file>] [--men <file>] [--real docs/realstats]
// Prints "changed" when it saved, and "lock <minutes>" = minutes until sign-ups close (the workflow keeps reading when that's near).
import fs from "node:fs";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "https://play.smallball.com"), BOT = arg("bot", "https://smallball-bot.bamafan425.workers.dev"), OUT = arg("out", "docs/simcup/stars.json");
const MEN = arg("men", "docs/simcup/men.json"), REAL = arg("real", "docs/realstats");
const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, "");
const headers = Object.assign({ Accept: "application/json", "User-Agent": "SmallBall-Tools Sim Cup stars (github.com/slipnsliders/smallball-tools)" }, COOKIE ? { Cookie: COOKIE } : {});
let was = { v: 1, clubs: {} }; try { was = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (_) {}

const cup = await (await fetch(BOT + "/simcup")).json();
if (!cup || !cup.ok) throw new Error("the bot didn't answer");
const now = { v: 1, clubs: {} }, ids = [...new Set([...(cup.in || []), ...((cup.next || {}).in || [])].map((x) => String(x.id)))].sort((a, b) => a - b);
let wasMen = { v: 1, show: false, since: "2026-12-15", clubs: {} }; try { wasMen = JSON.parse(fs.readFileSync(MEN, "utf8")); } catch (_) {}
const men = { ...wasMen, clubs: {} }, played = {};   // played["<club>"] = the men who were in one of its Good Matches since that day
const day = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
for (const s of fs.existsSync(REAL) ? fs.readdirSync(REAL).filter((x) => /^\d+$/.test(x)) : []) {
  const dir = REAL + "/" + s + "/days"; if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    if (!/^\d{4}-\d\d-\d\d\.json$/.test(f) || f < men.since) continue;
    for (const g of JSON.parse(fs.readFileSync(dir + "/" + f, "utf8")).games || []) if (g.gm && day(g.at) >= men.since) for (const t of [g.a, g.h]) for (const b of t.b || []) (played[t.t] = played[t.t] || new Set()).add(Number(b[0]));
  }
}
let failed = 0;
for (const id of ids) {
  await new Promise((r) => setTimeout(r, 500));
  try {
    const r = await fetch(BASE + "/teams/" + id + "/profile", { headers });
    if (!r.ok) throw new Error("SmallBall said " + r.status);
    const d = await r.json(), s = Number((d && d.stars != null ? d : d.team || {}).stars);
    if (!(s >= 1 && s <= 100)) throw new Error("no stars");
    now.clubs[id] = { stars: s };
    const ro = Array.isArray(d.roster) ? d.roster.filter((x) => x && Number(x.player_id)) : [];
    if (ro.length) men.clubs[id] = ro.map((x) => [Number(x.player_id), String(x.name || ""), played[id] && played[id].has(Number(x.player_id)) ? 1 : 0]).sort((a, b) => a[0] - b[0]);
    else if (wasMen.clubs[id]) men.clubs[id] = wasMen.clubs[id];
  } catch (e) { failed++; if (was.clubs[id]) now.clubs[id] = was.clubs[id]; if (wasMen.clubs[id]) men.clubs[id] = wasMen.clubs[id]; console.log("club " + id + ": " + e.message); }
}
if (JSON.stringify(now) !== JSON.stringify(was)) { fs.writeFileSync(OUT, JSON.stringify(now)); console.log("changed"); }
if (JSON.stringify(men) !== JSON.stringify(wasMen)) { fs.writeFileSync(MEN, JSON.stringify(men)); console.log("changed"); }
console.log(`Sim Cup stars: ${ids.length - failed} read, ${failed} failed.`);
console.log("lock " + (cup.open && cup.close ? Math.floor((cup.close - Date.now()) / 60000) : 99999));
if (ids.length && failed === ids.length) process.exit(1);   // log-in cookie expired?
