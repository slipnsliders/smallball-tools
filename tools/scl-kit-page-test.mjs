// 🎓 The kit's College League page (#/scl): standings, Coaches Poll, brackets, past champions, made-up data in SCL's own shape. Nothing real is touched.
// usage: node tools/scl-kit-page-test.mjs [kit folder] [shot folder]     phone / iPad: --phone file.user.js | --ipad file.user.js [shot folder]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2), dev = /^--(phone|ipad)$/.test(args[0] || "") ? args.shift().slice(2) : "";
const src = path.resolve(args[0] || path.join(root, "club-kit/extension")), shots = args[1] || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const top = (o) => ({ updated: Date.now(), apiVersion: 1, provider: "scl", sport: "baseball", currentSeason: 69, season: 69, ...o }), EVIL = '<img src=x onerror="window.__pwn=1">Evil & Co';
const team = (sid, n, id, pos, c, a, o = {}) => ({ entryId: "69:" + sid, schoolId: sid, schoolName: n, clubId: id, position: pos, reviewRequired: !!o.rv, conferenceRecord: { w: c[0], l: c[1], t: 0 }, overallRecord: { w: a[0], l: a[1], t: a[2] || 0 }, playedRecord: { w: a[0], l: a[1], t: 0 }, runsFor: a[0] * 7, runsAgainst: a[1] * 6, playedStreak: a[0] + a[1] ? { result: "W", games: 3 } : null });
const conf = (z, evil) => [{ name: "Big 12", teams: [team("kansas", "Kansas", "900", z ? 1 : 2, z ? [0, 0] : [4, 2], z ? [0, 0] : [6, 3], { rv: 1 }), team("byu", "BYU", "904", 1, z ? [0, 0] : [5, 1], z ? [0, 0] : [8, 1], { rv: z })] },
  { name: "Southeastern (SEC)", teams: [team("lsu", evil ? EVIL : "LSU", "902", 1, z ? [0, 0] : [6, 0], z ? [0, 0] : [9, 0], { rv: z }), team("kentucky", "Kentucky", "101", z ? 1 : 2, z ? [0, 0] : [3, 3], z ? [0, 0] : [5, 4, 1], { rv: z })] }];
