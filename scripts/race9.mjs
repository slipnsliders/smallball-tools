// 🏁 Race to 9★ robot (Benton, Dec 29: "Keep track of the highest rated new set teams as they get close to 9*", "Race to 9*").
// New set = clubs that started fresh, with new men, since SmallBall came back: what the Team Explorer calls "new" (set=new).
// 9.0★ on the Club Kit is 81 of SmallBall's 1 to 100 club stars. The 10★ watch workflow (.github/workflows/ten-star.yml) runs this
// about every 5 minutes, right after ten-star.mjs: one page read, the 200 highest new clubs.
// Writes docs/seasons/race9.json, only when something changed. It is the only record of the race: don't hand-edit or reset it.
//   { v: 1, line: 81, from: 66, since, updated_at,
//     clubs: { "<team id>": { n: name, f: day founded, now: stars, best: [stars, when], log: [[when, stars], …] } },
//     finish: [[when, "<team id>", stars], …] }   the first time each club was seen at 81 or more, in order
// A club joins when it is first seen at 66+ (7.5★) and is followed from then on. `when` is when the robot saw it. Up to Dec 29, 2026
// the readings are from the Season snapshots, 5 to 8 hours apart. Club names and stars only: no owner names, no skills.
//
//   node scripts/race9.mjs [--base https://play.smallball.com] [--out docs/seasons/race9.json]
import fs from "fs";
import { pathToFileURL } from "url";

export const LINE = 81, FROM = 66;
export const fresh = () => ({ v: 1, line: LINE, from: FROM, since: "", updated_at: "", clubs: {}, finish: [] });

// Adds one reading. rows = [{ team_id, name, stars, founded_on }], new clubs only. Returns true when anything changed.
export function addReading(H, rows, when) {
  let changed = false;
  const seen = new Set();
  for (const r of rows) {
    const id = String(r.team_id), s = Number(r.stars), n = String(r.name || "");
    if (!/^\d+$/.test(id) || r.stars == null || !(s >= 1 && s <= 100) || seen.has(id)) continue;
    seen.add(id);
    let c = H.clubs[id];
    if (!c) { if (s < FROM) continue; c = H.clubs[id] = { n, f: String(r.founded_on || "").slice(0, 10), now: null, best: [s, when], log: [] }; }
    if (n && c.n !== n) { c.n = n; changed = true; }
    if (c.now === s) continue;
    c.log.push([when, s]); c.now = s; changed = true;
    if (s > c.best[0]) c.best = [s, when];
    if (s >= LINE && !H.finish.some((x) => x[1] === id)) H.finish.push([when, id, s]);
  }
  if (changed) { if (!H.since) H.since = when; H.updated_at = when; }
  return changed;
}

// SmallBall's answer has to be what we asked for (new clubs, highest first), or a wrong list would end up in the record.
export function check(d) {
  const rows = d && d.rows;
  if (!Array.isArray(rows) || !rows.length) throw new Error("no new clubs in SmallBall's answer");
  if (rows.some((r) => r.origin !== "new")) throw new Error("SmallBall's list has clubs that aren't new");
  if (rows.some((r, i) => i && Number(r.stars) > Number(rows[i - 1].stars))) throw new Error("SmallBall's list isn't highest first");
  if (!(Number(rows[0].stars) > 10)) throw new Error("the stars aren't the 1 to 100 kind");
  return rows;
}

async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
  const BASE = arg("base", "https://play.smallball.com").replace(/\/$/, ""), OUT = arg("out", "docs/seasons/race9.json");
  const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, "");
  const H = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : fresh();   // a file that can't be read stops the robot, never starts over
  const r = await fetch(BASE + "/explorer/teams?set=new&status=all&sort=stars&dir=desc&page=0&size=200", { headers: Object.assign({ Accept: "application/json", "User-Agent": "SmallBall-Tools Race to 9 (github.com/slipnsliders/smallball-tools)" }, COOKIE ? { Cookie: COOKIE } : {}) });
  if (!r.ok) throw new Error("SmallBall said " + r.status + " for the new clubs list");
  const n = H.finish.length, changed = addReading(H, check(await r.json()), new Date().toISOString());
  if (changed) fs.writeFileSync(OUT, JSON.stringify(H));
  const top = Object.values(H.clubs).sort((a, b) => b.now - a.now).slice(0, 8);
  console.log(`Race to 9: ${changed ? "updated" : "no change"} · ${H.finish.length - n} new finisher(s) · ${top.map((c) => c.n + " " + c.now).join(", ")}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
