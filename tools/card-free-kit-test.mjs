// 🎁 "Free card ready" and "packs left to rip" in the Club Kit (kind "cardfree"): only when true, only for people who like cards, a few a day.
// Every case runs in its own browser profile on a stand-in SmallBall page. Usage: node tools/card-ask-kit-test.mjs [shot folder] [extension folder]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "playwright", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), shots = process.argv[2] || "", ext = path.resolve(process.argv[3] || path.join(root, "club-kit/extension"));
const PHONE = fs.readFileSync(path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), "utf8"), chrome = "/usr/bin/google-chrome"; let fail = 0; const H = 36e5;
const page = (game) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title></head><body style="background:#e5e7eb"><header class="top"><nav id="nav"><a href="#/">Home</a></nav><select id="who-team"><option value="101">Aces</option></select></header><main>${game ? '<div class="stage-wrap" style="width:900px;height:500px"></div>' : "<h1>SmallBall</h1>"}</main></body></html>`;
const c = (id, who, m) => ({ id, who, m, p: "", up: 0 });
async function run(name, o, fn) {
  const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckfree-")), { ...(fs.existsSync(chrome) ? { executablePath: chrome } : { channel: "chromium" }), headless: true, viewport: o.phone ? { width: 390, height: 800 } : { width: 1400, height: 900 }, isMobile: !!o.phone, hasTouch: !!o.phone, args: o.phone ? ["--no-sandbox"] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
  const errs = [], ok = (v, m, x) => { console.log(`${v ? "  ok   " : "  FAIL "}${name}: ${m}${v || x === undefined ? "" : "  -> " + JSON.stringify(x)}`); if (!v) fail++; }; let asked = 0;
  await ctx.route("**/*", (r) => { const u = r.request().url(), J = (j) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(j) });
    if (u.startsWith("chrome-extension://")) return r.continue();
    if (/\/cards\/party$/.test(u)) return J({ ok: true, on: !o.over, packs: !o.over || !!o.left, at: Date.now() - 6 * H, end: Date.now() + 9 * H, now: Date.now() });
    if (/\/trade\?club=101$/.test(u)) { asked++; return J({ ok: true, names: {}, list: o.nopack ? [] : [c("3", "bbb", 1), c("1", "aaa", 1)] }); }
    if (/\/trade\?b=aaa$/.test(u)) return J({ ok: true, in: [{ mint: 7 }, { mint: 8 }], out: [], elf: [] });
    if (/\/cards\?id=/.test(u)) return J({ ok: true, xmas: /id=aaa/.test(u) ? Object.fromEntries([["101", 5], ["202", -5], ["303", -5], ["404", -5], ["505", -5]].slice(0, o.ripped || 5)) : { 101: -5, 202: 5 }, kept: {}, cards: [] });
    if (/\/grabs$/.test(u)) return J({ ok: true, on: true, off: false, cur: { cards: [{ n: "Lester Murphy", par: "gold" }, { n: "A" }, { n: "B" }], got: [{ i: 2 }] } });
    if (/smallball\.club\/(grab|cards\/open)/.test(u)) return r.fulfill({ contentType: "text/html", body: "page" });
    if (/\/cards\/trade/.test(u)) return r.fulfill({ contentType: "text/html", body: "trade" });
    if (u.startsWith("https://play.smallball.com")) return r.request().resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: page(/watch=/.test(u)) }) : J({});
    return r.abort(); });
  try {
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await p.goto("https://play.smallball.com/"); await p.waitForTimeout(300);
    await p.evaluate((L) => { localStorage.clear(); for (const k in L) localStorage.setItem(k, L[k]); }, { "sbx-tour-v1": "1", "sbx-xmas-2026": "1", "sbx-grumpy-ad": "1", "sbx-cards-tease": "1", "sbx-cards-party3": "1", "sbx-dt-sale": "1", "sbx-seen-version": "9.9.9", "sbx-store-move": JSON.stringify({ never: true }), "sbx-pops": JSON.stringify({ mute: ["mykit", "new", "tnp", "sbsn", "chn", "want", "chban", "ssty", "pgt", "cfb", "clan", "logo", "sky", "xmas", "cardask", "dtsale", "bb"].concat(o.mute || []) }), ...o.ls });
    const go = async () => { await p.goto("about:blank"); await p.goto("https://play.smallball.com" + (o.at || "/")); if (o.phone) await p.addScriptTag({ content: PHONE }); };
    const line = async (ms) => { try { await p.waitForSelector('.sbx-lite[data-sbx-pk="cardfree"]:not(.sbx-lite-out)', { timeout: ms }); await p.waitForTimeout(700); return (await p.textContent('.sbx-lite[data-sbx-pk="cardfree"]')).trim(); } catch (_) { return null; } };
    await go(); await fn({ p, go, line, ok, ctx, asks: () => asked, shot: (n) => shots && p.screenshot({ path: path.join(shots, n + ".png") }) });
    ok(!errs.length, "no page errors", errs);
  } catch (e) { fail++; console.log("  FAIL " + name + ": " + e.message.split("\n")[0]); } finally { await ctx.close(); }
}
const none = async ({ line, ok }) => { const t = await line(56000); ok(!t, "stays quiet", t); };
const sig = (min) => ({ "sbx-cardfree": JSON.stringify({ sig: "aaa:2:15", sigAt: Date.now() - min * 60000 }) });
const says = (re, link, n) => async ({ p, line, ok, ctx, shot, go }) => { const t = await line(60000); ok(re.test(t || ""), "says it", t); if (!t) return; await shot("cardfree-" + n);
  const [w] = await Promise.all([ctx.waitForEvent("page", { timeout: 8000 }), p.click('.sbx-lite[data-sbx-pk="cardfree"] .sbx-lite-go')]); await w.waitForLoadState().catch(() => {}); ok(w.url() === link, "opens the right page", w.url()); await w.close(); await go(); const u = await line(52000); ok(!u, "not again within 4 hours", u); };
const GRAB = "https://smallball.club/grab/", RIP = "https://smallball.club/cards/open/#mine";
await Promise.all([run("packs left", { ripped: 2 }, says(/3 packs left to rip/, RIP, "packs")), run("free card", { ls: sig(15) }, says(/A free card is ready⭐ Lester Murphy, Gold \/50 and 1 more\./, GRAB, "grab")), run("free card, phone", { phone: 1, ls: sig(15) }, says(/A free card is ready/, GRAB, "phone"))]);
await Promise.all([run("claimed 5 minutes ago", { ls: sig(5) }, none), run("first look", {}, none), run("never ripped, no button pressed", { nopack: 1 }, none), run("likes cards, no pack yet", { nopack: 1, ls: { "sbx-cards-like": "1" } }, async ({ line, ok }) => { const t = await line(60000); ok(/Free cards are up for grabs/.test(t || ""), "says it", t); })]);
await Promise.all([run("card messages off", { ripped: 2, ls: { "sbx-features": JSON.stringify({ cardmsg: false }) } }, none), run("party over", { ripped: 2, over: 1 }, none), run("party over, free packs still open", { ripped: 2, over: 1, left: 1 }, async ({ line, ok }) => { const t = await line(60000); ok(/3 packs left to rip/.test(t || ""), "says it", t); }), run("on a game", { ripped: 2, at: "/?watch=5" }, none), run("3 today already", { ripped: 2, ls: { "sbx-cardfree": JSON.stringify({ at: [20, 12, 5].map((h) => Date.now() - h * H) }) } }, none)]);
console.log(fail ? fail + " FAILED" : "All good"); process.exit(fail ? 1 : 0);
