// 🔢 Roster order check (Slip, Dec 27: "make sure roster order is an easy option on all team pages"): your club and another owner's,
// today's layout and the 2005 one, phone and iPad. One switch for all, off to start; a heading click still sorts, and the button brings it back.
// usage: node tools/roster-order-test.mjs [--ext=folder] [--shots=folder] [--computer]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
const ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), shots = arg("shots"), chrome = "/usr/bin/google-chrome";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const ME = 101, OPP = 201, NM = ["Ace", "Bo", "Cy", "Dee", "Eli", "Flip", "Gus", "Hank", "Izzy", "Jo", "Kid"], POS = [null, "P", "LF", "1B", null, "SS", "C", "RF", "CF", "2B", "3B"], BATS = [null, 8, 2, 5, null, 0, 7, 1, 3, 6, 4];
const SK = ["pitch_skill", "catch_skill", "pass_power", "run_speed", "swing_skill", "swing_power", "contact_odds"], LINE = { games: 12, at_bats: 40, hits: 14, doubles: 2, triples: 0, home_runs: 3, rbi: 8, walks: 4, strikeouts: 6 };
const RO = NM.join(), BO = "Flip,Hank,Cy,Izzy,Kid,Dee,Jo,Gus,Bo,Ace,Eli", ovr = (i) => 1 + ((i * 7) % 11), BY = NM.map((n, i) => [n, ovr(i)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]).join();
const men = (id) => NM.map((name, i) => { const o = { slot: i, player_id: id * 100 + i, name, position: POS[i], bats: BATS[i], overall: ovr(i), pose: "stance", skin: 0, mood: 80, tp: 50, season: { ...LINE, home_runs: ovr(i) }, career: LINE }; if (id === ME) SK.forEach((k, q) => { o[k] = 40 + ((i * 7 + q * 11) % 58); }); return o; });
const prof = (id) => ({ team_id: id, name: id === ME ? "Sliders" : "Ball Clubbers", mine: id === ME, league_id: 0, season: 486, star10: 7, stars: 66, hat: 1, uni: 2, career_wins: 60, career_games: 100, founded_on: "2025-01-01", owner_id: 5, owner_nick: "Pat", record: [{ league_id: 0, wins: 10, losses: 5 }], roster: men(id), games: [], history: [], batting_order: [0, 1, 2, 3, 4, 5, 6, 7, 8], field_pos: [1, 6, 3, 9, 10, 5, 2, 8, 7], team_tp: 50, team_tp_max: 100, parks: [], inventory: { tickets: [], unlocks: [] }, title_seasons: [], owners: [], trained: {}, server_time: new Date().toISOString() });
// the stand-in page draws the squad in batting order, bench last, and sorts by ★ when that heading is pressed, as SmallBall does
const stand = () => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SmallBall</title><style>td,th{padding:4px 8px}</style></head><body style="background:#1b2230;color:#e5e7eb"><header class="top"><nav id="nav" class="main"><a href="#/">Home</a></nav><select id="who-team"><option value="101">Sliders</option></select></header><main id="view" class="wrap"></main>
<script>async function go(){const m=location.hash.match(/team\\/(\\d+)/),v=document.getElementById("view");if(!m){v.innerHTML="<h1>SmallBall</h1>";return}const t=await(await fetch("/teams/"+m[1]+"/profile")).json();const L=t.roster.slice().sort((a,b)=>(a.bats??99)-(b.bats??99)||a.slot-b.slot);
v.innerHTML='<div class="teamhead"><div><h1>'+t.name+'</h1><div class="facts"></div></div><div class="th-side"><div class="th-btns"></div></div></div><h2 class="sec">The squad</h2><div class="scroll"><table class="t squad"><thead><tr><th></th><th>Pos</th><th>Bats</th><th>Name</th><th class="sortable">Overall</th></tr></thead><tbody>'+L.map(m=>'<tr class="man" data-pid="'+m.player_id+'"><td></td><td>'+(m.position||"bench")+"</td><td>"+(m.bats??"")+"</td><td><b>"+m.name+'</b></td><td data-v="'+m.overall+'"><span class="stars" title="'+m.overall+' stars">★</span></td></tr>').join("")+'</tbody></table></div>';
v.querySelector("th.sortable").onclick=()=>{const b=v.querySelector("table.squad tbody");b.append(...[...b.rows].sort((x,y)=>y.cells[4].dataset.v-x.cells[4].dataset.v))}}addEventListener("hashchange",go);go()</script></body></html>`;
let reads = {};
const route = (r) => { const u = new URL(r.request().url()), j = (d) => r.fulfill({ contentType: "application/json", body: JSON.stringify(d) }); let m;
  if (u.protocol === "chrome-extension:") return r.continue();
  if (u.host !== "play.smallball.com") return r.fulfill({ status: 404, body: "" });
  if (u.pathname === "/account/me") return j({ account: { id: 5, nick: "Tester", email: "" }, teams: [{ team_id: ME, name: "Sliders", star10: 7 }] });
  if ((m = u.pathname.match(/^\/teams\/(\d+)\/profile$/))) { reads[m[1]] = (reads[m[1]] || 0) + 1; return j(prof(+m[1])); }
  if (u.pathname === "/games/all") return j({ rows: [], more: false });
  if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: stand() });
  return r.fulfill({ status: 404, contentType: "application/json", body: "{}" }); };
const seed = () => { localStorage.setItem("sbx-tour-v1", "1"); localStorage.setItem("sbx-start", "sb"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); localStorage.setItem("sbx-popmode", "grumpy"); };
async function today(p, name, load) {
  const list = () => p.evaluate(() => ({ men: [...document.querySelectorAll("main table.squad tr.man td:nth-child(4) b")].map((x) => x.textContent).join(), nos: [...document.querySelectorAll("main table.squad .sbx-rn")].map((x) => x.dataset.n).join(), cards: [...document.querySelectorAll("#sbx-pcards .pc-nm b")].map((x) => x.textContent).join(), on: document.querySelector(".sbx-sqro")?.getAttribute("aria-pressed"), n: document.querySelectorAll(".sbx-sqro").length }));
  const press = async (q = ".sbx-sqro") => { await p.click(q); await p.waitForTimeout(1800); }, shot = async (n) => { if (shots) await p.screenshot({ path: path.join(shots, name + "-" + n + ".png") }); };
  for (const [who, id] of [["your club", ME], ["another owner's club", OPP]]) {
    await p.evaluate(() => localStorage.removeItem("sbx-sq-ro")); await load("/#/team/" + id); await p.waitForSelector(".sbx-sqro", { timeout: 25000 }); await p.waitForTimeout(2000); const card = name === "phone";
    let s = await list(); ok(s.n === 1 && s.on === "false" && s.men === BO && !s.nos && (!card || s.cards === BO), `${name}, ${who}: one button, off, SmallBall's own order`, s); await shot(id + "-off");
    await press(); s = await list(); ok(s.on === "true" && s.men === RO && s.nos === "1,2,3,4,5,6,7,8,9,10,11" && (!card || s.cards === RO), `${name}, ${who}: one press lists them 1 to 11`, s); await shot(id + "-on");
    if (!card) { await press("main table.squad th.sortable"); s = await list(); ok(s.men === BY && s.on === "true", `${name}, ${who}: a heading still sorts`, s.men); await press(); s = await list(); ok(s.men === RO && s.on === "true", `${name}, ${who}: the button brings roster order back`, s); }
    await load("/#/team/" + id); await p.waitForSelector(".sbx-rn", { state: "attached", timeout: 25000 }); await p.waitForTimeout(800); s = await list(); ok(s.men === RO, `${name}, ${who}: remembered after a reload`, s);
    await press(); s = await list(); ok(s.on === "false" && s.men === BO && !s.nos && (!card || s.cards === BO), `${name}, ${who}: press again for the usual order`, s);
  }
}
{ const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ckro-")), ctx = await pw.chromium.launchPersistentContext(dir, { executablePath: chrome, headless: true, viewport: { width: 1360, height: 900 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
  await ctx.route("**/*", route); const errs = [], p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
  await p.goto("https://play.smallball.com/"); await p.evaluate(seed); await today(p, "computer", async (u) => { await p.goto("https://play.smallball.com" + u); await p.reload(); });
  const T = "#sbx-tp5", L = () => p.evaluate(() => { const g = (q) => [...document.querySelectorAll("#sbx-tp5 " + q + " tr.man td:first-child")].map((x) => x.textContent).join(); return { men: g(".tp5-men"), sk: g(".tp5-sk"), on: document.querySelector("#sbx-tp5 [data-tp5ro]").getAttribute("aria-pressed"), nos: document.querySelectorAll("#sbx-tp5 .tp5-men .sbx-rn").length }; }), press = async () => { await p.click(T + " [data-tp5ro]"); await p.waitForTimeout(400); };
  await p.goto("https://play.smallball.com/#/team/" + ME); await p.reload(); await p.waitForSelector("[data-tp5try]", { timeout: 25000 }); await p.click("[data-tp5try]");
  for (const [who, id] of [["your club", ME], ["another owner's club", OPP]]) {
    await p.goto("https://play.smallball.com/#/team/" + id); await p.waitForSelector(`${T}[data-team="${id}"] .tp5-men`, { timeout: 25000 }); await p.waitForTimeout(2500); const sk = id === ME;
    let s = await L(); ok(s.on === "false" && s.men === BO && !s.nos, `2005, ${who}: batting order to start`, s);
    await press(); s = await L(); ok(s.on === "true" && s.men === RO && s.nos === 11 && (!sk || s.sk === RO), `2005, ${who}: roster order with numbers`, s); if (shots) await (await p.$(T)).screenshot({ path: path.join(shots, "2005-" + id + ".png") });
    await p.click(T + ' [data-tp5sort="men:9"]'); await p.waitForTimeout(300); s = await L(); ok(s.men === BY && s.on === "true", `2005, ${who}: a heading still sorts`, s.men); await press(); s = await L(); ok(s.men === RO && s.on === "true", `2005, ${who}: the button brings it back`, s);
    await press(); s = await L(); ok(s.on === "false" && s.men === BO && !s.nos, `2005, ${who}: press again for batting order`, s); }
  ok(!errs.length, "computer: no page errors", errs); await ctx.close(); }
if (!process.argv.includes("--computer")) { const b = await pw.chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  for (const [name, dev, f] of [["phone", "iPhone 13", "phone/SmallBall-Club-Kit.user.js"], ["ipad", "iPad Pro 11", "ipad/SmallBall-Club-Kit-iPad.user.js"]]) { const d = pw.devices[dev], code = fs.readFileSync(path.join(root, "club-kit", f), "utf8"), ctx = await b.newContext({ ...d, userAgent: d.userAgent.replace(/Chrome\/[\d.]+ /, "") });
    await ctx.route("**/*", route); const errs = [], p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 200))); await p.goto("https://play.smallball.com/"); await p.evaluate(seed);
    await today(p, name, async (u) => { await p.goto("about:blank"); await p.goto("https://play.smallball.com" + u); await p.addScriptTag({ content: code }); }); ok(!errs.length, name + ": no page errors", errs); await ctx.close(); } await b.close(); }
console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
