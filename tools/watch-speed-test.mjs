// ⏩ Watch faster (club-kit/extension/watchspeed.js) on SmallBall's real game page and engine: every speed is measured
// against the clock, on a replay, on a live game watched from the start, at the live moment, after the live window ends,
// on a slow computer, and the way phones load it. No account and no real game: the page's own demo clubs are served back
// to it as a stand-in game.  usage: node tools/watch-speed-test.mjs [watchspeed.js]
// SmallBall's page and pictures are fetched once with curl into the temp folder (delete it to read the newest page).
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8"), src = fs.readFileSync(process.argv[2] || path.join(root, "club-kit/extension/watchspeed.js"), "utf8");
const TYPES = { ".json": "application/json", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let bad = 0, CARDS; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
async function open(q, game, { late, slow, down } = {}) {
  const c = await b.newContext({ viewport: { width: 1180, height: 760 } }), p = await c.newPage(); let n = 0;
  await p.route("**/*", async (x) => {
    const u = x.request().url(), U = new URL(u); if (/^(data|blob):/.test(u)) return x.continue();
    if (U.pathname === "/training") return x.fulfill({ contentType: "text/html", body: html });
    if (/^\/games\/\d+$/.test(U.pathname) && game) return ++n > 1 && n <= 1 + (down || 0) ? x.fulfill({ status: 500, body: "{}" }) : x.fulfill({ contentType: "application/json", body: JSON.stringify(game()) });
    if (/^\/(game|img|sprite|msgbar|audio|sounds?|fonts)/.test(U.pathname) && u.includes("smallball.com")) { try { return x.fulfill({ contentType: TYPES[path.extname(U.pathname)] || "application/octet-stream", path: get(u) }); } catch (_) {} }
    return x.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
  await p.addInitScript("try{localStorage.setItem('sbx-grown-nudge',String(Date.now()))}catch(_){}" + (slow ? ";(function f(){const t=performance.now();while(performance.now()-t<60);requestAnimationFrame(f)})();" : ""));
  if (!late) await p.addInitScript(src);
  await p.goto("https://play.smallball.com/training?" + q); await p.waitForFunction(() => window.smallball && document.body.dataset.mode === "watch", null, { timeout: 15000 });
  if (late) await p.addScriptTag({ content: src });
  await p.evaluate(() => { const w = document.createElement("div"); w.id = "sbx-wbar"; document.querySelector(".stage-wrap").after(w); w.append(document.getElementById("stage-ctl")); });   // the kit's bar under the game
  await p.waitForTimeout(2200); return p;
}
const LEN = 1750000;   // game ms, about how long the demo game runs
const mk = (ago) => { const fin = Date.now() - ago, lu = fin + 10000 + LEN / 1.6; return () => ({ game_id: 777, kind: "big", status: "final", seed: 5146, engine: "x", away_name: "Away", home_name: "Home", away_runs: 0, home_runs: 0, finished_at: new Date(fin).toISOString(), now: new Date().toISOString(), pregame_ms: 10000, live_until: new Date(lu).toISOString(), result: { live_ms: lu - fin, pregame_ms: 10000, innings: 9 }, rosters: { away: { cards: CARDS[0] }, home: { cards: CARDS[1] } } }); };
const press = (p, v) => p.evaluate((v) => document.querySelector(`#sc-speed [data-speed="${v}"]`).click(), v);
const rate = (p, ms = 2000) => p.evaluate(async (ms) => { const raf = () => new Promise((r) => requestAnimationFrame(r)); await raf(); await raf(); const e = smallball, t = performance.now(), c = e.clock; while (performance.now() - t < ms) await raf(); return +((e.clock - c) / (performance.now() - t) / 1.6).toFixed(1); }, ms);
const lit = (p) => p.evaluate(() => [...document.querySelectorAll('#sc-speed [aria-pressed="true"]')].map((x) => x.dataset.speed).join());
const say = (p) => p.evaluate(() => { const n = document.querySelector(".sbws-say"); if (!n) return ""; const r = n.getBoundingClientRect(), f = document.querySelector(".stage-wrap").getBoundingClientRect(); return (r.top >= f.bottom - 1 && r.height > 8 ? "" : "OFF: ") + n.textContent; });
const near = (x, v) => Math.abs(x - v) <= v * 0.15 + 0.1;
const each = async (p, name, list) => { for (const v of list) { await press(p, v); const r = await rate(p), l = await lit(p); ok(near(r, v) && l === String(v), `${name}: ${v}× plays at ${v}× and is the lit button`, [r, l]); } };
{ const p = await open("demo&watch=0"); CARDS = await p.evaluate(() => [0, 1].map((t) => Array.from({ length: 14 }, (_, i) => smallball.card(t, i)))); await p.context().close(); }
const DAY = 864e5, T = [
  async () => each(await open("watch=777&at=20000", mk(DAY)), "replay", [2, 3, 4, 5, 8, 2, 1]),
  async () => each(await open("watch=777&at=1", mk(310000)), "live game from the start", [2, 8, 3, 1]),
  async () => each(await open("watch=777&at=20000", mk(DAY), { late: 1 }), "phone, replay", [3, 8, 2, 1]),
  async () => { const p = await open("watch=777&at=20000", mk(DAY), { slow: 1 }); for (const v of [4, 8]) { await press(p, v); const r = await rate(p, 3000); ok(near(r, v), `slow computer: ${v}× plays at ${v}×`, r); } },
  async () => { const p = await open("watch=777&at=1", mk(10000 + LEN / 1.6 - 9000)); await press(p, 8); await p.waitForTimeout(9000); const r = await rate(p); ok(near(r, 8), "the live window ends while you're behind: 8× keeps going", r); await press(p, 3); const q = await rate(p); ok(near(q, 3), "and the other speeds still work", q); },
  async () => { const p = await open("watch=777", mk(310000)); await p.waitForTimeout(500); await press(p, 5); const r = await rate(p, 1500), s = await say(p), l = await lit(p); ok(r < 1.6 && l === "1", "at the live moment: stays 1×, 1× is lit", [r, l]); ok(/^🔴/.test(s), "and says why, under the game", s); },
  async () => { const p = await open("watch=777&at=1", mk(10000 + 60000)); await press(p, 8); await p.waitForTimeout(9500); const v = await p.evaluate(() => smallball.clock), s = await say(p); ok(v < 80000 * 1.6, "catching up never passes the live moment", v); ok(/Caught up/.test(s) || (await lit(p)) === "8", "then says so", s); },
  async () => { const p = await open("watch=777", mk(DAY)); ok((await p.evaluate(() => document.body.dataset.pregame)) === "1", "a finished game opens on the first-pitch card"); await press(p, 8); const r = await rate(p, 1500); ok(near(r, 8), "a faster speed starts the game right away", r); },
  async () => { const p = await open("watch=777&at=1", mk(310000), { late: 1, down: 2 }); await press(p, 8); await p.waitForTimeout(9000); const r = await rate(p); ok(near(r, 8), "phone, two failed reads of the game: 8× starts once it is read", r); },
];
let i = 0; await Promise.all([0, 1].map(async () => { while (i < T.length) { const n = i++; try { await T[n](); } catch (e) { ok(false, "case " + n + " " + String(e.message).slice(0, 200)); } } }));
await b.close(); console.log(bad ? bad + " FAILED" : "all ok"); process.exit(bad ? 1 : 0);
