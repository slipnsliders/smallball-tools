// ⚾ Game alerts check: SmallBall's own msgbar.js (read live, or a saved copy) on a stand-in page, with made-up messages.
// Games and shop sales become one slim line or one pill, other SB-Server news its own slim line; Commish messages stay full.
// usage: node tools/game-alerts-test.mjs [--msgbar=file] [--shots=folder] [--ext=folder] [--phone=file.user.js]
import { createRequire } from "module"; import { execFileSync } from "child_process";
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), shots = arg("shots"), phone = arg("phone");
const msgbar = arg("msgbar") ? fs.readFileSync(arg("msgbar"), "utf8") : execFileSync("curl", ["-sSf", "-m", "30", "https://play.smallball.com/msgbar.js"], { encoding: "utf8" });
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "ckga-")), view = phone ? { width: 393, height: 760 } : { width: 1300, height: 760 };
const ctx = await pw.chromium.launchPersistentContext(prof, { executablePath: "/usr/bin/google-chrome", headless: true, viewport: view, ...(phone ? { isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" } : {}), args: phone ? ["--no-sandbox"] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title><style>body{font:16px system-ui;background:#fff;margin:0}.wrap{max-width:1120px;margin:0 auto;padding:0 16px}#livebar{display:flex;flex-direction:column;gap:6px;margin:12px auto 0}#livebar[hidden]{display:none}.lb-row{display:flex;gap:14px;padding:9px 12px;border-radius:14px;color:#fff;background:#1b2a5c}</style></head><body><nav><a href="/">Home</a></nav><div class="wrap"><div id="livebar" hidden></div><div id="notifybar" hidden></div></div><main class="wrap"><h1>My SmallBall</h1></main><script src="/msgbar.js" defer></script></body></html>`;
let MSG = [], id = 100;
const game = (a, b, g, kind = "BigLeague") => ({ message_id: ++id, body: `⚾ ${a} are playing your ${b} (${kind}).`, url: `/training?watch=${g}`, go_label: "Watch", show_seconds: 20, personal: true, sender: "server" });
const news = (o) => Object.assign({ message_id: ++id, show_seconds: 20, personal: false, sender: "commish" }, o);
await ctx.route("**/*", async (r) => {
  const u = new URL(r.request().url());
  if (u.protocol === "chrome-extension:") return r.continue();
  if (u.host !== "play.smallball.com") return r.abort();
  if (u.pathname === "/msgbar.js") return r.fulfill({ contentType: "text/javascript", body: msgbar });
  if (u.pathname === "/messages") return r.fulfill({ contentType: "application/json", body: JSON.stringify({ messages: MSG }) });
  if (u.pathname === "/" || u.pathname === "/training") return r.fulfill({ contentType: "text/html", body: PAGE });
  return r.fulfill({ contentType: "application/json", body: "{}" });
});
const errs = [], p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
if (phone) await p.addInitScript({ content: `addEventListener("DOMContentLoaded",()=>{${fs.readFileSync(phone, "utf8")}\n});` });
await p.addInitScript(() => { if (sessionStorage.getItem("wipe")) { sessionStorage.removeItem("wipe"); sessionStorage.removeItem("sbx-gb"); localStorage.removeItem("sb.msgSeen"); } const s = (k, v) => localStorage.getItem(k) === null && localStorage.setItem(k, v); s("sbx-tour-v1", "1"); s("sbx-seen-version", "99.9.9"); s("sbx-store-move", '{"never":true}'); s("sbx-xmas-2026", "1"); s("sbx-grumpy-ad", "1"); s("sbx-pops", '{"mode":"grumpy"}'); s("sbx-features", '{"grumpy":true,"xmas":false,"mystart":false,"livebar":true}'); });
const vis = () => p.evaluate(() => { const show = (e) => !!e && e.getClientRects().length > 0, g = document.getElementById("sbx-gbar"); return { full: [...document.querySelectorAll("#msgbar .mb-row")].filter(show).map((e) => e.querySelector(".mb-text").textContent), lines: g ? [...g.querySelectorAll(".sbx-gb-ln")].filter(show).map((e) => ({ t: e.querySelector(".sbx-gb-t,.sbx-gb-w").textContent, h: Math.round(e.getBoundingClientRect().height), href: e.querySelector("a")?.getAttribute("href") })) : [], txt: g ? [...g.querySelectorAll(".sbx-gb-ln")].filter(show).map((e) => e.textContent) : [], pill: show(g?.querySelector(".sbx-gb-pill")) ? g.querySelector(".sbx-gb-pill").textContent : "", live: show(document.querySelector("#sbx-lb-ctl .pill")) ? document.querySelector("#sbx-lb-ctl .pill").textContent : "", wide: document.documentElement.scrollWidth > innerWidth, seen: JSON.parse(localStorage.getItem("sb.msgSeen") || "[]").length }; });
const shot = async (n) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, `${phone ? "phone" : "computer"}-${n}.png`), clip: { x: 0, y: 0, width: view.width, height: 420 } }); } };
const load = async (msgs, set = {}, wait = 3500) => { MSG = msgs; await p.goto("https://play.smallball.com/"); await p.evaluate((s) => { sessionStorage.setItem("wipe", "1"); localStorage.removeItem("sb.msgSeen"); localStorage.removeItem("sbx-gbar"); for (const k in s) localStorage.setItem(k, s[k]); }, set); await p.reload(); await p.waitForTimeout(wait); return vis(); };
const bar = (rows, cls = "") => p.evaluate(([ids]) => { const b = document.getElementById("livebar"); b.hidden = !ids.length; b.innerHTML = ids.map((i) => `<a class="lb-row" href="/training?watch=${i}"><span class="lb-game">Game ${i}</span></a>`).join(""); }, [rows]);
const tap = (s) => p.evaluate((q) => document.querySelector(q).click(), s);

