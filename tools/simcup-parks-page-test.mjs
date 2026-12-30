// 🏟 Test: the stadium idea page (docs/simcup/parks/). Fills the form in against a stand-in bot; nothing is really sent. node tools/simcup-parks-page-test.mjs [--shots=folder]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../docs"), shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);
let fail = 0; const ok = (c, n, x) => { console.log((c ? "  ok   " : "  FAIL ") + n + (c || x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) fail++; };
const require = createRequire(import.meta.url); let pw;
for (const p of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const br = await pw.chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const [tag, width, height] of [["computer", 1280, 900], ["phone", 390, 844]]) {
  const ctx = await br.newContext({ viewport: { width, height } }), p = await ctx.newPage(), errs = [], sent = []; let up = false; p.on("pageerror", (e) => errs.push(e.message));
  await ctx.route("**/*", (rt) => {
    const u = new URL(rt.request().url());
    if (/workers\.dev$/.test(u.host)) { if (u.pathname !== "/feedback" || rt.request().method() !== "POST") return rt.fulfill({ json: {} }); sent.push(rt.request().postDataJSON()); return up ? rt.fulfill({ json: { ok: true, id: "abc123def4567", tok: "a".repeat(32), pack: 1 } }) : rt.fulfill({ json: { error: "Too many." } }); }
    if (u.host !== "smallball.club") return rt.abort();
    const f = path.join(root, u.pathname.replace(/\/$/, "/index.html")); return fs.existsSync(f) && fs.statSync(f).isFile() ? rt.fulfill({ path: f }) : rt.fulfill({ status: 404, body: "" });
  });
  await p.goto("https://smallball.club/simcup/parks/"); await p.waitForTimeout(500);
  await p.click("#send"); ok(/name first/.test(await p.textContent("#err")) && !sent.length, tag + ": an empty form isn't sent");
  await p.fill("#park", "Harbor <b>Field"); await p.fill("#place", "A foggy harbor town in fall."); await p.fill("#name", "Test Owner");
  const was = await p.innerHTML("#draw"); await p.fill("#dc", "9999"); await p.fill("#hl", "40"); await p.press("#hl", "Tab"); ok(await p.inputValue("#dc") === "450" && await p.innerHTML("#draw") !== was, tag + ": numbers stay sensible and the sketch follows");
  await p.click('.chips[data-q="Fly balls"] button:has-text("Die early")');
  if (shots) await p.screenshot({ path: path.join(shots, tag + ".png"), fullPage: true });
  await p.click("#send"); await p.waitForFunction(() => /Too many/.test(document.getElementById("err").textContent)); ok(await p.inputValue("#park") === "Harbor <b>Field" && await p.isEnabled("#send"), tag + ": a refusal keeps what they typed");
  up = true; await p.click("#send"); await p.waitForSelector("#done:not([hidden])"); const o = sent.at(-1);
  ok(o.do === "send" && o.ty === "idea" && o.area === "simpark" && /280 left, 450 center, 270 right/.test(o.t) && /40 left/.test(o.t) && /Fly balls: Die early/.test(o.t), tag + ": the idea has every number", o);
  ok(await p.textContent("#done h2") === "Harbor <b>Field is in!" && await p.evaluate(() => JSON.parse(localStorage["sbc-fb-mine"])[0].id) === "abc123def4567", tag + ": thanks, and kept under My feedback");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !errs.length, tag + ": nothing sticks out, no errors", errs); await ctx.close();
}
await br.close(); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
