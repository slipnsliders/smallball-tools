// ⚡ QuickDraw QuickTrain check on a stand-in SmallBall: no real ticket is ever touched. Order of teams, own ticket, a
// ticket given first, pick / Train / Confirm, one send per Confirm, two tabs, a refusal, a lost answer (never sent twice), no TP, vault left out, trainer open.
// usage: node tools/quickdraw-test.mjs [shot.png] [--ext=<extension folder>] [--phone=<user.js>] [--on]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const arg = (n) => (process.argv.find((a) => a.startsWith("--" + n + "=")) || "").split("=")[1] || "";
const ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), phone = arg("phone"), shot = process.argv.slice(2).find((a) => !a.startsWith("--")) || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const chrome = ["/usr/bin/google-chrome", process.env.CHROME_BIN, "/opt/pw-browsers/chromium"].find((x) => x && fs.existsSync(x));
const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckqd-")), { executablePath: chrome, headless: true, viewport: phone ? { width: 390, height: 800 } : { width: 1200, height: 900 },
  ...(phone ? { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1", hasTouch: true, isMobile: true, args: ["--no-sandbox"] } : { args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] }) });
const N = { 101: "Sliders", 102: "Farm Kids", 103: "Powder Pigs", 104: "Night Owls", 105: "Late Shift", 106: "Moose Jaw", 107: "River Rats", 108: "Big Sky", 109: "Night Moves", 1552: "Prize Vault" };
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title></head><body style="background:#1b2230;color:#e5e7eb"><header class="top" style="overflow:hidden"><nav id="nav"><a href="#/">Home</a><a href="#/team">Team</a><a id="nav-training" href="/training">Training</a></nav><select id="who-team">${Object.entries(N).map(([i, n]) => `<option value="${i}">${n}</option>`).join("")}</select></header><main id="view"><h1>SmallBall</h1></main></body></html>`;
const qt = (id, arg) => ({ ticket_id: id, kind: "qt", arg });
const T = { 101: [qt(1, "pitch_skill"), qt(2, "run_speed")], 102: [], 103: [qt(3, "pitch_skill"), qt(4, "pitch_skill"), { ticket_id: 5, kind: "holiday" }, { ...qt(6, "swing_power"), mix: { run_speed: 3 }, ready_at: new Date(Date.now() + 6e5).toISOString() }], 104: [], 105: [], 106: [qt(20, "swing_power")], 107: [], 108: [], 109: [], 1552: [qt(9, "catch_skill")] };
const TP = { 101: 1200, 102: 600, 103: 1200, 104: 0, 105: 900, 106: 300, 107: 960, 108: 120, 109: 720, 1552: 1200 }, posts = [], shopAsks = []; let mode = "", nid = 50;
// twelve made-up men a club; a Quick Train adds points, fewer the higher he is (one man is at 100). mode "late": the skills land 7 s after the TP
const MEN = ["Abe Ruiz", "Bo Kendall", "Cy Marsh", "Dutch Ortega", "Eli Banks", "Fitz Mahoney", "Gus Tran", "Hank Silva", "Ike Pruitt", "Jojo Reyes", "Kip Lund", "Lou Amari"], KEYS = ["pitch_skill", "catch_skill", "pass_power", "run_speed", "swing_skill", "swing_power", "contact_odds"];
const SK = Object.fromEntries(Object.keys(N).map((t) => [t, MEN.map((_, i) => KEYS.map((_, j) => (i === 3 && j === 0 ? 100 : 25 + ((i * 17 + j * 11 + +t) % 60))))]));
const roster = (t) => MEN.map((name, i) => ({ player_id: +t * 100 + i, name, slot: i, tp: TP[t] / 12, ...Object.fromEntries(KEYS.map((k, j) => [k, SK[t][i][j]])) }));
const train = (t, arg, tp) => { const go = () => SK[t].forEach((m) => { const j = KEYS.indexOf(arg); m[j] = Math.min(100, m[j] + Math.round((100 - m[j]) * tp / 12000)); }); /never|slowtp/.test(mode) ? 0 : mode === "late" ? setTimeout(go, 7000) : go(); };
await ctx.route("**/*", async (r) => {
  const q = r.request(), u = new URL(q.url()), j = (o, s = 200) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(o) }); let m;
  if (u.host !== "play.smallball.com") return r.abort();
  if ((m = u.pathname.match(/^\/teams\/(\d+)\/inventory$/))) return j({ tickets: T[m[1]] || [], unlocks: [] });
  if ((m = u.pathname.match(/^\/teams\/(\d+)\/profile$/))) return j({ mine: true, name: N[m[1]], star10: 8, stars: 76, team_tp: TP[m[1]], team_tp_max: 1200, roster: roster(m[1]), record: [] });
  if (q.method() === "POST" && (m = u.pathname.match(/^\/teams\/(\d+)\/tickets\/(\d+)\/(use|give)$/))) {
    posts.push([m[3], +m[1], +m[2], JSON.parse(q.postData() || "{}")]);
    const L = T[m[1]], i = L.findIndex((t) => t.ticket_id === +m[2]); if (mode === "no" && m[3] === "use") return j({ error: "The club is away" }, 409);
    if (mode === "dead" && m[3] === "use") return r.abort();
    if (i < 0) return j({ error: "No such ticket" }, 404);
    const [t] = L.splice(i, 1); if (m[3] === "give") T[posts.at(-1)[3].to].push({ ...t, ticket_id: nid++ }); else if (mode === "slowtp") { const c = m[1], w = TP[c]; L.push(t); setTimeout(() => { mode = ""; L.splice(L.indexOf(t), 1); train(c, t.arg, w); TP[c] = 0; }, 9000); } else { train(m[1], t.arg, TP[m[1]]); TP[m[1]] = 0; }
    return mode === "lost" && m[3] === "use" ? r.abort() : j({ kind: t.kind, arg: t.arg });
  }
  if (u.pathname === "/shop") { shopAsks.push(q.method()); return j({ items: [...KEYS.map((k) => ({ sku: "qt_" + k, title: "Quick Train", price_cents: 100 })), { sku: "batting_camp", title: "Batting Camp", price_cents: 200 }, { sku: "balance", title: "Balance", price_cents: 200 }, { sku: "qt_pack", title: "Quick Train Pack", price_cents: 500 }], sales: [] }); }
  if (/^\/(teams|games|season|chat|me|account)\b/.test(u.pathname)) return j({});
  return r.fulfill({ contentType: "text/html", body: PAGE });
});
if (phone) await ctx.addInitScript({ content: `if(location.host==="play.smallball.com"){const go=()=>{${fs.readFileSync(phone, "utf8")}\n};document.readyState==="loading"?addEventListener("DOMContentLoaded",go):go()}` });
const errs = [], p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
await p.goto("https://play.smallball.com/#/games"); await p.waitForTimeout(1500);
await p.evaluate(() => { localStorage.setItem("sbx-tour-v1", "1"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); localStorage.setItem("sbx-qt-freq", JSON.stringify({ 105: { n: 4, at: 1 } })); });
const open = async () => { await p.goto("https://play.smallball.com/#/games"); await p.reload(); await p.waitForTimeout(2500); await p.evaluate(() => { location.hash = "#/tickets/quickdraw"; }); await p.waitForTimeout(3000); };
const st = () => p.evaluate(() => { const m = document.querySelector("#sbx-modal[data-qd]"); return m && { k: m.querySelector(".qd-k div")?.textContent || "", h: [...m.querySelectorAll(".qd-h")].map((x) => x.textContent), t: [...m.querySelectorAll("[data-qdt]")].map((x) => x.textContent), go: m.querySelector("[data-qdgo]")?.textContent, dis: m.querySelector("[data-qdgo]")?.disabled, f: m.querySelector(".qd-f")?.textContent || "", all: m.textContent }; });
const tap = async (s, w = 200) => { await p.click("#sbx-modal " + s); await p.waitForTimeout(w); };
const go = async (w) => { await tap("[data-qdgo]", 1700); await tap("[data-qdyes]", w); };
const more = async () => { if (await p.$("#sbx-modal [data-qdnext]")) await tap("[data-qdnext]"); if (!(await p.$('#sbx-modal [data-qdt="102"]'))) await tap("[data-qdm]", 900); };
await open(); let s = await st();
if (!process.argv.includes("--on")) {   // --on: a kit where it has no switch (the private one)
const F = () => p.evaluate(() => JSON.parse(localStorage.getItem("sbx-features") || "{}")), offer = () => p.evaluate(() => (document.querySelector("#sbx-modal[data-qdoffer]") || {}).textContent || "");
ok(s && !("qdraw" in (await F())) && /Turn QuickDraw off/.test(s.all) && (await p.evaluate(() => /QuickDraw/.test(document.querySelector("#sbx-hpage").innerText))), "on to start, with its button on the tickets page", s);
await tap("[data-qdoff]", 600); ok(/QuickDraw is off/.test(await offer()) && (await F()).qdraw === false && !(await st()), "the off button turns it off and says so", await offer()); if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-off.png") }); await tap("[data-qdno]", 500); await open(); s = await st();
ok(!s && !/QuickDraw/.test(await p.evaluate(() => document.querySelector("#sbx-hpage").innerText)), "it stays off after a reload; the tickets page doesn't mention it");
ok(/Turn on QuickDraw/.test(await offer()) && (await F()).qdraw === false, "the link only asks, nothing is turned on", await offer());
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-offer.png") });
await p.evaluate(() => localStorage.setItem("sbx-seen-version", "1.300.0")); await p.goto("about:blank"); await p.goto("https://play.smallball.com/#/tickets/quickdraw"); await p.waitForTimeout(9000);
ok(/Turn on QuickDraw/.test(await offer()), "opened straight from the link right after an update, the question stays up", await p.evaluate(() => (document.querySelector("#sbx-modal") || {}).textContent));
await tap("[data-qdno]", 900); ok(!(await offer()) && (await F()).qdraw === false, "No thanks leaves it off");
await p.evaluate(() => { const F = JSON.parse(localStorage.getItem("sbx-features") || "{}"); F.tixinv = false; localStorage.setItem("sbx-features", JSON.stringify(F)); });
await open(); ok(/Turn on QuickDraw/.test(await offer()), "the link asks with Ticket inventory off too"); await tap("[data-qdturn]", 3000); s = await st();
ok(s && (await F()).qdraw === true && (await F()).tixinv === true && posts.length === 0, "Turn on opens it right there, nothing used", [s, await F(), posts]);
// a tester who had turned it off again: "off" left no mark then, only the reports did
const was = (o) => p.evaluate((o) => { localStorage.removeItem("sbx-qd-on"); const F = JSON.parse(localStorage.getItem("sbx-features") || "{}"); delete F.qdraw; localStorage.setItem("sbx-features", JSON.stringify(F)); o ? localStorage.setItem("sbx-qd-log", "[]") : localStorage.removeItem("sbx-qd-log"); }, o);
await was(1); await open(); ok(!(await st()) && (await F()).qdraw === false, "a tester who turned it off keeps it off"); await p.evaluate(() => { const F = JSON.parse(localStorage.getItem("sbx-features")); delete F.qdraw; localStorage.setItem("sbx-features", JSON.stringify(F)); }); await open(); ok(await st(), "and turning it on again sticks"); await was(0);
await open(); s = await st();
}
ok(s && /Pitching/.test(s.k) && /You have 3/.test(s.k), "opens on Pitching with 3 tickets", s);
ok(s && s.h.some((x) => /most/.test(x)) && s.t.some((x) => /Late Shift/.test(x)), "the teams you Quick Train most are listed", s && [s.h, s.t]);
{ const w = await p.evaluate(() => { const r = document.querySelector("#sbx-modal .box").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), document.documentElement.clientWidth]; }); ok(w[0] >= 0 && w[1] <= w[2], "the box fits the screen", w); }
ok(s && s.dis && /Pick a team/.test(s.go), "nothing can be sent before a team is picked", s && s.go);
if (shot) await p.screenshot({ path: shot });
await tap('[data-qdk="1"]'); s = await st(); ok(/Running/.test(s.k), "the arrow goes to the next ticket", s.k);
await p.click('#sbx-modal [data-qdkk="qt:swing_power"]'); await p.waitForTimeout(200); s = await st(); ok(/Bat Power/.test(s.k), "a ticket's own button goes straight to it", s.k);
const names = () => p.$$eval("#sbx-modal [data-qdt] em", (L) => L.map((x) => x.textContent));
await tap("[data-qdm]", 900); { const a = await names(); await tap("[data-qdsort]"); const b = await names(); ok(a.slice(0, 4).sort().join() === b.slice(0, 4).sort().join() && b[3] === "Night Owls" && b[4] === "Late Shift" && b.slice(5).join() === "River Rats,Night Moves,Moose Jaw,Big Sky", "fullest first, inside favorites, frequent, then the rest", [a, b]); if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-quick.png") });
  await tap("[data-qdsort]"); ok((await names()).join() === a.join(), "and off again puts your own order back"); }
await p.click("#sbx-modal [data-qdq]"); await p.keyboard.type("night", { delay: 60 }); await p.waitForTimeout(300); ok((await names()).join() === "Night Owls,Night Moves" && (await p.$eval("#sbx-modal [data-qdq]", (x) => x === document.activeElement && x.value === "night")), "find a team by name, and the box keeps your typing", await names());
await p.fill("#sbx-modal [data-qdq]", "zzz"); ok(/No team of yours/.test((await st()).all), "says when nothing matches"); await p.fill("#sbx-modal [data-qdq]", ""); await tap("[data-qdm]");
await p.click('#sbx-modal [data-qdkk="qt:pitch_skill"]'); s = await st(); ok(/Pitching/.test(s.k), "only usable tickets: no vault, holiday or still-crafting ones", s.k);
await more(); s = await st(); ok(!s.t.some((x) => /Vault/.test(x)), "the Prize Vault isn't a team here", s.t);
await tap('[data-qdt="101"]'); s = await st(); ok(/its own ticket/.test(s.f) && /100%/.test(s.f) && posts.length === 0, "picking a team shows its TP and sends nothing", s.f);
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-pick.png") });
const box = (q) => p.evaluate((q) => { const r = document.querySelector("#sbx-modal " + q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: r.top, b: r.bottom }; }, q);
const g0 = await box("[data-qdgo]"); await p.mouse.dblclick(g0.x, g0.y); await p.waitForTimeout(400); await p.mouse.click(g0.x, g0.y); await p.waitForTimeout(300); s = await st();
ok(posts.length === 0 && /Use this ticket on Sliders/.test(s.all) && /100% TP/.test(s.all), "Train only opens the check, even with extra taps", [posts, s.all.slice(0, 200)]);
ok(/Guesstimate: \+\d+ to \+\d+/.test(s.all) && /A rough one/.test(s.all) && (await p.$$("#sbx-modal .qd-r")).length === 4 && /Already at 100: Dutch Ortega/.test(s.all) && /left after this/.test(s.all), "before: a guess with no history at all, from the TP the men have, and says it is rough", s.all.slice(0, 700));
await p.waitForTimeout(900); await tap("[data-qdall]"); { const G = await p.$$eval("#sbx-modal .qd-r", (L) => L.map((x) => x.textContent)); ok(G.length === 12 && G.every((x) => /100 TP · Pitching \d+/.test(x)) && G.some((x) => /Dutch Ortega.*\+0$/.test(x)) && G.every((x) => /Dutch/.test(x) || /\+\d+–\d+$/.test(x)), "every man: his TP now, his skill and his guess, nothing for the man at 100", G); if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-men.png") }); await tap("[data-qdall]"); } const y0 = await box("[data-qdyes]"); ok(y0.b < g0.t || y0.t > g0.b, "Confirm is in a different spot from Train", [g0, y0]);
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-check.png") });
await tap("[data-qdback]"); s = await st(); ok(posts.length === 0 && /Train Sliders/.test(s.go), "Back uses nothing", s.go);
await tap("[data-qdgo]", 1700); await p.evaluate(() => { const b = document.querySelector("[data-qdyes]"); b.click(); b.click(); b.click(); }); await p.waitForTimeout(2000); s = await st();
ok(posts.length === 1 && posts[0].slice(0, 3).join() === "use,101,1", "three fast Confirms send one use", posts);
ok(/Sliders trained/.test(s.all) && /100% → 0%/.test(s.all), "says what happened to TP", s.f);
const real = SK[101].reduce((a, m, i) => a + m[0] - (i === 3 ? 100 : 25 + ((i * 17 + 101) % 60)), 0), rows = () => p.$$eval("#sbx-modal .qd-r b", (L) => L.map((x) => +x.textContent)), big = () => p.$eval("#sbx-modal .qd-big b", (x) => +x.textContent);
if (await p.$("#sbx-modal .qd-d [data-qdall]")) { ok(phone && (await rows()).length === 5, "a phone shows five men, the rest open up"); await tap("[data-qdall]"); }
ok((await p.$$eval("#sbx-modal .qd-r small", (L) => L.every((x) => /guess \+/.test(x.textContent)))) && /Guesstimate was/.test(s.all), "each man's guess is next to what he really gained", s.all.slice(0, 400));
{ const R = await rows(); ok((await big()) === real && R.length === 12 && R.reduce((a, b) => a + b, 0) === real && R.every((x, i) => !i || x <= R[i - 1]), "the report: every man's real gain, biggest first", [real, await big(), R]); }
ok(/1200 TP spent/.test(s.all) && /Pitching average/.test(s.all), "TP spent and the team average", s.all.slice(0, 300));
await tap("[data-qdpic]", 500); ok(await p.$eval("#sbx-modal .qd-cv", (c) => c.width === 1000 && c.height > 800), "a picture of it"); if (shot) fs.writeFileSync(shot.replace(/\.png$/, "-picture.png"), Buffer.from((await p.$eval("#sbx-modal .qd-cv", (c) => c.toDataURL())).split(",")[1], "base64"));
{ const [d] = await Promise.all([p.waitForEvent("download", { timeout: 8000 }).catch(() => null), tap('[data-qdpc="save"]', 600)]); ok(d && /quick-train/.test(d.suggestedFilename()), "the picture saves"); } await tap("[data-qdpx]");
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-done.png") });
posts.length = 0; await more(); await tap('[data-qdt="102"]'); s = await st(); ok(/comes from Powder Pigs/.test(s.f), "says whose ticket it is", s.f);
mode = ""; await tap("[data-qdgo]", 1700); s = await st(); ok(/Guesstimate: \+?\d+ to \+\d+/.test(s.all) && /your other teams/.test(s.all) && !/A rough one/.test(s.all), "with a result to go on, a guess and where it comes from", s.all.slice(0, 400)); if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-guess.png") }); await tap("[data-qdback]");
mode = "lost"; await go(6500); s = await st();
ok(posts.map((x) => x[0]).join() === "give,use" && posts[1][2] === 50, "gives first, then uses the ticket as it arrived", posts);
ok(/Farm Kids trained/.test(s.all), "a lost answer is checked in the tray, and not sent again", s.f); ok(/Guesstimate was/.test(s.all), "guess against what really happened", s.all.slice(0, 400));
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-gains.png") });
await tap("[data-qdlog]"); s = await st(); ok(/Today/.test(s.all) && /2 tickets, 2 teams, 1800 TP/.test(s.all) && (await p.$$("[data-qdrep]")).length === 2, "the day's recap adds up both teams", s.all.slice(0, 300)); if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-day.png") });
await tap("[data-qdrep]"); s = await st(); ok(/Farm Kids trained/.test(s.all) && /All reports/.test(s.all), "an old report opens again"); await tap("[data-qdlog]");
TP[102] = 600; await tap("[data-qdnext]"); await open(); posts.length = 0; await more(); await tap('[data-qdt="102"]'); mode = "no"; await go(2000); s = await st();
ok(/club is away/.test(s.f) && /with Farm Kids now/.test(s.f) && T[102].length === 1, "SmallBall's own no is shown, ticket kept", s.f);
posts.length = 0; mode = "dead"; if (!/Farm Kids/.test(s.go)) { await more(); await tap('[data-qdt="102"]'); } await go(6500); s = await st();
ok(posts.length === 1 && /can't tell/.test(s.f + s.all) && /won't send it again/.test(s.all), "no answer and the ticket still there: stops and says so", [posts, s.all.slice(-300)]);
mode = ""; T[101].push(qt(70, "pitch_skill")); posts.length = 0; await open(); await more(); await tap('[data-qdt="104"]'); s = await st(); ok(s.dis && /no TP/.test(s.f), "a team with no TP can't be trained", s.f);
await p.evaluate(() => localStorage.setItem("sbx-qt-tr-103", String(Date.now()))); await tap('[data-qdt="103"]'); s = await st(); ok(s.dis && /trainer is open/.test(s.f), "waits while that team's trainer is open", s.f);
ok(posts.length === 0, "nothing sent along the way", posts);
const fr = await p.evaluate(() => JSON.parse(localStorage.getItem("sbx-qt-freq"))); ok(fr[101].n === 1 && fr[102].n === 1 && fr[105].n === 4, "remembers the teams you train, apart from favorites", fr);
// two tabs: another tab holds the lock, so Confirm sends nothing here
await p.evaluate(() => { localStorage.removeItem("sbx-qt-tr-103"); }); await tap('[data-qdt="103"]'); await tap('[data-qdt="103"]'); await tap("[data-qdgo]", 1700);
const p2 = await ctx.newPage(); await p2.goto("https://play.smallball.com/#/x"); await p2.evaluate(() => { localStorage.setItem("sbx-qd-lock", Date.now() + ".5"); }); await p.bringToFront(); await tap("[data-qdyes]", 1500); s = await st();
ok(posts.length === 0 && /another tab/.test(s.all), "never works in two tabs at once", s.all.slice(-200)); await p2.close();
// the TP moves first and the skills later: it says so, then fills in
await p.evaluate(() => localStorage.removeItem("sbx-qd-lock")); TP[103] = 1200; T[103].push(qt(80, "run_speed")); mode = "late"; await open(); await more(); await tap('[data-qdk="1"]'); if (!/Running/.test((await st()).k)) await tap('[data-qdk="1"]'); await tap('[data-qdt="103"]'); await go(5500); s = await st();
ok(/aren't in yet/.test(s.all) && !/qd-r"/.test(s.all) && !(await p.$("#sbx-modal .qd-big")), "skills not in yet: it says so, no made-up number", s.all.slice(0, 300)); await p.waitForTimeout(9000); s = await st(); ok((await p.$("#sbx-modal .qd-big")) && (await big()) > 0, "and fills in when SmallBall has them", s.all.slice(0, 300));
TP[103] = 1200; T[103].push(qt(81, "run_speed")); mode = "never"; await open(); await more(); if (!/Running/.test((await st()).k)) await tap('[data-qdk="1"]'); await tap('[data-qdt="103"]'); await go(104000); s = await st();
ok(/hasn't shown a skill change yet/.test(s.all) && !(await p.$("#sbx-modal .qd-big")), "skills never came: it says so and stops looking", s.all.slice(0, 300)); mode = ""; train(103, "run_speed", 1200); await tap("[data-qdre]", 7500); ok((await p.$("#sbx-modal .qd-big")) && (await big()) > 0, "Check again finds them later"); s = await st();
// a slow SmallBall: it says yes, but the ticket and the TP only move 9 s later. There is a report right away, and it fills in
TP[105] = 900; T[105].push(qt(90, "run_speed")); mode = "slowtp"; await open(); await more(); if (!/Running/.test((await st()).k)) await tap('[data-qdk="1"]'); await tap('[data-qdt="105"]'); posts.length = 0; await go(5500); s = await st();
ok(/Late Shift trained/.test(s.all) && /aren't in yet/.test(s.all) && /still shows in the tray/.test(s.all) && /75 TP before · guess \+/.test(s.all), "slow numbers: a report shows anyway, with the guesses", s.all.slice(0, 500)); await p.waitForTimeout(17000); s = await st();
ok(posts.length === 1 && /75% → 0%/.test(s.all) && !/still shows/.test(s.all) && (await big()) > 0, "and it fills in by itself, one send", [posts, s.all.slice(0, 400)]);
// refill: your count and SmallBall's price for each, a button to SmallBall's own shop, nothing bought
if (await p.$("#sbx-modal [data-qdnext]")) await tap("[data-qdnext]"); posts.length = 0; await tap("[data-qdfill]", 900); s = await st(); ok(/Refill your holster/.test(s.all) && /Running\$1\.00 in the shop/.test(s.all) && /one of each skill, \$5\.00/.test(s.all) && /never buys anything/.test(s.all), "refill shows what you have and SmallBall's prices", s.all.slice(0, 500));
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-refill.png") }); await p.evaluate(() => { document.getElementById("view").innerHTML = '<div style="height:1500px"></div><div class="skus"><div class="sku" data-sku="qt_pitch_skill">Quick Train: Pitching $1.00</div></div>'; }); await tap("[data-qdshop]", 1800);
ok((await p.evaluate(() => location.hash)) === "#/shop" && !(await p.$("#sbx-modal")) && (await p.$("#sbx-qdshop")) && posts.length === 0 && shopAsks.every((x) => x === "GET"), "opens SmallBall's shop at the Quick Trains, buys nothing", [posts, shopAsks]); if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-shop.png") });
T[101].push(qt(95, "catch_skill")); await p.click("#sbx-qdshop [data-qdopen]"); await p.waitForTimeout(2500); s = await st(); ok(s && /Catching/.test(s.all), "back from the shop, the new ticket is there", s && s.all.slice(0, 300));
await open(); await tap("[data-qdlog]"); s = await st(); ok(/5 tickets, 4 teams/.test(s.all), "still there after a reload", s.all.slice(0, 200));
ok(!errs.length, "no page errors", errs);
await ctx.close(); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
