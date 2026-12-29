// 📱 SmallBall's little "On the air" player must never run while one of our layouts hides it (tvRest in kit.js): hidden, it doubles its
// picture every frame on a sharp screen until an iPhone's Safari gives up. Checks that it is off the page while hidden and back when it shows.
// usage: node tools/live-player-test.mjs --page=a saved copy of SmallBall's main page [--ext=folder | --phone=file.user.js | --ipad=file.user.js]
import { createRequire } from "module";
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
if (!arg("page")) { console.error("--page= is needed (curl https://play.smallball.com/ > main.html)"); process.exit(2); }
const file = arg("phone") || arg("ipad"), ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), html = fs.readFileSync(arg("page"), "utf8");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; }, zz = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (id) => ({ team_id: +id, name: "Club " + id, star10: 6, stars: 56, hat: 0, uni: 0, league_id: 0, league_name: "", roster: [], record: [], history: [], parks: [], mine: +id < 103, settled: true });
function net(r, C) {
  const u = new URL(r.request().url()), P = u.pathname, J = (d) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) });
  if (/extension:$/.test(u.protocol)) return r.continue();
  if (u.host !== "play.smallball.com") return r.abort();
  if (P === "/") return r.fulfill({ contentType: "text/html; charset=utf-8", body: html });
  if (P === "/training") { C.loads++; return r.fulfill({ contentType: "text/html", body: "<body>live</body>" }); }
  if (P === "/account/me") return J({ account: { account_id: 1, nick: "Tester", email_verified: true }, teams: [T(101), T(102)] });
  if (P === "/season") return J({ season_no: 488, leagues: [], season: { season_no: 488, opened_at: new Date(Date.now() - 864e5).toISOString(), closes_at: new Date(Date.now() + 864e5).toISOString() } });
  if (P === "/games") return J([]);
  const m = /^\/teams\/(\d+)\/(profile|fixtures)$/.exec(P); if (m) return J(m[2] === "profile" ? T(m[1]) : []);
  return /\.\w+$/.test(P) ? r.fulfill({ status: 404, body: "" }) : J({ rows: P === "/games/near" ? [T(201), T(202)] : [] });
}
const errs = [];
async function open(hash, feat) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cktv-")), dev = arg("phone") ? "iPhone 13" : arg("ipad") ? "iPad Pro 11" : "";
  const ctx = await pw.chromium.launchPersistentContext(dir, { executablePath: "/usr/bin/google-chrome", headless: true, ...(dev ? { ...pw.devices[dev], defaultBrowserType: undefined } : { viewport: { width: 1280, height: 950 }, deviceScaleFactor: 2 }), args: ["--no-sandbox", ...(dev ? [] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`])] });
  if (file) await ctx.addInitScript({ content: "if (location.pathname === '/') addEventListener('DOMContentLoaded', () => {\n" + fs.readFileSync(file, "utf8") + "\n});" });
  const C = { loads: 0 }; await ctx.route("**/*", (r) => net(r, C));
  await ctx.addInitScript((ls) => { try { if (!localStorage.getItem("t-init")) { localStorage.setItem("t-init", "1"); for (const k in ls) localStorage.setItem(k, ls[k]); } } catch (_) {} }, { "sbx-tour-v1": "1", "sbx-storemove": "1", "sbx-seen-version": "9.99.999", "sbx-popmode": "grumpy", "sbx-start": "sb", "sb.team": "101", "sbx-features": JSON.stringify({ mystart: false, wnpop: false, tnpromo: false, grumpy: true, ...feat }) });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message.slice(0, 200))); await p.goto("https://play.smallball.com/" + hash); await p.waitForSelector("#tv", { state: "attached", timeout: 12000 }).catch(async () => { console.log("no player on " + hash + ": " + (await p.evaluate(() => document.querySelector("main").innerText.slice(0, 200)))); }); await zz(3500);
  // shown = its spot is on the page, frame = the player is in it. The two must always agree.
  return { ctx, p, C, look: () => p.evaluate(() => { const b = document.getElementById("tv"); return { shown: !!(b && b.offsetWidth && b.offsetHeight), frame: !!(b && b.querySelector("iframe")) }; }), go: async (q) => { await p.evaluate((x) => document.querySelector(x).click(), q); await zz(1200); } };
}
const is = (v, shown) => v.shown === shown && v.frame === shown, small = !!file;
async function games() {
  const g = await open("#/games", { newgm: true }); let v = await g.look();
  ok(is(v, !small), "New Games page, first tab: " + (small ? "hidden, and the player is off the page" : "the player shows beside it"), v);
  if (small) {
    await g.go('#sbx-gsec [data-gsec="live"]'); v = await g.look(); ok(is(v, true), "📺 Live: it comes back", v);
    await g.go('#sbx-gsec [data-gsec="hist"]'); v = await g.look(); ok(is(v, false), "📜 History: off again", v);
    await g.go('#sbx-gsec [data-gsec="all"]'); v = await g.look(); ok(is(v, true), "☰ All: back again", v);
  }
  await g.ctx.close();
}
async function old() {
  const g = await open("#/games", {}); let v = await g.look(); ok(is(v, true), "old Games page: the player is there", v);
  const n = g.C.loads; await zz(2500); v = await g.look(); ok(is(v, true) && g.C.loads === n, "and it is never loaded a second time", { v, n, loads: g.C.loads }); await g.ctx.close();
}
async function home() {
  const g = await open("#/", {}); let v = await g.look(); ok(is(v, false), "2005 Home Plate hides it: the player is off the page", v);
  const b = await g.p.evaluate(() => { const x = [...document.querySelectorAll("#sbx-y05p button")].find((e) => /Today's layout/.test(e.textContent)); if (x) x.click(); return !!x; }); await zz(1500); v = await g.look(); ok(b && is(v, true), "↩ Today's layout: it comes back", { b, v }); await g.ctx.close();
}
await games(); await Promise.all([old(), home()]);
ok(!errs.length, "no page errors", errs.slice(0, 5)); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
