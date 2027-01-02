// 🕰️ The Games page in the 2005 look (switch "games05"): SmallBall's own page and buttons, dressed like the Leagues page.
// Checks that every SmallBall button still answers, the old and new Games pages and their vote stay as they were, and it reads well.
// usage: node tools/games-2005-test.mjs --page=a saved copy of SmallBall's main page [--ext=folder | --phone=file.user.js | --ipad=file.user.js] [--shots=folder] [--pics=a folder to save SmallBall's own pictures in]
import { createRequire } from "module";
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { execFile } from "child_process";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
if (!arg("page")) { console.error("--page= is needed (curl https://play.smallball.com/ > main.html)"); process.exit(2); }
const ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), ed = arg("phone") ? "iPhone 13" : arg("ipad") ? "iPad Pro 11" : "", shots = arg("shots"), pics = arg("pics"), html = fs.readFileSync(arg("page"), "utf8");
if (shots) fs.mkdirSync(shots, { recursive: true }); if (pics) fs.mkdirSync(pics, { recursive: true });
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const S = (n) => JSON.parse(fs.readFileSync(path.join(root, "docs/seasons/486", n + ".json"), "utf8")), ST = S("standings"), SR = S("stars"), SEA = S("season");
const big = ST[0].rows, pl = ST[5].rows, ME = pl[3], TWO = big.find((r) => r.star10 === 6), all = Object.values(ST).flatMap((x) => x.rows), find = (id) => all.find((r) => r.team_id === +id) || { team_id: +id, name: "Club " + id, star10: 5 };
const at = (h) => new Date(Date.now() + h * 36e5).toISOString(), row = (r) => ({ team_id: r.team_id, name: r.name, star10: r.star10, hat: r.hat || 0, uni: r.uni || 0, owner_nick: r.owner_nick, league_id: 0, settled: true });
const game = (i, r, o) => ({ game_id: 28000 - i, kind: i % 4 === 1 ? "pro" : i % 4 === 3 ? "exhibition" : "big", status: "final", live: false, finished_at: at(-i * 5 - 1), first_pitch_at: at(-i * 5 - 2), away_team_id: i % 2 ? ME.team_id : r.team_id, away_name: i % 2 ? ME.name : r.name, home_team_id: i % 2 ? r.team_id : ME.team_id, home_name: i % 2 ? r.name : ME.name, away_runs: 3 + (i % 5), home_runs: 5, ...o });
const mine = big.slice(8, 20).map((r, i) => game(i, i === 4 ? { ...r, name: "Evil <b>x</b>" } : r)), onNow = [0, 1, 2, 3].map((i) => game(90 + i, big[30 + i], { live: true, away_team_id: big[40 + i].team_id, away_name: big[40 + i].name, home_team_id: big[30 + i].team_id, home_name: big[30 + i].name }));
const fix = pl.filter((r) => r !== ME).slice(0, 9).map((r, i) => ({ fixture_id: 900 + i, round: i + 1, status: i < 3 ? "final" : "scheduled", game_id: i < 3 ? 25000 + i : null, away_team_id: i % 2 ? ME.team_id : r.team_id, away_name: i % 2 ? ME.name : r.name, home_team_id: i % 2 ? r.team_id : ME.team_id, home_name: i % 2 ? r.name : ME.name, away_runs: i < 3 ? 4 : null, home_runs: i < 3 ? 6 : null, finished_at: i < 3 ? at(-20 * i - 3) : null }));
const prof = (id) => { const r = find(id), p = +id === ME.team_id; return { ...r, team_id: +id, stars: r.star10 * 10 - 4, league_id: p ? 5 : 0, league_name: p ? "Fifth" : "", roster: [], record: [], history: [], parks: [], mine: p || +id === TWO.team_id }; };
const posts = []; let none = false;
const curl = (u, f) => new Promise((r) => (fs.existsSync(f) ? r() : execFile("curl", ["-sf", "-m", "20", "-o", f, u], () => r())));
async function net(r) {
  const q = r.request(), u = new URL(q.url()), P = u.pathname, g = (k) => u.searchParams.get(k), J = (d) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) });
  if (/extension:$/.test(u.protocol)) return r.continue();
  const doc = (P.match(/\/(docs\/.+)$/) || (u.host === "slipnsliders.github.io" && [0, "docs/" + P.split("/").slice(2).join("/")]) || [])[1];
  if (doc) { const f = path.join(root, doc); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f, headers: { "access-control-allow-origin": "*" } }) : r.fulfill({ status: 404, body: "" }); }
  if (u.host !== "play.smallball.com") return r.abort();
  if (q.method() !== "GET") { posts.push(P + " " + (q.postData() || "")); return J({}); }
  if (P === "/") return r.fulfill({ contentType: "text/html; charset=utf-8", body: html });
  if (P === "/account/me") return J(none ? { account: null } : { account: { account_id: 1, nick: "Tester", email_verified: true }, teams: [ME, TWO].map((t) => ({ team_id: t.team_id, name: t.name, code: t.code, star10: t.star10, hat: t.hat, uni: t.uni, league_id: t === ME ? 5 : 0 })) });
  if (P === "/season") return J(SEA); if (P === "/season/standings") return J(ST[g("league") || "0"]); if (P === "/season/stars") return J(SR[g("star") || "9"]);
  if (P === "/games/all") return J({ rows: g("club") ? mine : onNow.concat(mine), next: null });
  if (P === "/games/match") return J({ rows: +g("team") === ME.team_id ? big.filter((x) => x.star10 === ME.star10 && x !== ME).slice(0, 9).map(row) : [] });
  if (P === "/games/near") return J({ rows: big.slice(5, 14).map(row) }); if (P === "/games/played") return J({ rows: big.slice(14, 18).map((x) => ({ ...row(x), games: 5, wins: 3 })) });
  if (P === "/games/find") return J({ rows: big.filter((x) => x.name.toLowerCase().includes(g("q").toLowerCase())).slice(0, 9).map(row) });
  if (P === "/games") return J(g("team") ? (+g("team") === ME.team_id ? mine : []) : onNow);
  const m = P.match(/^\/teams\/(\d+)\/(profile|fixtures)$/); if (m) return J(m[2] === "profile" ? prof(m[1]) : +m[1] === ME.team_id ? fix : []);
  if (/^\/(img|sprite|fonts?|parks|css|js|assets)\b|\.(png|jpg|gif|webp|svg|woff2)$/.test(P) && pics) { const f = path.join(pics, encodeURIComponent(P + u.search).slice(0, 150)); await curl(u.href, f); if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: /svg/.test(f) ? "image/svg+xml" : /woff2/.test(f) ? "font/woff2" : "image/png" }); }
  if (P === "/training") return r.fulfill({ contentType: "text/html", body: "<body style='background:#2f7a3a'></body>" });
  return /\.\w+$/.test(P) ? r.fulfill({ status: 404, body: "" }) : J({ rows: [] });
}
const errs = [];
async function open(o = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ckg5-")), ctx = await pw.chromium.launchPersistentContext(dir, ed ? { executablePath: "/usr/bin/google-chrome", headless: true, ...pw.devices[ed], defaultBrowserType: undefined, args: ["--no-sandbox"] } : { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1280, height: 950 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
  if (ed) await ctx.addInitScript({ content: "if (location.pathname === '/') addEventListener('DOMContentLoaded', () => {\n" + fs.readFileSync(arg("phone") || arg("ipad"), "utf8") + "\n});" });
  await ctx.route("**/*", net);
  await ctx.addInitScript((ls) => { try { if (!localStorage.getItem("t-init")) { localStorage.setItem("t-init", "1"); for (const k in ls) localStorage.setItem(k, ls[k]); } } catch (_) {} }, { "sb.theme": o.night ? "dark" : "light", ...(o.modern ? { "sbx-pal-2005": "1", "sbx-palette": JSON.stringify({ preset: o.modern }) } : {}), "sbx-tour-v1": "1", "sbx-storemove": "1", "sbx-dt-sale": "1", "sbx-seen-version": "9.99.999", "sbx-tnpromo-at": String(Date.now()), "sbx-popmode": "grumpy", "sbx-start": "sb", "sb.team": String(ME.team_id), "sbx-features": JSON.stringify({ mystart: false, wnpop: false, tnpromo: false, sky: false, grumpy: true, ...(o.feat || {}) }), ...(o.ls || {}) });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 200))); await p.goto("https://play.smallball.com/#/games"); await p.waitForSelector("main .gp-acts", { state: "attached", timeout: 25000 }); await p.waitForTimeout(3500);
  p.shot = async (n) => { if (!shots) return; const st = await p.addStyleTag({ content: "body > [id^=sbx-]:not(header):not(main){display:none!important}" }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, (ed ? ed.split(" ")[0].toLowerCase() + "-" : "") + n + ".png"), fullPage: true }); await st.evaluate((e) => e.remove()); };
  return { ctx, p };
}
const zz = (ms) => new Promise((r) => setTimeout(r, ms)), press = (p, q) => p.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent) || document.querySelector(x); if (b) b.click(); return !!b; }, q), on = (p) => p.evaluate(() => document.documentElement.classList.contains("sbx-g5"));
// text too close in color to what's behind it, and anything hanging off the side
const reads = (p) => p.evaluate(() => {
  const c = (s) => { const m = (s.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number); return /^color\(srgb/.test(s) ? m.map((v, i) => (i < 3 ? v * 255 : v)) : m; }, lum = (r) => { const f = r.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }, bad = [], off = [];
  const W = document.documentElement.clientWidth, slides = (e) => { for (; e && e !== document.body; e = e.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowX)) return true; return false; };
  for (const e of document.querySelectorAll("#sbx-g5h *, #sbx-g5n *, #sbx-g5s *, #sbx-g5p *, main .gp-me *, main .gp-acts *, main .gp-find *, main .gp-fix *, main .gp-side *, #sbx-gsec *, #sbx-ghist *, #sbx-gtn *, #sbx-glg *")) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || !e.offsetParent) continue; if (r.right > W + 1 && !slides(e.parentElement)) off.push(e.tagName + "." + e.className + " " + Math.round(r.right));
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(""), st = getComputedStyle(e); if (!own || /^[\W_]*$/.test(own) || parseFloat(st.fontSize) < 1 || e.closest(".sbx-sb, :disabled")) continue;
    let b = null; for (let x = e; x && !b; x = x.parentElement) { const s = getComputedStyle(x), g = s.backgroundImage; if (/gradient/.test(g)) { b = (g.match(/(?:rgba?|color)\([^)]+\)/g) || []).map(c).filter((q) => q.length < 4 || q[3] > 0.9); if (!b.length) b = null; } else if (/url/.test(g)) break; else { const q = c(s.backgroundColor); if (q.length < 4 || q[3] > 0.9) b = [q]; } }
    if (!b) continue; const f = lum(c(st.color)), k = Math.min(...b.map((q) => { const l = lum(q); return (Math.max(f, l) + 0.05) / (Math.min(f, l) + 0.05); })); if (k < 3) bad.push(own.slice(0, 24) + " " + k.toFixed(1) + " " + st.color + " ." + e.className);
  }
  return { bad: [...new Set(bad)].slice(0, 12), off: [...new Set(off)].slice(0, 8) };
});
const NM = ed || "computer", tabs = async (p, tag, list) => { for (const t of list) { if (t && !(await press(p, `#sbx-gsec [data-gsec="${t}"]`))) { ok(false, `${tag}: tab ${t} is there`); continue; } await zz(800); const r = await reads(p); ok(!r.bad.length, `${NM} ${tag} ${t || "first"}: every line reads`, r.bad); ok(!r.off.length, `${NM} ${tag} ${t || "first"}: nothing off the side`, r.off); await p.shot(tag + (t ? "-" + t : "")); } };
// 🌟 the star league button: the club's own rating, opens that list with the club lit up
const inSight = async (p, tag) => { if (arg("phone")) return; const hid = await p.evaluate(() => { const B = document.getElementById("sbx-gsec").getBoundingClientRect(); return [...document.querySelectorAll("#sbx-gsec button")].filter((b) => b.getBoundingClientRect().right > B.right + 1).map((b) => b.textContent); }); ok(!hid.length, `${NM} ${tag}: every tab is in sight`, hid); };
const star = async (p, tag) => {
  const q = (f, a) => p.evaluate(f, a), b = await q(() => { const e = document.querySelectorAll("#sbx-gsec [data-gstar]"); return [e.length, e[0] && e[0].textContent, e[0] && e[0].previousElementSibling.dataset.gsec]; });
  ok(b[0] === 1 && b[1].includes(ME.star10 + "★") && b[2] === "pro", `${NM} ${tag}: one star league button, for your club's stars`, b);
  await inSight(p, tag);
  await press(p, "#sbx-gsec [data-gstar]"); await zz(2500); ok(await q(([t, id]) => location.hash === "#/y05/star" + t && !!document.querySelector("#sbx-y05p tbody tr"), [ME.star10, ME.team_id]), `${NM} ${tag}: it opens that star league`);
  const has = (SR[String(ME.star10)] || {}).rows?.some((r) => r.team_id === ME.team_id); if (has) ok(await q((id) => !!document.querySelector(`#sbx-y05p tr.y5-me a[href="#/team/${id}"]`), ME.team_id), `${NM} ${tag}: your club is lit up`);
  await q(() => { location.hash = "#/games"; }); await p.waitForSelector("main .gp-acts", { state: "attached" }); await zz(2000);
  if (await q((id) => { const w = document.getElementById("who-team"); if (!w || ![...w.options].some((o) => o.value === String(id))) return false; w.value = String(id); w.dispatchEvent(new Event("change", { bubbles: true })); return true; }, TWO.team_id)) { await zz(2500); ok(await q((t) => (document.querySelector("#sbx-gsec [data-gstar]") || {}).textContent?.includes(t + "★"), TWO.star10), `${NM} ${tag}: it follows the club you're playing as`); await q((id) => { const w = document.getElementById("who-team"); w.value = String(id); w.dispatchEvent(new Event("change", { bubbles: true })); }, ME.team_id); await zz(1500); } else ok(false, "club picker not found");
};
async function day() {
  const { ctx, p } = await open(), q = (f, a) => p.evaluate(f, a);
  ok(await on(p), "on by itself with the 2005 look"); ok(await q(() => /Welcome to the Games/.test(document.querySelector("#sbx-g5h h1").textContent)), "2005 title");
  const L = await q(() => [...document.querySelectorAll("#sbx-g5h .g5-q")].map((a) => a.getAttribute("href"))); ok(L.length > 8 && L.every((h) => /^#\//.test(h)) && L.includes("#/season") && L.includes("#/y05/live"), "quick links", L);
  ok(await q(() => /BigLeague/.test(document.querySelector("#sbx-g5n").textContent) && /#\d+/.test(document.querySelector("#sbx-g5n").textContent)), "where your club stands");
  ok(await q((n) => { const t = document.querySelectorAll("#sbx-g5s tr").length; return n ? !t : t === 11; }, !!arg("phone")), "BigLeague top 10 (not on phones)");
  await tabs(p, "day", ["", "pro", "all", "lg", "ex", "big"].filter((t) => t !== "big"));
  await star(p, "the tabs");
  await press(p, "#sbx-gsec [data-gsec]"); await zz(500);
  ok(await q(() => ["quick", "big", "ex"].every((c) => { const b = document.querySelector("main .gp-acts .gp-act." + c); return b && b.offsetParent && !b.disabled; }) && document.querySelectorAll("main .gp-acts .gp-act").length === 4), "SmallBall's own four buttons are there");
  ok(await q(() => { const b = document.querySelector("main .gp-acts .gp-act.quick").getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, Math.min(b.top + 12, innerHeight - 5)); return b.top > innerHeight || !!(e && e.closest(".gp-act.quick")); }), "nothing sits on top of Play");
  const box = async (s, m) => { await press(p, s); await zz(900); ok(await q(() => !!document.querySelector("#dlg.on")), m); await q(() => { const d = document.querySelector("#dlg"); const x = d.querySelector(".x, [data-close], .close"); if (x) x.click(); d.classList.remove("on"); }); await zz(300); };
  await box("main .gp-acts .gp-act.quick", "Play answers"); await box("main .gp-acts .gp-act.big", "Good match answers"); await box("main .gp-find [data-play]", "Play beside a club answers"); await box("main .gp-acts .gp-act.ex", "Exhibition answers");
  ok(!posts.some((x) => /^\/games/.test(x)), "no game started by the kit", posts);
  const one = await q(() => document.querySelector("main .gp-find").textContent); await q(() => [...document.querySelectorAll("main .gp-find .seg button")].find((b) => b.getAttribute("aria-pressed") !== "true").click()); await zz(900); ok((await q(() => document.querySelector("main .gp-find").textContent)) !== one, "Played before switches the list");
  await p.fill("#g-q", "the"); await zz(1500); ok(await q(() => { const r = [...document.querySelectorAll("main .gp-find [data-play]")]; return r.length > 0; }) && (await on(p)), "searching a club still works");
  if (!arg("phone")) { await q(() => document.querySelector("#sbx-g5s [data-y5sort]").click()); await zz(300); ok(await q(() => document.querySelectorAll("#sbx-g5s tr").length === 11), "the table sorts"); }
  ok(await q(() => { const f = JSON.parse(localStorage.getItem("sbx-features") || "{}"); return f.newgm === undefined && !localStorage.getItem("sbx-pgt"); }), "the Games page vote and pick are untouched");
  await press(p, "#sbx-g5h [data-g5off]"); await zz(500); ok(!(await on(p)) && (await q(() => !document.querySelector("#sbx-g5h, #sbx-g5n, #sbx-g5s, #sbx-g5p") && !!document.querySelector("#sbx-g5back button"))), "↩ Today's layout puts it all back"); await inSight(p, "today's layout"); await p.shot("today");
  await p.reload(); await p.waitForSelector("main .gp-acts", { state: "attached" }); await zz(2500); ok(!(await on(p)), "and it stays that way after a reload");
  await press(p, "#sbx-g5back button"); await zz(500); ok((await on(p)) && (await q(() => !document.querySelector("#sbx-g5back"))), "🕰️ 2005 version brings it back");
  await q(() => { location.hash = "#/library"; }); await zz(1500); ok(!(await on(p)) && (await q(() => !document.querySelector("#sbx-g5h"))), "gone on other pages"); await q(() => { location.hash = "#/games"; }); await zz(2500); ok(await on(p), "and back on the Games page");
  await ctx.close();
}
async function fresh() {
  const { ctx, p } = await open({ feat: { newgm: true } }), q = (f, a) => p.evaluate(f, a);
  ok((await on(p)) && (await q(() => document.documentElement.classList.contains("sbx-gnew"))), "New Games page is dressed too"); await tabs(p, "new", ["", "pro", "hist", "lg", "tour", "all"]); await star(p, "new page");
  await press(p, '#sbx-gsec [data-gsec="hist"]'); await zz(900); ok(await q(() => /Evil <b>x<\/b>/.test(document.querySelector("#sbx-ghist").textContent) && !document.querySelector("#sbx-ghist b b")), "a club name can't add HTML");
  ok(await q(() => !!document.querySelector(".sbx-lgo")), "the old/new switch is still there"); await ctx.close();
}
async function rest() {
  const n = await open({ night: 1 }); ok(await n.p.evaluate(() => document.documentElement.classList.contains("sbx-vin-n") && document.documentElement.classList.contains("sbx-g5")), "2005 Night too"); await tabs(n.p, "night", ["", "pro", "lg"]); await n.ctx.close();
  const g = await open({ night: 1, feat: { newgm: true } }); await tabs(g.p, "newnight", ["", "pro", "hist", "tour"]); await g.ctx.close();
  for (const night of [0, 1]) { const m = await open({ night, modern: night ? "nord" : "smallball" }); ok(await m.p.evaluate(() => { const c = document.documentElement.classList; return !c.contains("sbx-vin") && c.contains("sbx-y05h") && c.contains("sbx-g5"); }), "Modern has the same page, " + (night ? "night" : "day")); await tabs(m.p, "modern" + (night ? "night" : ""), ["", "pro", "lg"]); await m.ctx.close(); }
  const o = await open({ feat: { games05: false } }); ok(!(await on(o.p)) && (await o.p.evaluate(() => !document.querySelector("[id^=sbx-g5]"))), "switch off: nothing added"); await o.ctx.close();
}
await Promise.all([day(), fresh(), rest()]);
ok(!errs.length, "no page errors", errs.slice(0, 5)); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
