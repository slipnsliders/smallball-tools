// 📺 Multiview is off to start (Benton, Dec 28, 2026): no menu row, no Add this game chip, no SmallCast button, no score blur,
// until ⚙ → 📺 Game player → Multiview is on. A stand-in for the Multiview add-on is on the page either way.
// usage: node tools/multiview-hidden-test.mjs [kit folder]        (the private kit brings its own Multiview, tk.js)
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const src = path.resolve(process.argv[2] || path.join(path.dirname(url.fileURLToPath(import.meta.url)), "../club-kit/extension")), own = fs.existsSync(path.join(src, "tk.js"));
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const css = "body{margin:0;background:#123;color:#eee;font:14px sans-serif}.stage-wrap{position:relative;width:1000px;height:560px;background:#1c9a34}";
const add = own ? "" : `<button id="tk-launch">Multiview</button><button id="tk-qthis">Add this game</button>`;
const blur = `<table><tr><td class="tk-hide" id="t-blur">4 – 2</td></tr></table><style>.tk-hide{filter:blur(7px)}</style>`;
const game = `<!doctype html><html><head><meta charset="utf-8"><title>SmallBall</title><style>${css}</style></head><body><header class="top"><nav id="nav"></nav></header><main class="wrap main"><div class="stage-col"><div class="stage-wrap"><canvas id="c" width="1160" height="730"></canvas></div></div><b id="name-a">Away</b><b id="name-b">Home</b><b id="score-a">1</b><b id="score-b">0</b><span id="inning">Top 1st</span><span id="count">0-0</span><span id="outs">0 out</span><ul id="playlog"></ul></main>${add}${blur}</body></html>`;
const site = `<!doctype html><html><head><meta charset="utf-8"><title>SmallBall</title><style>${css}</style></head><body><header class="top"><nav id="nav"><a href="#/">Home</a><a href="#/games">Games</a></nav></header><main class="wrap"></main>${add}${blur}</body></html>`;
async function run(on) {
  const n = on ? "switch on" : "to start", ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckmv-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1500, height: 950 }, args: [`--disable-extensions-except=${src}`, `--load-extension=${src}`, "--no-sandbox", "--headless=new"], ignoreDefaultArgs: ["--disable-extensions"] });
  await ctx.route("**/*", async (r) => { const u = new URL(r.request().url()); if (u.protocol === "chrome-extension:") return r.continue(); if (u.host !== "play.smallball.com") return r.abort(); if (r.request().resourceType() === "document") return r.fulfill({ contentType: "text/html", body: u.pathname === "/training" ? game : site }); return r.fulfill({ contentType: "application/json", body: "{}" }); });
  await ctx.addInitScript((v) => { try { localStorage.setItem("sbx-tour-v1", "1"); localStorage.setItem("sbx-watch-tour-v1", "1"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); localStorage.setItem("sbx-popmode", "grumpy"); localStorage.setItem("sbx-land05", "1"); if (v && !localStorage.getItem("t-set")) { localStorage.setItem("t-set", "1"); localStorage.setItem("sbx-features", JSON.stringify({ mview: true })); } } catch (_) {} }, on);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  try {
    for (const u of ["/#/games", "/training?watch=123"]) {
      await p.goto("about:blank"); await p.goto("https://play.smallball.com" + u); await p.waitForSelector("#sbx-set-launch", { state: "attached", timeout: 20000 }); await p.waitForTimeout(4500);
      const where = n + (u.includes("watch") ? ", game page" : ", site page");
      const s = await p.evaluate(() => { const v = (q) => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0; }; return { there: !!document.getElementById("tk-launch"), big: v("#tk-launch"), chip: v("#tk-qthis"), blur: getComputedStyle(document.getElementById("t-blur")).filter, cast: [...document.querySelectorAll("#sbx-cast [data-cbc]")].length, castUp: !!document.getElementById("sbx-cast"), bar: !!document.getElementById("sbx-wbar"), title: document.getElementById("sbx-set-launch").title }; });
      ok(s.there && !s.big, where + ": Multiview's own button stays hidden", s); ok(!/multiview/i.test(s.title), where + ": not named on the Club Kit button", s.title);
      if (u.includes("watch")) { ok(s.chip === on, where + `: Add this game chip ${on ? "shows" : "is gone"}`, s); if (s.castUp) ok(s.cast === (on ? 1 : 0), where + `: SmallCast button ${on ? "shows" : "is gone"}`, s); else console.log("  --   SmallCast did not draw on the stand-in page"); }
      ok(on ? /blur/.test(s.blur) : s.blur === "none", where + `: score blur ${on ? "on" : "off"}`, s.blur);
      await p.evaluate(() => { document.querySelectorAll("#sbx-modal,#sbx-storecard,#sbx-tnpromo,#sbx-grumpy").forEach((e) => e.remove()); });
      await p.evaluate(() => { const q = document.getElementById("tk-qthis"); if (q && !document.getElementById("sbx-wbar")) q.remove(); });   // no watch bar on the stand-in: the chip would float over the button
      await p.click("#sbx-set-launch"); await p.waitForTimeout(400); const m = await p.evaluate(() => (document.getElementById("sbx-kitmenu") || {}).textContent || "");
      ok(/All settings/.test(m) && /Multiview/.test(m) === on, where + `: 🧰 menu ${on ? "has" : "doesn't have"} Multiview`, m);
      if (!u.includes("watch")) { await p.click('#sbx-kitmenu [data-k="set"]'); await p.waitForTimeout(1500); const t = await p.evaluate(() => { const c = [...document.querySelectorAll("#sbx-set .s-card")].find((x) => (x.querySelector("b") || {}).textContent === "📺 Multiview"); return c ? { on: c.classList.contains("on") } : null; }); ok(t && t.on === on, n + ": the switch is in settings, " + (on ? "on" : "off"), t); }
    }
  } catch (e) { ok(false, n + " ran", String(e).slice(0, 300)); }
  ok(!errs.length, n + ": no page errors", errs); await ctx.close();
}
await Promise.all([run(false), run(true)]);
console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
