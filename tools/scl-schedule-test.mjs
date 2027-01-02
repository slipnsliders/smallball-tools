// 🎓 SmallBall College League schedule on My SBTC, Tournaments, the Leagues tab and Due Up. SCL and SmallBall are stand-ins: nothing real is touched.
// usage: node tools/scl-schedule-test.mjs [kit folder] [shot folder]     phone / iPad: --phone file.user.js | --ipad file.user.js [shot folder]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), dev = /^--(phone|ipad)$/.test(args[0] || "") ? args.shift().slice(2) : "";
const src = path.resolve(args[0] || path.join(root, "club-kit/extension")), shots = args[1] || "", ONLY = process.env.ONLY || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const CL = { 101: ["Aces", 50], 102: ["Bats", 40] }, H = 36e5, T0 = Date.now(), iso = (h) => new Date(T0 + h * H).toISOString();
const S1 = { 101: ["kentucky", "Kentucky"], 900: ["kansas", "Kansas"], 901: ["boston-college", "Boston College"], 902: ["bad", '<img src=x onerror="window.__pwn=1">Evil & Co'], 903: ["ucla", "UCLA"] };
const side = (id) => ({ clubId: String(id), schoolId: S1[id][0], schoolName: S1[id][1], teamUrl: "javascript:alert(1)" });
let fx = 0; const G = (ev, a, h, o, c, status, toDo, result) => ({ id: ev + "/" + fx++, event: { id: ev, kind: "challenge", name: ev }, slot: 1, opensAt: iso(o), closesAt: iso(c), away: side(a), home: side(h), role: a === 101 ? "away" : "home", initiatingClubId: String(a), status, toDo: !!toDo, scheduleUrl: "javascript:alert(2)", result: result || null, later: 1 });
const res = (outcome, a, h, id) => ({ outcome, gameId: id, gameUrl: "javascript:alert(3)", firstPitchAt: iso(-90), awayRuns: a, homeRuns: h, revision: 0 });
const GAMES = [G("Big 12-Southeastern (SEC) Challenge", 101, 900, -5, 40, "open", true), G("Big 12-Southeastern (SEC) Challenge", 101, 900, -5, 40, "open", true), G("Big 12-Southeastern (SEC) Challenge", 900, 101, -5, 40, "open"),
  G("ACC-SEC Challenge", 101, 901, 100, 196, "upcoming", true), G("ACC-SEC Challenge", 901, 101, 100, 196, "upcoming"), G("Rain Bowl", 101, 902, 200, 296, "upcoming", true),
  G("Mystery Cup", 101, 903, -5, 40, "brand_new_status", true), G("Early Classic", 101, 903, -100, -50, "report_pending"),
  G("Opening Series", 101, 901, -200, -90, "final", false, res("away-win", 7, 3, "5551")), G("Opening Series", 901, 101, -200, -90, "forfeit", false, res("forfeit-away", null, null, null))];
