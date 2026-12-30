// 🎬 Plays to watch robot (Benton, Dec 29, 2026: "How do we keep the plays dashboard constantly updating?"). Finds the wildest
// new games in Real Stats' day files (Drama score), has SmallBall's own watch page run each one through (scripts/plays-read.js),
// picks the best late plays, writes them up from the play list (scripts/plays-words.mjs), opens each link the way a visitor
// would to be sure it lands before the play, takes a picture, and adds them to docs/plays/fresh.js for smallball.club/plays/.
// No login, read-only on SmallBall, facts only. The 56 hand-picked plays in docs/plays/plays.js are never touched.
//   node scripts/plays.mjs          Test: node tools/plays-test.mjs
import fs from "node:fs"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import { drama } from "../docs/realstats/stats.mjs"; import { pick, gems, words, cleanName, clubName, manName } from "./plays-words.mjs"; import { buildShow, compact } from "./plays-show.mjs";
const P = (f) => fileURLToPath(new URL("../" + f, import.meta.url));
const J = (f, d) => { try { return JSON.parse(fs.readFileSync(P(f), "utf8")); } catch { return d; } };
export const MIN_DRAMA = 14, MIN_PTS = 75, READ = 10, ADD = 3, DAY = 8, GEMS = 2 /* great catches a run */, GEM_DAY = 4, KEEP = 14 /* days */, LEAD = 25000;
const FILE = "docs/plays/fresh.js", SEEN = "docs/plays/seen.json", SHOW = "docs/plays/show.json", BOXES = "docs/plays/boxes.json";

export const eastern = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
export const back = (day, n) => new Date(Date.parse(day + "T12:00Z") - n * 864e5).toISOString().slice(0, 10);
export const loadFresh = (txt) => { const m = /window\.FRESH=(\{[\s\S]*\});\s*$/.exec(txt || ""); return m ? JSON.parse(m[1]) : { games: [] }; };
// newest games first by Drama score: not read before, not hand-picked, names fit to say on camera
export function choose(games, seen, taken) {
  return games.filter((g) => !seen[g.id] && !taken.has(g.id) && g.a && g.h && cleanName(clubName(g.a.n), clubName(g.h.n), g.a.n, g.h.n)).map((g) => ({ g, d: drama(g) })).filter((x) => x.d && x.d.pts >= MIN_DRAMA).sort((a, b) => b.d.pts - a.d.pts);
}

