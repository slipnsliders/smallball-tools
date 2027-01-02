// ⚽🃏 Soccer founders list (Benton, Jan 2 2027: launch card packs "should be for folks who started a soccer team only"). Saves which
// SmallBall Soccer clubs exist, when we first saw each one and a fingerprint of who started it: docs/soccer/founders.json.
// SmallBall keeps no such list, so this is the only record: never reset or hand-edit it. READ-ONLY on SmallBall. Run by
// .github/workflows/soccer-matches.yml, one read of the club list each time. No owner names, no skills.
//   { v, since: the first reading, clubs: { "<soccer club>": { n: name, l: letters, c: [shirt, shorts], at: first seen, f: founder, o: owner now (only if it changed), gone: 1 } } }
// f and o = hash() of the owner's SmallBall name in scripts/history.mjs, the same fingerprint as `h` in docs/history/base.json, which
// is how the bot can tell that somebody's baseball clubs and a soccer club have the same owner. at = since means "here before the
// list began" (soccer opened Jan 1, 2027, 1 AM Mountain); a club with an earlier match is dated by docs/soccer/realstats/ instead.
//   SB_COOKIE=... node scripts/soccer-founders.mjs [--out docs/soccer/founders.json] [--pause 300] [--base http://...]
import fs from "fs";
import { hash } from "./history.mjs";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "https://play.smallball.com"), OUT = arg("out", "docs/soccer/founders.json"), PAUSE = +arg("pause", 300);
const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, ""), now = new Date().toISOString();
if (!COOKIE) { console.error("No SB_COOKIE."); process.exit(1); }
let D = { v: 1, since: now, clubs: {} }; if (fs.existsSync(OUT)) D = JSON.parse(fs.readFileSync(OUT, "utf8"));   // a broken file stops here rather than being written over
const was = JSON.stringify(D), seen = new Map(); let whole = false;
try {
  for (const s of ["new", "played", "stars", "name"]) {
    const r = await fetch(`${BASE}/soccer/api/clubs?sort=${s}&limit=200&q=`, { redirect: "error", signal: AbortSignal.timeout(30000), headers: { "User-Agent": "SmallBall-Tools soccer founders", Accept: "application/json", Cookie: COOKIE } });
    const l = r.ok ? (await r.json()).clubs : null; if (!Array.isArray(l) || !l.length) throw new Error("no club list (" + r.status + ")");
    l.forEach((c) => seen.set(String(+c.club_id), c)); if (l.length < 200) { whole = true; break; }
    await new Promise((d) => setTimeout(d, PAUSE));
  }
} catch (e) { console.error("Founders: nothing saved: " + e.message); process.exit(1); }
// --owners <file outside the repo>: each club's owner name as SmallBall sends it, for scripts/soccer-clans.mjs in the same run. Never saved in the repo.
if (arg("owners", "")) fs.writeFileSync(arg("owners", ""), JSON.stringify(Object.fromEntries([...seen.values()].filter((c) => !c.house && typeof c.owner === "string" && c.owner).map((c) => [+c.club_id, c.owner]))));
const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : "");
for (const [id, c] of [...seen].sort((a, b) => a[0] - b[0])) {
  if (c.house || !(+id > 0)) continue;
  const h = typeof c.owner === "string" && c.owner.trim() ? hash(c.owner) : "", x = D.clubs[id] = D.clubs[id] || { n: "", l: "", c: [], at: now, f: h };
  if (!x.f) x.f = h; if (h && h !== x.f) x.o = h; else if (h) delete x.o;
  x.n = String(c.name || x.n).slice(0, 60); x.l = String(c.letters || x.l).slice(0, 6); x.c = [hex(c.kit?.shirt), hex(c.kit?.shorts)]; delete x.gone;
}
if (whole) for (const [id, x] of Object.entries(D.clubs)) if (!seen.has(id)) x.gone = 1;   // closed: stays on the list
if (JSON.stringify(D) !== was || !fs.existsSync(OUT)) fs.writeFileSync(OUT, `{"v":1,"since":"${D.since}","clubs":{\n${Object.entries(D.clubs).map(([k, x]) => JSON.stringify(k) + ":" + JSON.stringify(x)).join(",\n")}\n}}\n`);
const L = Object.values(D.clubs); console.log(`${L.length} clubs, ${new Set(L.map((x) => x.f).filter(Boolean)).size} founders, ${L.filter((x) => !x.f).length} without an owner, ${L.filter((x) => x.at === now).length} new.`);
