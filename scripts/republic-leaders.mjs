// ⚽🗺 The Soccer Republic's league leaders (Benton, Jan 2, 2027: "League leaders will be big for the republic league").
// Adds up each man's lines from the matches that counted for the league, and only those: not the Republic Shield, rematches, other
// exhibitions or BigLeague. Which matches counted comes from the bot (/republic); the men's lines are the ones scripts/soccer-stats.mjs saved
// in docs/soccer/realstats/data/<soccer season>/days/. Reads nothing from SmallBall. Match numbers and men's names only, never skills.
// Run by .github/workflows/soccer-matches.yml after every reading. Worked out again each time, so don't hand-edit:
//   docs/republic/leaders.json  { v, seasons: { <Republic season>: { m: matches added up, of: league results so far, men: [ROW...] } } }, old seasons kept
//   node scripts/republic-leaders.mjs [--bot ...] [--data <folder>] [--out <file>]     Test: node tools/republic-leaders-test.mjs
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
export const ROW = ["id", "n", "c", "mp", "g", "a", "sv", "cs", "w"];   // man, name, club, matches, goals, assists, saves, clean sheets in goal, balls won
const BOARDS = ["g", "a", "sv", "cs", "w"], KEEP = 10;

// games = the league's games from the bot; lines = the saved matches
export function leaders(games, lines) {
  const ids = new Set(games.filter((g) => g.m && g.g).map((g) => g.m)), men = {}; let m = 0;
  for (const x of [...lines].sort((p, q) => p.id - q.id)) {
    if (!ids.delete(x.id)) continue; m++;   // a match is never added twice
    for (const s of [x.h, x.a]) for (const [id, n, spot, g, a, , , , , w, sv, ga] of s.men) {
      const r = (men[id + "-" + s.t] ||= { id, n, c: String(s.t), mp: 0, g: 0, a: 0, sv: 0, cs: 0, w: 0 });
      r.n = n; r.mp++; r.g += g; r.a += a; r.sv += sv; r.w += w; if (!spot && !ga) r.cs++;
    }
  }
  const all = Object.values(men), keep = new Set(); for (const k of BOARDS) all.filter((r) => r[k]).sort((x, y) => y[k] - x[k] || x.mp - y.mp || x.id - y.id).slice(0, KEEP).forEach((r) => keep.add(r));
  return { m, of: games.filter((g) => g.g).length, men: [...keep].sort((x, y) => x.id - y.id).map((r) => ROW.map((k) => r[k])) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; }, DATA = arg("data", "docs/soccer/realstats/data"), OUT = arg("out", "docs/republic/leaders.json");
  const r = await fetch(arg("bot", "https://smallball-bot.bamafan425.workers.dev") + "/republic", { signal: AbortSignal.timeout(20000) }), Z = r.ok ? (await r.json()).season : null;
  if (!Z) { console.error("The bot didn't answer."); process.exit(1); }
  const played = (Z.games || []).filter((g) => g.m && g.g); if (!played.length) { console.log("No league results yet."); process.exit(0); }
  const from = new Date(Z.at - 864e5).toISOString().slice(0, 10), lines = [];
  for (const s of fs.readdirSync(DATA).filter((d) => /^\d+$/.test(d))) for (const f of fs.readdirSync(path.join(DATA, s, "days"))) if (f.slice(0, 10) >= from) lines.push(...JSON.parse(fs.readFileSync(path.join(DATA, s, "days", f), "utf8")));
  const all = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { v: 1, seasons: {} }, now = leaders(Z.games, lines);
  if (!now.m && all.seasons[Z.n]) { console.log("No match lines found, kept what was there."); process.exit(0); }
  all.seasons[Z.n] = now; const t = '{"v":1,"seasons":{\n' + Object.entries(all.seasons).map(([n, x]) => `"${n}":{"m":${x.m},"of":${x.of},"men":[\n${x.men.map((q) => JSON.stringify(q)).join(",\n")}\n]}`).join(",\n") + "\n}}\n";
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== t) fs.writeFileSync(OUT, t); console.log(`Season ${Z.n}: ${now.m} of ${now.of} league results added up.`);
}