let v = await load([game("Head Hunters", "Alabama Tide Pride -XsT-", 501)]);
ok(v.lines.length === 1 && !v.full.length && !v.pill, "one game: one slim line, no big banner", v);
ok(v.lines[0]?.h <= 44 && /Head Hunters.*vs.*Alabama Tide Pride -XsT-/.test(v.lines[0]?.t) && v.lines[0].href === "/training?watch=501" && !v.wide, "one line tall, the matchup, Watch goes to the game", v);
await shot("1-slim");
await tap('#sbx-gbar [data-gb="x"]'); v = await vis(); ok(!v.lines.length && v.seen === 1, "× closes it, and SmallBall remembers it as seen", v);
await p.reload(); await p.waitForTimeout(3000); v = await vis(); ok(!v.lines.length && !v.full.length, "it does not come back after a reload", v);

v = await load([game("Head Hunters", "Alabama Tide Pride -XsT-", 501), game("Bad News (Bears)", "Mudcats", 502, "ProLeague"), game("X", "The <b>Bold</b>", 503, "Exhibition")], {}, 5500);
ok(/3 new games · show/.test(v.pill) && !v.lines.length && !v.full.length, "three games: one pill", v); await shot("2-pill");
await p.reload(); await p.waitForTimeout(3000); v = await vis(); ok(/3 new games/.test(v.pill), "the pill is still there after a reload", v);
await tap("#sbx-gbar .sbx-gb-pill"); v = await vis();
ok(v.lines.length === 3 && /Bad News \(Bears\).*vs.*Mudcats/.test(v.lines[1].t) && /The <b>Bold<\/b>/.test(v.lines[2].t) && !v.wide, "tap opens the three lines, odd names safe", v); await shot("3-open");
await tap('#sbx-gbar [data-gb="fold"]'); v = await vis(); ok(/3 new games/.test(v.pill), "Fold puts the pill back", v);
await p.evaluate(() => localStorage.setItem("sbx-livebar", "hide")); await bar([501, 900]); await p.waitForTimeout(1500); v = await vis();
ok(/2 live games \+ 2 new · show/.test(v.live) && !v.pill, "with the live games pill there: one pill for both, a game counted once", v); await shot("4-shared");
await tap("#sbx-lb-ctl .pill"); await p.waitForTimeout(300); v = await vis(); ok(v.lines.length === 2 && !v.live, "the shared pill opens both; the game already in the live bar isn't repeated", v);
await tap('#sbx-gbar [data-gb="clear"]'); v = await vis(); ok(!v.lines.length && !v.pill, "Clear empties it", v);

