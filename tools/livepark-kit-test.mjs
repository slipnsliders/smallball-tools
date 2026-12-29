// 🐬 Living parks with the whole Club Kit loaded in Chrome as an add-on, on SmallBall's demo game (no account, no real game): Modern Ocean
// Park comes alive by itself, in SBSN On Air's tab and a Community Channel frame too, and the ⚙ switch stops it. The rest: livepark-test.mjs.
// usage: node tools/livepark-kit-test.mjs [extension folder] [picture folder]
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const ext = path.resolve(process.argv[2] || path.join(root, "club-kit/extension")), PICS = process.argv[3]; if (PICS) fs.mkdirSync(PICS, { recursive: true });
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8"); let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
const skin = "data:image/jpeg;base64," + fs.readFileSync(get("https://smallball-bot.bamafan425.workers.dev/skins/c12-modern-ocean-park-b6eax.jpg")).toString("base64");
async function run(name, feat, want, { air = false, frame = false } = {}) {
  const x = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "lp-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 900 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  await x.route("**/*", (r) => { const u = new URL(r.request().url()); if (/^(data|blob|chrome-extension):/.test(u.protocol)) return r.continue(); const L = /skins\/live\/(ocean\/\w+\.webp)$/.exec(u.pathname); if (L) return r.fulfill({ path: path.join(root, "docs/skins/live", L[1]), contentType: "image/webp", headers: { "access-control-allow-origin": "*" } });
    if (u.hostname !== "play.smallball.com") return r.abort(); if (u.pathname === "/holder") return r.fulfill({ contentType: "text/html", body: '<iframe src="/training?demo&watch=0&park=12&sbch=1" style="width:900px;height:600px"></iframe>' }); if (u.pathname === "/training") return r.fulfill({ contentType: "text/html", body: html });
    if (/^\/(game\/|img|sprite|msgbar|parks)/.test(u.pathname)) { try { const f = get(u.href); return r.fulfill({ path: f, contentType: f.includes(".json") ? "application/json" : f.includes(".js") ? "text/javascript" : f.includes(".webp") ? "image/webp" : f.includes(".jpg") ? "image/jpeg" : "image/png" }); } catch (_) {} } return r.fulfill({ status: 404, contentType: "application/json", body: "{}" }); });
  if (!x.serviceWorkers()[0]) await x.waitForEvent("serviceworker", { timeout: 15000 }).catch(() => null);
  const p = await x.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 200))); await p.goto("https://play.smallball.com/training?x");
  await p.evaluate(({ feat, skin, air }) => { ["sbx-grumpy-ad", "sbx-tour-v1", "sbx-watch-tour-v1"].forEach((k) => localStorage.setItem(k, "1")); localStorage.setItem("sbx-features", JSON.stringify({ wnpop: false, tnpromo: false, cfbpop: false, chnudge: false, ...feat })); localStorage.setItem("sbx-skins", JSON.stringify({ 12: { src: skin, name: "Modern Ocean Park" } })); if (air) sessionStorage.setItem("sbx-onair-tab", "1"); }, { feat, skin, air });
  await p.goto("https://play.smallball.com/training?x&r=1"); await p.waitForTimeout(3000);   // the kit writes its switches down and moves the skin into the browser's database
  await p.goto("https://play.smallball.com" + (frame ? "/holder" : "/training?demo&watch=0&park=12"), { waitUntil: "load" }); await p.waitForTimeout(500); const f = frame ? p.frames().find((q) => /sbch/.test(q.url())) : p;
  const got = await f.waitForFunction((s) => window.__sbxLive && (__sbxLive.state === s) && (s !== "on" || __sbxLive.n > 5), want, { timeout: 40000 }).then(() => true, () => false); ok(got, name, await f.evaluate(() => window.__sbxLive && [__sbxLive.state, __sbxLive.fps, __sbxLive.n, __sbxLive.err]));
  if (PICS) await p.screenshot({ path: `${PICS}/kit-${name.replace(/\W+/g, "-")}.png` }); ok(!errs.length, name + ": no page errors", errs); await x.close();
}
await Promise.all([run("on to start: alive", {}, "on"), run("switch off: still", { livepark: false }, "off"), run("On Air tab: alive", {}, "on", { air: true }), run("Channel frame: alive", {}, "on", { frame: true })]);
console.log(bad ? bad + " failed" : "all ok"); process.exit(bad ? 1 : 0);
