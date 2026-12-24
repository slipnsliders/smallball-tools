// 📺 The "SBSN is live now" card on smallball.club: once a day at most, a week off after ✕, never with the Rip Party strip.
// Usage: node tools/live-card-test.mjs
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "playwright", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
const docs = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "../docs"), T = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json" }; let fail = 0;
const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) fail++; }, b = await pw.chromium.launch();
async function open(o = {}) {
  const ctx = await b.newContext(o.phone ? { ...pw.devices["iPhone 13"] } : {}); if (o.nostore) await ctx.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("no"); }; Object.defineProperty(Document.prototype, "cookie", { get: () => "", set: () => {} }); });
  const S = { party: !!o.party, live: true };
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()), J = (j) => r.fulfill({ json: j, headers: { "access-control-allow-origin": "*" } });
    if (/\/cards\/party$/.test(u.pathname) && /workers/.test(u.host)) return J({ ok: true, on: S.party, end: Date.now() + 9e7, now: Date.now() });
    if (u.host.startsWith("smallball-bot") && u.pathname === "/live") return J({ live: S.live, id: "s" + Math.random() });
    if (u.host !== "smallball.club") return r.abort(); let f = path.join(docs, u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "application/octet-stream" }) : r.fulfill({ status: 404, body: "" }); });
  const card = async (at) => { const p = await ctx.newPage(); await p.goto("https://smallball.club/" + at); await p.waitForTimeout(3500); const el = await p.$("#sbc-sbsn-live"); return { p, up: !!el }; };
  return { ctx, S, card };
}
const age = (p, h) => p.evaluate((h) => { for (const k of ["sbc-sbsn-nudge-at", "sbc-sbsn-nudge-x"]) { const v = +localStorage.getItem(k); if (v) { localStorage.setItem(k, v - h * 36e5); document.cookie = k + "=" + (v - h * 36e5) + ";path=/;max-age=1209600"; } } }, h);
for (const phone of [0, 1]) { const n = phone ? "iPhone: " : "computer: ", w = await open({ phone }); let c = await w.card("play/"); ok(c.up, n + "shows once"); ok(!(await w.card("stats/")).up && !(await w.card("")).up, n + "not on the next pages or tabs, not even when the stream restarts");
  await c.p.evaluate(() => localStorage.clear()); ok(!(await w.card("stats/")).up, n + "the cookie remembers it too"); await c.p.evaluate(() => localStorage.setItem("sbc-sbsn-nudge-at", String(Date.now()))); await age(c.p, 25); c = await w.card("stats/"); ok(c.up, n + "back a day later");
  await c.p.evaluate(() => document.querySelector("#sbc-sbsn-live").shadowRoot.querySelector(".x").click()); await age(c.p, 25); ok(!(await w.card("play/")).up, n + "closed with ✕: not the next day"); await age(c.p, 24 * 7); ok((await w.card("play/")).up, n + "a week later it may come back"); await w.ctx.close(); }
{ const w = await open({ party: 1 }); ok(!(await w.card("play/")).up, "Rip Party on: no card, the strip has the Watch button"); w.S.party = false; ok((await w.card("play/")).up, "party over: the card may show"); await w.ctx.close(); }
{ const w = await open({ nostore: 1 }); ok(!(await w.card("play/")).up, "a browser that can't remember never gets it"); await w.ctx.close(); }
{ const w = await open(); let any = 0; for (const x of ["sbsnlive/", "live/", "grab/", "rips/"]) any += (await w.card(x)).up; ok(!any, "never on the watch and party pages"); await w.ctx.close(); }
await b.close(); console.log(fail ? fail + " FAILED" : "All good"); process.exit(fail ? 1 : 0);
