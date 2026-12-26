// 🔒 Lock skill at: X (Club Kit, Dec 24): the side bar man card in a stand-in Deluxe Trainer. A 🔒 beside each skill's balls opens
// the levels; once a man's skill reaches his lock, the bridge moves him on (Next skill) or rests him, in AutoTrain and by hand.
// Run: node tools/skill-lock-test.mjs club-kit/extension [shot.png]          (or the private kit's folder)
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
import fs from "fs"; import os from "os"; import path from "path";
const ext = path.resolve(process.argv[2] || "club-kit/extension"), shot = process.argv[3] || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "cksl-"));
const ctx = await pw.chromium.launchPersistentContext(prof, { executablePath: "/usr/bin/google-chrome", headless: false, viewport: { width: +(process.env.W || 1600), height: 1000 }, deviceScaleFactor: shot ? 2 : 1,
  args: ["--headless=new", "--no-sandbox", "--disable-extensions-except=" + ext, "--load-extension=" + ext] });
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>SmallBall Training</title></head><body style="margin:0;background:#1b2230;color:#e5e7eb">
<header class="top" style="height:50px"><select id="who-team"><option value="202">Sliders</option></select></header></body></html>`;
await ctx.route("**/*", async (r) => { const u = new URL(r.request().url()); if (u.host !== "play.smallball.com") return r.abort();
  if (/^\/(teams|games|season|training\/|players)/.test(u.pathname)) return r.fulfill({ contentType: "application/json", body: "{}" });
  return r.fulfill({ contentType: "text/html", body: PAGE }); });
const errs = []; const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
await p.goto("https://play.smallball.com/"); await p.evaluate(() => { localStorage.setItem("sbx-tour-v1", "1"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); });
await p.goto("https://play.smallball.com/training?team=202"); await p.waitForTimeout(2500);
await p.evaluate(() => {
  const dt = document.createElement("div"); dt.id = "dt"; dt.style.cssText = "position:fixed;left:0;right:0;top:60px;bottom:0";
  dt.innerHTML = "<div class='dt-stage' style='position:relative;width:100%;height:768px'><canvas id='dt-cv' width=1024 height=768 style='display:block;margin:0 auto;background:#2f6b2f;width:1024px;height:768px'></canvas></div>"; document.body.appendChild(dt);
  const C = { 7: { player_id: 7, pitch_skill: 88, catch_skill: 50, pass_power: 50, run_speed: 50, swing_skill: 50, swing_power: 61, contact_odds: 50, mood: 60 },
    8: { player_id: 8, pitch_skill: 30, catch_skill: 50, pass_power: 50, run_speed: 50, swing_skill: 60, swing_power: 99, contact_odds: 60, mood: 60 } };
  window.__C = C; window.__gr = []; window.__walk = [];
  window.__sbDt = { teamId: 202, active: 0, men: [
      { pid: 7, name: "Cy Young", mode: "train", sched: { pen: 5, power: 5 }, slot: { st: { id: "pen", skill: "pitch_skill" } } },
      { pid: 8, name: "Ty Cobb", mode: "train", auto: true, sched: { power: 6, skill: 4 }, left: { power: 5, skill: 3 }, slot: { st: { id: "skill" } } }],
    link: { config: { skill_cap: 100 }, on() {} }, leave(m) { m.slot = null; }, walkTo(m, x, y, cb) { window.__walk.push([m.pid, x, y]); cb && cb(); }, dropMan() {}, toTrack(m) { window.__walk.push([m.pid, "track"]); },
    srv: { card: (id) => C[id], fitLeft: () => 50, fitMax: () => 100, config: { skill_cap: 100 } }, goRest(m) { m.mode = "rest"; m.slot = null; window.__gr.push(m.pid); } };
  document.documentElement.classList.add("dt-open"); });
await p.waitForTimeout(3000);
const n = await p.evaluate(() => document.querySelectorAll("#sbx-dtk .sbx-klk").length);
ok(n === 7, "side bar card: a 🔒 beside each of the 7 skills", n);
if (n) {
  await p.click('#sbx-dtk [data-dtlk="pen"]'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => !!document.querySelector("#sbx-dtk .sbx-klp")), "tapping 🔒 opens the level picker");
  ok(await p.evaluate(() => +(document.querySelector('#sbx-dtk input[data-dtlkr="pen"]') || {}).value === 93), "the slider opens 5 above his skill (88 → 93)");
  await p.evaluate(() => { const r = document.querySelector('#sbx-dtk input[data-dtlkr="pen"]'); r.value = "90"; r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); }); await p.waitForTimeout(900);
  ok(await p.evaluate(() => (JSON.parse(localStorage.getItem("sbx-sklk") || "{}")[7] || {}).pen === 90), "sliding to 90 saves Cy's Pitch lock at exactly 90");
  ok(await p.evaluate(() => /🔒\s*90/.test((document.querySelector('#sbx-dtk [data-dtlk="pen"]') || {}).textContent || "")), "his 🔒 shows 90");
  await p.click('#sbx-dtk [data-dtlkv="pen:91"]'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => (JSON.parse(localStorage.getItem("sbx-sklk") || "{}")[7] || {}).pen === 91), "+1 makes it 91");
  await p.click('#sbx-dtk [data-dtlkv="pen:100"]'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => (JSON.parse(localStorage.getItem("sbx-sklk") || "{}")[7] || {}).pen === 100), "one tap on 100 locks at 100");
  await p.click('#sbx-dtk [data-dtlkall="me"]'); await p.waitForTimeout(700);
  const all = await p.evaluate(() => ({ a: JSON.parse(localStorage.getItem("sbx-sklk") || "{}")[7] || {}, d: JSON.parse(localStorage.getItem("sbx-sklk-do") || "{}")[7] }));
  ok(Object.keys(all.a).length === 7 && Object.values(all.a).every((v) => v === 100) && all.d === "rest", "🔒 All his skills at 100 → rest", all);
  await p.click('#sbx-dtk [data-dtlkall="team"]'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => { const A = JSON.parse(localStorage.getItem("sbx-sklk") || "{}"); return [7, 8].every((k) => A[k] && Object.values(A[k]).length === 7 && Object.values(A[k]).every((v) => v === 100)); }), "👥 Whole club at 100");
  await p.click('#sbx-dtk [data-dtlkall="team"]'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("sbx-sklk") || "{}")).length === 0), "👥 tapped again unlocks the whole club");
  await p.evaluate(() => { localStorage.setItem("sbx-sklk", JSON.stringify({ 7: { pen: 90 } })); localStorage.setItem("sbx-sklk-do", "{}"); }); await p.waitForTimeout(900);
  if (shot) { const k = await p.$("#sbx-dtk"); await k.screenshot({ path: shot }); }
  await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !window.__walk.length && !window.__gr.length), "below his lock (88 < 90): nothing happens");
  await p.evaluate(() => { window.__C[7].pitch_skill = 90; }); await p.waitForTimeout(1600);
  const w = await p.evaluate(() => window.__walk);
  ok(w.length === 1 && w[0][0] === 7, "reaches 90 at the bullpen: walks on to his next skill with balls (Power cage)", w);
  const toast = await p.evaluate(() => ["#sbx-dtk", "#sbx-dtr", "#sbx-dtl"].map((q) => (document.querySelector(q) || {}).textContent || "").join(" "));
  ok(/reached/.test(toast), "the card says so (no pop-up)", toast.slice(0, 120));
  await p.evaluate(() => { const m = window.__sbDt.men[0]; m.slot = { st: { id: "pen" } }; }); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => window.__walk.length === 1), "sent back by hand: he stays (once per lock per session)");
}
// AutoTrain: Ty's Power cage lock at 99, Next skill → his 5 Power reps go to the Skill cage
await p.evaluate(() => { const A = JSON.parse(localStorage.getItem("sbx-sklk") || "{}"); A[8] = { power: 99 }; localStorage.setItem("sbx-sklk", JSON.stringify(A)); }); await p.waitForTimeout(1600);
const L = await p.evaluate(() => window.__sbDt.men[1].left);
ok(L.power === 0 && L.skill === 8, "AutoTrain + Next skill: his leftover Power reps move to Bat Skill", L);
// Rest: Bat Skill lock at 60 (he has 60), Rest → nothing left, DT rests him
await p.evaluate(() => { const A = JSON.parse(localStorage.getItem("sbx-sklk")); A[8].skill = 60; localStorage.setItem("sbx-sklk", JSON.stringify(A)); localStorage.setItem("sbx-sklk-do", JSON.stringify({ 8: "rest" })); }); await p.waitForTimeout(1600);
const L2 = await p.evaluate(() => window.__sbDt.men[1].left);
ok(Object.values(L2).every((v) => !v), "AutoTrain + Rest: no reps left, so DT walks him to rest", L2);
ok(!errs.length, "no page errors", errs);
await ctx.close(); console.log(fail ? fail + " FAILED" : "all passed"); process.exit(fail ? 1 : 0);
