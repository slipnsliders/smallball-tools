// ⭐ Star style check: the 2005 look starts on the 2005 star stacks and the Modern look on Simple decimal with chips, both in tier colors, an old saved look carries over, the
// looks (Simple decimal and Simple, each with or without chips) draw right, the chips button keeps the decimal choice, and no vote is left.
// Runs on a stand-in SmallBall page (nothing real is touched).
// usage: node tools/star-style-test.mjs [folder of the kit] [picture folder] [phone script]   (a phone script = that instead of the add-on)
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const ext = path.resolve(process.argv[2] || path.join(root, "club-kit/extension")), shots = process.argv[3] || "", phone = process.argv[4] ? fs.readFileSync(process.argv[4], "utf8") : "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const NAMES = ["Kingdom Keys", "Farm Kids", "Powder Pigs", "Mudville Nine", "Aces"], STARS = [81, 74, 62, 100, 5], ID0 = 1101, WANT = ["9.0", "8.3", "7.1", "10.9", "1.4"];
const row = (i) => { const n = Math.ceil(STARS[i] / 10); return `<tr><td><a href="#/team/${ID0 + i}">${NAMES[i]}</a> <span class="stars">${"★".repeat(n)}<span class="off">${"★".repeat(10 - n)}</span></span></td></tr>`; };
const PAGE = `<!doctype html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title><style>body{margin:0;background:#f6f1e4;color:#222;font:16px system-ui,sans-serif}header.top{padding:10px 24px}button{background:#c00;color:#fff;border-radius:0;padding:12px}b{color:green}.stars{color:#e0a100}</style></head><body>
<header class="top"><div class="wrap"><nav id="nav"><a href="#/">Home</a> <a href="#/team">Team</a> <a href="#/games">Games</a></nav><div id="who"><span class="clubchip"><select id="who-team">${NAMES.map((n, i) => `<option value="${ID0 + i}">${n}</option>`).join("")}</select></span></div></div></header><main id="view"><h1>Clubs</h1><table id="t">${NAMES.map((_, i) => row(i)).join("")}</table></main></body></html>`;
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "ckstar-")), errs = [], votes = [];
const ctx = await pw.chromium.launchPersistentContext(prof, { executablePath: "/usr/bin/google-chrome", headless: true, viewport: phone ? { width: 390, height: 800 } : { width: 1300, height: 900 }, isMobile: !!phone, hasTouch: !!phone, args: phone ? ["--no-sandbox"] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
await ctx.route("**/*", async (r) => {
  const u = new URL(r.request().url()), j = (d) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) }); let m;
  if (/starvote/.test(u.pathname)) votes.push(u.href);
  if (u.host !== "play.smallball.com") return r.abort();
  if ((m = u.pathname.match(/^\/teams\/(\d+)\/profile$/))) { const s = STARS[m[1] - ID0] || 50; return j({ name: NAMES[m[1] - ID0], star10: Math.ceil(s / 10), stars: s, team_tp: 1200, team_tp_max: 1200, roster: [{ position: "P", tp: 100 }], record: [] }); }
  if (u.pathname === "/games/all") return j({ rows: [] });
  if (/^\/(teams|games|season|chat|me)\b/.test(u.pathname)) return j({});
  return r.fulfill({ contentType: "text/html", body: PAGE });
});
const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
await p.goto("https://play.smallball.com/#/games");
if (!phone) { const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", { timeout: 10000 }); const ids = NAMES.map((_, i) => ID0 + i); await sw.evaluate((ids) => new Promise((r) => chrome.storage.local.set({ sbxClubs: ids, sbxClubSets: [ids] }, r)), ids); }
const load = async (ls) => {
  await p.evaluate((o) => { localStorage.clear(); for (const [k, v] of Object.entries({ "sbx-tour-v1": "1", "sbx-start": "sb", "sbx-grumpy-ad": "1", "sbx-dt-sale": "1", "sbx-popmode": "grumpy", "sbx-seen-version": "9999.0", "sbx-tnpromo-at": String(Date.now()), "sbx-features": '{"radio":false,"wnpop":false}', ...o })) localStorage.setItem(k, v); }, ls);
  await p.reload(); if (phone) await p.addScriptTag({ content: phone });
  // the stars of every club are looked up a few at a time: wait until each row's badge knows its club's exact stars
  await p.waitForFunction((n) => document.querySelectorAll("#t .sbx-gst .sbx-sb[data-sbs]").length >= n, NAMES.length, { timeout: 25000 }).catch(() => {});
};
const badges = () => p.evaluate(() => [...document.querySelectorAll("#t .sbx-gst .sbx-sb")].map((b) => ({ t: b.textContent, chip: b.classList.contains("sbx-sbc"), c: b.style.getPropertyValue("--c"), w: Math.round(b.getBoundingClientRect().width * 10) / 10, over: b.scrollWidth > b.clientWidth + 1 })));
const same = (a) => new Set(a).size === 1, shot = (n, q) => (shots ? (q ? p.locator(q).first().screenshot({ path: `${shots}/${n}.png` }) : p.screenshot({ path: `${shots}/${n}.png` })) : null);
const draws = async (name, dec, chip) => {
  const b = await badges(), want = WANT.map((x) => "★" + (dec ? x : x.split(".")[0]));
  ok(JSON.stringify(b.map((x) => x.t)) === JSON.stringify(want), name + ": the numbers are right", b.map((x) => x.t));
  ok(b.length && b.every((x) => x.chip === chip && !x.over), name + (chip ? ": in chips, nothing sticks out" : ": no chips"), b);
  if (chip) ok(same(b.map((x) => x.w)), name + ": every chip the same width", b.map((x) => x.w));
  return b;
};
const MOD = { "sbx-pal-2005": "1", "sbx-palette": '{"preset":"smallball"}' };
// the 2005 look: stacks, with the decimal beside them, each rating in its own color, whole and lined up
const stacks = async (name) => { const b = await p.evaluate(() => [...document.querySelectorAll("#t .sbx-gst .sbx-sb")].map((b) => ({ t: b.textContent, n: b.querySelectorAll(".sbx-sbks u").length, c: b.style.getPropertyValue("--c"), x: Math.round(b.querySelector(".sbx-sbkn")?.getBoundingClientRect().left - b.getBoundingClientRect().left), h: b.getBoundingClientRect().height, w: b.querySelector("u")?.getBoundingClientRect().width })));
  ok(JSON.stringify(b.map((x) => x.t)) === JSON.stringify(WANT) && JSON.stringify(b.map((x) => x.n)) === "[9,8,7,10,1]", name + ": a stack of stars and its decimal", b); ok(same(b.map((x) => x.x)) && b.every((x) => x.h < 30 && x.w > 5), name + ": small, and the numbers line up", b); return b; };
await load({}); { const b = await stacks("2005 look, nothing picked"); ok(new Set(b.map((x) => x.c)).size === 5, "2005: each rating in its own color"); } await shot("0-2005", "#t"); await shot("0-2005-page");
await load({ "sb.theme": "dark" }); await stacks("2005 Night"); await shot("0-night-page");
for (const k of ["pmc", "nonsense"]) { await load({ "sbx-starstyle": k }); await stacks("2005, old pick " + k); }
await load({ "sbx-starstyle": "dcc" }); await draws("2005, chips picked before", true, true);
await load({ "sbx-starstyle": "stk", ...MOD }); await stacks("Modern, stacks picked");
// a tap flips stacks and chips in the 2005 look, and going back leaves nothing saved
await load({}); for (const [say, want] of [["with chips", "dcc"], ["star stacks", null]]) { await p.locator("#t .sbx-gst .sbx-sb").first().click(); const b = p.locator("#sbx-sbtip [data-sbflip]"), tx = await b.textContent(); await b.click(); ok(tx.includes(say) && (await p.evaluate(() => localStorage.getItem("sbx-starstyle"))) === want, `2005: "${tx}" gives ${want}`, await p.evaluate(() => localStorage.getItem("sbx-starstyle"))); await p.waitForTimeout(1800); }
await stacks("2005, back to stacks");
await load(MOD); const first = await draws("Modern, nothing picked", true, true);
ok(new Set(first.map((x) => x.c)).size === 5, "Modern: each rating in its own color", first.map((x) => x.c)); await shot("1-normal", "#t");
for (const [k, dec, chip] of [["dec", true, false], ["sic", false, true], ["simple", false, false]]) { await load({ "sbx-starstyle": k, ...MOD }); await draws(k, dec, chip); await shot("2-" + k, "#t"); }
for (const k of ["pmc", "arc", "nonsense"]) { await load({ "sbx-starstyle": k, "sbx-starvote": "pmc|tier", ...MOD }); await draws("old pick " + k, true, true); }
await load({ "sbx-starcolor": "level" }); ok(same((await badges()).map((x) => x.c)) && (await badges())[0].c === "#e0a100", "old Level colors pick shows as gold", await badges());
await load({ "sbx-starcolor": "heat", ...MOD }); await draws("heat colors", true, true);
// tap a badge: the pop-up's button flips chips and keeps the decimal choice, both ways
for (const [k, to] of [["dcc", "dec"], ["sic", "simple"]]) {
  await load({ "sbx-starstyle": k, ...MOD });
  for (const [say, want] of [["without", to], ["with chips", k]]) {
    await p.locator("#t .sbx-gst .sbx-sb").first().click(); const b = p.locator("#sbx-sbtip [data-sbflip]"), tx = await b.textContent(); await b.click();
    ok(tx.includes(say) && (await p.evaluate(() => localStorage.getItem("sbx-starstyle"))) === want, `${k}: "${tx}" gives ${want}`);
    await p.waitForTimeout(1800);
  }
}
// the picker, from ⚙ on the club tabs (computers) or the settings
await load({});
const opened = await p.evaluate(async () => {
  const zz = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const b of document.querySelectorAll("#sbx-tabs button, #sbx-tabs a, [id^=sbx-] button")) { if (b.textContent.trim().startsWith("⚙")) { b.click(); await zz(400); const s = document.querySelector('[data-t="ssty"]'); if (s) { const t = s.textContent, f = document.querySelector('[data-t="sflip"]')?.textContent; s.click(); await zz(300); return [t, f]; } } }
  return null;
});
ok(opened && opened[0] === "⭐ Star style: 2005 star stacks" && /off/.test(opened[1]), "⚙ menu names the look and has no vote", opened);
const pick = () => p.evaluate(() => ({ s: [...document.querySelectorAll("#sbx-modal [data-ssp]")].map((b) => [b.dataset.ssp, b.querySelector("b").textContent, b.querySelector(".sbx-ssx").textContent, b.querySelectorAll(".sbx-sbc").length]), c: [...document.querySelectorAll("#sbx-modal [data-ssc]")].map((b) => b.dataset.ssc), t: document.querySelector("#sbx-modal")?.textContent || "" }));
if (opened) {
  let v = await pick(); await shot("3-picker", "#sbx-modal .box");
  ok(JSON.stringify(v.s.map((x) => x[0])) === '["stk","dcc","dec","sic","simple"]' && JSON.stringify(v.s.map((x) => x[3])) === "[0,3,0,3,0]", "picker: the five looks, chips where they belong", v.s);
  ok(v.s[0][1].startsWith("🔘") && v.c.join() === "tier,gold,heat,mono", "picker: the normal look is the one picked", v.s.map((x) => x[1]));
  ok(!/vote|trial/i.test(v.t), "picker: no vote, no trial");
  await p.click('#sbx-modal [data-ssp="sic"]'); await p.click('#sbx-modal [data-ssc="gold"]'); v = await pick(); await shot("4-picked", "#sbx-modal .box");
  ok(v.s[3][1].startsWith("🔘") && v.s.filter((x) => x[1].startsWith("🔘")).length === 1, "picker: a tap picks another look", v.s.map((x) => x[1]));
  await p.click("#sbx-modal [data-ssclose]"); await p.waitForTimeout(1800); const g = await draws("after picking Simple with chips + gold", false, true); ok(g.every((x) => x.c === "#e0a100"), "gold shows on Simple too");
}
ok(!votes.length, "never asks the vote box", votes); ok(!errs.length, "no page errors", errs);
await ctx.close(); fs.rmSync(prof, { recursive: true, force: true });
console.log(fail ? `${fail} FAILED` : "all good"); process.exit(fail ? 1 : 0);
