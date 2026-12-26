// 📰 My SmallBall front page check: the Round-Up paper, chat, forum, cards, Home Plate News, the fold button, the switches that
// hide parts, the owner's own paper (no scripts run in it), and every feed being down. Nothing real is touched.
// usage: node tools/my-front-test.mjs
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
import { PAGE, SEED, answer, look } from "./my-front-mock.mjs";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), ext = path.join(root, "club-kit/extension");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
async function run(name, { set = {}, S = {}, phone = false }, fn) {
  const errs = [], prof = fs.mkdtempSync(path.join(os.tmpdir(), "ckmf-")), o = { executablePath: "/usr/bin/google-chrome", headless: true, viewport: phone ? { width: 390, height: 844 } : { width: 1300, height: 1000 } };
  const ctx = await pw.chromium.launchPersistentContext(prof, { ...o, args: ["--no-sandbox", ...(phone ? [] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`])], ...(phone ? { hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" } : {}) });
  await ctx.route("**/*", (r) => {
    const q = r.request(), u = new URL(q.url()), headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (u.host === "play.smallball.com" && u.pathname === "/") return r.fulfill({ contentType: "text/html", body: PAGE });
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers });
    let d = answer(q.url(), S); if (typeof d === "string") { const f = path.join(root, "docs", d.slice(5)); d = JSON.parse(fs.readFileSync(f, "utf8")); }
    return r.fulfill({ status: d === undefined ? 404 : 200, headers, contentType: "application/json", body: JSON.stringify(d || {}) });
  });
  await ctx.addInitScript((s) => { if (!sessionStorage.seeded && window.top === window) { sessionStorage.seeded = 1; for (const k in s) localStorage.setItem(k, s[k]); } }, { ...SEED, ...set });
  if (phone) await ctx.addInitScript({ content: 'if(window.top===window)addEventListener("DOMContentLoaded",()=>{' + fs.readFileSync(path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), "utf8") + "\n})" });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("https://play.smallball.com/#/my"); await p.waitForTimeout(8000);
  await fn(p, (m) => name + ": " + m); ok(!errs.length, name + ": no page errors", errs); await ctx.close();
}
const press = async (p, k, ms = 600) => { await p.evaluate((k) => document.querySelector(`[data-myf="${k}"]`).click(), k); await p.waitForTimeout(ms); return p.evaluate(look); };
const all = async (p, t) => {
  let s = await p.evaluate(look);
  ok(s && ["roundup", "chatpeek", "forumpeek", "cards", "hpn"].every((k) => s.ids.includes(k)), t("paper, chat, forum, cards and Home Plate News are all there"), s && s.ids);
  ok(s && s.rows === 2, t("the club list is still under it"), s && s.rows);
  ok(s && !s.tags, t("names and posts can't put tags on the page"));
  ok(s && /2 new/.test(s.txt), t("chat says how many are new"), s && s.txt.slice(0, 400));
  ok(s && s.hpn.includes("#/hpn") && s.hpn.some((h) => /news\/77/.test(h)), t("Home Plate News links to the newest issue and every edition"), s && s.hpn);
  ok(s && /Free card packs/.test(s.txt), t("packs to rip show in the cards box"));
  ok(s && /Get your own paper/.test(s.txt), t("not signed in to SB Alerts: a way to get your own paper"));
  ok(s && s.over <= 0 && s.small === 0, t("nothing runs off the side, no text under 12px"), s && [s.over, s.small]);
  s = await press(p, "fold"); ok(s && !s.ids.length && s.rows === 2, t("fold leaves one line"), s);
  await p.reload(); await p.waitForTimeout(5000); s = await p.evaluate(look); ok(s && !s.ids.length, t("still folded after a reload"), s && s.ids);
  s = await press(p, "unfold"); ok(s && s.ids.includes("roundup"), t("and opens again"));
  await p.evaluate(() => document.querySelector('[data-myt="due"]').click()); await p.waitForTimeout(500);
  ok(!(await p.evaluate(look)), t("the Due up tab has no front page"));
};
await Promise.all([
  run("computer", {}, all), run("phone", { phone: true }, all),
  run("switches off", { set: { "sbx-features": JSON.stringify({ cardmsg: false, cchat: false }) } }, async (p, t) => { const s = await p.evaluate(look); ok(s && !s.ids.includes("cards"), t("card messages off hides the cards box"), s && s.ids); ok(s && !s.ids.includes("chatpeek") && s.ids.includes("forumpeek"), t("chat off hides the chat peek"), s && s.ids); }),
]);
await Promise.all([
  run("own paper", { set: { "sbx-al": JSON.stringify({ e: "a@b.c", k: "x" }) } }, async (p, t) => { let s = await press(p, "open", 3500); ok(s && s.frame === "Good morning", t("your own paper opens on the page"), s); ok(s && !s.ran, t("no script in it can run")); s = await press(p, "close"); ok(s && s.ids.includes("roundup"), t("and folds back up")); }),
  run("feeds down", { S: { dead: true } }, async (p, t) => { const s = await p.evaluate(look); ok(s && s.ids.includes("roundup") && s.rows === 2 && !/undefined|NaN|null/.test(s.txt), t("the page still stands with every feed down"), s); }),
]);
console.log(fail ? fail + " FAILED" : "all passed"); process.exit(fail ? 1 : 0);
