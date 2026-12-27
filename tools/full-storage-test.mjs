// 💾 A full page storage: settings still save, only copies the kit can rebuild are cleared, and nothing of the player's own goes.
// usage: node tools/full-storage-test.mjs [kit folder]      phone / iPad edition: --phone file.user.js | --ipad file.user.js
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2);
const ipad = args[0] === "--ipad", phone = ipad || args[0] === "--phone"; if (phone) args.shift();
const kit = path.resolve(args[0] || path.join(root, "club-kit/extension")), src = phone ? fs.readFileSync(kit, "utf8") : "", code = phone ? src : fs.readFileSync(path.join(kit, "kit.js"), "utf8");
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x).slice(0, 400))); if (!c) fail++; };
// the guard by itself, taken out of the kit
const a = code.indexOf("  const KS_COPIES ="), b = code.indexOf("\n  })();\n", a), guard = code.slice(a, b + 8);
const lab = `(() => { ${phone ? "const SBX_MOBILE = 1;" : ""} const DB = new Promise((res) => { const q = indexedDB.open("sbx-kit-save", 1); q.onupgradeneeded = () => q.result.createObjectStore("s"); q.onsuccess = () => res(q.result); });
const svTx = async (mode, fn) => { const d = await DB; return new Promise((res) => { const tx = d.transaction("s", mode), r = fn(tx.objectStore("s")); tx.oncomplete = () => res(r && "result" in r ? r.result : true); }); };
${guard}; window.G = localStorage; window.DBK = () => svTx("readonly", (s) => s.getAllKeys()); })();`;
const site = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title><style>body{margin:0;background:#123;color:#eee;font:14px sans-serif}button{border:3px solid red}</style></head><body><header class="top"><div class="wrap"><a class="logo" href="#/">SmallBall</a><nav id="nav" class="main"><a href="#/">Home</a><a href="#/season">Season</a></nav><div id="who"><select id="who-team"><option value="3249">Sliders</option></select><a class="who-me" href="#/my">DugoutDan</a></div></div></header><main id="view"><h1>Season standings</h1></main>${phone ? '<script src="/kit-under-test.js"></script>' : ""}</body></html>`;
const exe = "/usr/bin/google-chrome"; let br, ctx;
if (phone) { br = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--no-sandbox"] }); ctx = await br.newContext({ ...pw.devices[ipad ? "iPad Pro 11 landscape" : "iPhone 13"], isMobile: !ipad }); }
else ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckfs-")), { executablePath: exe, headless: true, viewport: { width: 1400, height: 860 }, args: [`--disable-extensions-except=${kit}`, `--load-extension=${kit}`, "--no-sandbox", "--headless=new"], ignoreDefaultArgs: ["--disable-extensions"] });
await ctx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()); if (u.protocol === "chrome-extension:") return r.continue();
  if (u.pathname === "/kit-under-test.js") return r.fulfill({ contentType: "text/javascript; charset=utf-8", body: src });
  if (u.host === "lab.test") return r.fulfill({ contentType: "text/html", body: "<title>lab</title>" });
  if (u.host !== "play.smallball.com") return r.fulfill({ contentType: "application/json", body: "{}" });
  return q.resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: site }) : r.fulfill({ contentType: "application/json", body: "{}" }); });
const errs = []; let p;
// fills page storage to the last letter under a name that isn't the kit's
const fill = () => p.evaluate(() => { const S = window.localStorage; let n = 1 << 22, t = S.getItem("site-stuff") || ""; while (n >= 1) { try { S.setItem("site-stuff", t + "x".repeat(n)); t += "x".repeat(n); } catch (_) { n = Math.floor(n / 2); } } return t.length; });

