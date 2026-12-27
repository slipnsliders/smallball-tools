// 🗄 The big store: stadium pictures (and training records) live in the browser's database, not in page storage. Nothing may get lost on the way.
// usage: node tools/big-store-test.mjs [kit folder]
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), kit = path.resolve(process.argv[2] || path.join(root, "club-kit/extension")), code = fs.readFileSync(path.join(kit, "kit.js"), "utf8");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x).slice(0, 400))); if (!c) fail++; };
const a = code.indexOf("  const KS_COPIES ="), b = code.indexOf("\n  })();\n", a), guard = code.slice(a, b + 8), LOGS = /KS_BIGS = \[[^\]]*tplog/.test(guard);
// opt.lie = the database says "saved" but keeps something else, opt.none = no database, opt.hand = a phone
const lab = (opt = {}) => `(() => { ${opt.hand ? "const SBX_MOBILE = 1;" : ""} const DB = new Promise((res) => { const q = indexedDB.open("sbx-kit-save", 1); q.onupgradeneeded = () => q.result.createObjectStore("s"); q.onsuccess = () => res(q.result); });
window.OPT = ${JSON.stringify(opt)}; const svTx = async (mode, fn) => { if (OPT.none) return null; const d = await DB; return new Promise((res) => { const tx = d.transaction("s", mode), r = fn(OPT.lie && mode === "readwrite" ? { put: (v, k) => tx.objectStore("s").put({ v: "junk", n: "junk" }, k), delete() {}, transaction: tx } : OPT.fail && mode === "readwrite" ? { put() { tx.abort(); return {}; }, delete() {}, transaction: tx } : tx.objectStore("s")); tx.oncomplete = () => res(r && "result" in r ? r.result : true); tx.onabort = tx.onerror = () => res(null); }); };
${guard}; window.G = localStorage; window.BK = (k) => svTx("readonly", (s) => s.get("b:" + k)); })(); null`;
const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckbs-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 860 }, args: [`--disable-extensions-except=${kit}`, `--load-extension=${kit}`, "--no-sandbox", "--headless=new"], ignoreDefaultArgs: ["--disable-extensions"] });
const JPG = Buffer.from("/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==", "base64");
// a stand-in game page that asks for the park pictures the three ways SmallBall does (decode, load, "is it complete yet?")
const game = `<!doctype html><title>Game</title><div id="view"></div><script>window.R = {}; (async () => { const I = new Image(); I.src = "/parks/2/art.jpg"; try { await I.decode(); R.decode = I.currentSrc.slice(0, 40) + "|" + I.naturalWidth; } catch (e) { R.decode = "FAILED " + e.message; } })();
const J = new Image(); J.src = "/parks/2/art.jpg"; R.early = J.complete; J.addEventListener("load", () => { R.load = J.src.slice(0, 40) + "|" + J.naturalWidth + "|" + J.complete; }, { once: true });
const N = new Image(); N.onload = () => { R.other = N.src; }; N.src = "/parks/3/art.jpg";</script>`;
await ctx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()); if (u.protocol === "chrome-extension:") return r.continue();
  if (u.host === "lab.test") return r.fulfill({ contentType: "text/html", body: "<title>lab</title>" });
  if (/\/parks\//.test(u.pathname)) return r.fulfill({ contentType: "image/jpeg", body: JPG });
  if (u.host !== "play.smallball.com") return r.fulfill({ contentType: "application/json", body: "{}" });
  return q.resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: u.pathname.startsWith("/training") ? game : '<!doctype html><title>SmallBall</title><header class="top"><nav id="nav" class="main"><a href="#/">Home</a></nav><div id="who"><select id="who-team"><option value="3249">Sliders</option></select><a class="who-me" href="#/my">Dan</a></div></header><main id="view"><h1>Season standings</h1></main>' }) : r.fulfill({ contentType: "application/json", body: "{}" }); });
