// ⚾⚽ The button that flips between SmallBall Baseball and Soccer (club-kit/extension/sport.js): off until soccer opens, then in the same
// spot in both games, opening the matching page. Nothing real is touched.
// usage: node tools/sport-flip-test.mjs [extension folder] [--base=saved main page] [--soccer=saved soccer page]   (without them: stand-in pages)
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
const ext = path.resolve(process.argv.slice(2).find((a) => !a.startsWith("--")) || path.join(root, "club-kit/extension")), priv = /Private/.test(fs.readFileSync(path.join(ext, "manifest.json"), "utf8"));
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : " -> " + JSON.stringify(x))); if (!c) bad++; };
const std = (t, w) => `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>${t}</title><style>body{margin:0}.wrap{max-width:1088px;margin:0 auto;padding:0 16px}header.top .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:12px}.logo{display:inline-flex;align-items:flex-end;gap:12px;flex:none}.logo img{height:88px;width:358px}@media(max-width:700px){.logo img{height:58px;width:236px}}nav{display:flex}.who{flex-basis:100%}</style></head><body><header class="top"><div class="wrap"><a class="logo" href="#/"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><span>${w}</span></a><span class="ver">v1</span><nav class="main" id="nav"><a href="#/club">Club</a><a href="#/matches">Matches</a></nav><div class="who" id="who"></div></div></header><main class="wrap" id="view"><h1>${t}</h1></main></body></html>`;
const BASE = arg("base") ? fs.readFileSync(arg("base"), "utf8") : std("Baseball", "Since 1999"), SOC = arg("soccer") ? fs.readFileSync(arg("soccer"), "utf8") : std("Soccer", "Soccer ALPHA");
async function world(name, dev, code, S, fn) {
  const o = dev ? { ...pw.devices[dev], defaultBrowserType: undefined, ...(S.w ? { viewport: { width: S.w, height: 700 } } : {}) } : { viewport: { width: 1360, height: 860 } };
  // (the clock can only be set for the phone script: a computer add-on keeps the real one)
  const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "spf-")), { executablePath: "/usr/bin/google-chrome", headless: true, ...o, args: ["--no-sandbox", ...(code ? [] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`])] });
  if (code) await ctx.addInitScript({ content: "if(window.top===window)addEventListener('DOMContentLoaded',()=>{" + code + "\n});" });
  if (S.now) await ctx.addInitScript((n) => { const d = n - Date.now(), was = Date.now; Date.now = () => was() + d; }, S.now);
  await ctx.addInitScript(() => { if (location.protocol !== "https:") return; for (const [k, v] of [["sbx-tour-v1", "1"], ["sbx-popmode", "grumpy"], ["sbx-start", "sb"]]) if (!localStorage.getItem(k)) localStorage.setItem(k, v); });
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()), j = (d) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) });
    if (u.protocol === "chrome-extension:" || u.protocol === "data:") return r.continue();
    if (/docs\/soccer\/flip\.json$/.test(u.pathname)) { S.asked = (S.asked || 0) + 1; return S.flip === undefined ? r.fulfill({ status: 404, body: "" }) : j({ open: S.flip }); }
    if (/docs\/soccer\/status\.json$/.test(u.pathname)) return j({ state: S.state || "alpha" });
    if (u.hostname !== "play.smallball.com") return r.abort();
    if (r.request().resourceType() === "document") return r.fulfill({ contentType: "text/html", body: u.pathname === "/soccer" ? SOC : BASE });
    if (S.season && /sb_animlogo/.test(u.pathname)) return r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="334" height="82"><rect width="334" height="82" fill="#c00"/></svg>' });
    if (S.season && u.pathname === "/season") return j({ season: { name: "Season 486", closes_at: new Date(Date.now() + S.season * 864e5).toISOString() } });
    return u.pathname === "/account/me" ? j({ account: { id: 5, account_id: 5, nick: "Tester", email: "" }, teams: [{ team_id: 1016, name: "Tubes", star10: 6 }] }) : u.pathname === "/soccer/api/me" ? j({ login: true, allowed: true, nick: "T", clubs: [] }) : r.fulfill({ status: 404, contentType: "application/json", body: "{}" }); });
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); const wait = (ms) => p.waitForTimeout(ms);
  const at = async (u, ms = 3000) => { await p.goto("about:blank"); await p.goto("https://play.smallball.com" + u); await wait(ms); };
  const there = () => p.evaluate(() => { const e = document.getElementById("sbx-sport"); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: r.width, on: e.querySelector("[aria-current]").textContent, href: e.querySelector("a").getAttribute("href") }; });
  await fn({ p, at, there, wait, say: (m) => name + ": " + m, S }); if (!arg("soccer")) ok(!errs.length, name + ": no page errors", errs); await ctx.close();
}
const JAN2 = Date.parse("2027-01-02T12:00:00Z"), DEC29 = Date.parse("2026-12-29T12:00:00Z");
const flip = async ({ p, at, there, wait, say, S }, big) => {
  await at("/#/season", 4500); const b = await there(); ok(b && b.href === "/soccer#/season", say("the button is on baseball"), b); if (!b) return;
  const fits = () => p.evaluate(() => [...document.querySelectorAll("#sbx-sport .sbx-sport-x")].every((x) => { const r = x.getBoundingClientRect(); if (!r.width) return true; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && e.closest("#sbx-sport")); }));
  ok(await fits(), say("nothing covers it on baseball"));
  await p.click("#sbx-sport a"); await wait(3000); ok(p.url() === "https://play.smallball.com/soccer#/season", say("one click opens soccer on the same page"), p.url());
  const s = await there(); ok(s && /⚽/.test(s.on) && s.href === "/#/season", say("soccer shows it too, lit on soccer"), s); ok(await fits(), say("nothing covers it on soccer"));
  if (big) ok(s && s.x === b.x && s.y === b.y, say("same spot in both games"), [b, s]);
  await p.evaluate(() => { location.hash = "#/matches"; }); await wait(300); ok((await there()).href === "/#/games", say("Matches flips to Games"), await there());
  await p.evaluate(() => { location.hash = "#/club/1008"; }); await wait(300); ok((await there()).href === "/#/team", say("a soccer club number never goes to baseball"), await there());
  await p.click("#sbx-sport a"); await wait(4000); ok(new URL(p.url()).pathname === "/" && /^#\/team/.test(new URL(p.url()).hash), say("and back to baseball"), p.url());
  await p.evaluate(() => { const f = JSON.parse(localStorage.getItem("sbx-features") || "{}"); f.sport = false; localStorage.setItem("sbx-features", JSON.stringify(f)); }); await wait(1900); ok(!(await there()), say("its switch puts it away"));
  await at("/soccer"); ok(!(await there()), say("on soccer too"));
};
const phone = fs.readFileSync(path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), "utf8"), ipad = fs.readFileSync(path.join(root, "club-kit/ipad/SmallBall-Club-Kit-iPad.user.js"), "utf8");
await Promise.all([
  world("today", "", "", { flip: "auto", state: "alpha" }, async ({ at, there, say, S, p }) => { await at("/", 4500); ok(S.asked && !(await there()), say("nothing on baseball before the first season"), S.asked); ok(!(await p.evaluate(() => /soccer button/i.test(document.body.innerText))), say("no word of it")); await at("/soccer"); ok(!(await there()), say("nothing on soccer"));
    await at("/?flip=1", 3500); ok(await there(), say("?flip=1 shows it in this browser")); await at("/soccer"); ok(await there(), say("…on soccer too")); await at("/?flip=0", 2500); ok(!(await there()), say("?flip=0 puts it away")); }),
  world("still invite only", "iPhone 13", phone, { flip: "auto", state: "alpha", now: JAN2 }, async ({ at, there, say }) => { await at("/", 4000); ok(!(await there()), say("stays off after January 1 while the page says invite only")); }),
  world("page changed too early", "iPhone 13", phone, { flip: "auto", state: "changed", now: DEC29 }, async ({ at, there, say }) => { await at("/", 4000); ok(!(await there()), say("stays off before the first season")); }),
  world("opening day", "iPhone 13", phone, { flip: "auto", state: "changed", now: JAN2 }, async ({ at, there, say }) => { await at("/", 4000); ok(await there(), say("comes on by itself")); }),
  world("switched off by hand", "iPhone 13", phone, { flip: false, state: "changed", now: JAN2 }, async ({ at, there, say }) => { await at("/", 4000); ok(!(await there()), say("off means off")); }),
  world("no answer", "", "", {}, async ({ at, there, say }) => { await at("/", 4000); ok(!(await there()), say("off when the list can't be read")); }),
  world("computer, open", "", "", { flip: true }, async (w) => { await w.at("/training", 2500); ok(!(await w.there()), w.say("never in the trainer")); await flip(w, true); }),
]);
// 📱 the whole toggle and ☰ MENU on one line on baseball, on every phone size, with the season timer at its longest
const oneLine = (w) => world("phone " + w, "iPhone 13", phone, { flip: true, season: 13.96, w }, async ({ at, p, say }) => { await at("/", 6000);
  const x = await p.evaluate(() => { const R = (s) => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return r && r.width ? r : null; }; const L = [".logo img", "#sbx-sport", "#sbx-daynite", "#sbx-spill", "#sbx-menubtn"].map(R).filter(Boolean), mid = L.map((r) => r.top + r.height / 2);
    return { n: document.querySelectorAll("#sbx-sport .sbx-sport-x").length === 2 && [...document.querySelectorAll("#sbx-sport .sbx-sport-x")].every((e) => e.getBoundingClientRect().width > 30), line: Math.max(...mid) - Math.min(...mid) < 12, apart: L.every((r, i) => !i || r.left >= L[i - 1].right - 1), inside: L[L.length - 1].right <= innerWidth - 4, menu: !!R("#sbx-menubtn") }; });
  ok(Object.values(x).every(Boolean), say("both balls and ☰ MENU on one line"), x); });
if (!priv && arg("base")) await Promise.all([430, 393, 375, 360, 320].map(oneLine));
if (!priv) await Promise.all([world("phone", "iPhone 13", phone, { flip: true }, (w) => flip(w, false)), world("iPad", "iPad Pro 11", ipad, { flip: true }, (w) => flip(w, true))]);
console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