// ── the guard alone
p = await ctx.newPage(); await p.goto("https://lab.test/"); p.on("pageerror", (e) => errs.push(e.message));
const start = () => p.evaluate(lab);
await start(); await p.waitForTimeout(1600);
ok(await p.evaluate(() => window.localStorage.getItem("sbx-spare").length) === 60000, "room is held back");
await p.evaluate(() => { const S = window.localStorage; S.clear(); S.setItem("sbx-notes", "mine"); S.setItem("sbx-tplog-v1", "log".repeat(9000)); S.setItem("sbx-skins", '{"1":"' + "p".repeat(300000) + '"}'); S.setItem("sbx-skins-rot", JSON.stringify({ 1: "a".repeat(150000), 2: "b".repeat(150000) })); S.setItem("sbx-potg-v1", "c".repeat(30000)); });
await fill();
let r = await p.evaluate(() => { G.setItem("sbx-features", "f".repeat(500)); const S = window.localStorage; return { f: (S.getItem("sbx-features") || "").length, potg: S.getItem("sbx-potg-v1"), rot: Object.keys(JSON.parse(S.getItem("sbx-skins-rot"))), notes: S.getItem("sbx-notes"), log: S.getItem("sbx-tplog-v1").length, skins: S.getItem("sbx-skins").length, site: S.getItem("site-stuff").length > 1e6 }; });
ok(r.f === 500, "full: a setting still saves", r); ok(r.potg === null && r.rot.length === 2, "…clearing only as many copies as it needs", r); ok(r.notes === "mine" && r.log === 27000 && r.skins > 300000 && r.site, "…never notes, the training log, own skins or SmallBall's own", r);
await fill(); r = await p.evaluate(() => { const S = window.localStorage; G.setItem("sbx-a", "a".repeat(100)); return [S.getItem("sbx-a").length, Object.keys(JSON.parse(S.getItem("sbx-skins-rot")))]; }); ok(r[0] === 100 && r[1].length === 1, "rotating skins go one park at a time", r);
await p.evaluate(() => { window.localStorage.removeItem("sbx-skins-rot"); window.localStorage.setItem("sbx-spare", "0".repeat(60000)); }); await fill();
r = await p.evaluate(() => { G.setItem("sbx-b", "b".repeat(900)); const S = window.localStorage; return [S.getItem("sbx-b").length, S.getItem("sbx-spare")]; }); ok(r[0] === 900 && r[1] === null, "nothing left to clear: the held-back room is used", r);
await fill(); r = await p.evaluate(() => { const S = window.localStorage; G.setItem("sbx-b", "NEW" + "z".repeat(5000)); let threw = 0; try { G.setItem("sbx-skins", "s".repeat(900000)); } catch (_) { threw = 1; } let site = 0; try { G.setItem("other", "y".repeat(90000)); } catch (_) { site = 1; } return { real: S.getItem("sbx-b").slice(0, 3), g: G.getItem("sbx-b").slice(0, 3), n: G.kept(), threw, site, sk: S.getItem("sbx-skins").length }; });
ok(r.real === "bbb" && r.g === "NEW" && r.n === 1, "no room at all: the new value is kept and read back", r); ok(r.site && r.sk > 300000, "…and a page's own save still says it didn't fit", r);
ok(phone ? r.threw : !r.threw && (await p.evaluate(() => G.getItem("sbx-skins"))).length === 900000, phone ? "…a skin too, where the Skins script is an old one" : "…a stadium picture saves anyway: it goes to the big store", r);
await p.waitForTimeout(300); ok((await p.evaluate(() => DBK())).includes("o:sbx-b"), "…and is in the kit's database");
await p.reload(); await start(); ok((await p.evaluate(() => G.getItem("sbx-b"))).startsWith("NEW"), "after a reload it is there at once");
const p1 = p; p = await ctx.newPage(); await p.goto("https://lab.test/"); await start(); await p.waitForTimeout(1700); ok((await p.evaluate(() => G.getItem("sbx-b"))).startsWith("NEW"), "a new tab gets it too"); 
await p.evaluate(() => { window.localStorage.setItem("site-stuff", "x"); window.localStorage.setItem("sbx-b", "newer"); }); await p.waitForTimeout(100); ok(await p.evaluate(() => G.getItem("sbx-b")) === "newer", "a newer save from another tab wins"); await p.close(); p = p1;
await p.evaluate(() => { window.localStorage.clear(); }); await fill(); await p.evaluate(() => G.setItem("sbx-c", "keepme")); await p.waitForTimeout(300); r = await p.evaluate(() => { const L = []; for (let i = 0; i < G.length; i++) L.push(G.key(i)); return L; }); ok(r.includes("sbx-c") && !r.includes(null), "a kept value is in the list of keys (autosave sees it)", r);
await p.evaluate(() => window.localStorage.setItem("site-stuff", "x")); await p.reload(); await start(); await p.waitForTimeout(1800);
r = await p.evaluate(async () => [window.localStorage.getItem("sbx-c"), G.kept(), (await DBK()).map(String), sessionStorage.getItem("sbx-keep")]); ok(r[0] === "keepme" && !r[1] && !r[2].some((k) => k.startsWith("o:")) && !r[3], "room again: it goes back to its place and the extra copies are cleared", r);