const feed = (o) => ({ apiVersion: 1, provider: "scl", sport: "baseball", season: 69, currentSeason: 69, clubId: "101", games: GAMES, ...o });
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title><style>:root{--ink:#e8ecf3;--panel:#141b2b;--line:#2c3850}main .card,main .nm{border:3px solid red}</style></head><body style="background:#0b101b;color:#eee"><header class="top"><nav id="nav"><a href="#/">Home</a><a href="#/games">Games</a></nav><select id="who-team">${Object.keys(CL).map((k) => `<option value="${k}">${CL[k][0]}</option>`).join("")}</select></header><main id="app"><div class="gp"><div class="gp-main"><div class="gp-acts"><button>Play</button></div></div><div class="gp-side"></div></div></main></body></html>`;
async function run(name, o, fn) {
  if (ONLY && !name.includes(ONLY)) return;
  let ctx, close, inject = async () => {}; const S = { asks: [], api: () => ({ j: feed() }), games: [], dir: [{ id: "101", school: "Kentucky" }, { id: "900", school: "Kansas" }], ...o }, V = "https://play.smallball.com/";
  if (dev) { const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
    ctx = await br.newContext({ ...pw.devices[dev === "phone" ? "iPhone 13" : "iPad Pro 11 landscape"] }); close = () => br.close(); const code = fs.readFileSync(src, "utf8"); inject = (p) => p.addScriptTag({ content: code });
  } else { ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "scl-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 1000 }, args: [`--disable-extensions-except=${src}`, `--load-extension=${src}`, "--no-sandbox"] }); close = () => ctx.close(); }
  await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()); if (u.protocol === "chrome-extension:") return r.continue();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "If-None-Match", "access-control-expose-headers": "ETag, Retry-After" }, J = (j, s = 200, h = {}) => r.fulfill({ status: s, contentType: "application/json", headers: { ...cors, ...h }, body: s === 304 ? "" : typeof j === "string" ? j : JSON.stringify(j) });
    if (u.host === "scl.smallball.fans") { if (q.method() === "OPTIONS") return J("", 204); const hd = await q.allHeaders(); S.asks.push({ m: q.method(), u: u.pathname + u.search, h: hd }); const a = S.api(hd, S.asks.length); if (a.hang) return; return J(a.j || {}, a.s || 200, a.h || { etag: '"one"' }); }
    if (/featured\/scl\.json/.test(u.pathname)) return J({ clubs: S.dir });
    if (/tournaments\/index\.json/.test(u.pathname)) return J({ list: [] });
    if (u.host !== "play.smallball.com") return r.abort();
    if (q.resourceType() === "document") return r.fulfill({ contentType: "text/html", body: page });
    if (/\/games\/all/.test(u.pathname)) return J({ rows: u.searchParams.get("club") === "101" ? S.games : [] });
    const t = /\/teams\/(\d+)\/profile/.exec(u.pathname); if (t && CL[t[1]]) return J({ id: +t[1], name: CL[t[1]][0], stars: CL[t[1]][1], star10: Math.ceil(CL[t[1]][1] / 10), players: [] });
    return J({}); });
  await ctx.addInitScript(([seed, feat]) => { try { if (localStorage.getItem("sclt")) return; localStorage.setItem("sclt", "1"); for (const x of ["sbx-tour-v1", "sbx-grumpy-ad"]) localStorage.setItem(x, "1"); localStorage.setItem("sbx-start", "sb"); localStorage.setItem("sbx-seen-version", "9.9.9"); localStorage.setItem("sbx-features", JSON.stringify({ wnpop: false, tnpromo: false, cfbpop: false, chnudge: false, grumpy: true, ...feat })); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); if (seed) localStorage.setItem("sbx-scl", JSON.stringify(seed)); } catch (_) {} }, [o.seed || null, o.feat || {}]);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); const tag = name + (dev ? " (" + dev + ")" : "");
  const has = (f, ms = 15000, a) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false), txt = () => p.evaluate(() => [...document.querySelectorAll(".sbx-scl-c")].map((e) => e.innerText).join("\n"));
  const shot = async (n, sel) => { if (!shots) return; if (sel) await p.locator(sel).first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(shots, (dev || "computer") + "-" + n + ".png") }); };
  try { await p.goto(V + (o.at || "#/sbtc")); await inject(p); await fn({ p, S, has, txt, shot, tag }); } catch (e) { ok(false, tag + ": ran", String(e).slice(0, 400)); }
  ok(!errs.length, tag + ": no page errors", errs); await close();
}
const BOX = () => document.querySelector(".sbx-scl-c .sbx-scl-r"), PLAY = ".sbx-scl-c a.sbx-scl-p", started = (h, vs = 900) => ({ game_id: 7000 + h, kind: "big", away_team_id: 101, home_team_id: vs, first_pitch_at: iso(-h) });
const cache = (min) => ({ 101: { at: Date.now() - min * 60000, etag: '"one"', season: "69", games: [{ id: "x/0", ev: "Big 12-SEC Challenge", ek: "x", o: Date.now() - 5 * H, c: Date.now() + 40 * H, a: { id: "101", n: "Kentucky" }, h: { id: "900", n: "Kansas" }, role: "away", st: "open", todo: true, r: null }] } });
await Promise.all([
  run("normal", {}, async ({ p, S, has, txt, shot, tag }) => {
    ok(await has(BOX, 25000), tag + ": the schedule shows on My SBTC"); await has(() => document.querySelector(".sbx-scl-p")); let t = await txt();
    ok(/Kentucky/.test(t) && /You start 2 · They start 1/.test(t) && (t.match(/You start/g) || []).length === 3 && /Open now · play by/.test(t) && /Opens /.test(t), tag + ": who starts and when", t);
    const pl = await p.$$eval(PLAY, (l) => l.map((a) => a.textContent + "|" + a.getAttribute("href"))); ok(pl.length === 1 && /2 left/.test(pl[0]) && /sbx_as=101#\/team\/900$/.test(pl[0]), tag + ": one Play, right club and opponent, none for a status we don't know or a window that isn't open", pl);
    ok(await p.evaluate(() => /College League/.test((document.querySelector("#sbx-hpage .ms-alert") || {}).textContent || "")), tag + ": in Needs you now");
    ok(!/7, |forfeit/.test(t), tag + ": no result shows before a tap", t); await shot("1-my-sbtc", ".sbx-scl-c");
    await p.click('.sbx-scl-c details[data-scl="101r"] summary'); t = await txt(); ok(/Kentucky 7, Boston College 3/.test(t) && /forfeit by Boston College/.test(t), tag + ": results after a tap", t);
    ok((await p.$$eval(".sbx-scl-c a", (l) => l.map((a) => a.getAttribute("href")))).every((h) => /^(#\/team\/\d+|https:\/\/(scl\.smallball\.fans|play\.smallball\.com)\/|\/training\?watch=\d+$)/.test(h)), tag + ": links are the kit's own, never the feed's");
    await shot("2-results", ".sbx-scl-c"); ok(!(await p.evaluate(() => window.__pwn)) && !(await p.$(".sbx-scl-c img")), tag + ": feed text is only text");
    const A = S.asks; ok(A.length >= 1 && A.every((a) => a.m === "GET" && a.u === "/api/v1/schedule?club=101"), tag + ": only the SCL club is asked about", A.map((a) => a.u));
    ok(A.every((a) => !a.h.cookie && !a.h.referer && !a.h.authorization), tag + ": no cookie, page address or sign-in sent", A[0] && A[0].h);
    await p.evaluate(() => { location.hash = "#/tourneys"; }); ok(await has(() => document.querySelector('#sbx-hpage[data-kind="tour"] .sbx-scl-r')), tag + ": on the Tournaments page"); await shot("3-tournaments");
    await p.evaluate(() => { location.hash = "#/games"; }); ok(await has(() => /College League/.test((document.querySelector("#sbx-gdue") || {}).textContent || "")), tag + ": in the Game due bar"); ok(await has(() => document.querySelector("#sbx-glg .sbx-scl-c")), tag + ": on the Leagues tab"); await shot("4-games", "#sbx-gdue");
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(wide <= 1, tag + ": nothing runs off the side", wide);
    ok(S.asks.length === A.length && A.length === 1, tag + ": one read for three pages", S.asks.length);
  }),
  run("started one", { games: [started(2)] }, async ({ p, has, tag }) => { ok(await has(() => /▶ Play$/.test((document.querySelector(".sbx-scl-p") || {}).textContent || ""), 25000), tag + ": a game SmallBall already has isn't asked for again"); }),
  run("started both", { games: [started(2), started(1)] }, async ({ p, has, tag }) => { ok(await has(BOX, 25000), tag + ": schedule shows"); ok(await has(() => !document.querySelector(".sbx-scl-p"), 5000), tag + ": no Play once both are started"); }),
  run("down", { api: () => ({ s: 503, h: { "retry-after": "120" } }) }, async ({ p, S, has, txt, shot, tag }) => { ok(await has(() => /isn't answering right now/.test((document.querySelector(".sbx-scl-c") || {}).textContent || ""), 25000), tag + ": says so"); ok(!(await p.$(PLAY)) && (await p.$("#sbx-hpage .ca-tiles")), tag + ": no Play, and the rest of My SBTC is fine"); await shot("5-down", ".sbx-scl-c"); await p.waitForTimeout(12000); ok(S.asks.length === 1, tag + ": doesn't hammer SCL", S.asks.length); }),
  run("old copy", { seed: cache(25), api: () => ({ s: 500 }) }, async ({ p, S, has, txt, shot, tag }) => { ok(await has(() => /this is the schedule from/.test((document.querySelector(".sbx-scl-c") || {}).textContent || ""), 25000), tag + ": keeps the last schedule, with its time"); ok(await has(() => !document.querySelector(".sbx-scl-p"), 3000), tag + ": no Play from an old copy"); ok(S.asks[0].h["if-none-match"] === '"one"', tag + ": asks only for changes"); await shot("6-old-copy", ".sbx-scl-c"); }),
  run("no change", { seed: cache(25), api: (h) => ({ s: h["if-none-match"] ? 304 : 500 }) }, async ({ p, has, tag }) => { ok(await has(() => document.querySelector(".sbx-scl-p"), 25000), tag + ": a 'nothing new' answer makes the copy fresh again"); }),
  run("slow", { api: () => ({ hang: 1 }) }, async ({ p, has, tag }) => { ok(await has(() => /Reading the College League/.test((document.querySelector(".sbx-scl-c") || {}).textContent || "") && document.querySelector("#sbx-hpage .ca-tiles"), 25000), tag + ": the page doesn't wait for SCL"); ok(await has(() => /isn't answering/.test((document.querySelector(".sbx-scl-c") || {}).textContent || ""), 20000), tag + ": gives up after 10 seconds"); }),
  run("new format", { api: () => ({ j: feed({ apiVersion: 2 }) }) }, async ({ p, has, tag }) => { ok(await has(() => /isn't answering/.test((document.querySelector(".sbx-scl-c") || {}).textContent || ""), 25000) && !(await p.$(PLAY)), tag + ": a changed feed is left alone"); }),
  run("broken text", { seed: cache(25), api: () => ({ j: "<html>oops" }) }, async ({ p, has, tag }) => { ok(await has(() => /this is the schedule from/.test((document.querySelector(".sbx-scl-c") || {}).textContent || ""), 25000), tag + ": an answer that isn't a schedule keeps the last copy"); }),
  run("empty", { seed: cache(25), api: () => ({ j: feed({ games: [] }) }) }, async ({ p, has, tag }) => { ok(await has(() => /No games on the schedule/.test((document.querySelector(".sbx-scl-c") || {}).textContent || ""), 25000), tag + ": an empty schedule clears the old games"); }),
  run("not in SCL", { dir: [{ id: "900" }] }, async ({ p, S, has, tag }) => { ok(await has(() => document.querySelector("#sbx-hpage .ca-tiles"), 25000), tag + ": page is up"); await p.waitForTimeout(4000); ok(!S.asks.length && !(await p.$(".sbx-scl-c")), tag + ": nothing shown, nothing asked", S.asks); }),
  run("switched off", { feat: { scl: false } }, async ({ p, S, has, tag }) => { ok(await has(() => document.querySelector("#sbx-hpage .ca-tiles"), 25000), tag + ": page is up"); await p.waitForTimeout(4000); ok(!S.asks.length && !(await p.$(".sbx-scl-c")), tag + ": nothing shown, nothing asked"); }),
  run("spoilers full", { feat: { freeze: true, wspeed: false, spdhide: true } }, async ({ p, has, txt, tag }) => { ok(await has(BOX, 25000), tag + ": schedule shows"); const t = await txt(); ok(/Spoiler Guard is on Full/.test(t) && !(await p.$('[data-scl="101r"]')), tag + ": no results at all on Full", t); }),
]);
console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);