v = await load([game("Head Hunters", "Mudcats", 501)], { "sbx-gbar": "pill", "sbx-livebar": "stack" }); ok(/1 new game · show/.test(v.pill) && !v.lines.length, "Pill: one game is a pill too", v);
const srv = (body, url, go_label) => news({ body, url, go_label, sender: "server" });
const sale = () => srv("Announcement: 24hr FLASH SALE DT Tickets only $10. Happy Holidays!", "/#/shop", "Shop"), gift = () => srv("Lithodora sent your Alabama Tide Pride -XsT- a Super Rookie ticket and a long note that goes on and on past two lines on a phone, so tap it to read it all.", "/#/team/8897"), maint = "SmallBall goes down for maintenance at 9 PM. Who is playing your favorite song?";
v = await load([sale()]); ok(v.lines.length === 1 && /24hr FLASH SALE/.test(v.txt[0]) && !/Announcement/.test(v.txt[0]) && /Shop/.test(v.txt[0]) && v.lines[0].h <= 44 && !v.full.length && !v.wide, "a ticket sale: one slim line with Shop", v); await shot("5-sale");
v = await load([gift()]); ok(v.lines.length === 1 && !v.full.length && v.lines[0].h <= 60 && v.lines[0].href === "/#/team/8897" && !v.wide, "a gift or note: a slim line, two lines at most", v); await shot("6-gift");
if (phone) { const h = v.lines[0].h; await tap("#sbx-gbar .sbx-gb-w"); v = await vis(); ok(v.lines[0].h > h, "tap it to read it all", v); }
v = await load([game("Head Hunters", "Mudcats", 501), sale(), gift()], {}, 5500); ok(/2 alerts · show/.test(v.pill) && v.lines.length === 1 && /Lithodora/.test(v.txt[0]) && !v.full.length, "all at once: game and sale share the pill, the gift keeps its line", v); await shot("7-mix");
await tap("#sbx-gbar .sbx-gb-pill"); v = await vis(); ok(v.lines.length === 3, "the pill opens both", v);
await tap('#sbx-gbar [data-gb="clear"]'); v = await vis(); ok(v.lines.length === 1 && /Lithodora/.test(v.txt[0]), "Clear leaves the gift line", v);
await tap('#sbx-gbar [data-gb="x"]'); v = await vis(); ok(!v.lines.length, "× closes the gift line", v);
v = await load([game("Head Hunters", "Mudcats", 501), sale(), gift()], { "sbx-gbar": "off" }, 5500); ok(!v.pill && v.lines.length === 1 && /Lithodora/.test(v.txt[0]) && !v.full.length, "off: no games or sales, the gift still shows", v);
v = await load([news({ body: maint })], {}); ok(v.full[0] === maint && !v.lines.length, "a Commish message is left alone", v);
v = await load([news({ body: "Happy Holidays, Slip!", personal: true })], {}); ok(v.full.length === 1 && !v.lines.length, "a For you message is left alone", v);
v = await load([game("Head Hunters", "Mudcats", 501)], { "sbx-gbar": "big" }); ok(v.full.length === 1 && !v.lines.length, "SmallBall's big banner: the kit leaves it alone", v); await shot("0-before");
// the slim line leaves by itself after 20 seconds
v = await load([game("Head Hunters", "Mudcats", 501)], {}); const was = v.lines.length; if (!phone) await p.mouse.move(5, 700); await p.waitForTimeout(20000); v = await vis(); ok(was === 1 && !v.lines.length && !v.pill, "the slim line goes away by itself after 20 seconds", v);
ok(!errs.length, "no page errors", errs);
await ctx.close(); fs.rmSync(prof, { recursive: true, force: true });
console.log(fail ? `${fail} FAILED` : "all ok"); process.exit(fail ? 1 : 0);
