// 🎭 Drama page + ⚔️ Rivalries on Real Stats: the sums (scripts/drama-rivals.mjs), the bot's vote route with a fake KV, then the pages in Chrome.
// Run from the repo root (needs Chrome + playwright): node tools/drama-rivals-test.mjs [folder for pictures]
import fs from "fs"; import http from "http"; import path from "path"; import { createRequire } from "module"; import { execSync } from "child_process";
const { default: bot } = await import("../discord-bot/worker.js"), S = await import("../docs/realstats/stats.mjs"), J = (f) => JSON.parse(fs.readFileSync("docs/realstats/" + f, "utf8"));
const shots = process.argv[2]; let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const D = J("drama.json"), V = J("rivals.json");

// the numbers
ok([20, 15, 10, 5].every((n) => { const b = D.bench.find((x) => x.lv === n), p = J("drama-picks.json").picks[n]; return b && b.id === p && b.sc === n; }), "each level has its hand-picked benchmark, scoring exactly that level");
ok(D.bench.concat(D.top).every((b) => b.parts.reduce((t, p) => t + p[1], 0) === b.sc), "the points shown add up to the score");
ok(!D.bench.some((b) => b.lv === 0) && D.recent.every((z) => z.sc >= 10) && D.vote.every((z) => z.sc >= 20), "nobody's game is called a Snoozer, and the lists keep to their floors");
ok(D.recent.every((z, i) => !i || z.at <= D.recent[i - 1].at), "newest dramas come newest first");
{ // the Hill's own copy of the formula must still match
  const gs = fs.readFileSync("hold-the-hill/HoldTheHill.gs", "utf8"), i = gs.indexOf("function dramaOf_("), f = new Function(gs.slice(i, gs.indexOf("\n}\n", i) + 2) + "return dramaOf_;")(); let n = 0, bad = 0;
  for (const x of fs.readdirSync("docs/realstats/486/days")) for (const g of J("486/days/" + x).games) { const d = S.drama(g); if (!d) continue; const h = f(g.a.ln, g.h.ln, g.a.r, g.h.r, g.a.s, g.h.s); n++; if (h.pts !== d.pts || h.tags.join() !== d.tags.join() || d.parts.reduce((t, p) => t + p[1], 0) !== d.pts) bad++; }
  ok(n > 5000 && !bad, `Real Stats and the Hill score ${n} games the same`);
}
const own = J("owners.json").c, okey = (t) => own[t] && (own[t].k || own[t].o);
ok(V.clubs.length > 100 && V.clubs.every((r) => r[2] >= V.min.clubs && r[3] + r[4] === r[2] && !(okey(r[0]) && okey(r[0]) === okey(r[1]))), "club pairs: wins add up, and never two clubs of one owner");
{ const r = V.clubs[0], f = J(`all/clubs/${r[0] % 32}.json`).c[r[0]].g.filter((x) => x[2] === r[1] && !(x[6] & 8) && x[4] !== x[5]); ok(Math.abs(f.length - r[2]) <= 2 && Math.abs(f.filter((x) => x[4] > x[5]).length - r[3]) <= 2, `the same pair counted from the club's own file: ${f.length} and ${r[2]}`); }
ok(["hill", "farm", "sbmlb", "scl", "cfb"].every((k) => V.leagues.some((l) => l.id === k)) && V.leagues.every((l) => l.rows.every((r) => r[3] + r[4] === r[2] && l.games[r[16]]) && l.best.every((b) => b.sc >= 5)), "every user league is there with its pairs, games and best games");

// the vote
const M = new Map(), KV = { get: async (k) => (M.has(k) ? M.get(k).v : null), put: async (k, v, o) => void M.set(k, { v, m: o && o.metadata }), delete: async (k) => void M.delete(k), list: async ({ prefix }) => ({ keys: [...M].filter(([k]) => k.startsWith(prefix)).map(([name, x]) => ({ name, metadata: x.m })), list_complete: true }) };
const env = { LOGOS: KV }, call = async (init) => { const r = await bot.fetch(new Request("https://bot.test/drama/vote", init), env, { waitUntil: (p) => p }); return { status: r.status, j: await r.json().catch(() => null), t: r.headers.get("access-control-allow-origin") }; };
const vote = (id, g, ip = id) => call({ method: "POST", headers: { "cf-connecting-ip": ip }, body: JSON.stringify({ id, g }) });
ok((await call()).j.n === 0, "bot: no votes yet"); const v1 = await vote("voter-0001", "13035"); ok(v1.j.ok && v1.j.t["13035"] === 1 && v1.t === "*", "bot: a vote counts at once"); await vote("voter-0002", "13035");
ok((await vote("voter-0001", "25842")).j.t["13035"] === 1 && (await call()).j.n === 2, "bot: a vote moves, it isn't added"); ok((await vote("voter-0001", "")).j.n === 1, "bot: a vote can be taken back");
ok((await vote("voter-0003", "1<b>")).status === 400 && (await vote("x", "13035")).status === 400 && !/voter/.test(JSON.stringify((await call()).j)), "bot: nonsense is refused and nobody's id goes out");
let no = 0; for (let i = 0; i < 24; i++) if ((await vote("stuffer-" + i, "13035", "same")).status === 429) no++; ok(no === 4, "bot: at most 20 an hour from one place"); M.clear();

