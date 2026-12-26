// ⭐ ProLeague "▶ Play as" and the fixtures table, on SmallBall's own page (saved copy) with made-up clubs.
//   - the fixtures table stays open when you have no game left to start, and stays folded if you fold it
//   - ▶ Play as lands on a card with that one game; the owner's press on its Play opens SmallBall's box for that fixture
//   - the kit never presses Play: no box opens and nothing is sent until the press
// usage: node tools/pl-play-test.mjs --page=<saved play.smallball.com main page> [--ext=<kit folder>] [--phone=<user.js>] [--pics=<folder>] [--new = with the new Games page on]
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url), arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").slice(k.length + 3);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw || !arg("page")) { console.error("needs playwright and --page="); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), phone = arg("phone"), pics = arg("pics"), PAGE = fs.readFileSync(arg("page"), "utf8");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const NM = { 101: "Sliders", 103: "Powder Pigs", 201: "Angry Birds", 202: "Turtles", 203: "Cuban Missiles", 204: "McBabys", 205: "Roughriders" };
const fx = (id, rd, a, h, st) => ({ fixture_id: id, round: rd, league_id: 1, league_name: "Junior", away_team_id: a, home_team_id: h, away_name: NM[a], home_name: NM[h], status: st === "done" ? "final" : "scheduled", game_id: st === "done" ? 9000 + id : null, away_runs: st === "done" ? 5 : null, home_runs: st === "done" ? 3 : null, live: false });
const FX = { 101: [fx(1, 1, 101, 201, "done"), fx(2, 2, 101, 202), fx(3, 3, 101, 203), fx(4, 4, 204, 101), fx(5, 5, 101, 205)], 103: [fx(11, 1, 103, 201, "done"), fx(12, 2, 202, 103), fx(13, 3, 203, 103)] };
const prof = (id) => ({ team_id: +id, name: NM[id] || "Club " + id, star10: 7, stars: 66, hat: 0, uni: 0, league_id: 1, league_name: "Junior", roster: [], record: [], history: [], parks: [], names_open: false, name_locks: 8191 });
const posts = [], previews = [], errs = [];
async function handle(r) {
  const q = r.request(), u = new URL(q.url()), P = u.pathname, J = (o) => r.fulfill({ contentType: "application/json", body: JSON.stringify(o) });
  if (/extension:$/.test(u.protocol)) return r.continue(); if (u.host !== "play.smallball.com") return r.abort();
  if (q.method() !== "GET") { posts.push(q.method() + " " + P); return J({}); }
  if (P === "/") return r.fulfill({ contentType: "text/html; charset=utf-8", body: PAGE });
  if (P === "/account/me") return J({ account: { account_id: 1, nick: "Tester", email_verified: true }, teams: [101, 103].map(prof) });
  if (P === "/season") return J({ season_no: 486, leagues: [{ league_id: 1, name: "Junior" }], season: {} });
  if (P === "/season/standings") return J({ rows: [101, 103, 201, 202, 203, 204, 205].map((id, i) => ({ team_id: id, name: NM[id], wins: 7 - i, losses: i, rank: i + 1, star10: 4 + (i % 5) })) });
  if (P === "/games/preview") { previews.push(u.search); return J({ ok: false }); }
  if (P === "/games") return J([]);
  const m = P.match(/^\/teams\/(\d+)\/(profile|fixtures)/); if (m) return J(m[2] === "profile" ? prof(m[1]) : FX[m[1]] || []);
  if (/\.\w+$/.test(P)) return r.fulfill({ status: 404, body: "" });
  return J({ rows: [] });
}
const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckplay-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: phone ? { width: 390, height: 844 } : { width: 1380, height: 900 }, ...(phone ? { isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" } : {}), args: phone ? ["--no-sandbox"] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
await ctx.route("**/*", handle);
await ctx.addInitScript((process_new) => { try { if (localStorage.getItem("t-init")) return; localStorage.setItem("t-init", "1"); for (const [k, v] of Object.entries({ "sbx-tour-v1": "1", "sbx-seen-version": "9.99.999", "sb.team": "103", "sbx-starstyle-at": String(Date.now()), "sbx-features": JSON.stringify({ wnpop: false, tnpromo: false, chnudge: false, cfbpop: false, xmas: false, ...(process_new ? { newgm: true, newlg: true } : {}) }) })) localStorage.setItem(k, v); } catch (_) {} }, process.argv.includes("--new"));
const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (c) => { if (/Club Kit\]/.test(c.text())) errs.push(c.text()); });
const open = async (h) => { await p.goto("about:blank"); await p.goto("https://play.smallball.com/" + h); if (phone) await p.addScriptTag({ content: fs.readFileSync(phone, "utf8") }); await p.waitForTimeout(6000); };
const clean = () => p.evaluate(() => document.querySelectorAll("#sbx-modal,#sbx-pop,#sbx-pops,[id^=sbx-tn]").forEach((e) => e.remove()));
const shot = async (n) => { if (pics) { fs.mkdirSync(pics, { recursive: true }); await clean(); await p.screenshot({ path: path.join(pics, n + ".png") }); } };
const sec = (k) => p.evaluate((k) => document.querySelector('#sbx-gsec [data-gsec="' + k + '"]')?.click(), k);
const table = () => p.evaluate(() => { const d = document.querySelector("main .gp-fix"); return d && { open: d.open, rows: [...d.querySelectorAll("tr")].filter((r) => r.getClientRects().length).length, seen: !!d.getClientRects().length }; });
const card = () => p.evaluate(() => { const e = document.getElementById("sbx-plgo"), b = e && e.querySelector("[data-play]"), r = b && b.getBoundingClientRect(); return e && { txt: e.innerText, fid: b && b.dataset.fixture, inView: !!r && r.top >= 0 && r.bottom <= innerHeight && r.width > 0, wide: document.documentElement.scrollWidth > innerWidth + 1 }; });
const box = () => p.evaluate(() => { const d = document.querySelector("#dlg.on"); return d && d.textContent; }), who = () => p.evaluate(() => document.getElementById("who-team").value);