const errs = []; const open = async (o) => { const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await p.goto("https://lab.test/"); if (o) await run(p, o); return p; };
const run = async (p, o) => { await p.evaluate(lab(o)); await p.evaluate(() => G.ready); }, again = async (p, o = {}) => { await p.reload(); await run(p, o); };
const wipe = (p) => p.evaluate(async () => { window.localStorage.clear(); sessionStorage.clear(); const d = await new Promise((r) => { const q = indexedDB.open("sbx-kit-save", 1); q.onupgradeneeded = () => q.result.createObjectStore("s"); q.onsuccess = () => r(q.result); }); await new Promise((r) => { const t = d.transaction("s", "readwrite"); t.objectStore("s").clear(); t.oncomplete = r; }); d.close(); });
const seed = (p, o) => p.evaluate((o) => { for (const [k, v] of Object.entries(o)) window.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); }, o);
const S = { 2: { art: "two" }, 13: { art: "thirteen" } };
const look = (p, k = "sbx-skins") => p.evaluate(async (k) => ({ g: JSON.parse(G.getItem(k) || "null"), page: window.localStorage.getItem(k), stamp: window.localStorage.getItem("sbx-db-" + k.slice(4)), db: JSON.parse(((await BK(k)) || {}).v || "null") }), k);
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

let p = await open(), r; await wipe(p); await seed(p, { "sbx-skins": S }); await run(p);
r = await look(p); ok(same(r.g, S) && r.page === null && same(r.db, S) && /\|2,13$/.test(r.stamp), "the pictures move over, the old copy goes, page storage keeps the list of parks", r);
await again(p); r = await look(p); ok(same(r.g, S) && r.page === null, "still there after a reload", r);
r = await p.evaluate(() => { const L = []; for (let i = 0; i < G.length; i++) L.push(G.key(i)); return L; }); ok(r.includes("sbx-skins") && !r.includes(null), "they are in the list of keys, so a backup sees them", r);
await p.evaluate(async () => { G.setItem("sbx-skins", JSON.stringify({ 8: { art: "x".repeat(9e6) } })); window.F = await G.flush(); }); r = await p.evaluate(() => [F, G.getItem("sbx-skins").length]); ok(r[0] && r[1] > 9e6, "9 MB of pictures fits (page storage holds about 5)", r);
// a save right before the page goes away
await p.evaluate(() => { G.setItem("sbx-skins", '{"5":{"art":"last"}}'); location.reload(); }); await p.waitForLoadState(); await p.waitForTimeout(300); await run(p); r = await look(p); ok(r.g && r.g[5], "a save right before a reload lands", r);
await p.reload(); await p.evaluate(lab()); await p.evaluate(() => { G.setItem("sbx-skins", '{"3":{"art":"quick"}}'); }); await p.evaluate(() => G.ready); await p.waitForTimeout(100); r = await look(p); ok(r.g && r.g[5] && r.g[3], "a picture saved before the rest has loaded joins the others", r);
// two tabs
const t = await open({}); await p.evaluate(() => G.setItem("sbx-skins", '{"6":{"art":"other tab"}}')); await t.waitForTimeout(500); r = await look(t); ok(r.g && r.g[6] && !r.g[5], "another open tab hears about it", r);
await t.evaluate(() => { G.removeItem("sbx-skins"); return G.flush(); }); await p.waitForTimeout(500); r = await look(p); ok(r.g === null && r.page === null, "taken off in one tab: gone in the other", r); await again(p); r = await look(p); ok(r.g === null, "…and after a reload", r);
// an open tab with an older kit saves in the old place
await p.evaluate(() => { G.setItem("sbx-skins", '{"2":{"art":"new"}}'); return G.flush(); }); await seed(p, { "sbx-skins": { 7: { art: "from an old tab" } } }); await again(p); r = await look(p); ok(r.g[2] && r.g[7] && r.page === null, "a picture an older open tab saved is added, not swapped in", r);
await t.close();
// stopped halfway: written to the database, old copy still there
await wipe(p); await seed(p, { "sbx-skins": S }); await p.evaluate((v) => new Promise((res) => { const q = indexedDB.open("sbx-kit-save", 1); q.onsuccess = () => { const x = q.result.transaction("s", "readwrite"); x.objectStore("s").put({ v, n: "half" }, "b:sbx-skins"); x.oncomplete = () => { q.result.close(); res(); }; }; }), JSON.stringify({ 2: S[2] })); await again(p); r = await look(p); ok(same(r.g, S) && r.page === null, "a move that was cut off halfway finishes the next time", r);
// a database that doesn't give back what it got, or can't save
for (const [o, m] of [[{ lie: 1 }, "a database that reads back wrong"], [{ fail: 1 }, "a database that can't save"], [{ none: 1 }, "no database at all"]]) { await wipe(p); await seed(p, { "sbx-skins": S }); await again(p, o); r = await p.evaluate(() => [G.getItem("sbx-skins"), window.localStorage.getItem("sbx-skins"), window.localStorage.getItem("sbx-db-skins")]); ok(r[0] === JSON.stringify(S) && r[1] === r[0] && !r[2], m + ": the old copy stays and is used", r); }
await p.evaluate(() => G.setItem("sbx-skins", '{"9":1}')); r = await p.evaluate(() => window.localStorage.getItem("sbx-skins")); ok(r === '{"9":1}', "…and saving works the old way", r);
// it moved fine, then a later save doesn't take
await wipe(p); await seed(p, { "sbx-skins": S }); await again(p); r = await p.evaluate(async () => { OPT.fail = 1; G.setItem("sbx-skins", '{"4":1}'); const bad = await G.flush(); const pg = window.localStorage.getItem("sbx-skins"); OPT.fail = 0; G.setItem("sbx-skins", '{"4":2}'); return [bad, pg, await G.flush(), window.localStorage.getItem("sbx-skins"), G.getItem("sbx-skins")]; }); ok(r[0] === false && r[1] === '{"4":1}' && r[2] && r[3] === null && r[4] === '{"4":2}', "a save the database refuses is reported and kept in page storage until the next one takes", r);
// a page that is full to the last letter
await wipe(p); await seed(p, { "sbx-skins": S }); await p.evaluate(() => { const L = window.localStorage; let n = 1 << 22, t = ""; while (n >= 1) { try { L.setItem("site", t + "x".repeat(n)); t += "x".repeat(n); } catch (_) { n >>= 1; } } }); await again(p); r = await look(p); ok(same(r.g, S) && r.page === null && /\|2,13$/.test(r.stamp), "page storage full to the last letter: they still move", r);
// phones: only once the Skins script there can find them
await wipe(p); await seed(p, { "sbx-skins": S, "sbx-skins-js": "1" }); await again(p, { hand: 1 }); r = await look(p); ok(same(r.g, S) && r.page && !r.db, "phone with an older Skins script: they stay where it looks", r);
await seed(p, { "sbx-skins-js": "2" }); r = await look(p); ok(same(r.g, S), "…also when the script updates while the page is open", r); await again(p, { hand: 1 }); r = await look(p); ok(same(r.g, S) && r.page === null, "…and move once it is updated", r);