// ── the training records never take the room held back for settings, open tabs agree, and the player can clear old copies
await p.evaluate(() => { const S = window.localStorage; S.clear(); S.setItem("sbx-spare", "0".repeat(60000)); S.setItem("sbx-tplog-v1", "old"); }); await fill();
r = await p.evaluate(() => { G.setItem("sbx-tplog-v1", "L".repeat(90000)); const a = [(window.localStorage.getItem("sbx-spare") || "").length, G.getItem("sbx-tplog-v1").length, window.localStorage.getItem("sbx-tplog-v1")]; G.setItem("sbx-pops", "on".repeat(300)); return [...a, (window.localStorage.getItem("sbx-pops") || "").length]; });
ok(r[0] === 60000 && r[1] === 90000 && r[2] === "old" && r[3] === 600, "full: a growing training record leaves the held-back room alone, and a setting still fits", r);
await p.evaluate(() => { const S = window.localStorage; S.setItem("sbx-bulk", "b".repeat(20000)); }); await p.waitForTimeout(4600); r = await p.evaluate(() => [(window.localStorage.getItem("sbx-spare") || "").length, G.room()]); ok(r[0] === 20000 && r[1] === false, "what is left is held back again, and the kit knows it is full", r);
{ const t1 = p, t2 = await ctx.newPage(); await t2.goto("https://lab.test/"); await t2.evaluate(lab); await t2.waitForTimeout(700); ok((await t2.evaluate(() => G.getItem("sbx-tplog-v1"))).length === 90000, "a new tab has the record in under a second");
  await t1.evaluate(() => G.setItem("sbx-tplog-v1", "M".repeat(90000))); await t2.waitForTimeout(200); ok((await t2.evaluate(() => G.getItem("sbx-tplog-v1")))[0] === "M", "a tab that was already open hears about a newer one"); await t2.close(); }
r = await p.evaluate(() => { const S = window.localStorage; S.setItem("site-stuff", "x"); S.setItem("sbx-notes", "mine"); S.setItem("sbx-skins", "own"); S.setItem("sbx-hands", "h".repeat(5000)); S.setItem("sbx-skins-rot", "{}"); S.setItem("sbx-skin-rot", '{"on":1}'); const n = G.clear(); return [n, S.getItem("sbx-hands"), S.getItem("sbx-skins-rot"), S.getItem("sbx-notes"), S.getItem("sbx-skins"), S.getItem("sbx-tplog-v1").length, G.kept(), G.room()]; });
ok(r[0] === 5009 && r[1] === null && r[2] === "{}" && r[3] === "mine" && r[4] === "own" && r[5] === 90000 && r[6] === 0 && r[7], "Clear old copies: only copies go, a kept record moves back in, Rotate's skins stay while it is on", r);

