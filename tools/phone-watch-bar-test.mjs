// 📱 The buttons under the game on a phone (#sbx-wbar): nothing sticks out past the bar, rows fill it edge to edge, no button's
// words are cut, buttons are big enough to tap. Runs a phone script on SmallBall's own demo page (fetched once with curl, no
// account, no real game).  usage: node tools/phone-watch-bar-test.mjs [phone script] [--pics=folder]
import { createRequire } from "module"; import { execFileSync } from "child_process";
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const args = process.argv.slice(2), pics = (args.find((a) => a.startsWith("--pics=")) || "").slice(7);
const kit = fs.readFileSync(args.find((a) => !a.startsWith("--")) || path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), "utf8");
const C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined || c ? "" : "  " + JSON.stringify(x))); if (!c) fail++; };
const SET = { "sbx-grumpy-ad": "1", "sbx-tour-v1": "1", "sbx-watch-tour-v1": "1", "sbx-xmas-2026": "1", "sbx-seen-version": "9.9.9", "sbx-bonly-nudge": "1", "sbx-bcam-nudge": "1", "sbx-grown-nudge": String(Date.now()), "sbx-bug-nudge": '{"done":1}' };
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function open(w, h, set = {}, live, CARDS) {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message));
  const LEN = 1750000, fin = Date.now() - (live ? 310000 : 864e5), lu = fin + 10000 + LEN / 1.6;
  await p.route("**/*", (r) => {
    const u = r.request().url(); if (/^(data|blob):/.test(u)) return r.continue(); const U = new URL(u);
    if (U.host !== "play.smallball.com") return r.fulfill({ status: 404, contentType: "application/json", body: "{}" });
    if (U.pathname === "/training") return r.fulfill({ contentType: "text/html", body: html });
    if (CARDS && U.pathname === "/games/777") return r.fulfill({ contentType: "application/json", body: JSON.stringify({ game_id: 777, kind: "big", status: "final", seed: 5146, engine: "x", away_name: "Away", home_name: "Home", away_runs: 0, home_runs: 0, finished_at: new Date(fin).toISOString(), now: new Date().toISOString(), pregame_ms: 10000, live_until: new Date(lu).toISOString(), result: { live_ms: lu - fin, pregame_ms: 10000, innings: 9 }, rosters: { away: { cards: CARDS[0] }, home: { cards: CARDS[1] } } }) });
    if (/\.(js|json|webp|png|jpg|woff2?|css|svg|mp3|ogg)$/.test(U.pathname)) { try { return r.fulfill({ path: get(U.origin + U.pathname) }); } catch (_) {} }
    return r.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
  await p.addInitScript((s) => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }, { ...SET, ...set });
  await p.goto("https://play.smallball.com/training?" + (CARDS ? "watch=777" : "demo&watch=0"), { waitUntil: "load" }); await p.addScriptTag({ content: kit });
  await p.waitForSelector("#sbx-wbar #sbx-bonly-grp button", { timeout: 20000 }); await p.waitForTimeout(3500); return p;
}
const look = () => {
  const vis = (e) => e.getClientRects().length > 0, bar = document.getElementById("sbx-wbar"), B = bar.getBoundingClientRect(), R = (e) => e.getBoundingClientRect();
  const top = [...bar.querySelectorAll("#stage-ctl > .sc-grp, #sbx-bonly-grp, .wb-view")].filter(vis), btn = [...bar.querySelectorAll("button")].filter(vis), rows = [];
  for (const e of top) { const r = R(e), y = r.top + r.height / 2; let q = rows.find((q) => Math.abs(q.y - y) < 8); if (!q) rows.push(q = { y, l: 1e9, r: 0, n: [] }); q.l = Math.min(q.l, r.left); q.r = Math.max(q.r, r.right); q.n.push(e.textContent.trim().slice(0, 40)); }
  return { bar: [B.left, B.right].map(Math.round), wide: document.documentElement.scrollWidth - innerWidth, rows: rows.sort((a, b) => a.y - b.y).map((q) => [Math.round(q.l), Math.round(q.r), ...q.n]),
    out: btn.filter((e) => R(e).right > B.right + 1 || R(e).left < B.left - 1).map((e) => e.textContent), cut: btn.filter((e) => e.scrollWidth > e.clientWidth + 1 || R(e).height > 48).map((e) => e.textContent), low: btn.filter((e) => R(e).height < 32).map((e) => [e.textContent, R(e).height]), h: Math.round(B.height) };
};
let CARDS; { const p = await open(393, 760); CARDS = await p.evaluate(() => [0, 1].map((t) => Array.from({ length: 14 }, (_, i) => smallball.card(t, i)))); await p.context().close(); }
const GU = { "sbx-grown": JSON.stringify({ on: 1, at: Date.now() }) }, T = [];
for (const w of [320, 360, 393, 430]) for (const [n, set, live] of [["plain replay", {}, 0], ["live, everything on", GU, 1]]) T.push([w, 780, n, set, live]);
T.push([852, 393, "sideways, live, everything on", GU, 1]);
let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < T.length) { const [w, h, n, set, live] = T[i++], t = w + " wide, " + n; try {
  const p = await open(w, h, set, live, CARDS), s = await p.evaluate(look);
  if (pics) { fs.mkdirSync(pics, { recursive: true }); await (await p.$("#sbx-wbar")).screenshot({ path: path.join(pics, w + (live ? "-live" : "-plain") + ".png") }); }
  const names = s.rows.flat().join(" "); ok(/1×2×3×4×5×8×/.test(names), t + ": the speeds are there", s.rows); ok(live ? /Spoil it/.test(names) && /From the start/.test(names) : !/Spoil it/.test(names), t + ": the right buttons are there", s.rows);
  ok(!s.out.length && s.wide <= 0, t + ": nothing sticks out past the bar", s); ok(!s.cut.length, t + ": no words cut or folded", s.cut);
  if (w < 600) { ok(s.rows.every((r) => Math.abs(r[0] - s.rows[0][0]) <= 1 && Math.abs(r[1] - s.rows[0][1]) <= 1), t + ": every row runs edge to edge", s.rows); ok(!s.low.length, t + ": big enough to tap", s.low); }
  console.log("       " + s.rows.length + " rows, " + s.h + " tall"); ok(!p.errs.length, t + ": no page errors", p.errs); await p.context().close();
} catch (e) { ok(false, t + " " + String(e.message).slice(0, 300)); } } }));
await b.close(); console.log(fail ? fail + " FAILED" : "all ok"); process.exit(fail ? 1 : 0);
