// 🃏 Rip Party days: the SBSN LIVE / Community Channel chip is a Rip Party chip (a Christmas card pack until RIP_XMAS, then gold) until RIP_END, then the old chips are back.
// usage: node tools/rip-chip-test.mjs [kit folder]      phone / iPad: node tools/rip-chip-test.mjs --phone file.user.js | --ipad file.user.js     (SHOTS=<folder> saves pictures)
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2), dev = /^--(phone|ipad)$/.test(args[0] || "") ? args.shift().slice(2) : "";
const src = path.resolve(args[0] || path.join(root, "club-kit/extension")), SH = process.env.SHOTS, exe = "/usr/bin/google-chrome";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title><style>html,body{overflow-x:hidden}#nav{overflow:auto;white-space:nowrap}</style></head><body style="background:#123;color:#eee"><header class="top"><nav id="nav"><a href="#/">Home</a></nav><select id="who-team"><option value="101">Aces</option></select></header><main id="app"><h1>Season</h1></main></body></html>`;
// the test must keep working after the party, so the kit's own end day is moved: "on" = an hour from now, "over" = an hour ago
const move = (code, over, late) => { if (!/const RIP_XMAS = /.test(code)) throw new Error("no RIP_XMAS in the kit"); code = code.replace(/const RIP_XMAS = Date\.UTC\([^)]*\)/, "const RIP_XMAS = " + (Date.now() + (late ? -36e5 : 36e5))); const out = code.replace(/const RIP_END = [^,]+(?:,[^,]+){3}\)/, "const RIP_END = " + (Date.now() + (over ? -36e5 : 36e5))); if (out === code) throw new Error("no RIP_END in the kit"); return out; };
async function run(name, { over, off, live, late, calm }) {
  let ctx, close, inject = async () => {};
  if (dev) { const br = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--no-sandbox"] }); ctx = await br.newContext({ ...pw.devices[dev === "phone" ? "iPhone 13" : "iPad Pro 11 landscape"], reducedMotion: calm ? "reduce" : "no-preference" }); close = () => br.close(); const code = move(fs.readFileSync(src, "utf8"), over, late); inject = (p) => p.addScriptTag({ content: code }); }
  else { const X = fs.mkdtempSync(path.join(os.tmpdir(), "ripc-")); fs.cpSync(src, X, { recursive: true }); const k = path.join(X, "kit.js"); fs.writeFileSync(k, move(fs.readFileSync(k, "utf8"), over, late));
    ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ripd-")), { executablePath: exe, headless: true, viewport: { width: 1400, height: 900 }, reducedMotion: calm ? "reduce" : "no-preference", args: [`--disable-extensions-except=${X}`, `--load-extension=${X}`, "--no-sandbox"] }); close = async () => { await ctx.close(); fs.rmSync(X, { recursive: true, force: true }); }; }
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.protocol === "chrome-extension:") return r.continue();
    if (/sbsn\.json|\/live\b/.test(u.pathname) && u.host !== "play.smallball.com") return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ ok: true, live: !!live, on: !!live, start: new Date(Date.now() - 6e5).toISOString(), title: "Test show" }) });
    if (u.host !== "play.smallball.com") return r.abort();
    return r.request().resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: page }) : r.fulfill({ contentType: "application/json", body: "{}" }); });
  await ctx.addInitScript((off) => { try { localStorage.setItem("sbx-tour-v1", "1"); localStorage.setItem("sbx-start", "sb"); localStorage.setItem("sbx-seen-version", "99.0.0"); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); if (off) localStorage.setItem("sbx-features", JSON.stringify({ cardmsg: false })); } catch (_) {} }, off);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); const n = name + (dev ? " (" + dev + ")" : "");
  try {
    await p.goto("https://play.smallball.com/#/season"); await inject(p);
    await p.waitForSelector("#sbx-live [data-ripchip], #sbx-live [data-chch], #sbx-live [data-sbsn]", { timeout: 25000 }); await p.waitForTimeout(live ? 5000 : 1500);
    const s = await p.evaluate(() => { const q = (a) => document.querySelectorAll("#sbx-live [" + a + "]").length, b = document.querySelector("#sbx-live [data-ripchip]"), r = b && b.getBoundingClientRect(); return { rip: q("data-ripchip"), ch: q("data-chch"), live: q("data-sbsn"), href: b && b.href, tab: b && b.target, text: b && b.innerText.replace(/\s+/g, " ").trim(), h: r && r.height, in: r && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, bg: b && getComputedStyle(b).backgroundColor, img: b && getComputedStyle(b).backgroundImage, ico: !!(b && b.querySelector("svg.sbx-ripico")), shine: b ? getComputedStyle(b, "::after").animationName : "", ink: b && getComputedStyle(b.querySelector(".tl") || b).color, hs: [...document.querySelectorAll("#sbx-live>div:last-child>*")].map((e) => Math.round(e.getBoundingClientRect().height)), wide: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    if (over || off) ok(!s.rip && s.ch + s.live === 1, `${n}: the old chip is there, no Rip Party chip`, s);
    else { ok(s.rip === 1 && !s.ch && !s.live, `${n}: one Rip Party chip in place of the old one`, s); ok(s.href === "https://smallball.club/rips/" && s.tab === "_blank", `${n}: it opens the Rip Dashboard in a new tab`, s);
      ok(/Rip/.test(s.text) && s.in && s.wide, `${n}: says "${s.text}", on the screen`, s);
      if (late) ok(s.bg === "rgb(250, 204, 21)" && !s.ico, `${n}: plain gold after Christmas`, s);
      else { ok(s.ico && /gradient/.test(s.img) && s.ink === "rgb(255, 255, 255)", `${n}: a Christmas card pack with white words`, s); ok(Math.max(...s.hs) - Math.min(...s.hs) <= 2, `${n}: as tall as the other chips`, s.hs); ok(calm ? s.shine === "none" : s.shine === "sbxRipShine", `${n}: ${calm ? "no shine with reduced motion" : "a shine now and then"}`, s.shine); } }
    if (SH && s.rip) await p.locator("#sbx-live").screenshot({ path: `${SH}/ripclose-${dev || "computer"}-${name.replace(/\W+/g, "-")}.png` });
    if (SH) await p.screenshot({ path: `${SH}/ripchip-${dev || "computer"}-${name.replace(/\W+/g, "-")}.png` });
  } catch (e) { ok(false, n + ": ran", String(e).slice(0, 300)); }
  ok(!errs.length, n + ": no page errors", errs); await close();
}
await Promise.all([run("party days", {}), run("party days, SBSN live", { live: true }), run("after Christmas", { late: true }), run("reduced motion", { calm: true }), run("card messages off", { off: true }), run("after Sunday", { over: true })]);
console.log(fail ? `${fail} FAILED` : "all ok"); process.exit(fail ? 1 : 0);
