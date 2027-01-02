// 🎓 College home parks: which SmallBall park each SmallBall College League school plays its home games in, and which Gallery
// skins dress that park up as the school's own. Writes docs/scl/parks.json for smallball.club/scl/parks/ (the list for skin
// makers) and for skins.js in the Club Kits (which swaps the skin in for College League games only).
// Reads only files in this repo (schedule.json, stadiums.json, the Real Stats days) and the public Gallery list.
// A school's park = where its club's last home BigLeague or ProLeague game was played. Owners can move, so it's read again every run.
// usage: node scripts/scl-parks.mjs        test: node tools/scl-parks-test.mjs
import fs from "fs"; import path from "path"; import { pathToFileURL } from "url";
const BOT = "https://smallball-bot.bamafan425.workers.dev/skins/", SITE = "https://smallball.club/skins/";
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (_) { return d; } };
const words = (s) => " " + String(s || "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, " ").trim() + " ";

// newest home game per club: { club: [time, park, how many home games in a row there] }
export function homeParks(days) {
  const L = {};
  for (const D of days) for (const g of (D && D.games) || []) if (g && g.h && g.pk != null && /^(big|pro)$/.test(g.k)) (L[g.h.t] = L[g.h.t] || []).push([Date.parse(g.at) || 0, Number(g.pk)]);
  const out = {};
  for (const [id, v] of Object.entries(L)) { v.sort((a, b) => b[0] - a[0]); let n = 0; while (n < v.length && v[n][1] === v[0][1]) n++; out[id] = [v[0][0], v[0][1], n]; }
  return out;
}
// a Gallery skin nobody has checked yet whose name looks like one of the schools (the longest name wins: Georgia Tech, not Georgia)
export function looksLike(name, schools, hand) {
  const w = words(name); let best = null, len = 0;
  for (const s of schools) for (const k of [s.n.replace(/\s*\(.*\)/, ""), (hand[s.sid] || {}).st]) { const x = words(k); if (x.trim().length > 2 && w.includes(x) && x.length > len) { best = s.sid; len = x.length; } }
  return best;
}
export function build(sched, hand, days, gallery) {
  const H = homeParks(days), S = hand.schools || {}, G = new Map(gallery.map((k) => [k.id, k])), club = Object.fromEntries(sched.schools.map((s) => [s.sid, s.id || ""]));
  const skins = (hand.skins || []).filter((x) => G.has(x.id) && club[x.sid] !== undefined).map((x) => { const k = G.get(x.id); return { id: x.id, sid: x.sid, club: club[x.sid], park: Number(k.park), name: k.name, by: k.by || "", img: k.img, logos: x.logos ? 1 : 0 }; });
  const known = new Set((hand.skins || []).map((x) => x.id).concat(hand.no || []));
  const found = gallery.filter((k) => k.at && !known.has(k.id)).map((k) => ({ id: k.id, sid: looksLike(k.name, sched.schools, S), park: Number(k.park), name: k.name, by: k.by || "" })).filter((k) => k.sid);
  const homes = new Set(skins.map((k) => k.club).filter(Boolean));
  return {
    show: hand.show || {}, skins, found,
    games: sched.games.filter((g) => homes.has(g.h.id) && g.a.id).map((g) => [g.a.id, g.h.id, g.o, g.c, (g.r && g.r.g) || ""]),   // away club, home club, window, SmallBall game once known
    schools: sched.schools.map((s) => { const h = H[s.id], next = sched.games.filter((g) => g.h.sid === s.sid && !g.r).map((g) => g.o).sort((a, b) => a - b)[0]; return { n: s.n, sid: s.sid, conf: s.conf, club: s.id || "", st: (S[s.sid] || {}).st || "", city: (S[s.sid] || {}).city || "", park: h ? h[1] : 0, run: h ? h[2] : 0, next: next || 0 }; }),
  };
}
async function main() {
  const root = "docs/", out = root + "scl/parks.json", sched = readJ(root + "scl/schedule.json"), hand = readJ(root + "scl/stadiums.json");
  if (!sched || !hand) throw new Error("schedule.json or stadiums.json can't be read");
  let bot = null; try { const r = await fetch(BOT + "index.json", { signal: AbortSignal.timeout(20000) }); if (r.ok) bot = (await r.json()).skins; } catch (_) {}
  if (!Array.isArray(bot) || !bot.length) { console.log("The Gallery didn't answer. Keeping the last list."); return; }
  const gallery = bot.filter((k) => /^[a-z0-9-]{4,60}$/.test(k.id)).map((k) => ({ ...k, img: BOT + k.id + ".jpg" + (k.v ? "?v=" + k.v : "") }))
    .concat(((readJ(root + "skins/skins.json") || {}).skins || []).map((k) => ({ ...k, at: 0, img: SITE + encodeURIComponent(k.file) })));
  const days = fs.readdirSync(root + "realstats").filter((s) => /^\d+$/.test(s)).sort((a, b) => b - a).slice(0, 2).flatMap((s) => { const d = path.join(root, "realstats", s, "days"); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => readJ(path.join(d, f))) : []; });
  const text = JSON.stringify(build(sched, hand, days, gallery)).replace(/(\{"(?:n|id)":)/g, "\n$1") + "\n";
  if (fs.existsSync(out) && fs.readFileSync(out, "utf8") === text) { console.log("No change."); return; }
  fs.writeFileSync(out, text); const j = JSON.parse(text); console.log(`Saved: ${j.skins.length} skins, ${j.found.length} to check, ${j.schools.filter((s) => s.club && s.park).length} home parks.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