if (LOGS) {   // training records
  const k = "sbx-tplog-v1", sess = (at) => ({ at, total: at }), club = (n, m) => ({ sessions: n.map(sess), skh: n.map((at) => ({ at, sk: {} })), lto: n.map((x) => [x, 1]), snap: { at: m, tp: {} } });
  await wipe(p); await seed(p, { [k]: { 1: club([1, 2], 2), 9: club([5], 5) } }); await again(p); r = await look(p, k); ok(r.page === null && r.g[1].sessions.length === 2 && r.g[9], "training records move over", r);
  await seed(p, { [k]: { 1: club([2, 3], 3), 4: club([3], 3) } }); await again(p); r = await look(p, k); ok(r.page === null && same(r.g[1].sessions.map((x) => x.at), [1, 2, 3]) && r.g[1].lto.length === 3 && r.g[1].snap.at === 3 && r.g[9] && r.g[4], "what an older open tab logged is joined in, entry by entry", r);
  await seed(p, { "sbx-traintrack": { 1: { snap: { at: 1 }, days: { "2026-12-25": { 7: { tp: 50, at: 1 } } } } } }); await again(p); await seed(p, { "sbx-traintrack": { 1: { snap: { at: 2 }, days: { "2026-12-26": { 7: { tp: 9, at: 2 } } } } } }); await again(p); r = await look(p, "sbx-traintrack"); ok(Object.keys(r.g[1].days).length === 2 && r.g[1].snap.at === 2, "…the daily ones too", r);
  await p.reload(); await p.evaluate(lab()); await p.evaluate(() => { let o = {}; try { o = JSON.parse(G.getItem("sbx-tplog-v1") || "{}"); } catch (_) {} o[1] = { sessions: [] }; G.setItem("sbx-tplog-v1", JSON.stringify(o)); }); await p.evaluate(() => G.ready); r = await look(p, k); ok(r.g[1].sessions.length === 3 && r.g[9], "a club read before the records are loaded can't wipe them", r);
  const u = await open({}); await u.evaluate((k) => { const o = JSON.parse(G.getItem(k)); o[1].sessions.push({ at: 4 }); G.setItem(k, JSON.stringify(o)); return G.flush(); }, k);
  await p.evaluate((k) => { const o = JSON.parse(G.getItem(k)); o[1].sessions = []; G.setItem(k, JSON.stringify(o)); }, k); await p.waitForTimeout(400); r = await look(p, k); ok(r.g[1].sessions.length === 4, "a tab with an old copy loads the newest and never saves over it", r); await u.close();
}
await p.close();