await open("#/games"); await sec("pro"); await p.waitForTimeout(800);
let t = await table(); ok(t && t.open && t.rows >= 4 && t.seen, "no game left to start: the fixtures table is still open", t); await shot("1-table-open");
await p.evaluate(() => document.querySelector("main .gp-fix summary").click()); await p.waitForTimeout(1500);
t = await table(); ok(t && !t.open, "fold it yourself and it stays folded", t);
ok(!(await card()), "no game card unless you pressed ▶ Play as");

await open("#/plhq/all"); await p.waitForTimeout(1500);
const go = '[data-pqgo="101:3"]'; ok(await p.evaluate((s) => !!document.querySelector(s), go), "HQ lists the third game to start");
await clean(); await p.evaluate((s) => document.querySelector(s).click(), go); await p.waitForTimeout(3500);
let c = await card(); ok(/#\/games$/.test(p.url()) && (await who()) === "101", "▶ Play as: right club, Games page", [p.url(), await who()]);
ok(c && c.fid === "3" && /Sliders/.test(c.txt) && /Cuban Missiles/.test(c.txt) && c.inView && !c.wide, "one card: your club at that opponent, Play in view (not the next game in line)", c); await shot("2-game-card");
ok(!(await box()) && !posts.some((x) => /games/.test(x)) && !previews.length, "nothing is pressed or sent by the kit", [posts, previews]);
await clean(); await p.click("#sbx-plgo [data-play]"); await p.waitForTimeout(700);
const b = await box(); ok(b && /ProLeague/i.test(b) && /Cuban Missiles/i.test(b) && previews.length === 1 && /fixture=3(&|$)/.test(previews[0]) && /kind=pro/.test(previews[0]), "your press opens SmallBall's box for that exact fixture", [b && b.slice(0, 200), previews]);
ok(!(await p.evaluate(() => document.getElementById("dlg-human").checked)) && !posts.some((x) => /games/.test(x)), "I am human is left for you; no game was asked for", posts); await shot("3-smallball-box");
await p.evaluate(() => document.getElementById("dlg-no").click());
await p.evaluate(() => document.querySelector("#sbx-plgo [data-pgx]").click()); await p.waitForTimeout(700); t = await table();
ok(!(await card()) && t.open, "✕ closes the card and the full table is there", t);

// from the ⚡ due bar while already on the Games page, then switching club puts the card away
if (await p.evaluate(() => { const a = document.querySelector("#sbx-gdue [data-pqgo]"); if (a) a.click(); return !!a; })) { await p.waitForTimeout(2500); c = await card(); ok(c && c.fid === "2", "⚡ Game due bar: same card", c); }
else ok(false, "⚡ Game due bar has a ProLeague row");
await p.evaluate(() => { const s = document.getElementById("who-team"); s.value = "103"; s.dispatchEvent(new Event("change", { bubbles: true })); }); await p.waitForTimeout(3500);
ok(!(await card()), "switching club puts the card away");
// "▶ you start" on the Opponents tab
await p.evaluate(() => { localStorage.setItem("sbx-plhq-tab", "opp"); }); await open("#/plhq/101"); await clean();
await p.evaluate(() => document.querySelector('.pq-fxc [data-pqgo="101:5"]')?.click()); await p.waitForTimeout(3500); c = await card();
ok(c && c.fid === "5" && /Roughriders/.test(c.txt), "Opponents tab: ▶ you start goes to that game", c);
// a game SmallBall offers no Play for (already started)
FX[101][1] = fx(2, 2, 101, 202, "done"); await p.evaluate(() => { location.hash = "#/plhq/101"; }); await p.waitForTimeout(2500);
await p.evaluate(() => { const a = document.querySelector('.pq-fxc [data-pqgo="101:2"]'); a && a.click(); }); await p.waitForTimeout(11000); c = await card();
ok(c && !c.fid && /isn't offering Play/.test(c.txt), "already started: it says so and shows no Play", c);
ok(!errs.length, "no page errors", errs); await ctx.close(); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
