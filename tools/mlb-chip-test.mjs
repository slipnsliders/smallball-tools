// ⚾ The SBMLB chip's red number = how many of your teams have a Lockout League game to play now (not how many games).
// usage: node tools/mlb-chip-test.mjs [kit folder] [shot.png]      phone / iPad: node tools/mlb-chip-test.mjs --phone file.user.js | --ipad file.user.js [shot.png]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), dev = /^--(phone|ipad)$/.test(args[0] || "") ? args.shift().slice(2) : "";
const src = path.resolve(args[0] || path.join(root, "club-kit/extension")), shot = args[1] || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const H = 36e5, now = Date.now(), day = (used, pairs) => ({ h: 0, a: 0, hp: 500, ap: 500, hr: 0, ar: 0, used, pairs, live: [] });
const rep = (id, club) => ({ id: String(id), club, name: "Owner" + id, stars: 6 }), city = (c, team, ...reps) => ({ city: c, team, reps });
const ser = (id, home, away, h, a, used, pairs) => ({ id, home, away, status: "open", start: now - H, end: now + 71 * H, rost: { h, a }, days: [day(used, pairs), day({}, []), day({}, [])] });
// yours: 101 has 3 starts left, 102 has 2, 103 has used all 3, 104's team is off this series
const league = (all) => ({ name: "SmallBall MLB Lockout League", perDay: 3, opening: now - 99 * H, cities: [
  city("Atlanta", "Atlanta Braves", rep(101, "Aces")), city("Baltimore", "Baltimore Orioles", rep(102, "Bats")), city("Boston", "Boston Red Sox", rep(103, "Colts")), city("Denver", "Colorado Rockies", rep(104, "Dogs")),
  city("Seattle", "Seattle Mariners", rep(901, "X1")), city("Tampa Bay", "Tampa Bay Rays", rep(902, "X2")), city("Miami", "Miami Marlins", rep(903, "X3"))],
series: [ser("a", "Atlanta", "Seattle", ["101"], ["901"], all ? { 101: 3 } : {}, all ? ["101-901", "101-901", "101-901"] : []), ser("b", "Tampa Bay", "Baltimore", ["902"], ["102"], { 102: all ? 3 : 1 }, ["102-902"]), ser("c", "Boston", "Miami", ["103"], ["903"], { 103: 3 }, ["103-903", "103-903", "103-903"])] });
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title></head><body style="background:#123;color:#eee"><header class="top"><nav id="nav"><a href="#/">Home</a></nav><select id="who-team"><option value="101">Aces</option><option value="102">Bats</option><option value="103">Colts</option><option value="104">Dogs</option></select></header><main id="app"><h1>Season</h1></main></body></html>`;
async function run(all, want) {
  let ctx, close, inject = async () => {};
  if (dev) {
    const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
    ctx = await br.newContext({ ...pw.devices[dev === "phone" ? "iPhone 13" : "iPad Pro 11 landscape"] }); close = () => br.close(); const code = fs.readFileSync(src, "utf8"); inject = (p) => p.addScriptTag({ content: code });
  } else {
    ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "mlbc-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 900 }, args: [`--disable-extensions-except=${src}`, `--load-extension=${src}`, "--no-sandbox"] }); close = () => ctx.close();
  }
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.protocol === "chrome-extension:") return r.continue();
    if (/league\/league\.json/.test(u.pathname)) return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(league(all)) });
    if (u.host !== "play.smallball.com") return r.abort();
    return r.request().resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: page }) : r.fulfill({ contentType: "application/json", body: "{}" }); });
  await ctx.addInitScript(() => { try { localStorage.setItem("sbx-tour-v1", "1"); localStorage.setItem("sbx-start", "sb"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); } catch (_) {} });
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("https://play.smallball.com/#/season"); await inject(p);
  const n = (all ? "all games used" : "games left") + (dev ? " (" + dev + ")" : "");
  try {
    await p.waitForSelector("#sbx-live [data-mlbchip]", { state: "attached", timeout: 25000 });
    const s = await p.evaluate(() => { const b = document.querySelector("#sbx-live [data-mlbchip]"), d = [...b.querySelectorAll("span")].find((x) => /^\d+$/.test(x.textContent.trim())); return { n: d ? +d.textContent : 0, title: b.title }; });
    ok(s.n === want, `${n}: the chip shows ${want || "no number"}`, s);
    ok(want ? s.title.includes(`(${want} teams have a game to play)`) : !/to play/.test(s.title), `${n}: the hover text matches`, s);
    if (shot && !all) await p.screenshot({ path: shot });
    await p.evaluate(() => document.querySelector("#sbx-live [data-mlbchip]").click()); await p.waitForTimeout(600);
    const plays = await p.evaluate(() => [...document.querySelectorAll("#sbx-live a")].filter((a) => /▶ Play/.test(a.textContent)).length);
    ok(plays === want, `${n}: the card has a ▶ Play for each of them (${want})`, plays);
    if (!all) {   // ▶ Play folds every chip card before the next page loads
      await p.evaluate(() => { for (const k of ["", "-games"]) sessionStorage.setItem("sbx-live-grp" + k, JSON.stringify({ hill: true, farm: true, tour: true })); });
      await Promise.all([p.waitForNavigation({ timeout: 15000 }), p.evaluate(() => [...document.querySelectorAll('#sbx-live a[href*="sbx_as="]')][0].click())]);
      await inject(p); await p.waitForSelector("#sbx-live [data-mlbchip]", { state: "attached", timeout: 25000 }); await p.waitForTimeout(1500);
      const f = await p.evaluate(() => ({ url: location.href, chip: !!document.querySelector("#sbx-live [data-mlbchip]"), card: [...document.querySelectorAll("#sbx-live a")].filter((x) => /▶ Play/.test(x.textContent)).length, grp: [sessionStorage.getItem("sbx-live-grp"), sessionStorage.getItem("sbx-live-grp-games")].filter((v) => /true/.test(v || "")) }));
      ok(/sbx_as=101#\/team\/901/.test(f.url), `${n}: ▶ Play opens the opponent as your club`, f);
      ok(f.chip && !f.card && !f.grp.length, `${n}: the next page starts with the MLB and Hill cards folded to their chips`, f);
      if (shot) await p.screenshot({ path: shot.replace(/\.png$/, "-next.png") });
    }
  } catch (e) { ok(false, n + ": ran", String(e).slice(0, 300)); }
  ok(!errs.length, `${n}: no page errors`, errs); await close();
}
await Promise.all([run(false, 2), run(true, 0)]);
console.log(fail ? `${fail} FAILED` : "all ok"); process.exit(fail ? 1 : 0);
