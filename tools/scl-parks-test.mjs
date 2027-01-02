// 🏟 College home parks: the list (scripts/scl-parks.mjs), smallball.club/scl/parks/ and the swap in games (club-kit/extension/skins.js).
// usage: node tools/scl-parks-test.mjs [picture folder]      FIREFOX=1 runs it in Playwright's Firefox
import { createRequire } from "module"; import fs from "fs"; import path from "path";
import { build, looksLike, homeParks } from "../scripts/scl-parks.mjs";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : " -> " + JSON.stringify(x))); if (!c) bad++; };
const pics = process.argv[2], H = 36e5, now = Date.now();

// --- the list
const sch = [["georgia", "Georgia", "10"], ["georgia-tech", "Georgia Tech", "11"], ["miami-fl", "Miami (FL)", "12"], ["iowa", "Iowa", ""]].map(([sid, n, id]) => ({ sid, n, id, conf: "X", st: id ? "claimed" : "available" }));
const g = (a, h, r) => ({ a: { id: a, sid: "" }, h: { id: h, sid: sch.find((s) => s.id === h).sid }, o: now - H, c: now + H, ...(r ? { r } : {}) });
const hand = { show: { kit: "all", sbsn: "clean" }, no: ["c02-no"], skins: [{ id: "c02-a", sid: "georgia", logos: 1 }, { id: "c02-gone", sid: "georgia" }], schools: { georgia: { st: "Foley Field", city: "Athens, GA" } } };
const day = { games: [{ k: "big", at: "2026-12-01T00:00:00Z", pk: 7, h: { t: 10 } }, { k: "pro", at: "2026-12-03T00:00:00Z", pk: 2, h: { t: 10 } }, { k: "exhibition", at: "2026-12-04T00:00:00Z", pk: 9, h: { t: 10 } }] };
const gal = [{ id: "c02-a", park: 2, name: "A", by: "TRD", at: 1, img: "i" }, { id: "c02-t", park: 2, name: "Georgia Tech Night", by: "x", at: 1 }, { id: "c02-f", park: 2, name: "foley field", by: "x", at: 1 }, { id: "c02-no", park: 2, name: "Iowa", at: 1 }, { id: "old", park: 2, name: "Iowa Classic", at: 0 }];
const B = build({ schools: sch, games: [g("11", "10"), g("10", "11"), g("12", "10", { g: "77" })] }, hand, [day], gal);
ok(homeParks([day])[10][1] === 2, "list: park of the last league home game, exhibitions left out"); ok(B.skins.length === 1 && B.skins[0].club === "10", "list: a deleted skin drops out", B.skins);
ok(B.found.map((k) => k.sid).join() === "georgia-tech,georgia", "list: new Gallery skins matched by school or ballpark name, longest first", B.found);
ok(looksLike("Miami Nights", sch, {}) === "miami-fl" && !looksLike("Georgian Bay", sch, {}), "list: whole words only");
ok(B.games.length === 2 && B.games[1][4] === "77", "list: only games at schools with a skin", B.games);