// ── the real kit: a game shows the skin
const PIC = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="22"><rect width="40" height="22" fill="red"/></svg>');
p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await p.goto("https://play.smallball.com/#/season");
const up = () => p.waitForFunction(() => document.getElementById("sbx-set-launch"), null, { timeout: 30000 }); await up();
await p.evaluate(([P]) => { for (const [k, v] of Object.entries({ "sbx-tour-v1": "1", "sbx-seen-version": "9999.0", "sbx-features": '{"radio":false}', "sbx-tnpromo-at": String(Date.now()), "sbx-grumpy-ad": "1", "sbx-pops": '{"mode":"once","mute":["new"]}', "sbx-skins": JSON.stringify({ 2: { src: P, name: "Red park", at: 1 } }) })) window.localStorage.setItem(k, v); }, [PIC]);
const G2 = await ctx.newPage(); G2.on("pageerror", (e) => errs.push(e.message)); const play = async () => { await G2.goto("https://play.smallball.com/training/?game=1"); await G2.waitForFunction(() => R.decode && R.load && R.other, null, { timeout: 8000 }).catch(() => {}); return G2.evaluate(() => R); };
r = await play(); const good = (r) => /^data:image\/svg/.test(r.decode) && /^data:image\/svg.*\|true$/.test(r.load) && /parks\/3/.test(r.other); ok(/^data:/.test(r.decode) && /^data:/.test(r.load), "a game shows the skin before the move", r);
await p.reload(); await up(); await p.waitForFunction(() => !window.localStorage.getItem("sbx-skins"), null, { timeout: 8000 }).catch(() => {}); r = await p.evaluate(() => [window.localStorage.getItem("sbx-skins"), window.localStorage.getItem("sbx-db-skins")]); ok(r[0] === null && /\|2$/.test(r[1]), "the kit moved it", r);
for (let i = 0; i < 3; i++) { r = await play(); ok(good(r) && r.early === false, "a game shows the skin from the big store (try " + (i + 1) + ")", r); }
await p.evaluate(() => window.localStorage.setItem("sbx-skins-off", "1")); r = await play(); ok(/parks\/2/.test(r.load), "skins switched off: SmallBall's own park", r); await p.evaluate(() => window.localStorage.removeItem("sbx-skins-off"));
// the list says there is one, but the database lost it: SmallBall's own picture, no blank park
await p.evaluate(() => new Promise((res) => { const q = indexedDB.open("sbx-kit-save", 1); q.onsuccess = () => { const x = q.result.transaction("s", "readwrite"); x.objectStore("s").delete("b:sbx-skins"); x.oncomplete = res; }; })); r = await play(); ok(/parks\/2/.test(r.load) && !/FAILED/.test(r.decode), "the picture is missing: SmallBall's own park shows, never a blank one", r);
ok(!errs.length, "no page errors", errs); await ctx.close(); console.log(fail ? fail + " FAILED" : "all ok"); process.exit(fail ? 1 : 0);