// ── the scripts inside the page (trainer-bridge.js) see what didn't fit, so a switch works the field and not only its label
const bsrc = phone ? code : fs.readFileSync(path.join(kit, "trainer-bridge.js"), "utf8"), bm = /  const localStorage = \(\(\) => \{ let L = null, K = null;[\s\S]*?\n    return \{ getItem\(k\)[^\n]*\}\)\(\);/.exec(bsrc);
ok(bm, "the page scripts' guard is there"); const page = "(() => {" + (bm ? bm[0] : "") + " window.B = localStorage; })();";
await p.evaluate(page); await p.evaluate(() => { window.localStorage.clear(); window.localStorage.setItem("sbx-dt-pen", "cage"); }); await fill();
r = await p.evaluate(() => { const a = B.getItem("sbx-dt-trails"); G.setItem("sbx-dt-trails", "cages"); const b = B.getItem("sbx-dt-trails"); G.setItem("sbx-dt-trails", "off"); return [a, b, B.getItem("sbx-dt-trails"), window.localStorage.getItem("sbx-dt-trails"), B.getItem("sbx-dt-pen")]; });
ok(r[0] === null && r[1] === "cages" && r[2] === "off" && r[3] === null && r[4] === "cage", "full: a switch that didn't fit is seen inside the page at once", r);
await p.waitForTimeout(300); const p2 = p; p = await ctx.newPage(); await p.goto("https://lab.test/"); await p.evaluate(page); await start(); await p.waitForTimeout(1700); ok(await p.evaluate(() => B.getItem("sbx-dt-trails")) === "off", "…and in a new tab"); await p.close(); p = p2;
r = await p.evaluate(() => { G.setItem("sbx-dt-pen", "catcher"); const a = [G.getItem("sbx-dt-pen"), B.getItem("sbx-dt-pen")]; B.setItem("sbx-dt-pen", "cage"); return [...a, G.getItem("sbx-dt-pen"), B.getItem("sbx-dt-pen")]; }); ok(r.join() === "catcher,catcher,cage,cage", "…and a newer save inside the page wins on both sides", r);
r = await p.evaluate(() => { B.removeItem("sbx-dt-trails"); return [G.getItem("sbx-dt-trails"), B.getItem("sbx-dt-trails")]; }); ok(r[0] === null && r[1] === null, "…a removal too", r);
if (!phone) for (const f of ["bobble", "freeze", "game-audio", "game-sfx", "skins", "bigplayers", "rotate", "uniforms", "watchspeed", "easywatch", "audio", "builder", "lineup-all"]) { const q = path.join(kit, f + ".js"); if (!fs.existsSync(q)) continue; const t = fs.readFileSync(q, "utf8"), g = t.indexOf("const localStorage = (() => { let L = null, K = null;"), u = t.search(/localStorage\.(get|set)Item\((?!k\))/); ok(g >= 0 && (u < 0 || g < u), f + ".js reads through the guard"); }
await p.close();

// ── the whole kit on a full page
p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); const HOME = "https://play.smallball.com/#/season"; await p.goto(HOME);
const up = () => p.waitForFunction(() => document.getElementById("sbx-set-launch") || document.getElementById("sbx-menubtn"), null, { timeout: 30000 });
await up(); await p.evaluate(() => { const S = window.localStorage; for (const [k, v] of Object.entries({ "sbx-tour-v1": "1", "sbx-seen-version": "9999.0", "sbx-features": '{"radio":false}', "sbx-tnpromo-at": String(Date.now()), "sbx-grumpy-ad": "1", "sbx-pops": '{"mode":"once","mute":["new"]}', "sbx-trainplan": '{"3249":{"n":"BP to 90"}}', "sbx-tplog-v1": "{}" })) S.setItem(k, v); S.removeItem("sbx-spare"); });
await fill(); await p.reload(); await up(); await p.waitForTimeout(1800);
const flip = async () => { await p.evaluate(() => document.querySelectorAll("#sbx-tour, .sbx-lite").forEach((n) => n.remove())); await p.evaluate(() => (document.getElementById("sbx-set-launch") || document.getElementById("sbx-menubtn")).click()); await p.waitForTimeout(500);
  if (!(await p.$("[data-t=backup]"))) await p.evaluate(() => [...document.querySelectorAll("#sbx-menu button, #sbx-menu a")].find((b) => /settings/i.test(b.textContent)).click()); await p.waitForSelector("[data-t=backup]", { state: "attached" }); };
await flip(); await p.evaluate(() => document.querySelector("[data-t=backup]").click()); await p.waitForSelector("[data-room]"); r = await p.textContent("[data-room]"); ok(/full\b.*still being saved.*Room used/.test(r), "the backup window says the room is full and what uses it", r); console.log("       " + r);
await p.evaluate(() => window.localStorage.setItem("sbx-potg-v1", "{}" )).catch(() => {}); await p.click("[data-room-clear]"); r = await p.textContent(".msg"); ok(/cleared|Nothing old/.test(r), "🧹 Clear old copies answers in plain words", r); console.log("       " + r);
r = await p.evaluate(() => { const S = window.localStorage; return [S.getItem("sbx-trainplan"), S.getItem("sbx-tour-v1"), S.getItem("site-stuff").length > 1e6]; }); ok(/BP to 90/.test(r[0]) && r[1] === "1" && r[2], "a full page keeps every setting it had", r);
ok(!errs.length, "no page errors", errs); await ctx.close(); if (br) await br.close(); console.log(fail ? fail + " FAILED" : "all ok"); process.exit(fail ? 1 : 0);
