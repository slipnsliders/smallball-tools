// 🎓 School chips by club names, and 🔥 rivals. SCL and SmallBall are stand-ins: nothing real is touched.
// usage: node tools/school-chips-test.mjs [kit folder] [shot folder]     phone / iPad: --phone file.user.js | --ipad file.user.js [shot folder]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), dev = /^--(phone|ipad)$/.test(args[0] || "") ? args.shift().slice(2) : "";
const src = path.resolve(args[0] || path.join(root, "club-kit/extension")), shots = args[1] || "", ONLY = process.env.ONLY || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const CL = { 101: ["Aces", 50], 102: ["Bats", 40] }, H = 36e5, iso = (h) => new Date(Date.now() + h * H).toISOString();
const DIR = [{ id: "101", school: "Auburn", conf: "Southeastern (SEC)" }, { id: "900", school: "Alabama", conf: "Southeastern (SEC)" }, { id: "902", school: "Miami (FL)", conf: "Atlantic Coast (ACC)" }, { id: "905", school: '<img src=x onerror="window.__pwn=1">"State' }];
const side = (id, n) => ({ clubId: id, schoolId: n.toLowerCase(), schoolName: n }), game = (a, h, i) => ({ id: "x/" + i, event: { id: "x" + i, kind: "challenge", name: "Opening Week" }, opensAt: iso(-5), closesAt: iso(40), away: a, home: h, initiatingClubId: a.clubId, status: "open", toDo: true, result: null });
const feed = () => ({ apiVersion: 1, provider: "scl", sport: "baseball", season: 69, currentSeason: 69, clubId: "101", games: [game(side("101", "Auburn"), side("900", "Alabama"), 1), game(side("101", "Auburn"), side("902", "Miami (FL)"), 2)] });
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title><style>:root{--ink:#e8ecf3;--panel:#141b2b;--line:#2c3850}main .card,main .nm{border:3px solid red}h1{font-size:34px}main a{color:#7cc4ff}.teamhead{display:flex;justify-content:space-between}table{border-collapse:collapse;width:100%}td{padding:6px;border-bottom:1px solid #2c3850}</style></head><body style="background:#0b101b;color:#eee"><header class="top"><nav id="nav"><a href="#/">Home</a><a href="#/games">Games</a></nav><select id="who-team">${Object.keys(CL).map((k) => `<option value="${k}">${CL[k][0]}</option>`).join("")}</select></header><main id="app"></main><script>const R={101:"Aces",900:"Crimson Bats",902:"Storm",904:"Plain Janes",905:"Odd Ones"};function go(){const m=/team\\/(\\d+)/.exec(location.hash),e=document.getElementById("app");e.innerHTML=m?'<div class="teamhead"><h1>'+R[m[1]]+'</h1><div class="th-side"><div class="th-btns"><button>Play a game</button></div></div></div><p>Next: <a id="nx" href="#/team/900">Crimson Bats</a></p>':'<h2>Star list</h2><table>'+Object.keys(R).map((k)=>'<tr id="r'+k+'"><td>'+k+'</td><td><a class="c" href="#/team/'+k+'">'+R[k]+'</a></td><td><a class="again" href="#/team/'+k+'">'+R[k]+'</a></td><td><a class="btn" href="#/team/'+k+'">Play</a></td></tr>').join("")+"</table>"}addEventListener("hashchange",go);go()</script></body></html>`;
async function run(name, o, fn) {
  if (ONLY && !name.includes(ONLY)) return;
  let ctx, close, inject = async () => {}; const S = { asks: [], api: () => ({ j: feed() }), games: [], dir: DIR, ...o }, V = "https://play.smallball.com/";
  if (dev) { const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
    ctx = await br.newContext({ ...pw.devices[dev === "phone" ? "iPhone 13" : "iPad Pro 11 landscape"] }); close = () => br.close(); const code = fs.readFileSync(src, "utf8"); inject = (p) => p.addScriptTag({ content: code });
  } else { ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "school-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 1000 }, args: [`--disable-extensions-except=${src}`, `--load-extension=${src}`, "--no-sandbox"] }); close = () => ctx.close(); }
  await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()); if (u.protocol === "chrome-extension:") return r.continue();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "If-None-Match", "access-control-expose-headers": "ETag, Retry-After" }, J = (j, s = 200, h = {}) => r.fulfill({ status: s, contentType: "application/json", headers: { ...cors, ...h }, body: s === 304 ? "" : typeof j === "string" ? j : JSON.stringify(j) });
    if (u.host === "scl.smallball.fans") { if (q.method() === "OPTIONS") return J("", 204); const hd = await q.allHeaders(); S.asks.push({ m: q.method(), u: u.pathname + u.search, h: hd }); const a = S.api(hd, S.asks.length); if (a.hang) return; return J(a.j || {}, a.s || 200, a.h || { etag: '"one"' }); }
    if (/featured\/scl\.json/.test(u.pathname)) return J({ clubs: S.dir });
    if (/tournaments\/index\.json/.test(u.pathname)) return J({ list: [] });
    if (u.host !== "play.smallball.com") return r.abort();
    if (q.resourceType() === "document") return r.fulfill({ contentType: "text/html", body: page });
    if (/\/games\/all/.test(u.pathname)) return J({ rows: u.searchParams.get("club") === "101" ? S.games : [] });
    const t = /\/teams\/(\d+)\/profile/.exec(u.pathname); if (t && CL[t[1]]) return J({ id: +t[1], name: CL[t[1]][0], stars: CL[t[1]][1], star10: Math.ceil(CL[t[1]][1] / 10), players: [] });
    return J({}); });
  await ctx.addInitScript(([seed, feat]) => { try { if (localStorage.getItem("sclt")) return; localStorage.setItem("sclt", "1"); for (const x of ["sbx-tour-v1", "sbx-grumpy-ad"]) localStorage.setItem(x, "1"); localStorage.setItem("sbx-start", "sb"); localStorage.setItem("sbx-seen-version", "9.9.9"); localStorage.setItem("sbx-features", JSON.stringify({ wnpop: false, tnpromo: false, cfbpop: false, chnudge: false, grumpy: true, ...feat })); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); if (seed) localStorage.setItem("sbx-scl", JSON.stringify(seed)); } catch (_) {} }, [o.seed || null, o.feat || {}]);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); const tag = name + (dev ? " (" + dev + ")" : "");
  const has = (f, ms = 15000, a) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false), txt = () => p.evaluate(() => [...document.querySelectorAll(".sbx-scl-c")].map((e) => e.innerText).join("\n"));
  const shot = async (n, sel) => { if (!shots) return; if (sel) await p.locator(sel).first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shots, (dev || "computer") + "-" + n + ".png") }); };
  try { await p.goto(V + (o.at || "#/list")); await inject(p); await fn({ p, S, has, txt, shot, tag }); } catch (e) { ok(false, tag + ": ran", String(e).slice(0, 400)); }
  ok(!errs.length, tag + ": no page errors", errs); await close();
}
const chip = (p, s) => p.evaluate((q) => { const a = document.querySelector(q); return a && { t: a.getAttribute("data-sbxsch"), txt: a.textContent, see: getComputedStyle(a, "::after").content, bg: getComputedStyle(a, "::after").backgroundColor }; }, s);
await Promise.all([
  run("lists", {}, async ({ p, has, shot, tag }) => {
    ok(await has(() => document.querySelector("#r900 a.c[data-sbxsch]"), 25000), tag + ": chips show in SmallBall's list");
    const a = await chip(p, "#r900 a.c"), m = await chip(p, "#r902 a.c"), me = await chip(p, "#r101 a.c"), no = await chip(p, "#r904 a.c");
    ok(a.t === "🎓 Alabama 🔥" && /Alabama/.test(a.see) && a.bg === "rgb(158, 27, 50)", tag + ": the school in its colors, 🔥 for a rival", a); ok(a.txt === "Crimson Bats", tag + ": the club's name itself isn't touched", a.txt);
    ok(m.t === "🎓 Miami (FL)" && m.bg === "rgb(0, 80, 48)", tag + ": Miami has its colors", m); ok(me.t === "🎓 Auburn", tag + ": your own club, no 🔥", me); ok(no.t === null, tag + ": a club not in SCL has none", no);
    ok(!(await p.$("a.again[data-sbxsch], a.btn[data-sbxsch]")), tag + ": once a row, never on a button"); ok(!(await p.evaluate(() => window.__pwn)), tag + ": school names are only text");
    ok(await p.evaluate(async () => { let n = 0; const o = new MutationObserver((l) => { n += l.filter((x) => /sbxsch|style/.test(x.attributeName || "") && x.target.matches("main a")).length; }); o.observe(document.querySelector("main"), { subtree: true, attributes: true }); await new Promise((r) => setTimeout(r, 4000)); o.disconnect(); return n === 0; }), tag + ": it settles (no redrawing over and over)");
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(wide <= 1, tag + ": nothing runs off the side", wide); await shot("1-list");
  }),
  run("club page", { at: "#/team/900" }, async ({ p, has, shot, tag }) => {
    ok(await has(() => document.querySelector("h1 .sbx-school[data-rival]"), 25000), tag + ": chip by the name, with the rival mark");
    const x = await p.$eval("h1 .sbx-school", (a) => [a.getAttribute("data-sbxsch"), a.dataset.rival, a.title, a.textContent]); ok(x[0] === "🎓 Alabama" && x[1] === "🔥 Rival of your Auburn" && /SEC/.test(x[2]) && x[3] === "", tag + ": right words, name text untouched", x); await shot("2-club");
    await p.evaluate(() => { location.hash = "#/team/902"; }); ok(await has(() => { const a = document.querySelectorAll("h1 .sbx-school"); return a.length === 1 && a[0].getAttribute("data-sbxsch") === "🎓 Miami (FL)" && !a[0].dataset.rival; }), tag + ": the next club gets its own chip");
    await p.evaluate(() => { location.hash = "#/team/904"; }); await p.waitForTimeout(3000); ok(!(await p.$(".sbx-school")), tag + ": no chip for a club that isn't in SCL");
  }),
  run("schedule", { at: "#/sbtc", api: () => ({ j: feed() }) }, async ({ p, has, shot, tag }) => { ok(await has(() => document.querySelectorAll(".sbx-scl-c .sbx-scl-r").length === 2, 25000), tag + ": schedule shows"); const r = await p.$$eval(".sbx-scl-c .sbx-scl-r", (l) => l.map((e) => /Alabama/.test(e.innerText) + "/" + /Rivalry game/.test(e.innerText)).sort()); ok(r.join() === "false/false,true/true", tag + ": 🔥 only on the rivalry game", r); await shot("3-schedule", ".sbx-scl-c"); }),
  run("switched off", { feat: { school: false } }, async ({ p, tag }) => { await p.waitForTimeout(9000); ok(!(await p.$("[data-sbxsch]")), tag + ": no chips"); }),
  run("list down", { dir: null }, async ({ p, tag }) => { await p.waitForTimeout(9000); ok(!(await p.$("[data-sbxsch]")), tag + ": no chips, no errors"); }),
]);
console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
