// 📰 My SmallBall front page check: the Round-Up paper, chat, forum, cards, Home Plate News, the fold button, the switches that
// hide parts, the owner's own paper (no scripts run in it), and every feed being down. Nothing real is touched.
// Also the 🧰 My Club Kit tab (#/my/kit): the update log, the control panel, saving, undo.
// usage: node tools/my-front-test.mjs
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
import { PAGE, SEED, answer, look, lookKit } from "./my-front-mock.mjs";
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
  ok(await p.evaluate(() => ["qHekKnNgmc", "TyuPzcR5mR"].every((c) => document.querySelector(`#sbx-myfp [data-piece="discord"] a[href="https://discord.gg/${c}"]`))), t("both Discords are linked"));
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
const kit = async (p, t) => {
  const see = () => p.evaluate(lookKit), tap = async (k, ms = 400) => { await p.evaluate((k) => document.querySelector(`#sbx-kt [data-kt="${k}"]`).click(), k); await p.waitForTimeout(ms); return see(); };
  await p.evaluate(() => document.querySelector('[data-myt="kit"]').click()); await p.waitForTimeout(500);
  let s = await see(); ok(s && s.hash === "#/my/kit" && s.ids.join() === "kitnow,kitlog,kitpanel" && !s.front, t("the tab opens with its three parts and its own address"), s && [s.hash, s.ids, s.front]);
  ok(s && s.log === 6 && s.nw > 0 && s.places >= 10, t("six recent changes, new ones marked, every place in the control panel"), s && [s.log, s.nw, s.places]);
  ok(s && s.over <= 0 && s.small === 0 && !/undefined|NaN|null/.test(s.txt), t("fits, readable, no blanks"), s && [s.over, s.small]);
  s = await tap("sw:coach"); ok(s && s.sw.coach === false && /1 switch changed/.test(s.save) && s.feat.coach === undefined, t("a switch waits for Save"), s && [s.sw.coach, s.save, s.feat]);
  s = await tap("sw:coach"); ok(s && !s.save, t("switching back leaves nothing to save"));
  s = await tap("g:games"); ok(s && s.rows.length > 3, t("a place opens its switches"), s && s.rows); s = await tap("g:");
  await p.focus("#sbx-kt .kt-q"); await p.keyboard.type("lineup b", { delay: 40 }); await p.waitForTimeout(400); s = await see();
  ok(s && s.rows.some((x) => /Lineup Builder/.test(x)) && await p.evaluate(() => document.activeElement.classList.contains("kt-q") && document.activeElement.value === "lineup b"), t("search finds a switch and keeps your typing"), s && s.rows);
  await tap("sw:fold"); s = await see(); ok(s && s.sw.fold === false && !s.save && await p.evaluate(() => localStorage.getItem("sbx-my-fold") === "1"), t("the front page folds from here right away"));
  await tap("sw:coach"); await p.evaluate(() => document.querySelector('[data-kt="save"]').click()); await p.waitForTimeout(6500); s = await see();
  ok(s && s.hash === "#/my/kit" && s.feat.coach === false && s.sw.coach === false && s.undo && s.nw === 0, t("saved, back on the same tab, with an undo"), s && [s.hash, s.feat, s.undo, s.nw]);
  await p.evaluate(() => document.querySelector('[data-kt="undo"]').click()); await p.waitForTimeout(6000); s = await see(); ok(s && s.feat.coach === undefined && s.sw.coach, t("undo puts it back"), s && s.feat);
  await tap("mykit", 900); ok(await p.evaluate(() => /\/my-kit\//.test((document.querySelector("#sbx-fbp iframe") || {}).src || "")), t("Build my kit opens the setups"));
  await p.evaluate(() => { document.querySelector("#sbx-fbp").remove(); }); await p.evaluate(() => document.querySelector('[data-myt="clubs"]').click()); await p.waitForTimeout(400);
  ok(await p.evaluate(() => location.hash === "#/my" && !document.querySelector("#sbx-kt") && !!document.querySelector("#sbx-myfp")), t("My clubs is one tap away"));
};
await Promise.all([ run("kit tab", {}, kit), run("kit tab, phone", { phone: true }, kit) ]);
await Promise.all([
  run("own paper", { set: { "sbx-al": JSON.stringify({ e: "a@b.c", k: "x" }) } }, async (p, t) => { let s = await press(p, "open", 3500); ok(s && s.frame === "Good morning", t("your own paper opens on the page"), s); ok(s && !s.ran, t("no script in it can run")); s = await press(p, "close"); ok(s && s.ids.includes("roundup"), t("and folds back up")); }),
  run("feeds down", { S: { dead: true } }, async (p, t) => { const s = await p.evaluate(look); ok(s && s.ids.includes("roundup") && s.rows === 2 && !/undefined|NaN|null/.test(s.txt), t("the page still stands with every feed down"), s); }),
]);
console.log(fail ? fail + " FAILED" : "all passed"); process.exit(fail ? 1 : 0);
