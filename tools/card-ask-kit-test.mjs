// 🙋 "Want your players' cards?" in the Club Kit (kind "cardask"): one light line, once a day, only men you don't have, never on a game.
// Every case runs in its own browser profile on a stand-in SmallBall page. Usage: node tools/card-ask-kit-test.mjs [shot folder] [extension folder]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "playwright", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), shots = process.argv[2] || "", ext = path.resolve(process.argv[3] || path.join(root, "club-kit/extension"));
const PHONE = fs.readFileSync(path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), "utf8"), chrome = "/usr/bin/google-chrome"; let fail = 0;
const page = (game) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title></head><body style="background:#e5e7eb"><header class="top"><nav id="nav"><a href="#/">Home</a></nav><select id="who-team"><option value="101">Aces</option></select></header><main>${game ? '<div class="stage-wrap" style="width:900px;height:500px"></div>' : "<h1>SmallBall</h1>"}</main></body></html>`;
const c = (id, who, m) => ({ id, who, m, p: "", up: 0 });
async function run(name, o, fn) {
  const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckask-")), { ...(fs.existsSync(chrome) ? { executablePath: chrome } : { channel: "chromium" }), headless: true, viewport: o.phone ? { width: 390, height: 800 } : { width: 1400, height: 900 }, isMobile: !!o.phone, hasTouch: !!o.phone, args: o.phone ? ["--no-sandbox"] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
  const errs = [], ok = (v, m, x) => { console.log(`${v ? "  ok   " : "  FAIL "}${name}: ${m}${v || x === undefined ? "" : "  -> " + JSON.stringify(x)}`); if (!v) fail++; }; let asked = 0;
  await ctx.route("**/*", (r) => { const u = r.request().url(), J = (j) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(j) });
    if (u.startsWith("chrome-extension://")) return r.continue();
    if (/\/trade\?club=101$/.test(u)) { asked++; return J({ ok: true, names: { aaa: "Me", bbb: "Moonshot", ccc: "Collector" }, list: o.list || [c("1", "aaa", 1), c("2", "aaa", 2), c("3", "bbb", 1), c("4", "bbb", 3), c("5", "bbb", 4), c("6", "ccc", 5)] }); }
    if (/\/cards\?id=/.test(u)) return J({ ok: true, xmas: /id=aaa/.test(u) ? { "101~2": 5 } : { 101: -5, 202: 5 }, kept: {}, cards: [] });
    if (/\/cards\/trade/.test(u)) return r.fulfill({ contentType: "text/html", body: "trade" });
    if (u.startsWith("https://play.smallball.com")) return r.request().resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: page(/watch=/.test(u)) }) : J({});
    return r.abort(); });
  try {
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await p.goto("https://play.smallball.com/"); await p.waitForTimeout(300);
    await p.evaluate((L) => { localStorage.clear(); for (const k in L) localStorage.setItem(k, L[k]); }, { "sbx-tour-v1": "1", "sbx-xmas-2026": "1", "sbx-grumpy-ad": "1", "sbx-cards-tease": "1", "sbx-cards-party3": "1", "sbx-dt-sale": "1", "sbx-seen-version": "9.9.9", "sbx-store-move": JSON.stringify({ never: true }), "sbx-pops": JSON.stringify({ mute: ["new", "tnp", "sbsn", "chn", "want", "chban", "ssty", "pgt", "cfb", "clan", "logo", "sky", "xmas", "cards", "dtsale", "bb"].concat(o.mute || []) }), ...o.ls });
    const go = async () => { await p.goto("about:blank"); await p.goto("https://play.smallball.com" + (o.at || "/")); if (o.phone) await p.addScriptTag({ content: PHONE }); };
    const line = async (ms) => { try { await p.waitForSelector('.sbx-lite[data-sbx-pk="cardask"]:not(.sbx-lite-out)', { timeout: ms }); await p.waitForTimeout(700); return (await p.textContent('.sbx-lite[data-sbx-pk="cardask"]')).trim(); } catch (_) { return null; } };
    await go(); await fn({ p, go, line, ok, ctx, asks: () => asked, shot: (n) => shots && p.screenshot({ path: path.join(shots, n + ".png") }) });
    ok(!errs.length, "no page errors", errs);
  } catch (e) { fail++; console.log("  FAIL " + name + ": " + e.message.split("\n")[0]); } finally { await ctx.close(); }
}
const none = async ({ line, ok }) => { const t = await line(32000); ok(!t, "stays quiet", t); };
const full = (n) => async ({ p, go, line, ok, ctx, shot }) => {
  const t = await line(45000); ok(/2 owners pulled 3 of your players/.test(t || ""), "asks for the 3 men you don't have", t); await shot("cardask-" + n);
  const [w] = await Promise.all([ctx.waitForEvent("page", { timeout: 8000 }), p.click('.sbx-lite[data-sbx-pk="cardask"] .sbx-lite-go')]); await w.waitForLoadState().catch(() => {}); ok(w.url() === "https://smallball.club/cards/trade/#team=101", "Ask opens My team", w.url()); await w.close();
  await go(); const u = await line(32000); ok(!u, "not twice in a day", u);
};
await Promise.all([run("computer", {}, full("computer")), run("phone", { phone: 1 }, full("phone")), run("muted", { mute: ["cardask"] }, none), run("on a game", { at: "/?watch=5" }, none)]);
await Promise.all([run("you have them all", { list: [c("1", "aaa", 1), c("3", "bbb", 1)] }, none), run("asked before", { ls: { "sbx-cardask": JSON.stringify({ t: 1, ids: ["3", "4", "5", "6"] }) } }, none),
  run("one man", { list: [c("4", "bbb", 3)] }, async ({ line, ok }) => { const t = await line(45000); ok(/Want your player's card\?Moonshot pulled one of your players\./.test(t || ""), "names the owner", t); })]);
console.log(fail ? fail + " FAILED" : "All good"); process.exit(fail ? 1 : 0);
