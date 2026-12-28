// 🤖 Sim Cup stars robot: SmallBall's own 1 to 100 club stars for every club signed up for the Weekend Sim Cup, kept in
// docs/simcup/stars.json: { v: 1, clubs: { "<club id>": { stars } } }. The bot (simField in discord-bot/worker.js) picks each club's
// bracket from it and shows it the Club Kit's way: 61 = 7.0★, 70 = 7.9★, 86 = 9.5★ (SmallBall rounds up, so 61 to 70 is 7★).
// The file only changes when a rating or the sign-up list changes. Read-only on SmallBall. Needs SB_COOKIE.
//   node scripts/simcup-stars.mjs [--base https://play.smallball.com] [--bot <address>] [--out <file>]
// Prints "changed" when it saved, and "lock <minutes>" = minutes until sign-ups close (the workflow keeps reading when that's near).
import fs from "node:fs";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "https://play.smallball.com"), BOT = arg("bot", "https://smallball-bot.bamafan425.workers.dev"), OUT = arg("out", "docs/simcup/stars.json");
const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, "");
const headers = Object.assign({ Accept: "application/json", "User-Agent": "SmallBall-Tools Sim Cup stars (github.com/slipnsliders/smallball-tools)" }, COOKIE ? { Cookie: COOKIE } : {});
let was = { v: 1, clubs: {} }; try { was = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (_) {}

const cup = await (await fetch(BOT + "/simcup")).json();
if (!cup || !cup.ok) throw new Error("the bot didn't answer");
const now = { v: 1, clubs: {} }, ids = [...new Set([...(cup.in || []), ...((cup.next || {}).in || [])].map((x) => String(x.id)))].sort((a, b) => a - b);
let failed = 0;
for (const id of ids) {
  await new Promise((r) => setTimeout(r, 500));
  try {
    const r = await fetch(BASE + "/teams/" + id + "/profile", { headers });
    if (!r.ok) throw new Error("SmallBall said " + r.status);
    const d = await r.json(), s = Number((d && d.stars != null ? d : d.team || {}).stars);
    if (!(s >= 1 && s <= 100)) throw new Error("no stars");
    now.clubs[id] = { stars: s };
  } catch (e) { failed++; if (was.clubs[id]) now.clubs[id] = was.clubs[id]; console.log("club " + id + ": " + e.message); }
}
if (JSON.stringify(now) !== JSON.stringify(was)) { fs.writeFileSync(OUT, JSON.stringify(now)); console.log("changed"); }
console.log(`Sim Cup stars: ${ids.length - failed} read, ${failed} failed.`);
console.log("lock " + (cup.open && cup.close ? Math.floor((cup.close - Date.now()) / 60000) : 99999));
if (ids.length && failed === ids.length) process.exit(1);   // log-in cookie expired?
