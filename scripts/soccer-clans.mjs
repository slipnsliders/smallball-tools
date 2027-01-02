// ⚽🛡️ Baseball's clan tags on soccer clubs (Benton, Jan 2 2027: "Clan Tags can come over from baseball"). A clan belongs to its owners, and both
// games share one SmallBall login, so nobody joins again. Writes docs/soccer/clans.json: { v, clubs: { "<soccer club>": [slug, tag, color, color,
// 1 = Club Kit Verified] } }, the same five things the bot's /clans/owners.json gives for a baseball owner. No owner names. Worked out again each
// time, so somebody who leaves a clan (or sells the club) loses the tag by itself. Run by .github/workflows/soccer-matches.yml, READ-ONLY.
// Matching is by owner, never by club number (the two games reuse numbers): the soccer club list only gives the owner's SmallBall name, so each clan
// owner's name is read from his public baseball page and must be exactly the same. Two owners with one name: no tag, unless it would be the same clan.
//   node scripts/soccer-clans.mjs --owners <file from soccer-founders.mjs> [--cache <file>] [--out …] [--base …] [--bot …]
import fs from "fs";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg("out", "docs/soccer/clans.json"), CACHE = arg("cache", ""), BASE = arg("base", "https://play.smallball.com"), BOT = arg("bot", "https://smallball-bot.bamafan425.workers.dev"), HIST = arg("history", "docs/history/base.json");
const get = async (u) => { const r = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "SmallBall-Tools soccer clans", Accept: "application/json" } }); if (!r.ok) throw new Error(r.status + " from " + new URL(u).pathname); return r.json(); };
const json = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : d);
try {
  const soc = JSON.parse(fs.readFileSync(arg("owners", ""), "utf8")), clans = await get(BOT + "/clans/owners.json"), ids = Object.keys(clans || {}).filter((k) => /^\d+$/.test(k) && Array.isArray(clans[k]));
  if (!Object.keys(soc).length || !ids.length) throw new Error("an empty list");   // never wipe everybody's tag over a bad reading
  const C = json(CACHE, {}), now = Date.now(), nick = {};   // account -> [name, when]: asked again after 3 hours
  for (const k of ids) {
    if (!C[k] || now - C[k][1] > 108e5) { const o = await get(BASE + "/owners/" + k); C[k] = [String(o.nick || ""), now]; await new Promise((d) => setTimeout(d, +arg("pause", 250))); }
    const [slug, tag, c1, c2, ver] = clans[k], n = C[k][0]; if (!n || !/^[a-z0-9]{1,12}$/.test(slug)) continue;
    const t = [slug, String(tag).slice(0, 12), hex(c1, "#17213a"), hex(c2, "#facc15"), ver ? 1 : 0];
    if (!(n in nick)) nick[n] = t; else if (nick[n] && nick[n][0] !== slug) nick[n] = null; else if (nick[n] && t[4]) nick[n] = t;
  }
  for (const b of Object.values(json(HIST, {}).clubs || {})) if (nick[b.n] && !clans[b.k] && !b.asleep) nick[b.n] = null;   // somebody outside the clan plays under that very name too
  if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(C));
  const rows = Object.keys(soc).filter((id) => /^\d+$/.test(id) && nick[soc[id]]).sort((a, b) => a - b).map((id) => JSON.stringify(id) + ":" + JSON.stringify(nick[soc[id]]));
  const txt = `{"v":1,"clubs":{\n${rows.join(",\n")}\n}}\n`; if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== txt) fs.writeFileSync(OUT, txt);
  console.log(rows.length + " soccer clubs wear a clan tag, from " + ids.length + " clan owners.");
} catch (e) { console.error("Clans: nothing saved: " + e.message); process.exit(1); }
