// 🏆 One-tap sign-ups on My SBTC and the tournament page, plus ➕ Add to the Farm. SBTC and the Hill are stand-ins: nothing real is touched.
// usage: node tools/one-tap-signup-test.mjs [kit folder] [shot folder]     phone / iPad: --phone file.user.js | --ipad file.user.js [shot folder]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), dev = /^--(phone|ipad)$/.test(args[0] || "") ? args.shift().slice(2) : "";
const src = path.resolve(args[0] || path.join(root, "club-kit/extension")), shots = args[1] || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const CL = { 101: ["Aces", 50], 102: ["Bats -XsT-", 40], 103: ["Colts", 85], 104: ["Dogs", 30], 105: ["Eights", 71], 106: ["Olds", 65], 107: ["Sevens", 70] }, close_ = Date.now() + 5 * 864e5, FORM = "https://docs.google.com/forms/d/e/x/viewform";
const T = (slug, name, stars, back) => ({ i: { slug, name, stars, url: "https://slipnsliders.github.io/smallball-tools/t/" + slug + "/", form: FORM, fmt: "double", kinds: "BigLeague", signupClose: close_, start: close_ + 3e5, status: "signups", clubs: 0 }, b: { name, slug, form: FORM, updated: Date.now(), seasonal: true, back, auto: [], fmt: "double", pace: "slowpitch", entrants: [], preview: { size: 16 } } });
const TT = [T("minor", "SBTC Slow Pitch Minor League", "0–7.9★ clubs", [101]), T("major", "SBTC Slow Pitch Major League", "8–10★ clubs", [])];
const P = (n, id, r) => ({ name: n, clubId: id, club: n, rank: r, w: 0, l: 0 });
const HILL = { season: 3, updated: new Date().toISOString(), formLink: FORM, prefill: { url: FORM, action: "entry.1", register: "Register", charge: "Charge" }, wallet: [], charges: [], ace: P("Zed", 900, 0), ladder: [P("Me", 103, 1)], farm: { max: 7.77, ace: P("Yak", 901, 0), ladder: [], charges: [] } };
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title></head><body style="background:#123;color:#eee"><header class="top"><nav id="nav"><a href="#/">Home</a></nav><select id="who-team">${Object.keys(CL).map((k) => `<option value="${k}">${CL[k][0]}</option>`).join("")}</select></header><main id="app"><h1>Home</h1></main></body></html>`;
async function run(name, o, fn) {
  let ctx, close, inject = async () => {}; const S = { in: {}, sent: [], ...o }, V = "https://play.smallball.com/";
  if (dev) { const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
    ctx = await br.newContext({ ...pw.devices[dev === "phone" ? "iPhone 13" : "iPad Pro 11 landscape"] }); close = () => br.close(); const code = fs.readFileSync(src, "utf8"); inject = (p) => p.addScriptTag({ content: code });
  } else { ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ots-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 1000 }, args: [`--disable-extensions-except=${src}`, `--load-extension=${src}`, "--no-sandbox"] }); close = () => ctx.close(); }
  const api = (b) => { S.sent.push(b); if (b.k !== "good") return { ok: false, error: "Sign in again: your link ran out." };
    if (b.do === "hfarm") return S.farm || { ok: true, content: "✅ joined" };
    if (S.err) return { ok: false, error: S.err };
    if (b.do === "spin") S.in[b.club] = b.t; if (b.do === "spout") delete S.in[b.club];
    return { ok: true, v: 2, open: TT.map((t) => ({ t: t.i.slug, clubs: Object.keys(S.in).filter((c) => S.in[c] === t.i.slug).map((c) => ({ id: c, s: "in", out: true })) })), ...(b.do === "spin" ? { did: { id: b.club, t: b.t, out: true } } : {}) }; };
  await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()); if (u.protocol === "chrome-extension:") return r.continue();
    const J = (j) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(j) });
    if (/\/league\/web$/.test(u.pathname)) { if (q.method() !== "POST") return J({}); const b = JSON.parse(q.postData()); if (!/^(sp|hf)/.test(b.do)) return J({ ok: false, error: "no" }); await new Promise((k) => setTimeout(k, 500)); return J(api(b)); }
    if (/tournaments\/index\.json/.test(u.pathname)) return J({ list: TT.map((t) => t.i) });
    const m = /docs\/t\/(\w+)\/bracket\.json/.exec(u.pathname); if (m) return J(TT.find((t) => t.i.slug === m[1]).b);
    if (/seasons\/peaks\.json/.test(u.pathname)) return J({ v: 1, clubs: { 106: [8, "Season 485", "2026-12-10"], 107: [7, "Season 486", "2026-12-20"] } });
    if (/hill\/board\.json/.test(u.pathname)) return J(HILL);
    if (u.host === "smallball.club" && q.resourceType() === "document") return r.fulfill({ contentType: "text/html", body: `<script>setTimeout(()=>location.href="${V}#sbx-al="+encodeURIComponent("me@example.com~good"),200)</script>` });
    if (u.host !== "play.smallball.com") return r.abort();
    if (q.resourceType() === "document") return r.fulfill({ contentType: "text/html", body: page });
    const t = /\/teams\/(\d+)\/profile/.exec(u.pathname); if (t && CL[t[1]]) return J({ id: +t[1], name: CL[t[1]][0], stars: CL[t[1]][1], star10: Math.ceil(CL[t[1]][1] / 10), players: [] });
    return J({}); });
  await ctx.addInitScript((k) => { try { if (localStorage.getItem("ots")) return; localStorage.setItem("ots", "1"); for (const x of ["sbx-tour-v1", "sbx-grumpy-ad"]) localStorage.setItem(x, "1"); localStorage.setItem("sbx-start", "sb"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); if (k) localStorage.setItem("sbx-al", JSON.stringify({ e: "me@example.com", k })); } catch (_) {} }, o.key || "");
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); const tag = name + (dev ? " (" + dev + ")" : "");
  const has = (f, ms = 15000, a) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
  const btn = (k, c, w) => `#sbx-hpage [data-ot="${k}"][data-otc="${c}"]` + (w ? `[data-otw="${w}"]` : "");
  const shot = async (n) => { if (shots) await p.screenshot({ path: path.join(shots, (dev || "computer") + "-" + n + ".png"), fullPage: false }); };
  try { await p.goto(V + (o.at || "#/sbtc")); await inject(p); await fn({ p, S, has, btn, shot, tag, inject }); } catch (e) { ok(false, tag + ": ran", String(e).slice(0, 400)); }
  ok(!errs.length, tag + ": no page errors", errs); await close();
}
await Promise.all([
  run("signed in", { key: "good" }, async ({ p, S, has, btn, shot, tag }) => {
    await p.waitForSelector(btn("in", 102, "u"), { timeout: 25000 }); await p.waitForTimeout(800);
    ok(!(await p.$$('#sbx-hpage .ms-ups a[href*="forms"], #sbx-hpage .ms-acts a[href*="forms"]')).length, tag + ": no Google form in the sign-ups or on the club cards");
    ok(!!(await p.$(btn("in", 103, "u"))) && !(await p.$('#sbx-hpage [data-ott="minor"][data-otc="103"]')), tag + ": the 8.5★ club only shows for the Major League");
    const inL = (id) => p.$$eval(`#sbx-hpage .ms-ups [data-otc="${id}"]`, (L) => [...new Set(L.map((x) => x.dataset.ott))].join());
    ok(await has(() => [...document.querySelectorAll('#sbx-hpage .ms-ups [data-otc="106"]')].map((x) => x.dataset.ott).join() === "major", 15000), tag + ": a 7★ club that has been above 7.9★ stays a Major League club", await inL(106));
    ok((await inL(105)) === "major" && (await inL(107)) === "minor", tag + ": 8.0★ is Major, 7.9★ is Minor", [await inL(105), await inL(107)]);
    await p.locator("#sbx-hpage .ms-ups").scrollIntoViewIfNeeded(); await shot("1-before");
    await p.click(btn("in", 102, "u"));
    ok(await has(() => /Signing up Bats…/.test(document.querySelector("#sbx-hpage").textContent), 3000), tag + ": says it's signing up right away");
    ok(await has(() => /✓ Bats is in/.test(document.querySelector("#sbx-hpage").textContent)), tag + ": one tap and Bats is in");
    ok(S.sent.length === 1 && S.sent[0].do === "spin" && S.sent[0].club === "102" && S.sent[0].t === "minor", tag + ": one request, right club and tournament", S.sent);
    await shot("2-in"); await p.click(btn("undo", 102, "u"));
    ok(await has((q) => !!document.querySelector(q), 8000, btn("in", 102, "u")) && S.sent[1].do === "spout" && S.sent[1].t === "minor", tag + ": Undo takes it back out", S.sent);
    if (await p.$(btn("in", 101, "a101"))) { await p.click(btn("in", 101, "a101")); ok(await has(() => /✓ Aces is in/.test((document.querySelector("#sbx-hpage .ms-alert") || {}).textContent || "")), tag + ": 🔁 Sign up again is one tap"); }
    S.err = "You already have 2 clubs in: A (1) and B (2)."; await p.click(btn("in", 104, "u"));
    ok(await has(() => /❌ You already have 2 clubs in/.test((document.querySelector("#sbx-hpage .ot-msg") || {}).textContent || "")), tag + ": SBTC's reason shows when it can't"); await shot("3-error");
    await p.click(btn("farmask", 104)); await p.click(btn("farm", 104));
    ok(await has(() => /✓ On the Farm/.test(document.querySelector("#sbx-hpage").textContent)), tag + ": Add to the Farm: asks once, then joins");
    const f = S.sent[S.sent.length - 1]; ok(f.do === "hfarm" && f.club === "104" && f.name === "Dogs", tag + ": the Farm request is right", f); await shot("4-farm");
  }),
  run("not signed in", {}, async ({ p, S, has, btn, shot, tag, inject }) => {
    await p.waitForSelector(btn("in", 102, "u"), { timeout: 25000 }); await p.waitForTimeout(800); await p.click(btn("in", 102, "u"));
    ok(await has(() => /Sign in once/.test((document.querySelector("#sbx-hpage .ot-msg") || {}).textContent || "")) && !S.sent.length, tag + ": asks to sign in, sends nothing"); await p.locator("#sbx-hpage .ot-msg").scrollIntoViewIfNeeded(); await shot("5-signin");
    await p.click('#sbx-hpage [data-ot="link"]'); await p.waitForURL(/play\.smallball\.com/, { timeout: 15000 }); await p.waitForLoadState(); await inject(p);
    ok(await has(() => location.hash === "#/sbtc" && /✓ Bats is in/.test((document.querySelector("#sbx-hpage") || {}).textContent || ""), 25000), tag + ": back on My SBTC with the sign-up finished", { u: p.url(), s: S.sent });
    ok(S.sent.length === 1, tag + ": sent once", S.sent);
  }),
  run("old sign-in, Farm says no", { key: "old" }, async ({ p, has, btn, tag }) => {
    await p.waitForSelector(btn("in", 102, "u"), { timeout: 25000 }); await p.waitForTimeout(800); await p.click(btn("in", 102, "u"));
    ok(await has(() => /Sign in once/.test((document.querySelector("#sbx-hpage .ot-msg") || {}).textContent || "")), tag + ": a sign-in that ran out asks again");
  }),
  run("tournament page", { key: "good", at: "#/tourneys/minor" }, async ({ p, S, has, btn, shot, tag }) => {
    await p.waitForSelector(btn("in", 102, "p"), { timeout: 25000 }); await p.waitForTimeout(800);
    ok(!(await p.$$('#sbx-hpage a[href*="docs.google.com/forms"]')).length && (await p.$$('#sbx-hpage [data-tlj="sbx-ot-p"]')).length >= 1, tag + ": Sign up jumps to the one-tap list, no form");
    await p.click(btn("in", 102, "p")); ok(await has(() => /✓ Bats is in/.test(document.querySelector("#sbx-hpage").textContent)) && S.sent[0].t === "minor", tag + ": one tap there too"); await p.locator("#sbx-ot-p").scrollIntoViewIfNeeded(); await shot("6-tourney");
  }),
]);
console.log(fail ? `${fail} FAILED` : "all ok"); process.exit(fail ? 1 : 0);