// the pages
let pw; for (const p of ["playwright-core", "playwright", "/opt/node-tools/node_modules/playwright", execSync("npm root -g").toString().trim() + "/playwright"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
const TY = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg" };
const srv = http.createServer((q, r) => { let f = path.join("docs", decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TY[path.extname(f)] || "text/plain" }); r.end(e ? "" : d); }); });
await new Promise((r) => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/realstats/`;
const b = await pw.chromium.launch({ executablePath: fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined });
const c0 = V.clubs.find((r) => Math.min(r[3], r[4]) * 4 >= r[2]), hk = V.leagues[0].rows[0][16];
await Promise.all([["computer", { width: 1280, height: 900 }], ["phone", { width: 390, height: 844 }]].map(async ([n, viewport]) => {
  const c = await b.newContext({ viewport, reducedMotion: "reduce", colorScheme: n === "phone" ? "dark" : "light" }); let down = false;
  await c.route((u) => u.hostname !== "localhost", async (r) => { const q = r.request(); if (!/\/drama\/vote/.test(q.url()) || down) return r.abort(); const x = await call({ method: q.method(), headers: { "cf-connecting-ip": n }, ...(q.method() === "POST" ? { body: q.postData() } : {}) }); return r.fulfill({ status: x.status, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(x.j) }); });
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const go = async (h) => { await p.goto("about:blank"); await p.goto(U + h); await p.waitForFunction(() => document.querySelector("#view") && !document.querySelector("#view .loading"), null, { timeout: 20000 }); await p.waitForTimeout(400); };
  const text = () => p.innerText("#view"), shot = (k) => shots && p.screenshot({ path: `${shots}/${n}-${k}.png`, fullPage: true });
  for (const [k, h, want] of [["drama", "#/drama", /five levels[\s\S]*Instant Legend[\s\S]*Newest dramas[\s\S]*best SmallBall game/i], ["clubs", "#/rivals", /All-time records[\s\S]*Most meetings[\s\S]*Club against club/], ["owners", "#/rivals/owners", /Owner against owner/], ["pair", `#/rivals/${c0[0]}/${c0[1]}`, /Every game[\s\S]*watch/], ["club", "#/rivals/" + c0[0], /Its opponents/],
    ["hill", "#/rivals/hill", /Who meets the most[\s\S]*Best games of all time/], ["hillpair", "#/rivals/hill/" + hk, /Title shots[\s\S]*Every game/], ["farm", "#/rivals/farm", /Best games/], ["sbmlb", "#/rivals/sbmlb", /Series[\s\S]*Best games[\s\S]*for /], ["scl", "#/rivals/scl", /official record/], ["cfb", "#/rivals/cfb", /Every pair of schools/], ["strangers", "#/rivals/1/2", /haven't met/], ["bad", "#/rivals/hill/nobody", /Hold the Hill rivalries/]]) {
    await go(h); const t = await text(), w = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(want.test(t) && !/Something went wrong|NaN|undefined|null|Infinity/.test(t) && w <= viewport.width + 1 && !(await p.isVisible(".filters")) && !(await p.locator(".swhint").count()), `${n}: ${k} (width ${w})${want.test(t) ? "" : " missing its words"}`); await shot(k);
  }
  await go("#/drama"); const first = p.locator("#dvl [data-v]").nth(2), g = await first.getAttribute("data-v"); await first.click(); await p.waitForFunction(() => /Vote saved/.test(document.querySelector("#dvmsg").textContent));
  ok(/Your vote/.test(await p.innerText(`#dvl [data-v="${g}"]`)) && /so far/.test(await p.innerText("#dvsay")), n + ": a vote shows as yours"); await shot("voted");
  await go("#/drama"); ok(/Your vote/.test(await p.innerText(`#dvl [data-v="${g}"]`)), n + ": and it's remembered"); await p.locator("#dvl [data-more]").click(); ok(await p.locator("#dvl [data-v]").count() >= 30, n + ": more games to vote for");
  down = true; await p.locator("#dvl [data-v][aria-pressed=false]").first().click(); await p.waitForFunction(() => /didn't go through/.test(document.querySelector("#dvmsg").textContent)); ok(/Your vote/.test(await p.innerText(`#dvl [data-v="${g}"]`)), n + ": a failed vote says so and keeps the old one"); down = false;
  await go("#/rivals"); await p.click('[data-e="1"]'); await p.click('[data-o="even"]'); ok(await p.getAttribute('[data-o="even"]', "aria-pressed") === "true" && await p.locator("#view table tbody tr").count() === 50, n + ": the order and every-pair switches work");
  await p.fill("#rvq", String(c0[1])); await p.locator(".vsug a").first().click(); await p.waitForFunction(() => /Its opponents/.test(document.querySelector("#view").innerText)); ok(true, n + ": a club can be looked up");
  await go("#/classics"); ok(await p.isVisible(".filters"), n + ": the switches come back on the other pages"); await go("#/g/" + D.top.id); ok(await p.locator('a.dlab[href="#/drama"]').count() === 1, n + ": a box score's Drama number leads to the page");
  ok(!errs.length, n + ": no page errors " + errs.slice(0, 3)); await c.close();
}));
await b.close(); srv.close(); console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);
