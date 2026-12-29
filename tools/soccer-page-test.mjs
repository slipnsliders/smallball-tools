// ⚽ The baseball kit stays off SmallBall Soccer (play.smallball.com/soccer) and still runs on baseball pages.
// Only the ⚾/⚽ flip button (sport.js) may run there, and nothing shows until soccer opens (docs/soccer/flip.json); its own check: tools/sport-flip-test.mjs
// usage: node tools/soccer-page-test.mjs [extension folder] [phone script] [iPad script]
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const ext = path.resolve(process.argv[2] || "club-kit/extension"), scripts = process.argv.slice(3);
const PAGE = (t) => `<!doctype html><html><head><title>${t}</title></head><body><header class="top"><div class="wrap"><nav class="main" id="nav"><a href="#/club">Club</a><a href="#/matches">Matches</a></nav><div class="who" id="who"></div></div></header><main class="wrap" id="view"><h1>${t}</h1></main></body></html>`;
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : " -> " + JSON.stringify(x))); if (!c) bad++; };
const route = (ctx) => ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.protocol === "chrome-extension:") return r.continue(); if (u.hostname !== "play.smallball.com") return r.abort();
  return r.request().resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: PAGE(u.pathname === "/soccer" ? "Soccer" : "Baseball") }) : r.fulfill({ contentType: "application/json", body: "{}" }); });
const pieces = (p) => p.evaluate(() => document.querySelectorAll("[id^=sbx],[class*=sbx],[id^=tk-]").length);
const check = async (ctx, name, add) => {
  const p = await ctx.newPage(); await p.goto("https://play.smallball.com/soccer"); if (add) await p.addScriptTag({ content: add }); await p.waitForTimeout(3500);
  ok((await pieces(p)) === 0, name + ": nothing of the kit on the soccer page", await pieces(p));
  for (const l of ["club", "matches"]) { await p.click(`a[href$="#/${l}"]`); await p.waitForTimeout(500); ok(p.url() === "https://play.smallball.com/soccer#/" + l, name + ": the " + l + " link stays on soccer", p.url()); if (!p.url().includes("/soccer")) break; }
  const b = await ctx.newPage(); await b.goto("https://play.smallball.com/"); if (add) await b.addScriptTag({ content: add }); await b.waitForTimeout(3500);
  ok((await pieces(b)) > 0, name + ": the kit still runs on baseball", 0);
};
const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "soc-")), { executablePath: "/usr/bin/google-chrome", headless: true, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
await route(ctx); await check(ctx, "computer"); await ctx.close();
if (scripts.length) { const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
  for (const f of scripts) { const code = fs.readFileSync(f, "utf8"), c = await br.newContext({ ...pw.devices[/iPad/.test(f) ? "iPad Pro 11" : "iPhone 13"] }); await route(c);
    await check(c, path.basename(f), code); await c.close(); }
  await br.close(); }
console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