const rk = (sid, n, rank, pts, prev, fp, ranked = true) => ({ entryId: "69:" + sid, schoolId: sid, schoolName: n, conference: "Big 12", rank, points: pts, ranked, previousRank: prev, firstPlaceVotes: fp });
const m = (id, name, round, L, R, l, r, w) => ({ id, name, round, leftSource: L, rightSource: R, leftEntryId: l, rightEntryId: r, winnerEntryId: w, loserEntryId: w ? (w === l ? r : l) : null, status: "x", winsNeeded: id === "f" ? 2 : 1, fixtureIds: [] });
const HIST = top({ champions: [{ season: 68, schoolName: "St. Francis Xavier", clubId: "55244" }, { season: 28, schoolName: "Iowa", clubId: "581690" }, { season: 33, schoolName: "Iowa", clubId: "581690" }, { season: 20, schoolName: null, clubId: null }] });
const PRE = { standings: top({ conferences: conf(true) }), rankings: top({ poll: null, rankingWeek: null, rankings: [] }), brackets: top({ tournaments: [] }), champions: HIST };
const MID = { standings: top({ conferences: conf(false, true) }), rankings: top({ poll: { week: 2, size: 25, publishedAt: "2027-01-10T18:00:00Z", ballotCount: 31, electorate: 48 }, rankingWeek: 2, rankings: [rk("lsu", "LSU", 1, 700, 3, 20), rk("kentucky", "Kentucky", 2, 650, 1, 8), rk("byu", "BYU", 3, 600, null, 0), rk("kansas", "Kansas", 26, 40, null, 0, false)] }),
  brackets: top({ tournaments: [{ id: "t", kind: "conference", name: "SEC Tournament", officialUrl: "javascript:alert(1)", seeds: [{ seed: 1, entryId: "69:lsu", schoolId: "lsu" }, { seed: 2, entryId: "69:kentucky", schoolId: "kentucky" }], champion: null, matches: [m("a", "Semifinal 1", 1, "S:1", "S:4", "69:lsu", "69:kansas", "69:lsu"), m("b", "Semifinal 2", 1, "S:2", "S:3", "69:kentucky", "69:byu", null), m("f", "Final", 2, "W:a", "W:b", "69:lsu", null, null)] }] }), champions: HIST };
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title><style>:root{--ink:#e8ecf3;--panel:#141b2b;--line:#2c3850}main .card,main .nm{border:3px solid red}table th{text-transform:uppercase}</style></head><body style="background:#0b101b;color:#eee"><header class="top"><nav id="nav"><a href="#/">Home</a><a href="#/games">Games</a><a href="#/season">Season</a></nav><select id="who-team"><option value="101">Aces</option></select></header><main id="app"><div class="gp"><div class="gp-main"><div class="gp-acts"><button>Play</button></div></div><div class="gp-side"></div></div></main></body></html>`;
async function run(name, o, fn) {
  let ctx, close, inject = async () => {}; const S = { files: MID, dir: [], asks: [], ...o };
  if (dev) { const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
    ctx = await br.newContext({ ...pw.devices[dev === "phone" ? "iPhone 13" : "iPad Pro 11 landscape"] }); close = () => br.close(); const code = fs.readFileSync(src, "utf8"); inject = (p) => p.addScriptTag({ content: code });
  } else { ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "sclp-")), { executablePath: "/usr/bin/google-chrome", headless: true, viewport: { width: 1400, height: 1000 }, deviceScaleFactor: shots ? 2 : 1, args: [`--disable-extensions-except=${src}`, `--load-extension=${src}`, "--no-sandbox"] }); close = () => ctx.close(); }
  await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()); if (u.protocol === "chrome-extension:") return r.continue();
    const J = (j, s = 200) => r.fulfill({ status: s, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(j) });
    if (u.host === "scl.smallball.fans") { S.asks.push(u.pathname); return J({}, 503); }
    const f = /docs\/scl\/(\w+)\.json/.exec(u.pathname); if (f && f[1] !== "schedule") return S.files[f[1]] ? J(S.files[f[1]]) : J({}, 404);
    if (/featured\/scl\.json/.test(u.pathname)) return J({ clubs: S.dir });
    if (/tournaments\/index\.json/.test(u.pathname)) return J({ list: [] });
    if (u.host !== "play.smallball.com") return r.abort();
    if (q.resourceType() === "document") return r.fulfill({ contentType: "text/html", body: page });
    if (/\/teams\/101\/profile/.test(u.pathname)) return J({ id: 101, name: "Aces", stars: 50, star10: 5, players: [] });
    return J({}); });
  await ctx.addInitScript(([feat]) => { try { if (localStorage.getItem("sclt")) return; localStorage.setItem("sclt", "1"); for (const x of ["sbx-tour-v1", "sbx-grumpy-ad"]) localStorage.setItem(x, "1"); localStorage.setItem("sbx-start", "sb"); localStorage.setItem("sbx-seen-version", "9.9.9"); localStorage.setItem("sbx-features", JSON.stringify({ wnpop: false, tnpromo: false, cfbpop: false, chnudge: false, grumpy: true, ...feat })); localStorage.setItem("sbx-tnpromo-at", String(Date.now())); } catch (_) {} }, [o.feat || {}]);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); const tag = name + (dev ? " (" + dev + ")" : ""), txt = () => p.evaluate(() => (document.querySelector('#sbx-hpage[data-kind="scl"]') || {}).innerText || "");
  const has = async (re, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await txt())) return true; await p.waitForTimeout(150); } return false; };
  const tab = async (k) => { await p.click('[data-clp="' + k + '"]'); await p.waitForFunction((k) => document.querySelector('[data-clp="' + k + '"]').getAttribute("aria-selected") === "true", k, { timeout: 8000 }); };
  const shot = async (n) => { if (!shots) return; await p.waitForTimeout(400); await p.screenshot({ path: path.join(shots, (dev || "computer") + "-" + n + ".png") }); };
  const wide = async () => ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1, tag + ": nothing runs off the side");
  try { await p.goto("https://play.smallball.com/" + (o.at || "#/scl")); await inject(p); await fn({ p, S, has, txt, shot, tab, tag, wide }); } catch (e) { ok(false, tag + ": ran", String(e).slice(0, 400)); }
  ok(!errs.length, tag + ": no page errors", errs); await close();
}
await Promise.all([
  run("season on", {}, async ({ p, S, has, txt, shot, tab, tag, wide }) => {
    ok(await has(/5-4-1/), tag + ": standings show", await txt()); const L = await p.$$eval('#sbx-hpage[data-kind="scl"] section.ca-box h2', (x) => x.map((e) => e.textContent)); ok(L[0] === "Southeastern (SEC)", tag + ": your conference comes first", L);
    const row = await p.$$eval('#sbx-hpage tr.ca-me', (x) => x.map((e) => e.innerText)); ok(row.length === 1 && /Kentucky/.test(row[0]), tag + ": your school stands out", row); ok(/2\*/.test(await txt()) && /still settling/.test(await txt()), tag + ": an unsettled spot is marked");
    ok(!(await p.evaluate(() => window.__pwn)) && !(await p.$('#sbx-hpage[data-kind="scl"] img')), tag + ": feed text is only text"); ok(/not run or endorsed/.test(await txt()), tag + ": credits the College League"); await wide(); await shot("standings");
    await tab("rankings"); ok(await has(/31 of 48 coaches voted/), tag + ": the poll", await txt()); let t = await txt(); ok(/▲ 2/.test(t) && /▼ 1/.test(t) && /New/.test(t) && /Also got votes\s+Kansas 40/.test(t), tag + ": moves and votes", t); await wide(); await shot("poll");
    await tab("brackets"); await has(/SEC Tournament/); t = await txt(); ok(/SEC Tournament/.test(t) && /Winner of Semifinal 2/.test(t) && /First to 2 wins/.test(t) && /✓/.test(t) && /One of your clubs/.test(t), tag + ": brackets", t); await wide(); await shot("brackets");
    await tab("champions"); ok(await has(/St\. Francis Xavier/), tag + ": champions"); t = await txt(); ok(/28, 33/.test(t) && /Not known/.test(t), tag + ": titles counted, unknown years say so", t); await wide(); await shot("champions");
    ok(!S.asks.length, tag + ": never asks SCL's own site", S.asks); const H = await p.$$eval('#sbx-hpage[data-kind="scl"] a', (l) => l.map((a) => a.getAttribute("href"))); ok(H.every((h) => /^(#\/|https:\/\/(scl\.smallball\.fans|smallball\.club)\/)/.test(h)), tag + ": links are the kit's own", H);
  }),
  run("before the season", { files: PRE }, async ({ has, txt, shot, tab, tag }) => { ok(await has(/No games are in yet/), tag + ": says nothing is played", await txt()); ok(!/\*/.test(await txt()), tag + ": no made-up order"); await shot("before"); await tab("rankings"); ok(await has(/No Coaches Poll yet/), tag + ": no poll yet"); await tab("brackets"); ok(await has(/No brackets yet/), tag + ": no brackets yet"); }),
  run("spoiler guard", { feat: { cdhide: true, freeze: true, wspeed: false, spdhide: true, rvinn: false } }, async ({ p, has, txt, tag }) => { ok(await has(/Hidden while your Spoiler Guard/), tag + ": results wait for a tap", await txt()); ok(!/5-4-1/.test(await txt()), tag + ": nothing leaks"); await p.click('[data-clp="show"]'); ok(await has(/5-4-1/), tag + ": shows after a tap"); }),
  run("files missing", { files: {} }, async ({ has, txt, tag }) => { ok(await has(/didn't load/), tag + ": says so and links to SCL", await txt()); }),
  run("something new", { files: { ...MID, standings: top({ apiVersion: 2, conferences: 7 }), brackets: top({ tournaments: [{ matches: [null, 5, {}], seeds: null }] }) } }, async ({ has, txt, tab, tag }) => { ok(await has(/didn't load/), tag + ": unknown version isn't guessed at", await txt()); await tab("brackets"); ok(await has(/Brackets/), tag + ": odd bracket doesn't break the page"); }),
  run("old copy", { files: { ...MID, standings: { ...MID.standings, updated: Date.now() - 864e5 } } }, async ({ has, txt, tag }) => { ok(await has(/This is from/), tag + ": says how old it is", await txt()); }),
  run("our saved files", { files: Object.fromEntries(["standings", "rankings", "brackets", "champions"].map((k) => [k, { ...JSON.parse(fs.readFileSync(path.join(root, "docs/scl/" + k + ".json"), "utf8")), updated: Date.now() }])) }, async ({ has, txt, shot, tab, tag, wide }) => {
    for (const [k, re] of [["standings", /Atlantic Coast/], ["rankings", /Coaches Poll/], ["brackets", /Brackets/], ["champions", /St\. Francis Xavier/]]) { await tab(k); const up = await has(re); await has(/^(?![\s\S]*Loading…)/); const t = await txt(); ok(up && !/didn't load|changed something|Loading…|undefined|NaN/.test(t), tag + ": " + k, t.slice(0, 600)); await wide(); await shot("real-" + k); } }),
  run("switched off", { feat: { scl: false } }, async ({ p, tag }) => { await p.waitForTimeout(6000); ok(!(await p.$('#sbx-hpage[data-kind="scl"]')), tag + ": no page"); }),
  run("way in", { at: "#/games" }, async ({ p, has, shot, tag }) => { ok(await p.waitForFunction(() => document.querySelector('#sbx-glg a[href="#/scl"]') || document.querySelector('a[href="#/scl"]'), null, { timeout: 25000 }).then(() => true, () => false), tag + ": link on the Games page"); }),
]);
console.log(fail ? fail + " failed" : "all good"); process.exit(fail ? 1 : 0);
