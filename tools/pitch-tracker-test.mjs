// 🎯 Pitch tracker (kit.js PTK, gc-bridge.js callHook) on a real finished SmallBall game, played by SmallBall's own engine in the
// real page, no account. Checks every pitch gets its result, the totals agree with SmallBall's own, clear calls match the zone,
// the umpire calls every pitch, a rewind shows nothing early, and the tab, views and switch work.
// usage: node tools/pitch-tracker-test.mjs [--game=29469] [--ext=club-kit/extension] [--shots=<dir>]
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), arg = (k, d) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").slice(k.length + 3) || d;
const ext = path.resolve(arg("ext", path.join(root, "club-kit/extension"))), gid = arg("game", "29469"), shots = arg("shots", "");
let pw; for (const p of ["playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
const c = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ptk-")), { headless: true, channel: "chromium", viewport: { width: 1720, height: 1190 }, proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined,
  args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext, "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await c.route("https://smallball.club/club-kit/img/pitch-*", (r) => r.fulfill({ path: path.join(root, "docs/club-kit/img", path.basename(new URL(r.request().url()).pathname)), contentType: "image/webp" }));
const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
await p.goto("https://play.smallball.com/training?watch=" + gid, { waitUntil: "domcontentloaded", timeout: 60000 }); await p.waitForSelector("#sbx-gs .ptk-t", { timeout: 30000 }); await p.waitForTimeout(2500);
const txt = (s) => p.evaluate((s) => document.querySelector(s)?.textContent || "", s), shot = async (n) => { if (shots) await (await p.$("#sbx-gs")).screenshot({ path: path.join(shots, n + ".png") }); };
const data = () => p.evaluate(() => new Promise((r) => { document.addEventListener("sbx-gc-data", (e) => r(JSON.parse(e.detail)), { once: true }); document.dispatchEvent(new CustomEvent("sbx-gc-get", { detail: "{}" })); }));
ok(/This game/.test(await txt("#sbx-gs .ptk-t .on")), "opens on This game"); await p.click('#sbx-gs [data-ptt="p"]'); ok(!!(await p.$("#sbx-gs .ptk-f")), "🎯 Pitches opens");
// on to the 9-pitch walk in the 4th (any at-bat of 6+ pitches does for another game)
await p.evaluate(() => { window.__calls = []; document.addEventListener("sbx-gc-call", (e) => __calls.push(JSON.parse(e.detail))); const e = smallball; let n = 0, a = "", k = 0, lp = e.pitch; while (n++ < 4e5 && !e.gameOver) { e.step(16); if (e.pitch !== lp && e.pitch) { lp = e.pitch; const id = e.top + "" + e.inning + e.atBatIdx; k = id === a ? k + 1 : 1; a = id; } if (k >= 6 && e.phase === "result" && /Walk|Strikeout|Caught|hit/.test((e.feedback || {}).text)) break; } });
await p.waitForTimeout(1900); const rows = await p.$$eval("#sbx-gs .ptk-l > div", (l) => l.map((x) => x.textContent)); ok(rows.length >= 6, "the at-bat lists every pitch", rows.length); ok(!!(await p.$('#sbx-gs .ptk-f image[href^="/sprite/stance"]')), "the real batter is in the box", await p.evaluate(() => document.querySelector('.ptk-f image.px').getAttribute("href")));
const say = await txt("#sbx-gs .ptk-u"); ok(say && !/Play ball/.test(say), "the umpire makes the call", say); await shot("at-bat");
await p.click('#sbx-gs [data-ptv="all"]'); ok((await p.$$("#sbx-gs .ptk-p button")).length >= 2, "whole game: a button per pitcher"); 
// play it for real, frame by frame: a call for each pitch
const live = await p.evaluate(async () => { const e = smallball; let n0 = __calls.length, np = 0, lp = e.pitch; for (let i = 0; i < 60; i++) { let g = 0; while (g++ < 9000 && !(e.pitch && e.pitch !== lp)) e.step(16); lp = e.pitch; np++; g = 0; while (g++ < 9000 && e.phase !== "result" && e.phase !== "change" && !e.gameOver) e.step(16); await new Promise((r) => setTimeout(r, 170)); } return [np, __calls.length - n0, [...new Set(__calls.slice(n0).map((c) => c.r))]]; }); ok(live[1] >= live[0] - 1, "a call for every pitch", live);
await p.evaluate(() => { while (!smallball.gameOver) smallball.step(16); }); const d = await data(); await p.waitForTimeout(1800); await shot("whole-game");
const P = d.pt.filter((x) => x.r), lost = d.pt.filter((x) => !x.r).length, tot = await p.evaluate(() => [smallball.strikeouts, smallball.walks, smallball.homers, smallball.pitchCount]);
ok(lost <= 1, "every pitch has its result", { pitches: P.length, without: lost });
ok(P.filter((x) => /^Strikeout/.test(x.r)).length === tot[0] && P.filter((x) => x.r === "Walk").length === tot[1] && P.filter((x) => /home run/i.test(x.r)).length === tot[2], "strikeouts, walks and homers agree with SmallBall's", tot);
const X = 17 / 24 + 2.9 / 12, inn = (x) => Math.min(X - Math.abs(x.x), x.z - 2.45, 3.9 - x.z), tk = P.filter((x) => /^(Ball|Walk|Called strike|Strikeout looking)$/.test(x.r) && !x.bounced), clear = tk.filter((x) => Math.abs(inn(x)) > 0.23);
ok(clear.length > 40 && clear.every((x) => /^(Ball|Walk)$/.test(x.r) === inn(x) < 0), "every clear pitch was called by the zone", [clear.length, tk.length]);
await p.click('#sbx-gs [data-ptv="cc"]'); await p.waitForTimeout(300); ok(/Too close to call/.test(await txt("#sbx-gs")), "close calls", (await txt("#sbx-gs .ptk-h"))); await shot("close-calls");
ok(await p.evaluate(() => { const g = document.getElementById("sbx-gs"); return g.scrollWidth <= g.clientWidth + 1; }), "nothing runs off the side");
// rewind: nothing from later in the game shows
const early = P[20]; await p.evaluate((k) => document.dispatchEvent(new CustomEvent("sbx-gc-seek", { detail: JSON.stringify({ clk: k }) })), early.rk + 200); await p.waitForTimeout(3500); await p.click('#sbx-gs [data-ptv="all"]'); await p.waitForTimeout(1600);
const seen = await p.evaluate(() => [smallball.clock, ...[...document.querySelectorAll("#sbx-gs .ptk-s b")].map((b) => b.textContent)]); ok(+seen[1] <= 40, "a rewind hides later pitches", seen);
// the switch and memory
await p.reload({ waitUntil: "domcontentloaded" }); await p.waitForSelector("#sbx-gs .ptk-t", { timeout: 30000 }); ok(/Pitches/.test(await txt("#sbx-gs .ptk-t .on")), "your tab is remembered");
ok(!errs.length, "no page errors", errs); await c.close(); console.log(bad ? bad + " FAILED" : "all ok"); process.exit(bad ? 1 : 0);
