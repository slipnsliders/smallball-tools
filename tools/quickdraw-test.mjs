// ⚡ QuickDraw QuickTrain check on a stand-in SmallBall: no real ticket is ever touched. Order of teams, own ticket, a
// ticket given first, pick / Train / Confirm, one send per Confirm, two tabs, a refusal, a lost answer (never sent twice), no TP, vault left out, trainer open.
// usage: node tools/quickdraw-test.mjs [shot.png] [--ext=<extension folder>] [--phone=<user.js>]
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
const N = { 101: "Sliders", 102: "Farm Kids", 103: "Powder Pigs", 104: "Night Owls", 105: "Late Shift", 1552: "Prize Vault" };
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title></head><body style="background:#1b2230;color:#e5e7eb"><header class="top" style="overflow:hidden"><nav id="nav"><a href="#/">Home</a><a href="#/team">Team</a><a id="nav-training" href="/training">Training</a></nav><select id="who-team">${Object.entries(N).map(([i, n]) => `<option value="${i}">${n}</option>`).join("")}</select></header><main id="view"><h1>SmallBall</h1></main></body></html>`;
const qt = (id, arg) => ({ ticket_id: id, kind: "qt", arg });
const T = { 101: [qt(1, "pitch_skill"), qt(2, "run_speed")], 102: [], 103: [qt(3, "pitch_skill"), qt(4, "pitch_skill"), { ticket_id: 5, kind: "holiday" }, { ...qt(6, "swing_power"), mix: { run_speed: 3 }, ready_at: new Date(Date.now() + 6e5).toISOString() }], 104: [], 105: [], 1552: [qt(9, "catch_skill")] };
const TP = { 101: 1200, 102: 600, 103: 1200, 104: 0, 105: 900, 1552: 1200 }, posts = []; let mode = "", nid = 50;
await ctx.route("**/*", async (r) => {
  const q = r.request(), u = new URL(q.url()), j = (o, s = 200) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(o) }); let m;
  if (u.host !== "play.smallball.com") return r.abort();
  if ((m = u.pathname.match(/^\/teams\/(\d+)\/inventory$/))) return j({ tickets: T[m[1]] || [], unlocks: [] });
  if ((m = u.pathname.match(/^\/teams\/(\d+)\/profile$/))) return j({ mine: true, name: N[m[1]], star10: 8, stars: 76, team_tp: TP[m[1]], team_tp_max: 1200, roster: [], record: [] });
  if (q.method() === "POST" && (m = u.pathname.match(/^\/teams\/(\d+)\/tickets\/(\d+)\/(use|give)$/))) {
    posts.push([m[3], +m[1], +m[2], JSON.parse(q.postData() || "{}")]);
    const L = T[m[1]], i = L.findIndex((t) => t.ticket_id === +m[2]); if (mode === "no" && m[3] === "use") return j({ error: "The club is away" }, 409);
    if (mode === "dead" && m[3] === "use") return r.abort();
    if (i < 0) return j({ error: "No such ticket" }, 404);
    const [t] = L.splice(i, 1); if (m[3] === "give") T[posts.at(-1)[3].to].push({ ...t, ticket_id: nid++ }); else TP[m[1]] = 0;
    return mode === "lost" && m[3] === "use" ? r.abort() : j({ kind: t.kind, arg: t.arg });
  }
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
ok(!s && (await p.evaluate(() => { const n = document.querySelectorAll("[data-qdopen]").length, b = document.createElement("a"); b.dataset.qdopen = "101"; document.body.append(b); b.click(); b.remove(); return n + document.querySelectorAll("#sbx-modal[data-qd]").length; })) === 0, "off to start: no buttons, and its address opens nothing", s);
const F = () => p.evaluate(() => JSON.parse(localStorage.getItem("sbx-features") || "{}")), offer = () => p.evaluate(() => (document.querySelector("#sbx-modal[data-qdoffer]") || {}).textContent || "");
ok(!/QuickDraw/.test(await p.evaluate(() => document.querySelector("#sbx-hpage").innerText)), "while off, the tickets page doesn't mention it");
ok(/Turn on this test/.test(await offer()) && !("qdraw" in (await F())), "the link only asks, nothing is turned on", await offer());
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-offer.png") });
await p.evaluate(() => localStorage.setItem("sbx-seen-version", "1.300.0")); await p.goto("about:blank"); await p.goto("https://play.smallball.com/#/tickets/quickdraw"); await p.waitForTimeout(9000);
ok(/Turn on this test/.test(await offer()), "opened straight from the link right after an update, the question stays up", await p.evaluate(() => (document.querySelector("#sbx-modal") || {}).textContent));
await tap("[data-qdno]", 900); ok(!(await offer()) && !("qdraw" in (await F())), "No thanks leaves it off");
await p.evaluate(() => { const F = JSON.parse(localStorage.getItem("sbx-features") || "{}"); F.tixinv = false; localStorage.setItem("sbx-features", JSON.stringify(F)); });
await open(); ok(/Turn on this test/.test(await offer()), "the link asks with Ticket inventory off too"); await tap("[data-qdturn]", 3000); s = await st();
ok(s && (await F()).qdraw === true && (await F()).tixinv === true && posts.length === 0, "Turn on opens it right there, nothing used", [s, await F(), posts]);
await open(); s = await st();
ok(s && /Pitching/.test(s.k) && /You have 3/.test(s.k), "opens on Pitching with 3 tickets", s);
ok(s && s.h.some((x) => /most/.test(x)) && s.t.some((x) => /Late Shift/.test(x)), "the teams you Quick Train most are listed", s && [s.h, s.t]);
{ const w = await p.evaluate(() => { const r = document.querySelector("#sbx-modal .box").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), document.documentElement.clientWidth]; }); ok(w[0] >= 0 && w[1] <= w[2], "the box fits the screen", w); }
ok(s && s.dis && /Pick a team/.test(s.go), "nothing can be sent before a team is picked", s && s.go);
if (shot) await p.screenshot({ path: shot });
await tap('[data-qdk="1"]'); s = await st(); ok(/Running/.test(s.k), "the arrow goes to the next ticket", s.k);
await tap('[data-qdk="1"]'); s = await st(); ok(/Pitching/.test(s.k), "only usable tickets: no vault, holiday or still-crafting ones", s.k);
await more(); s = await st(); ok(!s.t.some((x) => /Vault/.test(x)), "the Prize Vault isn't a team here", s.t);
await tap('[data-qdt="101"]'); s = await st(); ok(/its own ticket/.test(s.f) && /100%/.test(s.f) && posts.length === 0, "picking a team shows its TP and sends nothing", s.f);
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-pick.png") });
const box = (q) => p.evaluate((q) => { const r = document.querySelector("#sbx-modal " + q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: r.top, b: r.bottom }; }, q);
const g0 = await box("[data-qdgo]"); await p.mouse.dblclick(g0.x, g0.y); await p.waitForTimeout(400); await p.mouse.click(g0.x, g0.y); await p.waitForTimeout(300); s = await st();
ok(posts.length === 0 && /Use this ticket on Sliders/.test(s.all) && /100% TP/.test(s.all), "Train only opens the check, even with extra taps", [posts, s.all.slice(0, 200)]);
await p.waitForTimeout(900); const y0 = await box("[data-qdyes]"); ok(y0.b < g0.t || y0.t > g0.b, "Confirm is in a different spot from Train", [g0, y0]);
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-check.png") });
await tap("[data-qdback]"); s = await st(); ok(posts.length === 0 && /Train Sliders/.test(s.go), "Back uses nothing", s.go);
await tap("[data-qdgo]", 1700); await p.evaluate(() => { const b = document.querySelector("[data-qdyes]"); b.click(); b.click(); b.click(); }); await p.waitForTimeout(2000); s = await st();
ok(posts.length === 1 && posts[0].slice(0, 3).join() === "use,101,1", "three fast Confirms send one use", posts);
ok(/Sliders trained/.test(s.all) && /100% → 0%/.test(s.all), "says what happened to TP", s.f);
if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-done.png") });
posts.length = 0; await more(); await tap('[data-qdt="102"]'); s = await st(); ok(/comes from Powder Pigs/.test(s.f), "says whose ticket it is", s.f);
mode = "lost"; await go(6500); s = await st();
ok(posts.map((x) => x[0]).join() === "give,use" && posts[1][2] === 50, "gives first, then uses the ticket as it arrived", posts);
ok(/Farm Kids trained/.test(s.all), "a lost answer is checked in the tray, and not sent again", s.f);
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
ok(!errs.length, "no page errors", errs);
await ctx.close(); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
