// 🕺 Dugout dance with the whole Club Kit loaded in Chrome as an add-on, on SmallBall's demo game (no account, no real game):
// shows by itself, carries the 🔕 link, 🔕 stops it for good, ⚙ switch and 😤 Grumpy Mode turn it off. The scene itself: dugout-test.mjs.
// usage: node tools/dugout-kit-test.mjs [extension folder] [picture folder]
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const ext = path.resolve(process.argv[2] || path.join(root, "club-kit/extension")), PICS = process.argv[3]; if (PICS) fs.mkdirSync(PICS, { recursive: true });
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8"); let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
async function run(name, set, want, more) {
  const x = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "vd-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 900 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  await x.route("**/*", (r) => { const u = new URL(r.request().url()); if (/^(data|blob|chrome-extension):/.test(u.protocol)) return r.continue(); if (u.hostname !== "play.smallball.com") return r.abort(); if (u.pathname === "/training") return r.fulfill({ contentType: "text/html", body: html }); if (/^\/(game\/|img|sprite|msgbar|parks)/.test(u.pathname)) { try { const f = get(u.href); return r.fulfill({ path: f, contentType: f.includes(".json") ? "application/json" : f.includes(".js") ? "text/javascript" : f.includes(".webp") ? "image/webp" : f.includes(".jpg") ? "image/jpeg" : "image/png" }); } catch (_) {} } return r.fulfill({ status: 404, contentType: "application/json", body: "{}" }); });
  if (!x.serviceWorkers()[0]) await x.waitForEvent("serviceworker", { timeout: 15000 }).catch(() => null);
  const go = async (first) => { const p = await x.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message.slice(0, 200)));
    if (first) { await p.goto("https://play.smallball.com/training?x"); await p.evaluate((set) => { ["sbx-grumpy-ad", "sbx-tour-v1", "sbx-watch-tour-v1"].forEach((k) => localStorage.setItem(k, "1")); for (const k in set) localStorage.setItem(k, set[k]); }, set); }
    await p.goto("https://play.smallball.com/training?demo&watch=0", { waitUntil: "load" }); await p.waitForFunction(() => window.smallball && window.smallballView && document.documentElement.dataset.sbxVdance !== undefined, null, { timeout: 40000 }).catch(() => {});
    await p.evaluate(async () => { const e = smallball, w = (ms) => new Promise((r) => setTimeout(r, ms)); e.seed = 5146; e.reset("watch"); while (!e.gameOver && !(e.inning >= 9 && e.bso.out === 2)) e.step(16); await w(2600); let n = 0; while (!e.gameOver) { e.step(16); n += 16; if (n % 16000 === 0) await w(300); } });
    const up = await p.waitForSelector("#sbx-vdance canvas", { timeout: 9000 }).then(() => true, () => false); return { p, up }; };
  const { p, up } = await go(true); ok(up === want, name, up); if (more) await more(p, go); ok(!p.errs.length, name + ": no page errors", p.errs); await x.close();
}
const F = (o) => ({ "sbx-features": JSON.stringify({ wnpop: false, tnpromo: false, cfbpop: false, chnudge: false, ...o }) });
await Promise.all([
  run("on to start: it shows", F({}), true, async (p, go) => { await p.waitForTimeout(900); if (PICS) await p.screenshot({ path: PICS + "/kit.png" }); ok(await p.evaluate(() => !!document.querySelector("#sbx-vdance > .sbx-pmute")), "it carries the 🔕 link"); await p.click("#sbx-vdance > .sbx-pmute"); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById("sbx-vdance") && JSON.parse(localStorage.getItem("sbx-pops")).mute.includes("vdance")), "🔕 closes it and is remembered"); await p.close(); const b = await go(false); ok(!b.up, "🔕: not after the next game"); }),
  run("⚙ switch off: nothing", F({ vdance: false }), false), run("😤 Grumpy: nothing", F({ grumpy: true }), false)]);
console.log(bad ? bad + " failed" : "all ok"); process.exit(bad ? 1 : 0);
