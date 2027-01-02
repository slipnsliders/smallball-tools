// 🎓 The kit's tours on SmallBall's own page (saved copy) with made-up clubs: "Show me how to play" in Pro League HQ, and the Club Kit tour,
// both with the Driver.js spotlight (tour-lib.js). Checks each step lights the right thing, the card stays on the screen and off the button, and nothing is played.
// usage: node tools/tour-test.mjs --page=<saved play.smallball.com main page> [--ext=<kit folder>] [--phone=<user.js>] [--pics=<folder>]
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

const T = () => p.evaluate(() => { const e = document.getElementById("sbx-tour"); if (!e) return null; const r = e.getBoundingClientRect(), a = document.querySelector(".driver-active-element"), b = a && a.id !== "driver-dummy-element" && a.getBoundingClientRect();
  return { t: e.querySelector("b").textContent, n: (e.textContent.match(/(\d+) \/ (\d+)/) || []).slice(1).map(Number), top: [[.5, .08], [.1, .95], [.9, .95]].every(([x, y]) => { const q = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !!q && (e.contains(q) || q.contains(e)); }), in: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, lit: b && b.width ? (a.id ? "#" + a.id : "." + [...a.classList].filter((c) => !/^driver/.test(c)).join(".")) : "",
    seen: !b || (b.bottom > 0 && b.top < innerHeight), over: !!b && b.height < 200 && r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1, wide: document.documentElement.scrollWidth > innerWidth + 1 }; });
const next = async () => { await p.click("#sbx-tour [data-next]"); await p.waitForTimeout(900); }, sends = () => posts.filter((x) => /games/.test(x)).length + previews.length;

await open("#/plhq/101"); await clean(); await p.click("[data-pqtour]"); await p.waitForTimeout(700);
let s = await T(), seen = [], n = s && s.n[1]; ok(s && /Playing a Pro League game/.test(s.t) && s.in && !s.lit, "🎓 opens with how it works", s); await shot("pl-1");
for (let i = 2; s && i <= n; i++) { await next(); if (i === n) await p.waitForTimeout(3000); s = await T(); if (!s) break; seen.push(s.lit); ok(s.n[0] === i && s.in && s.top && s.seen && !s.over && s.lit && !s.wide, i + "/" + n + " " + s.t + " → " + s.lit, s); await shot("pl-" + i);
  if (i === 4) { await p.evaluate(() => { const e = document.getElementById("sbx-hpage"); e.dataset.h = ""; e.innerHTML = e.innerHTML; }); await p.waitForTimeout(600); s = await T(); ok(s.lit, "the page redraws under it: still lit", s); } }
ok(n === 9 && /pq-chips/.test(seen[0]) && /pq-sum/.test(seen[1]) && /mine/.test(seen[2]) && /theirs/.test(seen[3]) && /pq-sc/.test(seen[4]) && /pq-tabs/.test(seen[5]) && /pq-go/.test(seen[6]) && seen[7] === "#sbx-plgo", "each step lights its own spot", seen);
ok((await who()) === "101" && /#\/games$/.test(p.url()) && !sends() && !(await box()), "Take me there: right club, Games page, nothing played", [posts, previews]);
await p.click("#sbx-plgo [data-play]"); await p.waitForTimeout(700); ok(!(await T()) && /Official/i.test((await box()) || ""), "your own press on Play ends the tour and opens SmallBall's box", await box());
ok(!(await p.evaluate(() => document.querySelector(".driver-overlay, .driver-popover, .driver-active"))), "no dimming left behind"); await p.evaluate(() => document.getElementById("dlg-no").click()); posts.length = previews.length = 0;

await open("#/plhq/103"); await clean(); await p.click("[data-pqtour]"); await p.waitForTimeout(600); s = await T(); ok(s && s.n[1] === 6, "a club with nothing to start gets a shorter one", s);
await p.mouse.click(5, 5).catch(() => {}); ok(!!(await T()), "a stray click doesn't close it"); await p.keyboard.press("Escape"); await p.waitForTimeout(300); ok(!(await T()) && !(await p.$(".driver-overlay")), "Esc closes it");

// the Club Kit tour itself
await open("#/"); await clean(); await p.evaluate(() => sessionStorage.setItem("sbx-tour-at", JSON.stringify({ i: 0, at: Date.now() }))); await p.reload(); if (phone) await p.addScriptTag({ content: fs.readFileSync(phone, "utf8") }); await p.waitForFunction(() => document.getElementById("sbx-tour"), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(600);
s = await T(); n = s && s.n[1]; ok(s && /Welcome/.test(s.t) && s.in, "Club Kit tour opens", s); const lit = [];
for (let i = 2; s && i <= n; i++) { await p.click("#sbx-tour [data-next]"); await p.waitForTimeout(2600); s = await T(); if (!s) break; lit.push(s.n[0] + ":" + (s.lit || "-")); if (!s.in || !s.top || s.wide || s.over) ok(false, "step " + i + " " + s.t, s); if ([2, 3, 5, n].includes(i)) await shot("kit-" + i); }
ok(s && s.n[0] === n && lit.filter((x) => !/-$/.test(x)).length >= (phone ? 1 : 3), "every step fits the screen; lit: " + lit.join(" ")); await p.click("#sbx-tour [data-skip]:last-child"); ok(!(await T()), "Done closes it");
ok(!sends(), "nothing played or sent"); ok(!errs.length, "no page errors", errs); await ctx.close(); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
