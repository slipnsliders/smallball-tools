// 🎄 The Christmas ticket tree on the cards home and the Rip Dashboard (docs/cards/tree.js): count, tap, noon Eastern on Dec 25, after Christmas.
// Needs Playwright + Chrome. Run from the repo root: node tools/ticket-tree-test.mjs [screenshot folder]
import fs from "fs"; import { createRequire } from "module";
const rq = createRequire(import.meta.url), OUT = process.argv[2]; let pw; for (const m of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright"]) try { pw = pw || rq(m); } catch { /* next */ }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const LOG = JSON.parse(fs.readFileSync("docs/vault/log.json")).log, t = (id, label, at, owner) => ({ id, label, owner, team: "Team", at: Date.parse(at) });
const extra = [t("1", "Quick Train", "2026-12-23T20:00:00Z", "TooEarly"), t("2", "Quick Train", "2026-12-25T18:00:00Z", "TooLate"), t("3", "Deluxe Trainer", "2026-12-25T16:59:00Z", "Ann <b>X</b>")];
const N = LOG.filter((x) => x.at >= Date.parse("2026-12-23T23:28:00Z") && x.at < Date.parse("2026-12-25T17:00:00Z")).length + 1;
const b = await pw.chromium.launch({ executablePath: ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), args: ["--no-sandbox"] });
async function page(size, when, log) {
  const cx = await b.newContext(size), p = await cx.newPage(), off = Date.parse(when) - Date.now(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(12000);
  await cx.addInitScript(`{const D=Date;globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+globalThis.__off)}static now(){return D.now()+globalThis.__off}};globalThis.__off=${off}}`);
  await cx.route("**/*", (r) => { const u = new URL(r.request().url()); if (/vault\/log\.json/.test(u.pathname)) return log ? r.fulfill({ json: { log }, headers: cors }) : r.abort();
    if (/fonts\.g/.test(u.host)) return r.continue().catch(() => {}); if (u.host !== "smallball.club") return r.abort(); let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); });
  return { p, errs, txt: () => p.evaluate(() => { const s = document.querySelector("#sbx-tree"); return s && s.shadowRoot ? s.shadowRoot.querySelector("div").innerText : ""; }), end: () => cx.close() };
}
const ready = (p) => p.waitForFunction(() => document.querySelector("#sbx-tree").shadowRoot.querySelectorAll("i").length > 0);
await Promise.all([["computer", { viewport: { width: 1280, height: 900 } }], ["phone", { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 }]].map(async ([name, size]) => {
  const n = name + ": ", { p, errs, txt, end } = await page(size, "2026-12-24T22:30:00Z", LOG.concat(extra));
  for (const [path, rip] of [["cards/", ".door.main"], ["rips/", ".rd-go a"]]) {
    await p.goto("https://smallball.club/" + path); await ready(p); await p.waitForTimeout(700); const x = await txt();
    ok(x.includes(N + " presents under the tree") && x.includes("Deluxe Trainer from Ann <b>X</b>") && /Give a ticket/.test(x), n + path + " count and newest ticket: " + x.replace(/\n/g, " "));
    const g = await p.evaluate((q) => { const s = document.querySelector("#sbx-tree"), r = s.getBoundingClientRect(), a = s.shadowRoot.querySelector("a"); return { h: r.height, w: r.width, over: document.documentElement.scrollWidth - innerWidth, cut: a.scrollWidth - a.clientWidth, below: r.top >= document.querySelector(q).getBoundingClientRect().bottom - 1, href: a.href }; }, rip);
    ok(g.below && g.h < 150 && g.w > 300 && g.over <= 0 && g.cut <= 1, n + path + " under the rip button, small, fits " + JSON.stringify(g)); ok(g.href === "https://smallball.club/cards/gifts/", n + path + " a tap opens the gift page");
    if (OUT) { await p.screenshot({ path: `${OUT}/${path.slice(0, 5).replace("/", "")}-${name}.png`, fullPage: false }); await p.locator("#sbx-tree").screenshot({ path: `${OUT}/strip-${path.slice(0, 4)}-${name}.png` }); }
  }
  // either side of noon Eastern on Christmas Day, then after Christmas
  await end();
  for (const [w, re] of [["2026-12-25T16:59:00Z", /Give a ticket/], ["2026-12-25T17:00:05Z", new RegExp("Thank you for " + N + " tickets")], ["2026-12-27T04:59:00Z", /See who gave/]]) { const q = await page(size, w, LOG.concat(extra)); await q.p.goto("https://smallball.club/cards/"); await ready(q.p); const x = await q.txt(); ok(re.test(x) && (/Thank/.test(x) !== /Give a ticket/.test(x)), n + w + ": " + x.replace(/\n/g, " ")); if (OUT && /00:05/.test(w)) await q.p.locator("#sbx-tree").screenshot({ path: `${OUT}/thanks-${name}.png` }); await q.end(); }
  for (const u of ["cards/", "rips/"]) { const q = await page(size, "2026-12-27T05:00:05Z", LOG); await q.p.goto("https://smallball.club/" + u); await q.p.waitForTimeout(800); ok(await q.p.locator("#sbx-tree").count() === 0 && !q.errs.length, n + u + " after Dec 26 it's gone"); await q.end(); }
  const d = await page(size, "2026-12-24T22:30:00Z", null); await d.p.goto("https://smallball.club/cards/"); await d.p.waitForTimeout(1200); ok(/The Christmas ticket tree/.test(await d.txt()) && !d.errs.length, n + "count can't load: the tree still stands, no number"); await d.end();
  ok(!errs.length, n + "no page errors " + errs.join(" | "));
}));
await b.close(); console.log(fails ? `\n${fails} failed` : "\nAll good"); process.exit(fails ? 1 : 0);
