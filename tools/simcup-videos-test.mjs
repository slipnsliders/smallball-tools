// 📼 Test: the Sim Cup broadcasts page (docs/simcup/night1/, videos.js) and its way in on the Sim Cup home page, with a pretend YouTube. node tools/simcup-videos-test.mjs [--shots=folder]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);
let fail = 0; const ok = (c, n, x) => { console.log((c ? "  ok   " : "  FAIL ") + n + (c || x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) fail++; };
const win = {}; new Function("window", "document", fs.readFileSync(path.join(root, "docs/simcup/videos.js"), "utf8"))(win, { currentScript: null }); const LIST = win.SimVideos.LIST, V = LIST.find((x) => x.night === 1);
ok(LIST.every((x) => x.parts.every((p) => /^[\w-]{11}$/.test(p)) && fs.existsSync(path.join(root, "docs/simcup/night" + x.night + "/index.html"))), "every night has its page and real video ids");
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "playwright", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const br = await pw.chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
async function run(tag, width, height) {
  const ctx = await br.newContext({ viewport: { width, height } }), errs = [], p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errs.push(e.message));
  await ctx.route("**/*", async (rt) => { const u = new URL(rt.request().url()); if (u.host === "smallball.club") { const f = path.join(root, "docs", u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); return fs.existsSync(f) ? rt.fulfill({ path: f }) : rt.fulfill({ status: 404 }); }
    if (u.pathname === "/iframe_api") return rt.fulfill({ contentType: "text/javascript", body: "window.YT={Player:function(f,o){window.PLAY=function(id){o.events.onStateChange({target:{getVideoData:function(){return{video_id:id}}}})}}};onYouTubeIframeAPIReady();" });
    if (u.host === "www.youtube.com") return rt.fulfill({ contentType: "text/html", body: "<body style='background:#234'>" }); return shots && /^fonts\./.test(u.host) ? rt.continue() : rt.abort(); });
  const src = () => p.getAttribute(".tv iframe", "src"), lit = () => p.$$eval(".pts button", (L) => L.map((b) => b.getAttribute("aria-pressed") === "true").indexOf(true)), side = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), pic = (n) => (shots ? p.screenshot({ path: path.join(shots, "vid-" + tag + "-" + n + ".png") }) : 0);
  await p.goto("https://smallball.club/simcup/night1/"); await p.waitForFunction(() => window.PLAY); let s = await src();
  ok(s.includes("/embed/" + V.parts[0] + "?") && s.includes("playlist=" + V.parts.slice(1).join(",")) && !/autoplay=1/.test(s) && (await lit()) === 0, tag + ": opens on part 1, the rest lined up", s);
  ok((await p.$$(".pts button")).length === V.parts.length && (await side()) && (await p.evaluate(() => document.querySelector(".pts").getBoundingClientRect().bottom < innerHeight)), tag + ": video and parts fit on the first screen");
  ok(!/\d+\s*-\s*\d+|champion|beat |won /i.test(await p.innerText("main")), tag + ": no scores or winners"); await p.waitForTimeout(shots ? 700 : 0); await pic("night1");
  await p.evaluate((id) => window.PLAY(id), V.parts[1]); ok((await lit()) === 1, tag + ": part 2 lights up when it starts"); await p.click('.pts [data-i="2"]'); s = await src(); ok(s.includes("/embed/" + V.parts[2]) && !/playlist/.test(s) && /autoplay=1/.test(s) && (await lit()) === 2, tag + ": jump to part 3", s);
  await p.goto("https://smallball.club/simcup/"); await p.waitForSelector("#missed:not([hidden])"); ok((await p.$eval("#missed .big", (a) => a.href)) === "https://smallball.club/simcup/night" + LIST[0].night + "/" && (await side()), tag + ": the way in on the home page"); await p.waitForTimeout(shots ? 700 : 0); await pic("home");
  ok(!errs.length, tag + ": no page errors", errs); await ctx.close();
}
await Promise.all([run("pc", 1366, 850), run("phone", 390, 844)]);
await br.close(); console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0);
