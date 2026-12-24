// 🃏 The Rip Dashboard (docs/rips/) with stand-in feeds, on a computer and a phone. Needs Playwright + Chrome.
// Run from the repo root: node tools/rip-dashboard-test.mjs [screenshot folder] [folder with real rips.json, grabs.json, trade.json for the pictures]
import fs from "fs"; import path from "path"; import { createRequire } from "module";
const rq = createRequire(import.meta.url), OUT = process.argv[2], REAL = process.argv[3]; let pw; for (const m of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core"]) try { pw = pw || rq(m); } catch { /* next */ }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const P = JSON.parse(fs.readFileSync("docs/cards/packs/486/1064.json")), t0 = Date.now(); let mint = 1;
const card = (i, x) => ({ ...P.men[i % P.men.length], b: undefined, club: P.club, ed: "xmas", season: 486, mint: mint++, at: new Date(t0).toISOString(), ...x });
const pack = (k, who, x = {}) => ({ id: "aaaaaaaaaaaa-" + k, at: t0 - k * 60000, src: "xmas", no: 1 + (k % 5), n: 12, club: { t: P.club.t, n: P.club.n }, who, rx: {}, cards: Array.from({ length: 12 }, (_, i) => card(i + k, i ? {} : { par: "holo", ...x })) });
const all = Array.from({ length: 30 }, (_, k) => pack(k + 1, k < 14 ? "Busy Bee" : k < 22 ? "Ann <b>X</b>" : "Cal")), post = [];
const S = { all, extra: [], hide: "", on: true };
const list = (n) => { const L = S.extra.concat(S.all).filter((p) => p.id !== S.hide); return { ok: true, now: Date.now(), packs: L.slice(0, n), big: [{ id: "b1", at: t0, who: "Cal", card: card(3, { par: "one", one: 1 }) }], show: [], lines: ["Look what I pulled!"], tot: { packs: 1234, cards: 9000, santa: 2, hawt: 1, one: 3, gold: 4, holo: 5, star: 0, people: 3, gifts: { dt: 1, park: 1 } }, vote: null }; };
const grabs = () => ({ ok: true, now: Date.now(), on: S.on, off: false, every: 14, cap: 3, next: Date.now() + 300000, cur: S.on ? { id: "g1", no: 1, at: t0, open: t0, ends: t0 + 840000, cards: Array.from({ length: 6 }, (_, i) => card(i + 40, { mint: 900 + i, par: i ? "holo" : "gold", serial: 7 })), got: [{ i: 2, b: "x", who: "Cal", at: t0 }] } : null });
const trade = { ok: true, now: t0, names: { a1: "Ann", c1: "Cal" }, list: [{ id: "l1", who: "a1", c: card(60), x: "any Santa", at: t0 - 9e5 }], done: [{ id: "d1", a: "a1", b: "c1", give: [card(61)], get: [card(62, { par: "gold", serial: 9 })], at: t0 - 6e5 }], posts: [] };
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
const real = (f) => JSON.parse(fs.readFileSync(path.join(REAL, f)));
async function wire(cx, live) {
  await cx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()), J = (json) => r.fulfill({ json, headers: cors });
    if (u.host === "smallball.club") { let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); }
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    if (u.pathname === "/rips") { if (q.method() === "POST") { post.push(JSON.parse(q.postData())); return J({ ok: true }); } return J(live ? { ...real("rips.json") } : list(u.searchParams.has("n") ? 60 : 12)); }
    if (u.pathname === "/grabs") return J(live ? real("grabs.json") : grabs()); if (u.pathname === "/trade") return J(live ? real("trade.json") : trade);
    if (u.pathname === "/cards/party") return J({ ok: true, on: S.on, at: 1, end: Date.now() + 864e5, now: Date.now() });
    return /fonts\.g/.test(u.host) ? r.continue().catch(() => {}) : r.abort(); });
}
const b = await pw.chromium.launch({ executablePath: ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), args: ["--no-sandbox"] });
async function run(name, opt) {
  S.extra = []; S.hide = ""; S.on = true; post.length = 0;
  const cx = await b.newContext(opt), p = await cx.newPage(), errs = [], n = name + ": "; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(15000); await wire(cx); await p.goto("https://smallball.club/rips/"); await p.waitForSelector(".rd-p");
  ok((await p.textContent("#hero h2")) === "Busy Bee", n + "the newest pack is on top"); ok(await p.locator(".rd-p").count() === 10, n + "ten packs in the list");
  ok(/1,234/.test(await p.textContent("#tot")) && await p.isVisible("#live"), n + "totals and LIVE");
  ok(await p.locator("#who button").count() === 4 && await p.locator("#who b").count() === 0, n + "a button per collector, names never read as page code");
  await p.locator("#who button", { hasText: "Cal" }).click(); ok(await p.locator(".rd-p").count() === 8 && !/Busy/.test(await p.textContent("#feed")), n + "one collector's packs only, from beyond the newest 12"); await p.locator("#who button", { hasText: "Everyone" }).click();
  await p.click("[data-more]"); ok(await p.locator(".rd-p").count() === 20, n + "show more");
  ok(/^[45]:\d\d$/.test(await p.textContent("[data-cd]")) && /5 still up/.test(await p.textContent("#chase")) && await p.locator(".rd-five .gone").count() === 1, n + "chase card, countdown and what's still up");
  const side = await p.textContent(".rd-side"); ok(/1 of 12/.test(side) && /1 of 5/.test(side) && !/Golden Deluxe/.test(side), n + "found-so-far counts, and the surprise card isn't given away"); ok(/Ann and Cal traded/.test(side) && /any Santa/.test(side), n + "trades");
  await p.locator("#feed [data-pack]").first().click(); ok(await p.locator("#dlg .rd-c").count() === 12, n + "the whole pack opens"); await p.locator("#dlg .rd-c").nth(1).click(); ok(await p.locator("#dlg .cc").count() === 1, n + "one card big"); await p.click("[data-flip]"); ok(await p.locator("#dlg .cb").count() === 1, n + "it flips"); await p.click("[data-x]"); ok(await p.locator("#dlg .rd-c").count() === 12, n + "Close goes back to the pack"); await p.keyboard.press("Escape"); ok(!(await p.locator("#dlg[open]").count()), n + "Esc closes");
  await p.locator("[data-rx]").first().click(); await p.locator("[data-rx]").first().click(); await p.waitForTimeout(200); ok(post.length === 1 && post[0].do === "rx" && /1/.test(await p.locator("[data-rx]").first().textContent()), n + "a reaction counts once");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + "nothing runs off the side");
  S.extra = [{ ...pack(0, "Dee", { par: "one", one: 1 }), id: "bbbbbbbbbbbb-1" }]; S.hide = "aaaaaaaaaaaa-3"; await p.waitForFunction(() => document.querySelector("#hero h2").textContent === "Dee"); ok(await p.locator("#hero.hot.new").count() === 1, n + "a new pack arrives by itself, a 1 of 1 lights it up");
  ok(!(await p.locator('[data-pack="aaaaaaaaaaaa-3"]').count()) && /Cal/.test(await p.textContent("#who")), n + "a hidden pack goes away, older packs stay");
  ok(!errs.length, n + "no page errors " + errs.join(" | ").slice(0, 200)); if (OUT) await p.screenshot({ path: `${OUT}/${name}-test.png` }); await cx.close();
  if (OUT && REAL) { const c2 = await b.newContext(opt), q = await c2.newPage(); await wire(c2, true); const d = real("rips.json").now - Date.now(); await q.goto("https://smallball.club/rips/"); await q.waitForSelector(".rd-p"); await q.waitForTimeout(2500); await q.screenshot({ path: `${OUT}/${name}.png` }); await q.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true }); await c2.close(); }
}
const ONE = process.env.ONLY;   // ONLY=computer or ONLY=phone runs one of them
if (ONE !== "phone") await run("computer", { viewport: { width: 1440, height: 900 } }); if (ONE !== "computer") await run("phone", { ...pw.devices["iPhone 13"] });
{ S.on = false; S.all = []; S.extra = []; const cx = await b.newContext(), p = await cx.newPage(); await wire(cx); await p.goto("https://smallball.club/rips/"); await p.waitForFunction(() => /Waiting for the next pack/.test(document.body.innerText)); ok(await p.isHidden("#live"), "party off, no packs: says so, no LIVE"); await cx.close(); }
await b.close(); console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);