async function main() {
  const today = eastern(), root = "docs/realstats", season = fs.readdirSync(P(root)).filter((x) => /^\d+$/.test(x)).map(Number).sort((a, b) => b - a)[0];
  const games = []; for (const s of [season, season - 1]) for (let i = 0; i < 3; i++) for (const g of J(`${root}/${s}/days/${back(today, i)}.json`, {}).games || []) games.push({ ...g, day: eastern(Date.parse(g.at)) });
  const fresh = loadFresh(fs.existsSync(P(FILE)) ? fs.readFileSync(P(FILE), "utf8") : ""), seen = J(SEEN, {});
  const hand = new Set([...fs.readFileSync(P("docs/plays/plays.js"), "utf8").matchAll(/"g":(\d+),"tm"/g)].map((m) => +m[1]));
  const before = JSON.stringify(fresh.games);
  fresh.games = fresh.games.filter((g) => g.add >= back(today, KEEP)); for (const k in seen) if (seen[k] < back(today, 6)) delete seen[k];
  const isGem = (x) => x.tags.includes("glove"), added0 = fresh.games.filter((g) => g.add === today).flatMap((g) => g.p), todays = added0.filter((x) => !isGem(x)).length, gemRoom = Math.min(GEMS, GEM_DAY - added0.filter(isGem).length), room = Math.min(ADD, DAY - todays), full = (c) => fresh.games.filter((x) => x.add === today && (x.c || []).includes(c)).length >= 2 /* a mix of clubs */, list = choose(games, seen, hand).filter(({ g }) => !full(g.a.t) && !full(g.h.t));
  console.log(`${games.length} games, ${list.length} wild ones not read yet, room for ${room} more plays today`);
  if ((room > 0 || gemRoom > 0) && list.length) {
    let pw; for (const p of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
    if (!pw) throw new Error("playwright-core not found");
    const b = await pw.chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"] });
    let read = 0; const found = [], glove = [];
    try {
      for (const { g, d } of list.slice(0, READ)) {
        const p = await b.newPage({ viewport: { width: 900, height: 600 } });
        try {
          await p.addInitScript({ path: P("scripts/plays-read.js") }); await p.goto(`https://play.smallball.com/training?watch=${g.id}&at=999999999`);
          await p.waitForFunction(() => window.__plays, null, { timeout: 40000 }); const r = await p.evaluate(() => window.__plays); read++;
          if (r.sc[0] !== g.a.r || r.sc[1] !== g.h.r) { console.log(g.id, "the score read doesn't match the box score, skipped"); seen[g.id] = today; continue; }
          const fit = (x) => cleanName(x.bat, x.pit, x.who || "xx") && [x.bat, x.pit, x.who || "xx"].every((n) => manName(n).length > 1);
          const best = pick(r).find((x) => x.pts >= MIN_PTS && fit(x)), gem = gems(r).filter(fit).sort((a, b) => b.pts - a.pts)[0]; if (gem) glove.push({ g, d, p: gem }); if (best) found.push({ g, d, p: best }); else if (!gem) seen[g.id] = today;
        } catch (e) { console.log(g.id, "couldn't read:", String(e.message).split("\n")[0]); } finally { await p.close(); }
      }
      if (!read) throw new Error("SmallBall's watch page couldn't be read for any game");
      const inUse = new Set(fresh.games.map((g) => g.g)), add = async (g, d, p) => {   // a checked play goes on the page
        const id = `g${g.id}-${p.pc}`, w = words(p, [g.a.n, g.h.n], used); seen[g.id] = today;
        try { await land(b, g.id, p, id); } catch (e) { console.log(id, "link check failed:", String(e.message).split("\n")[0]); return false; }
        used.add(w.t); inUse.add(g.id); fresh.games.unshift({ g: g.id, tm: [clubName(g.a.n), clubName(g.h.n)], c: [g.a.t, g.h.t], drama: d.pts, day: g.day, add: today, p: [{ id, at: p.at - LEAD, ...w }] });
        console.log(`+ ${id} ${w.t} | ${w.after}`); return true;
      };
      const used = new Set(fresh.games.flatMap((g) => g.p.map((x) => x.t))), many = {}; let added = 0;
      for (const { g, d, p } of found.sort((a, b) => b.p.pts + b.d.pts - a.p.pts - a.d.pts)) {
        if (added >= room) break;   // the rest stay unread, so a later run today or tomorrow can still use them
        const clubs = [g.a.t, g.h.t]; if (clubs.some((c) => many[c])) continue;
        if (await add(g, d, p)) { clubs.forEach((c) => (many[c] = 1)); added++; }
      }
      let got = 0; for (const { g, d, p } of glove.sort((a, b) => b.p.pts - a.p.pts)) { if (got >= gemRoom) break; if (!inUse.has(g.id) && await add(g, d, p)) got++; }
      console.log(`Read ${read} games, added ${added} plays and ${got} great catches`);
    } finally { await b.close(); }
  }
  fresh.games.sort((a, b) => (a.add < b.add ? 1 : a.add > b.add ? -1 : b.p[0].h - a.p[0].h || b.drama - a.drama));
  const keep = new Set(fresh.games.flatMap((g) => g.p.map((x) => x.id + ".jpg"))); for (const f of fs.readdirSync(P("docs/plays/pics"))) if (/^g\d+-\d+\.jpg$/.test(f) && !keep.has(f)) fs.unlinkSync(P("docs/plays/pics/" + f));
  if (JSON.stringify(fresh.games) !== before || !fs.existsSync(P(FILE))) fs.writeFileSync(P(FILE), "// Written by the Plays to watch robot (scripts/plays.mjs). Don't hand-edit.\nwindow.FRESH=" + JSON.stringify({ at: new Date().toISOString(), games: fresh.games }).replace(/\},\{"g"/g, '},\n{"g"') + ";\n");
  fs.writeFileSync(P(SEEN), JSON.stringify(seen) + "\n");
  // the show at the top of the page: game of the day, stat lines, wild games, numbers; and box scores for every game on the page
  const pool = {}; for (const s of [season - 1, season]) { const dir = `${root}/${s}/days`; if (fs.existsSync(P(dir))) for (const f of fs.readdirSync(P(dir))) for (const g of J(`${dir}/${f}`, {}).games || []) pool[g.id] = g; }
  const show = buildShow(Object.values(pool), fresh.games), ids = new Set([...hand, ...fresh.games.map((g) => g.g), ...show.ids]);
  if (JSON.stringify({ ...J(SHOW, {}), at: 0 }) !== JSON.stringify({ ...show, at: 0 })) fs.writeFileSync(P(SHOW), JSON.stringify(show) + "\n");
  const boxes = {}; for (const id of [...ids].sort((a, b) => a - b)) if (pool[id]) boxes[id] = compact(pool[id]);
  fs.writeFileSync(P(BOXES), JSON.stringify(boxes).replace(/,"(\d+)":\{"at"/g, ',\n"$1":{"at"') + "\n");
  console.log(`Show: ${show.top ? show.top.tm.join(" at ") + ", Drama " + show.top.drama : "nothing yet"}; ${Object.keys(boxes).length} box scores`);
}

// Opens the link like a visitor: it must start before this pitch with the score as written. Then a second look, at the pitch, for the picture.
async function land(b, gid, p, id) {
  const open = async (at) => { const q = await b.newPage({ viewport: { width: 1000, height: 1100 } }); await q.goto(`https://play.smallball.com/training?watch=${gid}&at=${at}`); await q.waitForFunction(() => window.smallball && smallball.mode === "watch" && smallball.clock > 1e5, null, { timeout: 40000 }); return q; };
  let q = await open(p.at - LEAD); const s = await q.evaluate(() => ({ pc: smallball.pitchCount, c: smallball.clock })); await q.close();
  if (s.pc >= p.pc || p.at - s.c < 8000) throw new Error(`starts too late (pitch ${s.pc} of ${p.pc}, ${Math.round((p.at - s.c) / 1000)} s before)`);
  q = await open(p.at - 1500);
  try {
    await q.waitForFunction((pc) => smallball.pitchCount >= pc, p.pc, { timeout: 30000, polling: 50 });
    const box = await q.evaluate(() => { const r = document.getElementById("stage").getBoundingClientRect(), w = Math.min(r.width * 0.72, 720); return { x: r.x + (r.width - w) / 2, y: Math.min(r.bottom, innerHeight) - w * 0.5 - r.height * 0.03, width: w, height: w * 0.48 }; });
    const sc = await q.evaluate(() => smallball.score.slice(0, 2).map(Number)); if (sc.join() !== p.s0.join()) throw new Error(`score is ${sc.join("-")}, not ${p.s0.join("-")}`);
    const buf = await q.screenshot({ clip: box, type: "jpeg", quality: 62 }); if (buf.length < 6000) throw new Error("blank picture"); fs.writeFileSync(P(`docs/plays/pics/${id}.jpg`), buf);
  } finally { await q.close(); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) main().catch((e) => { console.error(e.message); process.exit(1); });