const br = process.env.FIREFOX ? await pw.firefox.launch() : await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
// --- the swap: a stand-in game player asks for a park picture the way SmallBall's does, with skins.js in place before it
const maker = await (await br.newContext()).newPage();
const jpg = async (c, w = 800, h = 600) => Buffer.from((await maker.evaluate(([c, w, h]) => { const x = document.createElement("canvas"); x.width = w; x.height = h; const q = x.getContext("2d"); q.fillStyle = c; q.fillRect(0, 0, w, h); return x.toDataURL("image/jpeg"); }, [c, w, h])).split(",")[1], "base64");
const RED = await jpg("#f00"), GREEN = await jpg("#0f0"), WIDE = await jpg("#00f", 953, 600), BLUE = "data:image/jpeg;base64," + (await jpg("#ff0")).toString("base64"), src = fs.readFileSync("club-kit/extension/skins.js", "utf8");
const LIST = (o = {}) => ({ show: { kit: "all", sbsn: "clean" }, skins: [{ id: "s1", sid: "a", club: "10", park: 2, name: "Foley", by: "TRD", img: "https://smallball-bot.bamafan425.workers.dev/skins/s1.jpg", logos: 1 }], games: [["20", "10", now - H, now + H, ""], ["30", "10", now - 90 * H, now - 80 * H, "555"]], ...o });
const T0 = {};
async function play(name, want, o = {}) {
  const c = await br.newContext(), p = await c.newPage(), errs = [], asks = []; p.on("pageerror", (e) => errs.push(e.message));
  const G = { game_id: 5, kind: "big", away_team_id: 20, home_team_id: 10, park_id: 2, started_at: new Date(now - H / 2).toISOString(), ...o.game }, cors = { "access-control-allow-origin": "*" };
  await p.route("**/*", async (r) => { const u = new URL(r.request().url()); asks.push(u.href);
    if (u.pathname.endsWith("/parks.json")) return o.list === null ? r.fulfill({ status: 500, headers: cors }) : r.fulfill({ json: o.list || LIST(), headers: cors });
    if (/\/skins\//.test(u.pathname)) { if (o.slow) return; return r.fulfill({ body: o.wide ? WIDE : GREEN, contentType: "image/jpeg", headers: cors }); }
    if (/\/games\//.test(u.pathname)) return r.fulfill({ json: G });
    if (/art\.jpg/.test(u.pathname)) return r.fulfill({ body: RED, contentType: "image/jpeg" });
    if (u.pathname === "/training") return r.fulfill({ contentType: "text/html", body: `<!doctype html><html><body><div class="stage-wrap"><canvas id="stage" width="1160" height="730"></canvas></div><script>const t=performance.now(),i=new Image();i.src="/parks/${o.park || 2}/art.jpg";window.early=i.complete;(${o.decode ? "i.decode()" : "new Promise(y=>i.onload=y)"}).then(()=>{const c=document.createElement("canvas");c.width=c.height=1;const g=c.getContext("2d");g.drawImage(i,0,0,1,1);window.got=[...g.getImageData(0,0,1,1).data].slice(0,3).map(v=>v>127?1:0).join("");window.ms=performance.now()-t}).catch(e=>window.got="err "+e)</script></body></html>` });
    return r.abort(); });
  await p.addInitScript(([ls, ss]) => { for (const k in ls) localStorage.setItem(k, ls[k]); for (const k in ss) sessionStorage.setItem(k, ss[k]); }, [o.ls || {}, o.ss || {}]); await p.addInitScript(src);
  await p.goto("https://play.smallball.com/training?watch=" + (o.gid || 5) + (o.q || "")); await p.waitForFunction(() => window.got, null, { timeout: 9000 }).catch(() => {});
  const got = await p.evaluate(() => ({ got: window.got, ms: Math.round(window.ms), say: document.documentElement.dataset.sbxSclpark || "" })); T0[name] = got.ms;
  ok(got.got === want && !errs.length && (want === "010" || want === "001" ? /"Foley"/.test(got.say) : !got.say), "game: " + name + " (" + got.ms + " ms)", { ...got, errs });
  if (o.check) o.check(asks, got); await c.close();
}
const SB = "100", COL = "010", MINE = "110", own = { "sbx-skins": JSON.stringify({ 2: { src: BLUE }, 7: { src: BLUE } }) };
await Promise.all([
  play("college game gets the school's park", COL), play("same, when the player waits with decode()", COL, { decode: 1 }), play("it wins over your own skin", COL, { ls: own }),
  play("a full art skin fits the park", "001", { wide: 1 }), play("a replay SCL named, window long over", COL, { gid: 555, game: { away_team_id: 30, started_at: new Date(now - 85 * H).toISOString() } }),
  play("same clubs, sides swapped: your skin", MINE, { ls: own, game: { away_team_id: 10, home_team_id: 20 } }), play("same clubs, an old game: SmallBall's park", SB, { game: { started_at: new Date(now - 60 * H).toISOString() } }),
  play("same clubs in the ProLeague", SB, { game: { kind: "pro" } }), play("not a college game", MINE, { ls: own, game: { away_team_id: 99 } }), play("the club moved to another park", SB, { park: 7, game: { park_id: 7 } }),
  play("switch off", MINE, { ls: { ...own, "sbx-sclpark": "0" }, check: (a) => ok(!a.some((u) => /parks\.json/.test(u)), "switch off: asks for nothing") }), play("skins off", SB, { ls: { "sbx-skins-off": "1" } }),
  play("SBSN On Air: no logo skins", SB, { ss: { "sbx-onair-tab": "1" } }), play("Community Channel: no logo skins", SB, { q: "&sbch=1" }),
  play("SBSN On Air: a clean skin shows", COL, { ss: { "sbx-onair-tab": "1" }, list: LIST({ skins: [{ ...LIST().skins[0], logos: 0 }] }) }), play("list down: your skin", MINE, { ls: own, list: null }),
  play("picture stuck: gives up", MINE, { ls: own, slow: 1, check: (a, x) => ok(x.ms < 5200, "picture stuck: under 5 seconds", x.ms) }), play("kit set to none", SB, { list: LIST({ show: { kit: "off" } }) }),
]);

// --- the page, with the real list
const art = (u) => { const f = process.env.ART && path.join(process.env.ART, path.basename(u)); return f && fs.existsSync(f) ? fs.readFileSync(f) : GREEN; }; // ART=folder: real skin pictures for the screenshots
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp" };
for (const [n, w] of [["computer", 1280], ["phone", 390]]) {
  const p = await (await br.newContext({ viewport: { width: w, height: 900 } })).newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.route("**/*", (r) => { const u = new URL(r.request().url()); if (/\/skins\/c.*\.jpg/.test(u.pathname)) return r.fulfill({ body: art(u.pathname), contentType: "image/jpeg" }); if (u.host !== "site.test") return r.abort(); let f = path.join("docs", decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPE[path.extname(f)] || "text/plain" }) : r.fulfill({ status: 404 }); });
  await p.goto("http://site.test/scl/parks/"); await p.waitForSelector(".box");
  const J = JSON.parse(fs.readFileSync("docs/scl/parks.json", "utf8")), fits = (s) => J.skins.some((k) => k.sid === s.sid && k.park === s.park), need = J.schools.filter((s) => s.club && !fits(s)).length, move = J.schools.filter((s) => s.club && !fits(s) && J.skins.some((k) => k.sid === s.sid)).length;
  ok(await p.$$eval("#list .box", (b) => b.length) === need, n + ": one card for every school that needs a park"); ok((await p.$eval("#list a[href*=prompt]", (a) => a.getAttribute("href"))).includes("?park="), n + ": Prompt Maker opens on the right park");
  if (pics) await p.screenshot({ path: path.join(pics, "parks-" + n + ".png"), fullPage: n === "computer" });
ok(await p.$$eval('#list [data-s="move"]', (b) => b.length) === move, n + ": painted for the wrong park shows as still to paint");
  await p.click('#parks [data-p="12"]'); ok(await p.$$eval("#list .park", (b) => b.length) === 1 && /park=12/.test(p.url()), n + ": picking a park shows that park, and the address keeps it"); if (pics) await p.screenshot({ path: path.join(pics, "parks-" + n + "-ocean.png") });
  await p.reload(); await p.waitForSelector(".box"); ok(await p.$$eval("#list .park", (b) => b.length) === 1, n + ": the shared address opens the same park");
  await p.fill("#q", "neyland"); ok(await p.$$eval("#list .box", (b) => b.length) === 0, n + ": no match says so"); await p.fill("#q", "lindsey"); ok(await p.$$eval("#list h3", (b) => b.map((x) => x.textContent).join()) === "Tennessee", n + ": search finds a ballpark in any list");
  await p.fill("#q", ""); await p.click('[data-v="open"]'); ok(await p.$$eval("#list .box", (b) => b.length) === J.schools.filter((s) => !s.club).length, n + ": unclaimed schools"); if (pics) await p.screenshot({ path: path.join(pics, "parks-" + n + "-open.png") });
  await p.click('[data-v="all"]'); ok(await p.$$eval("#list .box", (b) => b.length) === J.schools.length, n + ": all of them"); await p.click('#thumbs [data-i="1"]'); ok(await p.$eval('#thumbs [data-i="1"]', (b) => b.getAttribute("aria-pressed")) === "true", n + ": flipping through painted parks");
  await p.click('[data-v="todo"]');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !errs.length, n + ": fits the screen, no errors", errs);
}
await br.close(); console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
