// 🌍 Challenges and Achievements check: loads the Club Kit on a stand-in SmallBall page and checks #/challenges (the map, stamps,
// tour board, club and player achievements, extra goals), the door, quick link and box on the 2005 Leagues page, and the switch.
// SmallBall's answers are saved copies of its public pages, read once from play.smallball.com (--live DIR keeps them there).
// usage: node tools/challenges-page-test.mjs [--live DIR] [--shots DIR]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { execFile } from "child_process";
const arg = (k) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : ""; };
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), ext = path.join(root, "club-kit/extension"), live = arg("live") || fs.mkdtempSync(path.join(os.tmpdir(), "ckca-l-")), shots = arg("shots");
fs.mkdirSync(live, { recursive: true }); if (shots) fs.mkdirSync(shots, { recursive: true });
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const ME = 1424, MEN = [1590151, 1590145, 1590146, 1590147];   // The Astral Minds, with four 84 Tigers standing in for its squad (rosters need a login)
const curl = (p) => new Promise((r) => { const f = path.join(live, encodeURIComponent(p)); fs.existsSync(f) ? r(f) : execFile("curl", ["-sf", "-m", "20", "-o", f, "https://play.smallball.com" + p], () => r(f)); });
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>SmallBall</title></head><body><header class="top"><nav id="nav"><a href="#/">Home</a><a href="#/season">Season</a><a href="#/shop">Shop</a></nav>
<select id="who-team"><option value="${ME}">The Astral Minds</option><option value="8897">Slip's club</option></select></header><main id="view" class="wrap"><h1>SmallBall</h1></main></body></html>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ckca-")), ctx = await pw.chromium.launchPersistentContext(dir, { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1300, height: 1000 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
let down = false, wrote = 0;
await ctx.route("**/*", async (r) => {
  const u = new URL(r.request().url()), j = (d, s) => r.fulfill({ status: s || 200, contentType: "application/json", body: JSON.stringify(d) });
  if (u.protocol === "chrome-extension:") return r.continue();
  if (u.host === "raw.githubusercontent.com") { const f = path.join(root, (u.pathname.match(/\/main\/(docs\/challenges\/.+)$/) || [])[1] || "none"); return fs.existsSync(f) ? r.fulfill({ path: f, contentType: "application/json" }) : r.fulfill({ status: 404, body: "" }); }
  if (/assets\/y05\/[\w.]+$/.test(u.pathname)) { const f = path.join(root, "docs/assets/y05", path.basename(u.pathname)); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" }); }
  if (u.host !== "play.smallball.com") return r.abort();
  if (r.request().method() !== "GET") { wrote++; return j({}); }
  if (/^\/teams\/\d+\/profile$/.test(u.pathname)) return j({ name: "Club", stars: 53, star10: 6, roster: MEN.map((id, i) => ({ slot: i, player_id: id, name: "Man " + i, overall: 8 })) });
  if (/^\/(teams\/\d+\/achievements|players\/\d+\/profile|world\/\w\w|img\/awards\/.+|img\/.+\.(jpg|gif|png))$/.test(u.pathname)) { if (down) return r.fulfill({ status: 503, body: "" }); const f = await curl(u.pathname); return fs.existsSync(f) ? r.fulfill({ path: f, contentType: /img/.test(u.pathname) ? "image/png" : "application/json" }) : r.fulfill({ status: 404, body: "" }); }
  if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: PAGE });
  return j({});
});
const errs = [], p = await ctx.newPage(), P = "#sbx-hpage", wait = (ms) => p.waitForTimeout(ms), text = () => p.innerText(P), tab = async (k) => { await p.click(P + ` [data-ca="tab:${k}"]`); await wait(300); };
p.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
const shot = async (n) => { if (!shots) return; const st = await p.addStyleTag({ content: "body > [id^=sbx-]{display:none!important}" }); await p.screenshot({ path: path.join(shots, n + ".jpg"), fullPage: true, type: "jpeg", quality: 80 }); await st.evaluate((e) => e.remove()); };
const fits = (s) => p.evaluate((q) => { const e = document.querySelector(q); return e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth + 1; }, s);
const set = (o) => p.evaluate((o) => { const f = Object.assign(JSON.parse(localStorage.getItem("sbx-features") || "{}"), o); localStorage.setItem("sbx-features", JSON.stringify(f)); }, o);
await p.goto("https://play.smallball.com/"); await p.evaluate(() => { for (const [k, v] of Object.entries({ "sbx-tour-v1": "1", "sbx-start": "sb", "sbx-tnpromo-at": String(Date.now()) })) localStorage.setItem(k, v); }); await set({ mystart: false, xmas: false });
await p.goto("https://play.smallball.com/#/challenges"); await p.reload(); await p.waitForSelector(P + " .ca-map", { timeout: 20000 }); await wait(1500);
let t = await text();
ok(/Challenges and Achievements/i.test(t) && await p.evaluate(() => document.querySelector("main > h1").style.display === "none"), "the page opens in place of SmallBall's own");
const A = JSON.parse(fs.readFileSync(path.join(live, encodeURIComponent(`/teams/${ME}/achievements`)), "utf8")), won = A.countries.filter((c) => c.wins).length, seen = A.countries.filter((c) => c.games && !c.wins).length;
ok(won === A.stats.countries_won && new RegExp(`Stamps \\(${won}\\)`, "i").test(t) && new RegExp(`Still to visit \\(${A.countries.length - won - seen}\\)`, "i").test(t), "stamps and what's left are SmallBall's own counts", won);
ok(seen > 0 && new RegExp(`Visited, no win yet \\(${seen}\\)`, "i").test(t) && (await p.$$(P + " .ca-map .ca-v")).length === seen, "a country played but not beaten is visited", seen);
ok((await p.$$(P + " .ca-map .ca-g")).length > 3 && (await p.$$(P + " .ca-map .ca-o")).length > 40, "gold, beaten and still-to-visit countries on the map");
const g = await p.$eval(P + " .ca-tiles .ca-gs", (b) => b.dataset.ca); await p.click(P + ` .ca-tiles [data-ca="${g}"]`); await p.waitForSelector(P + " .ca-clubs", { timeout: 15000 }); t = await p.innerText(P + ' [data-cabox="land"]');
ok(/Gold stamp, \w+ \d+/.test(t) && /Clubs from here/.test(t) && !/Loading/.test(t), "tapping a stamp tells its story and who plays there", t.slice(0, 200)); await shot("tour");
t = await p.innerText(P + ' [data-cabox="next"]').catch(() => ""); ok(/Beat /.test(t) && (await p.$$(P + ' [data-cabox="next"] .ca-card')).length === 4 && (await p.$$(P + ' [data-cabox="next"] a[href*="sbx_as=' + ME + '#/team/"]')).length === 4, "four next stops, each with a club to beat", t.slice(0, 200));
await tab("board"); t = await text(); ok(/The Razors/.test(t) && (await p.$$eval(P + " table", (L) => L[0].querySelectorAll("tbody tr").length)) === 25, "the leaderboard: 25 clubs, then Show all"); ok(/Around the World leaderboard/i.test(t) && /Visited\s+Beaten/i.test(t) && await p.$eval(P + " table tbody tr td", (c) => c.innerText.trim()) === "1", "it leads the tab, with ranks, visited and beaten"); ok(/Your clubs/i.test(t), "your own clubs beside it"); ok(/Together/i.test(t) && /Nobody has won here yet/i.test(t) && /no finish date/.test(t) && (await p.$$(P + ' [data-cabox="us"] .ca-tiles div')).length > 2, "what everyone has done together sits beside it"); await shot("board");
await p.click(P + ' [data-ca^="sort:board:5"]'); await wait(200); const up = await p.$$eval(P + ' [data-ca^="club:"]', (L) => L.length); await p.click(P + ' [data-ca^="sort:board:2"]'); await wait(200); const az = await p.$$eval(P + " table:first-of-type tbody tr td:nth-child(3)", (L) => L.map((x) => x.innerText).slice(0, 25)); ok(up >= 25 && az.join() === az.slice().sort((a, b) => a.localeCompare(b)).join(), "every column sorts", az.slice(0, 4));
await p.click(P + ' [data-ca="all"]'); await wait(300); ok((await p.$$(P + " table:first-of-type tbody tr")).length > 100, "Show all"); await p.click(P + ' [data-ca="club:577388"]'); await wait(2000); ok(/577388/.test(await p.evaluate(() => location.hash)) && /The Razors/.test(await p.$eval("#ca-club", (s) => s.selectedOptions[0].textContent)) && new RegExp("Still to visit").test(await text()), "a club on the board opens its map");
await p.selectOption("#ca-club", String(ME)); await p.evaluate(() => document.activeElement.blur()); await wait(800); ok(await p.$eval("#ca-club", (s) => s.value) === String(ME), "the club list switches clubs");
await tab("club"); t = await text(); ok(/Up next/i.test(t) && /earned of/.test(t) && (await p.$$(P + " details")).length === A.groups.length, "club achievements, grouped the way SmallBall groups them"); const n0 = await p.$$eval(P + " .ca-card", (L) => L.length); ok(n0 > 30, "every achievement has a card", n0);
await p.click(P + ' [data-caopen="stadiums"] summary'); await wait(200); ok(/Next medal at|Top medal/.test(await p.innerText(P + ' [data-caopen="stadiums"]')), "the stadium wall"); await shot("club");
await tab("men"); await wait(2500); t = await text(); ok(/earned by 4 players/.test(t) && /Closest calls/i.test(t) && /Who has what/i.test(t), "player achievements", t.slice(0, 300)); await p.click(P + ` [data-cabox] table [data-ca="man:${MEN[2]}"], ${P} table [data-ca="man:${MEN[2]}"]`); await wait(500); ok(/Petry/.test(await p.innerText(P + ' [data-cabox="man"] h3')), "tapping a player shows him"); await shot("men");
await tab("extra"); t = await text(); ok(/A to Z/.test(t) && /Star ladder/.test(t) && /Walk-off/.test(t) && /clubs have it/.test(t), "the extra goals"); await shot("extra");
for (const w of [800, 390]) { await p.setViewportSize({ width: w, height: 850 }); for (const k of ["tour", "board", "club", "men", "extra"]) { await tab(k); if (!(await fits(P))) ok(false, "nothing runs off the side at " + w + ", " + k); if (w === 390 && /tour|men/.test(k)) await shot("phone-" + k); } ok(true, "all five tabs at " + w + " px"); }
await p.setViewportSize({ width: 1300, height: 1000 });
await p.evaluate(() => { location.hash = "#/"; }); await wait(900); ok(!(await p.$(P)) && await p.evaluate(() => document.querySelector("main > h1").style.display !== "none"), "leaving puts SmallBall's page back");
await set({ team05: true }); await p.goto("https://play.smallball.com/#/season"); await p.reload(); await wait(4000);
ok(await p.$('#sbx-y05p .y5-door[href="#/challenges"]') && await p.$('#sbx-y05p a.y5-q[href="#/challenges"]'), "the purple door and the quick link on the 2005 Leagues page");
ok(/The Razors/.test(await p.innerText('#sbx-y05p [data-y5box="tour"]').catch(() => "")), "the Around the World box"); ok(await fits("#sbx-y05p"), "the Leagues page still fits"); await shot("leagues");
for (const w of [800, 390]) { await p.setViewportSize({ width: w, height: 850 }); await wait(300); ok(await fits("#sbx-y05p"), "the Leagues page fits at " + w); } await p.setViewportSize({ width: 1300, height: 1000 });
// a page of the player's own, saved before the leaderboard box came and without the doors: it gets the box once and the purple button
await p.evaluate(() => localStorage.setItem("sbx-y05", JSON.stringify({ leagues: { v: 2, s: { top: ["clock"], mid: ["pro"], right: [], end: [] }, b: {} } }))); await p.reload(); await wait(3000);
ok(await p.$('#sbx-y05p > .sbx-chp[href="#/challenges"]') && await p.$('#sbx-y05p [data-y5box="tour"]'), "a page saved earlier shows the purple button and the leaderboard");
await p.evaluate(() => localStorage.setItem("sbx-y05", JSON.stringify({ leagues: { v: 2, t: 1, s: { top: ["clock"], mid: ["pro"], right: [], end: [] }, b: {} } }))); await p.reload(); await wait(3000);
ok(!(await p.$('#sbx-y05p [data-y5box="tour"]')), "taken off, the leaderboard stays off"); await p.evaluate(() => localStorage.removeItem("sbx-y05"));
// SmallBall's own Season page: the new Leagues page (purple door) and the old one (purple button), both with the leaderboard
for (const nl of [true, false]) {
  await set({ team05: false, newlg: nl, lgpage: false }); await p.reload(); await p.evaluate(() => { document.querySelector("main").innerHTML = '<div class="ss-hero"><h1 class="page">Season 486</h1></div><h2>The BigLeague lists</h2><p>Lists</p>'; }); await wait(4500);
  const nm = nl ? "the new Leagues page" : "the old Season page"; ok(await p.isVisible(nl ? "#sbx-lgd .dch" : "#sbx-lgc .sbx-chp").catch(() => false), nm + ": the purple button");
  ok(/The Razors/.test(await p.innerText("#sbx-lgc").catch(() => "")) && await p.isVisible("#sbx-lgc") && (await p.$$("#sbx-lgc .sbx-chr")).length >= 6, nm + ": the leaderboard"); await shot(nl ? "leagues-new" : "leagues-old");
  for (const w of [800, 390]) { await p.setViewportSize({ width: w, height: 850 }); await wait(300); ok(await fits("#sbx-lgc") && (!nl || await fits("#sbx-lgd")), nm + " fits at " + w); if (w === 390) await shot(nl ? "leagues-new-390" : "leagues-old-390"); } await p.setViewportSize({ width: 1300, height: 1000 });
  if (nl) { await p.click("#sbx-lgd .dch"); await wait(1200); ok(/^#\/challenges/.test(await p.evaluate(() => location.hash)) && !(await p.$("#sbx-lgc")), "the purple button opens the page"); await p.evaluate(() => { location.hash = "#/season"; }); await wait(500); }
}
await set({ team05: true, newlg: false, lgpage: true });
await set({ chal: false }); await p.reload(); await wait(3500); ok(!(await p.$('#sbx-y05p [href="#/challenges"]')) && !(await p.$('#sbx-y05p [data-y5box="tour"]')), "switched off: no door, link or box"); await p.evaluate(() => { location.hash = "#/challenges"; }); await wait(900); ok(!(await p.$(P)), "and no page");
await set({ chal: true, team05: false }); down = true; await p.evaluate(() => { location.hash = "#/challenges/8897"; }); await p.reload(); await wait(4000); ok(/didn't answer/.test(await text()), "SmallBall down: it says so");
ok(!wrote, "nothing was sent to SmallBall", wrote); ok(!errs.length, "no page errors", errs.slice(0, 5));
await ctx.close(); console.log(fail ? fail + " failed" : "Challenges page: all good."); process.exit(fail ? 1 : 0);
