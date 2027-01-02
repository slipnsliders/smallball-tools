// 🎨 Each man's skin as SmallBall has it (0 to 3), for the men in every club's latest lineup: docs/realstats/all/skins.json, m = {player id: skin}.
// Why: box scores in Real Stats don't keep it, so the one-game Sim Ball simulator and its cut scenes drew whole clubs with one skin (Benton, Jan 2, 2027).
// Reads only the player number and the skin from SmallBall's club pages, never skills. A few clubs each run; a man is only looked up once.
// Usage: SB_COOKIE=... node scripts/skins.mjs [--max 120] (Real Stats robot, after scripts/hit-ratings.mjs). Test: node tools/skins-test.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "../docs/realstats/all/"), BASE = "https://play.smallball.com";
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (_) { return d; } };

// clubs with a man we haven't looked up yet (no: clubs to leave alone, they gave no answer for him)
export const waiting = (lines, have, no = {}) => Object.keys(lines).filter((t) => { const l = lines[t].slice(1).filter((id) => have[id] == null); return l.length && no[t] !== l.join(); });
// one club page -> the skins of the men in this lineup, and nothing else
export function take(profile, ids) { const want = new Set(ids.map(String)), o = {}; for (const m of (profile && profile.roster) || []) { const s = Number(m.skin); if (want.has(String(m.player_id)) && m.skin != null && s >= 0 && s <= 3) o[m.player_id] = s | 0; } return o; }

export async function run({ dir = DIR, max = 120, pause = 300, get }) {
  const lines = readJ(dir + "lineups.json", {}).c || {}, old = readJ(dir + "skins.json", {}), m = { ...(old.m || {}) }, no = { ...(old.no || {}) }; let n = 0, bad = 0;
  for (const t of waiting(lines, m, no).slice(0, max)) {
    const ids = lines[t].slice(1), p = await get("/teams/" + t + "/profile"); if (!p || !Array.isArray(p.roster)) { if (++bad >= 5) break; continue; }   // five clubs without an answer: SmallBall is busy or the login ran out, try next time
    Object.assign(m, take(p, ids)); n++; const left = ids.filter((id) => m[id] == null); if (left.length) no[t] = left.join(); else delete no[t]; await new Promise((r) => setTimeout(r, pause));
  }
  if (n) { const use = new Set(Object.values(lines).flatMap((l) => l.slice(1).map(String))); for (const id of Object.keys(m)) if (!use.has(id)) delete m[id]; for (const t of Object.keys(no)) if (!lines[t]) delete no[t]; fs.writeFileSync(dir + "skins.json", JSON.stringify({ v: 1, m, no }) + "\n"); }
  return { clubs: n, men: Object.keys(m).length, left: waiting(lines, m, no).length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const C = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, ""), i = process.argv.indexOf("--max"); if (!C) { console.log("🎨 No SB_COOKIE: skins stay as they are."); process.exit(0); }
  const get = async (p) => { try { const r = await fetch(BASE + p, { headers: { Accept: "application/json", "User-Agent": "SmallBall-Tools Real Stats (github.com/slipnsliders/smallball-tools)", Cookie: C } }); return r.ok ? await r.json() : null; } catch (_) { return null; } };
  const r = await run({ max: i > 0 ? +process.argv[i + 1] : 120, get }); console.log(`🎨 Skins: ${r.clubs} clubs read, ${r.men} men known, ${r.left} clubs to go.`);
}
