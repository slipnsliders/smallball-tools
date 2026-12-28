// 🗓 Local test of the weekly card plan (discord-bot/worker.js wkPack): the clock stands in the week of January 2, 2027, with stand-in
// Real Stats files for that week. Weekly pack, play pack, swap-ups, the weekly caps on rare cards, Career and feedback limits, a crowd of
// 400, then the Rip page and the front door in Chrome (computer + phone). Run from the repo root:
//   node tools/cards-weekly-test.mjs [screenshot folder] [--bot]   (--bot skips the pages)
import fs from "fs";
const OPEN = Date.parse("2027-01-02T05:00:00Z"), DAY = 864e5, D0 = Date, real0 = Date.now(); let shift = 0;
globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(D0.now() + shift); } static now() { return D0.now() + shift; } };
const setNow = (t) => { shift = t - D0.now(); };
const PK = "docs/cards/packs/486/", J = (f) => JSON.parse(fs.readFileSync(f)), MINE = 33472, idx = J(PK + "index.json"), CLUBS = idx.c.filter((c) => c[3] >= 9).map((c) => String(c[0])).filter((c) => +c !== MINE);
// the stand-in week: the club played GAMES good matches on Jan 2 and 3 and one that wasn't a good match; its men have a line each day
let GAMES = 4; const DAYS = ["2026-12-30", "2027-01-02", "2027-01-03", "2027-01-09"], men = J(PK + MINE + ".json").men;
const RS = (f) => {
  if (f === "index.json") return { seasons: [{ n: 487, closes_at: "2027-01-16T02:00:00Z" }, { n: 486, closes_at: "2027-01-02T02:23:52Z" }, { n: 485, closes_at: "2026-12-19T02:23:21Z" }] };
  const m = /^(\d+)\/(clubs|players)\/(\d+)\.json$/.exec(f); if (!m || m[1] === "485") throw new Error("read a season that's long over: " + f);
  if (m[1] === "486") return { days: [], c: {}, p: {} };
  if (m[2] === "clubs") return { days: DAYS, c: +m[3] === MINE % 32 ? { [MINE]: { g: [[1, 0, 9, 1, 5, 4, 1], [2, 1, 9, 1, 5, 4, 4], ...Array.from({ length: GAMES }, (_, i) => [10 + i, 1 + (i % 2), 9, 1, 5, 4, 5])] } } : {} };
  const row = (d, p, f) => [1, d, MINE, 9, 1, "CF", 3, 0, 6, 8, 8, f, 1, 4, 2, 0, 0, 1, 0, 1, 3, 0, 0, 0, 0, ...(p ? [9, 5, 2, 0, 11, 0] : [])];
  return { days: DAYS, p: Object.fromEntries(men.filter((x) => x.id % 128 === +m[3]).map((x) => [x.id, { gl: [row(1, x.pit, 1), row(2, x.pit, 4), row(2, x.pit, 8)] }])) };
};
globalThis.fetch = async (u, o) => {
  u = String(u); const b = o && o.body ? JSON.parse(o.body) : {};
  if (u === "https://tc.test/") { if (b.via === "cardtake") return Response.json({ ok: true, starts: b.takes.map((x) => take(x)) }); const n = +String(b.k).slice(1); return Response.json({ ok: true, email: b.k + "@example.com", clubs: /^me\d?$/.test(b.k) ? [String(MINE)] : b.k === "none" ? [] : [CLUBS[n % CLUBS.length]] }); }
  const m = /docs\/([^?]+)/.exec(u) || /smallball-tools\/([^?]+)/.exec(u); if (!m) return new Response("", { status: 404 });
  if (m[1].startsWith("realstats/")) return Response.json(RS(m[1].slice(10)));
  try { return new Response(fs.readFileSync("docs/" + m[1])); } catch { return new Response("", { status: 404 }); }
};
const TC = {}, take = (x) => { const c = Math.max(TC[x.key] || 0, x.floor || 0); if (x.max && c + x.n > x.max) return 0; TC[x.key] = c + x.n; return c + 1; };
const { default: W, CardStore } = await import("../discord-bot/worker.js"), { fakeBox } = await import("./card-box-fake.mjs");
const kvs = { "cards:party": JSON.stringify({ at: Date.parse("2026-12-24T22:00:00Z") }) }, KV = { get: async (k) => kvs[k] ?? null, put: async (k, v) => { kvs[k] = v; }, delete: async (k) => { delete kvs[k]; }, list: async ({ prefix }) => ({ keys: Object.keys(kvs).filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) };
const env = { CLANS: KV, TOURNEY_URL: "https://tc.test/", SHARED_SECRET: "s" }, BOX = fakeBox(CardStore, env, kvs); env.CARDBOX = BOX.ns;
let ip = 0; const go = async (body) => (await W.fetch(new Request("https://bot.test/cards", { method: "POST", body: JSON.stringify(Object.assign({ email: "x" }, body)), headers: { "content-type": "application/json", "cf-connecting-ip": "10.0." + (++ip >> 8) + "." + (ip & 255) } }), env, { waitUntil() {} })).json();
let fails = 0; const ok = (c, what) => { console.log((c ? "✅ " : "❌ ") + what); if (!c) fails++; };
const man = (c) => !c.kind && !c.car, own = (c) => man(c) && +c.club.t === MINE;

setNow(OPEN - 60e3);
{ const w = await go({ do: "weekly", k: "me" }), p = await go({ do: "play", k: "me" }), me = await go({ do: "me", k: "me" });
  ok(!w.ok && !p.ok && /January 2/.test(w.error + p.error) && me.wk.on === 0 && me.wk.at === OPEN && me.careerDay === 10 && !me.capNext && !me.cap, "a minute before January 2: both packs wait, Career is still 10 a day"); }
setNow(OPEN + 1000);
{ const me = await go({ do: "me", k: "me" }); ok(me.wk.on === 1 && me.wk.w === 0 && !me.wk.got && me.wk.next === OPEN + 7 * DAY && me.careerDay === 1 && !me.cap, "midnight Eastern on January 2: open by itself, week 0, no binder limit, Career 1 a day"); }
setNow(Date.parse("2027-01-03T20:00:00Z"));
// other collectors: 12 owners with a binder, the first of them already has every man of his club but one
const others = await Promise.all(Array.from({ length: 12 }, (_, i) => go({ do: "weekly", k: "u" + (i + 40) })));
ok(others.every((o) => o.ok && o.pack.length === 8), "12 owners rip their weekly pack: 8 cards each" + ((others.find((o) => !o.ok) || {}).error || ""));
{ const three = await Promise.all([1, 2, 3].map(() => go({ do: "weekly", k: "me" }))), o = three.find((x) => x.ok), P = o.pack, mine = P.filter(own), sw = P.filter((c) => man(c) && !own(c)), sp = P.filter((c) => c.kind === "leg");
  ok(three.filter((x) => x.ok).length === 1 && P.length === 8 && mine.length === 4 && new Set(mine.map((c) => c.id)).size === 4 && sw.length === 2 && sw[0].club.t !== sw[1].club.t && sp.length === 2, "the weekly pack, tapped 3 times at once, opens once: 4 different own men, 2 swap-ups, 2 specials (" + sp.map((c) => c.set).join(", ") + ")");
  ok(own(P[7]) && P.every((c) => c.ed === "week" && c.mint > 0 && !c.box) && !P.some((c) => c.kind === "gift"), "an own man comes last, every card has its serial, no tickets");
  ok(mine.every((c) => c.wk && c.wk.w === 0 && /^2 games, /.test(c.wk.t) && c.wk.d === "Dec 28 to Jan 3") && mine.some((c) => !c.pit), "his numbers from the last 7 days, no exhibitions: " + mine.map((c) => c.n + " " + c.wk.t).join(" · "));
  ok(sw.every((c) => c.sw && c.sw.t === c.club.t && others.some((x) => String(x.clubs[0]) === String(c.club.t))), "both swap-ups belong to clubs whose owner collects (" + sw.map((c) => c.club.n + (c.sw.m ? ", missing him" : "")).join(" · ") + ")");
  ok(o.wk.got === 1 && o.wk.play.n === 4 && o.cards.length === 8, "the page's count: weekly pack done, 4 of 5 good matches (the older game and the lopsided one don't count)");
  const again = await go({ do: "weekly", k: "me" }), pl = await go({ do: "play", k: "me" }); ok(!again.ok && /Saturday/.test(again.error) && !pl.ok && /4 of 5/.test(pl.error), "no second one, and no play pack yet (" + pl.error + ")"); }
GAMES = 5; setNow(Date.parse("2027-01-05T20:00:00Z"));
{ const [a, b] = await Promise.all([go({ do: "play", k: "me" }), go({ do: "play", k: "me" })]), o = a.ok ? a : b;
  ok(a.ok !== b.ok && o.pack.length === 4 && o.pack.filter(own).length === 2 && o.pack.filter((c) => c.kind === "leg").length === 1 && o.pack.every((c) => c.ed === "play") && o.wk.play.got === 1, "5 good matches: one play pack of 4 (" + o.pack.map((c) => c.n).join(", ") + ")");
  const x = await go({ do: "none", k: "none" }), nw = await go({ do: "weekly", k: "none" }); ok(x && !nw.ok && /SB Alerts/.test(nw.error), "no clubs: told where to add them"); }
{ const a = await go({ do: "weekly", k: "me2" }), b = await go({ do: "weekly", k: "me3" }); ok(a.ok && !b.ok && b.home === 1, "at most 2 sign-ins per club (" + b.error.slice(0, 60) + "…)"); }
setNow(Date.parse("2027-01-10T18:00:00Z"));   // Sunday of week 1
{ const me = await go({ do: "me", k: "me2" }), p = await go({ do: "play", k: "me2" }), p2 = await go({ do: "play", k: "me2" }), w = await go({ do: "weekly", k: "me" });
  ok(me.wk.w === 1 && !me.wk.got && me.wk.play.late === 1 && p.ok && !p2.ok, "last week's play pack still opens on the Sunday after, once"); ok(w.ok && w.wk.next === OPEN + 14 * DAY, "week 1: a new weekly pack");
  const all = w.cards.filter(own), v = all.filter((c) => c.va); ok(new Set(all.map((c) => c.id)).size === Math.min(10, men.length), "men you don't have come first (" + new Set(all.map((c) => c.id)).size + " of " + men.length + " after 3 packs)" + (v.length ? ", " + v.length + " as a variant" : "")); }
setNow(Date.parse("2027-01-13T18:00:00Z")); { const p = await go({ do: "play", k: "me3" }); ok(!p.ok, "by Wednesday last week's play pack is gone"); }
{ setNow(Date.parse("2027-03-20T12:00:00Z")); const me = await go({ do: "me", k: "me" }); ok(me.wk.w === 11 && new Date(me.wk.at).toISOString() === "2027-03-20T04:00:00.000Z" && new Date(me.wk.next).toISOString() === "2027-03-27T04:00:00.000Z", "summer time: the week still starts at midnight Eastern"); }
// 🗂 Career: one a day, no binder room; 📝 feedback: one a week
setNow(Date.parse("2027-01-13T19:00:00Z"));
{ const u0 = (await go({ do: "me", k: "me" })).used, a = await go({ do: "career", k: "me", club: CLUBS[3] }), b = await go({ do: "career", k: "me", club: CLUBS[4] }), car = a.pack.filter((c) => c.car).length;
  ok(a.ok && !b.ok && /One Career pack a day/.test(b.error) && car === 9 && a.used === u0 + 3, "Career: one a day, its 9 Career cards take no room (only the 3 specials do)");
  setNow(Date.now() + 25 * 36e5); ok((await go({ do: "career", k: "me", club: CLUBS[4] })).ok, "and the next club a day later"); }
{ const rep = (id) => { kvs["fb:r:" + id] = JSON.stringify({ id, tok: "t", at: Date.now(), t: "The trainer page could load a bit faster for me", ty: "idea", area: "trainer", st: "new", n: 1, name: "", pics: [], talk: [], log: [], from: {} }); };
  const claim = (id) => { rep(id); return go({ do: "fbclaim", k: "me", id, tok: "t", yes: 1 }); }, a = await claim("aaaaaaaaaaaa"); setNow(Date.now() + 26 * 36e5); const b = await claim("bbbbbbbbbbbb"); setNow(Date.parse("2027-01-16T06:00:00Z")); const c = await claim("cccccccccccc");
  ok(a.got === 1 && !b.ok && b.week === 1 && c.got === 1, "feedback pack: one a week, a new one from Saturday (" + (b.error || JSON.stringify(b)) + ")"); }
// 👥 a crowd of 400 owners in one week
setNow(Date.parse("2027-01-23T06:00:00Z")); const t0 = D0.now();
{ const N = 400, R = []; for (let i = 0; i < N; i += 50) R.push(...await Promise.all(Array.from({ length: 50 }, (_, k) => go({ do: "weekly", k: "u" + (1000 + i + k) }))));
  const good = R.filter((o) => o.ok), C = good.flatMap((o) => o.pack), par = (p) => C.filter((c) => c.par === p), mints = Object.values(kvs).length && Object.keys(kvs).filter((k) => /^cards:[0-9a-f]{12}$/.test(k)).flatMap((k) => JSON.parse(BOX.store[k]).cards.map((c) => c.mint));
  ok(good.length === N && C.length === N * 8, "👥 " + good.length + " of " + N + " owners get their pack (" + ((D0.now() - t0) / 1000).toFixed(0) + " s)" + ((R.find((o) => !o.ok) || {}).error || ""));
  ok(new Set(mints).size === mints.length, "every one of " + mints.length + " cards has its own number");
  ok(par("one").length === 1 && par("one")[0].oneK === "week", "one 1 of 1 for everybody together"); ok(par("gold").length === 10 && new Set(par("gold").map((c) => c.id + "#" + c.serial)).size === 10, "10 Golds for everybody together, real numbers of 50");
  ok(par("holo").length > N * 0.17 && par("holo").length < N * 0.33 && good.every((o) => o.pack.filter((c) => c.par === "holo").length <= 1), "a holo in " + par("holo").length + " of " + N + " packs (about 1 in 4)");
  const bySet = {}; C.filter((c) => c.kind).forEach((c) => { bySet[c.set] = (bySet[c.set] || 0) + 1; }); console.log("   specials: " + JSON.stringify(bySet) + " · refractors " + par("ref").length + " · Hot Dogs " + par("dog").length + " · swap-ups marked " + C.filter((c) => c.sw).length + ", missing " + C.filter((c) => c.sw && c.sw.m).length);
  setNow(Date.parse("2027-01-30T06:00:00Z")); const R2 = await Promise.all(Array.from({ length: 150 }, (_, k) => go({ do: "weekly", k: "u" + (1000 + k) }))); ok(R2.every((o) => o.ok) && R2.flatMap((o) => o.pack).filter((c) => c.par === "gold").length > 0, "a new week brings new Golds"); }
// 🖥 the pages, on a Sunday in a fresh week
if (!process.argv.includes("--bot")) {
  const { createRequire } = await import("module"), rq = createRequire(import.meta.url), path = await import("path"), os = await import("os"); let pw; for (const m of ["playwright", "/opt/node-tools/node_modules/playwright-core"]) try { pw = pw || rq(m); } catch { /* next */ }
  const OUT = process.argv.slice(2).find((x) => !x.startsWith("--")) || fs.mkdtempSync(path.join(os.tmpdir(), "weekly-")), T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  BOX.all.nums.o.S.put("c:home:" + MINE, []);
  const b = await pw.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? {} : { executablePath: "/usr/bin/google-chrome" });
  const open = async (opt, who, t) => { setNow(t); const ctx = await b.newContext(opt); await ctx.addInitScript(`{const D=Date,off=${shift};globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}};${who ? `localStorage.setItem("sbx-alerts-me",'${JSON.stringify({ e: "x", k: who })}')` : ""}}`);
    await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url()); try {
      if (u.host === "smallball.club") { let p = "docs" + decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html"; return fs.existsSync(p) ? r.fulfill({ body: fs.readFileSync(p), contentType: T[p.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); }
      if (!/^smallball-bot/.test(u.host)) return r.fulfill({ status: 404, body: "", headers: cors }); if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
      const a = await W.fetch(new Request(u.href, q.method() === "POST" ? { method: "POST", body: q.postData(), headers: { "cf-connecting-ip": "1.1.1.1" } } : {}), env, { waitUntil() {} }); return r.fulfill({ status: a.status, body: Buffer.from(await a.arrayBuffer()), headers: { ...cors, "content-type": a.headers.get("content-type") || "text/plain" } });
    } catch (e) { return r.fulfill({ status: 500, body: "{}", headers: cors }); } });
    const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(15000); return { p, errs, ctx }; };
  const fits = (p) => p.evaluate(() => innerWidth >= document.documentElement.scrollWidth), SUN = Date.parse("2027-01-03T20:00:00Z");
  for (const [name, opt, who] of [["computer", { viewport: { width: 1280, height: 900 } }, "me4"], ["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "me5"]]) {
    setNow(SUN); await go({ do: "daily", k: who });   // the daily pack (tools/daily-pack-test.mjs) is out of the way
    const n = name + ": ", { p, errs, ctx } = await open(opt, who, SUN), text = (q) => p.locator(q).first().textContent(), shot = (x) => p.screenshot({ path: `${OUT}/${name}-${x}.png` });
    GAMES = 5; await p.goto("https://smallball.club/cards/"); await p.locator("#you .go").waitFor(); ok(/packs ready to rip/.test(await text("#you")) && /Weekly pack.*and Play pack/.test(await text("#you")) && await fits(p), n + "the front door says the weekly pack and the play pack are ready"); await shot("door");
    await p.goto("https://smallball.club/cards/open/?solo"); await p.locator("[data-fd]").first().waitFor(); ok(await p.locator("[data-fd]").count() >= 3 && /Weekly pack/.test(await text("[data-fd] >> nth=0")) && await fits(p), n + "the Rip page: " + (await p.locator("[data-fd] b").allTextContents()).join(", ")); await shot("packs");
    ok(/This|this week/.test(await text("#mineX")) && !/Christmas pack/.test(await p.locator("#mineX").innerText()), n + "nothing about Christmas packs is left in My binder"); await p.locator("#mineX .xmas").screenshot({ path: `${OUT}/${name}-box.png` });
    await p.locator("[data-fd] >> nth=0").evaluate((e) => e.click()); await p.locator("#pk").click({ force: true }); await p.locator("#deck").waitFor(); for (let i = 0; i < 60 && !(await p.locator(".sbx-fin-go").count()); i++) { await p.locator("body").evaluate(() => { const d = document.querySelector("#deck"); if (d) d.click(); }); await p.waitForTimeout(350); }
    await p.locator(".sbx-fin-go").waitFor(); const fin = await text(".sbx-fin"); ok(/Play pack/.test(await text(".sbx-fin-go")) && /Offer .+ to his owner/.test(fin), n + "after it: next is the Play pack, and a swap-up to offer (" + (await p.locator(".sbx-fin-x button").allTextContents()).join(" · ") + ")"); await shot("finish");
    const cards = p.locator("#binder .slot"); ok(await cards.count() === 8 && await p.locator("#binder .cc-tl").count() >= 4, n + "8 cards on the table, with this week's numbers and the swap-up marks (" + (await p.locator("#binder .cc-tl").allTextContents()).join(" · ") + ")"); await p.locator("#binder").screenshot({ path: `${OUT}/${name}-pack.png` });
    ok(!errs.length, n + "no page errors " + errs.join(" | ")); await ctx.close(); await go({ do: "career", k: who, club: CLUBS[9] });
    { const { p, errs, ctx } = await open(opt, who, SUN + 6e5); await p.goto("https://smallball.club/cards/open/?solo#book"); await p.locator(".bk-cv").evaluate((e) => e.click()); const tab = p.locator('[data-tab="car"]'); await tab.evaluate((e) => e.click()); await p.waitForTimeout(500); ok(await p.locator("#book .slot:not(.bk-gh)").count() === 9 && !errs.length, n + "Career cards sit in their own album"); await p.locator("#book").screenshot({ path: `${OUT}/${name}-album.png` }); await ctx.close(); }
    { const { p, errs, ctx } = await open(opt, "", SUN); await p.goto("https://smallball.club/cards/open/?solo"); await p.locator("#sbxFdSign").waitFor(); ok(/free pack every week/.test(await p.locator("#spot").textContent()) && await fits(p) && !errs.length, n + "signed out: a free pack every week, sign in right there"); await p.screenshot({ path: `${OUT}/${name}-signed-out.png` }); await ctx.close(); }
    { const { p, errs, ctx } = await open(opt, who, OPEN - 36e5); await p.goto("https://smallball.club/cards/open/?solo"); await p.locator("#mineX .xmas").waitFor(); ok(/From Saturday, January 2/.test(await p.locator("#mineX").textContent()) && await p.locator("[data-week]").count() === 0 && !errs.length, n + "an hour before January 2: the date is there, the pack isn't"); await ctx.close(); }
  }
  await b.close(); console.log("pictures: " + OUT);
}
console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);
