// 📅 "Today on SBSN" on the Companion's Game tab: only when the broadcast sends its program guide. Usage: node tools/sbsn-guide-test.mjs [shot.png]
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "playwright", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
const docs = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "../docs"), T = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json" }; let fail = 0;
const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : " -> " + JSON.stringify(x))); if (!c) fail++; }, b = await pw.chromium.launch();
const at = Date.now(), next = Array.from({ length: 9 }, (_, i) => ({ t: at + (i + 1) * 36e5, n: i ? "Show " + i : "Hill <b>Report</b>", d: i ? "" : "The ladder", k: "show" }));
const run = async (guide, shot) => {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: shot ? 2 : 1, timezoneId: "America/Denver" }), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.route("**/*", (r) => { const u = new URL(r.request().url()); if (/^sbsn-live/.test(u.host) && u.pathname === "/state") return r.fulfill({ json: { v: 1, live: true, at: Date.now(), title: "SBSN", game: { away: "Rockets", home: "Comets", sa: "1", sh: "2", inn: "TOP 3" }, guide }, headers: { "access-control-allow-origin": "*" } });
    if (u.host !== "smallball.club") return r.abort(); let f = path.join(docs, u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "application/octet-stream" }) : r.fulfill({ status: 404 }); });
  await p.goto("https://smallball.club/sbsnlive/"); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('[data-tab="game"]').click()); await p.waitForTimeout(3000); await p.evaluate(() => { const t = document.getElementById("tour"); if (t) t.remove(); }); return { p, errs };
};
const off = await run(undefined); ok(await off.p.locator("#today").count() === 0 && /Rockets/.test(await off.p.locator("#main").innerText()), "guide off: the Game tab as before, no guide"); ok(!off.errs.length, "no page errors", off.errs);
const on = await run({ now: { n: "SBSN Midday", d: "The Hill and more" }, next }, process.argv[2]), tx = await on.p.locator("#today").innerText().catch(() => "");
ok(/On now: SBSN Midday/.test(tx) && /Hill <b>Report<\/b>/.test(tx) && / ET/.test(tx) && /your time/.test(tx), "guide on: what's on now and next, Eastern first, names as plain text", tx);
await on.p.locator("#gddet summary").click(); await on.p.waitForTimeout(6000); ok(await on.p.locator("#gddet[open]").count() === 1 && await on.p.locator("#gddet li").count() === 5, "the rest of the day stays open while the score updates");
ok(await on.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing hangs off the side on a phone"); ok(!on.errs.length, "no page errors", on.errs);
if (process.argv[2]) { await on.p.evaluate(() => document.querySelector("#today").scrollIntoView()); await on.p.screenshot({ path: process.argv[2] }); }
await b.close(); console.log(fail ? fail + " FAILED" : "All good"); process.exit(fail ? 1 : 0);
